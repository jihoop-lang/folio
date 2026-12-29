// Adapted from jihoop-lang/jihoop site/worker.js (Apache-2.0).
// Minimal WASI Preview 1 host for jihoop. Each run has its own in-memory files.
const encoder = new TextEncoder()
const decoder = new TextDecoder()
const exited = Symbol('exit')

function programInput(text = '') {
  if (typeof text !== 'string') throw Error('Expected standard input to be a string.')
  if (!text) return
  // Each UTF-16 code unit uses at most three UTF-8 bytes. Bound the allocation
  // even if a caller supplies a much larger string.
  const input = new Uint8Array(Math.min(65536, text.length * 3))
  const {read, written} = encoder.encodeInto(text, input)
  if (read !== text.length) throw Error('Standard input exceeded 64 KiB (65536 UTF-8 bytes).')
  return input.subarray(0, written)
}

function execute(module, args, files, write, stdin) {
  const argv = args.map(arg => encoder.encode(arg + '\0'))
  const handles = new Map()
  if (stdin) handles.set(0, {offset: 0})
  const inodes = new Map()
  const dirs = new Set([''])
  for (const filename of files.keys()) {
    for (let i = filename.indexOf('/'); i !== -1; i = filename.indexOf('/', i + 1)) {
      dirs.add(filename.slice(0, i))
    }
  }
  let next = 4, status = 0
  const memory = () => instance.exports.memory.buffer
  const bytes = (at, n) => new Uint8Array(memory(), at, n)
  const set = (at, value) => new DataView(memory()).setUint32(at, value, true)
  const get = at => new DataView(memory()).getUint32(at, true)
  const path = (at, n) => {
    const parts = []
    for (const part of decoder.decode(bytes(at, n)).split('/')) {
      if (part === '..') parts.pop()
      else if (part && part !== '.') parts.push(part)
    }
    return parts.join('/')
  }
  const wasi = {
    proc_exit(code) { status = code; throw exited },
    args_sizes_get(count, size) {
      set(count, argv.length)
      set(size, argv.reduce((n, arg) => n + arg.length, 0))
      return 0
    },
    args_get(table, buf) {
      for (const arg of argv) {
        set(table, buf)
        bytes(buf, arg.length).set(arg)
        table += 4
        buf += arg.length
      }
      return 0
    },
    random_get(at, n) { crypto.getRandomValues(bytes(at, n)); return 0 },
    path_open(dir, lookup, at, n, flags, rights, inherit, fdflags, dest) {
      const name = path(at, n)
      if (flags & 1) files.set(name, new Uint8Array())
      if (!files.has(name)) return 44
      handles.set(next, {name, offset: 0})
      set(dest, next++)
      return 0
    },
    path_filestat_get(dir, flags, at, n, dest) {
      const name = path(at, n)
      const file = files.get(name)
      if (!file) {
        if (!dirs.has(name)) return 44
        bytes(dest, 64).fill(0)
        set(dest + 16, 3)
        return 0
      }
      // The compiler can reach one source via @std and several relative paths.
      // Give each in-memory file a nonzero WASI inode for include deduplication.
      if (!inodes.has(file)) inodes.set(file, inodes.size + 1)
      bytes(dest, 64).fill(0)
      set(dest + 8, inodes.get(file))
      set(dest + 16, 4)
      set(dest + 32, file.length)
      return 0
    },
    path_rename(dir, at, n, destDir, dest, size) {
      const key = path(at, n)
      if (!files.has(key)) return 44
      const data = files.get(key)
      files.delete(key)
      files.set(path(dest, size), data)
      return 0
    },
    path_unlink_file(dir, at, n) { return files.delete(path(at, n)) ? 0 : 44 },
    fd_close(fd) { handles.delete(fd); return 0 },
    fd_read(fd, vec, count, dest) {
      const handle = handles.get(fd)
      if (!handle && fd !== 0) return 8
      const source = fd === 0 ? stdin : files.get(handle.name)
      let total = 0
      for (let i = 0; handle && i < count; i++, vec += 8) {
        if (handle.offset >= source.length) break
        const chunk = source.subarray(handle.offset, handle.offset + get(vec + 4))
        bytes(get(vec), chunk.length).set(chunk)
        handle.offset += chunk.length
        total += chunk.length
      }
      set(dest, total)
      return 0
    },
    fd_write(fd, vec, count, dest) {
      let total = 0
      for (let i = 0; i < count; i++, vec += 8) {
        const chunk = bytes(get(vec), get(vec + 4))
        if (fd === 1 || fd === 2) write(chunk, fd)
        else {
          const handle = handles.get(fd)
          if (!handle || fd === 0) return 8
          const prev = files.get(handle.name)
          if (prev.length + chunk.length > 8388608) throw Error("File exceeded 8 MiB.")
          const data = new Uint8Array(prev.length + chunk.length)
          data.set(prev)
          data.set(chunk, prev.length)
          files.set(handle.name, data)
        }
        total += chunk.length
      }
      set(dest, total)
      return 0
    }
  }
  const instance = new WebAssembly.Instance(module, {wasi_snapshot_preview1: wasi})
  try { instance.exports._start() }
  catch (e) { if (e !== exited) throw e }
  return status
}

async function resource(path) {
  const response = await fetch(path)
  if (!response.ok) throw Error(path + ' returned HTTP ' + response.status)
  return path.endsWith('.wasm') ? response.arrayBuffer() : response.json()
}

self.onmessage = async ({data}) => {
  const {name = 'demo.jhp', source, mode = 'run', project, goals} = data
  const output = new Uint8Array(65536)
  // Existing editors can still request a separate stream for program errors.
  // Both Run and Check use the compiler's default static safety rules.
  const captureStderr = mode === 'run' && data.runtimeErrors === true
  let used = 0
  let errors, size = 0
  function write(chunk, fd) {
    if (used + chunk.length > output.length) throw Error('Output exceeded 64 KiB.')
    output.set(chunk, used)
    used += chunk.length
    if (fd === 2 && errors) {
      errors.set(chunk, size)
      size += chunk.length
    }
  }
  try {
    if (!['run', 'check'].includes(mode)) throw Error('Unknown compiler operation.')
    const stdin = mode === 'run' ? programInput(data.stdin) : undefined
    const [binary, lib, projects] = await Promise.all([
      resource('jihoop.wasm'), resource('lib.json'), project ? resource('projects.json') : null
    ])
    if (project && !Object.hasOwn(projects, project)) throw Error('Missing project ' + project)
    const files = new Map()
    for (const input of project ? [lib, projects[project]] : [lib]) {
      for (const [key, value] of Object.entries(input)) files.set(key, encoder.encode(value))
    }
    files.set(name, encoder.encode(source))
    const compiler = await WebAssembly.compile(binary)
    const args = mode === 'check' ? ['jihoop', 'check', '--offline', name]
      : ['jihoop', 'build', '--offline', name, '-o', 'program.wasm']
    if (goals != null && goals !== false) {
      if (mode !== 'check') throw Error('Proof goals require check mode.')
      if (goals === true) args.push('--goals')
      else {
        const valid = n => Number.isSafeInteger(n) && n > 0 && n <= 2147483647
        if (!valid(goals.line) || !valid(goals.column)) throw Error('Expected a positive line and column.')
        args.push('--goal-at', goals.line + ':' + goals.column)
      }
    }
    const error = execute(compiler, args, files, write)
    let status = null
    if (!error && mode === 'run') {
      const program = await WebAssembly.compile(files.get('program.wasm'))
      // Keep the program's stderr separate from earlier stdout for editors.
      // Both channels still share the same 64 KiB limit and combined output.
      if (captureStderr) errors = new Uint8Array(output.length)
      status = execute(program, ['program.wasm'], new Map(), write, stdin)
    }
    const result = {output: decoder.decode(output.subarray(0, used)), status, error}
    if (status && size) result.stderr = decoder.decode(errors.subarray(0, size))
    postMessage(result)
  } catch (e) {
    postMessage({output: e.message, error: true})
  }
}

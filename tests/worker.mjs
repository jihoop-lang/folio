// Run both starter blocks using the compiled compiler and its own library.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const root = process.argv[2]
globalThis.self = globalThis
globalThis.fetch = async path => new Response(readFileSync(join(root, path)))
await import(pathToFileURL(join(root, 'worker.js')))

async function run(file, mode, edit = source => source) {
  const html = readFileSync(join(root, file), 'utf8')
  const code = html.match(/<code class="language-jihoop">([^<]*)<\/code>/)[1]
  const source = edit(code.replaceAll('&gt;', '>').replaceAll('&quot;', '"'))
  let result
  globalThis.postMessage = value => { result = value }
  await self.onmessage({data: {mode, source}})
  return result
}

assert.deepEqual(await run('index.html', 'run'), {status: 0, error: 0, output: '42\n'})
assert.deepEqual(await run('boolean/index.html', 'check'), {status: null, error: 0, output: ''})
const incomplete = await run('boolean/index.html', 'check', code => code.replace('    refl', ''))
assert.ok(incomplete.error)
assert.match(incomplete.output, /unsolved goal/)
console.log('Browser worker ran the program, checked the proof and rejected an unfinished proof')

// Shared by the documentation editors and the jihoop playground.
window.FolioJihoop = (() => {
  const tokens = new RegExp([
    /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)/,
    /(?<str>"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/,
    /(?<kw>\b(?:import|pub|include|module(?=\s+\w+)|open(?=[ \t]+\w+)|type|fn|def|theorem|opaque|hit|mutual|verified|requires|ensures|invariant|decreases|ghost|with|path|let|var|const|struct|if|else|match|while|return|comptime|as|break|continue|by(?=\s*\{)|via(?=\s+\w+\s*=>))\b)/,
    /[{;\n][ \t]*(?<step>(?:exact|apply)\b[?]?|(?:intro|assumption|split|constructor|exists|cases|decide|symm|trans|funext|rw|simp|calc|congr|trace_state)\b)/,
    /(?<num>\b(?:[0-9][\w]*|i64|bool|u8|true|false|null|Bool|Type\d*|i0|i1|refl|rfl)\b)/,
    /(?<fn>\b\w+(?=\())/
  ].map(pattern => pattern.source).join('|'), 'g')

  function highlight(text, target) {
    const fragment = document.createDocumentFragment()
    let last = 0
    for (const match of text.matchAll(tokens)) {
      const kind = Object.keys(match.groups).find(name => match.groups[name] !== undefined)
      const token = match.groups[kind]
      const span = document.createElement('span')
      span.className = kind === 'step' ? 'kw' : kind
      span.textContent = token
      const end = match.index + match[0].length
      fragment.append(text.slice(last, end - token.length), span)
      last = end
    }
    fragment.append(text.slice(last))
    target.replaceChildren(fragment)
  }

  // Only one job runs per page. Termination also discards the Wasm memory
  // and temporary filesystem. Late events cannot overwrite a newer result.
  function runner(url) {
    let job, timer
    function finish(result) {
      if (!job) return
      const done = job.done
      clearTimeout(timer)
      job.worker.terminate()
      job = null
      done(result)
    }
    function stop() { finish({stopped: true}) }
    function start(data, done) {
      stop()
      let worker
      try {
        worker = new Worker(url)
      } catch (error) {
        done({error: true, output: error.message})
        return
      }
      job = {worker, done}
      worker.onmessage = event => {
        if (job?.worker === worker) finish(event.data)
      }
      worker.onerror = error => {
        if (job?.worker === worker) finish({error: true, output: error.message})
      }
      timer = setTimeout(() => finish({timeout: true}), 10000)
      worker.postMessage(data)
    }
    return {start, stop}
  }
  // The compiler uses one-based UTF-8 byte columns. Textarea selection
  // offsets count UTF-16 code units. Only the active file is editable.
  function errorLocation(source, output, file = 'demo.jhp') {
    const headers = /^(.+?):([1-9]\d*):([1-9]\d*)(?=: error: )/gm
    let lines
    for (const match of output.matchAll(headers)) {
      if (match[1] !== file) continue
      const line = Number(match[2])
      const column = Number(match[3])
      lines ??= source.split('\n')
      if (line > lines.length) continue
      const text = lines[line - 1]
      const bytes = new TextEncoder().encode(text)
      const offset = column - 1
      if (offset > bytes.length || (bytes[offset] & 0xc0) === 0x80) continue
      const prefix = new TextDecoder('utf-8', {ignoreBOM: true}).decode(bytes.subarray(0, offset))
      const start = lines.slice(0, line - 1).reduce((at, s) => at + s.length + 1, prefix.length)
      const name = /^[_\p{XID_Start}]\p{XID_Continue}*/u.exec(text.slice(prefix.length))
      const end = start + (name ? name[0].length : 0)
      return {index: match.index, label: match[0], line, column, start, end}
    }
  }

  // Measure the same highlighted text that the reader sees. Counting
  // characters can't locate a caret after tabs or mixed-width glyphs.
  function revealError(editor, mirror, {start, end}) {
    editor.focus({preventScroll: true})
    editor.setSelectionRange(start, end)
    const nodes = document.createTreeWalker(mirror, NodeFilter.SHOW_TEXT)
    let offset = start
    while (nodes.nextNode()) {
      const node = nodes.currentNode
      if (offset >= node.length) {
        offset -= node.length
        continue
      }
      const range = document.createRange()
      range.setStart(node, offset)
      range.collapse(true)
      const caret = range.getBoundingClientRect()
      const box = mirror.getBoundingClientRect()
      editor.scrollTop = mirror.scrollTop + caret.top - box.top - editor.clientHeight / 2
      editor.scrollLeft = mirror.scrollLeft + caret.left - box.left - editor.clientWidth / 3
      mirror.scrollTop = editor.scrollTop
      mirror.scrollLeft = editor.scrollLeft
      window.scrollBy(0, range.getBoundingClientRect().top - innerHeight / 2)
      return
    }
    editor.scrollIntoView({block: 'center'})
  }
  return {highlight, runner, errorLocation, revealError}
})()

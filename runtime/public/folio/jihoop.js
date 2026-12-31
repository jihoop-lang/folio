// Shared by the documentation editors and the jihoop playground.
window.FolioJihoop = (() => {
  const tokens = new RegExp([
    /(?<comment>\/\/[^\n]*|\/\*)/,
    /(?<str>`[^`]*(?:`|$)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/,
    /(?<kw>(?:import|pub|include|module(?=\s+[_\p{XID_Start}])|open(?=[ \t]+[_\p{XID_Start}])|type|data|where|fn|def|theorem|opaque|hit|mutual|verified|requires|ensures|invariant|decreases|ghost|with|path|let|var|const|struct|if|else|match|while|for|in|do|mut|return|comptime|as|break|continue|by(?=\s*(?:\{|\?|[_\p{XID_Start}]))|via(?=\s+[_\p{XID_Start}]\p{XID_Continue}*\s*=>))(?!\p{XID_Continue}))/u,
    /[{;\n][ \t]*(?<step>(?:exact|apply)(?!\p{XID_Continue})[?]?|(?:intro|assumption|split|constructor|exists|cases|decide|symm|trans|funext|rw|simp|calc|congr|trace_state)(?!\p{XID_Continue}))/u,
    /(?<num>(?:[0-9]\w*|i(?:8|16|32|64)|bool|u(?:8|16|32|64)|true|false|null|Bool|Unit|Nat|String|Bytes|IO|State|Alloc|Div|Files|Clock|Tasks|Hardware|Type\d*|i0|i1|refl|rfl)(?!\p{XID_Continue}))/u,
    // Consume the whole name even when it needs no color. Otherwise a
    // keyword inside a mixed-script identifier can match on the next pass.
    /(?<name>[_\p{XID_Start}]\p{XID_Continue}*)/u
  ].map(pattern => pattern.source).join('|'), 'gu')

  // A reference to a proof inside a nested comment is not a live tactic.
  function commentEnd(text, start) {
    const markers = /\/\*|\*\//g
    markers.lastIndex = start
    let depth = 1
    while (depth) {
      const marker = markers.exec(text)
      if (!marker) return text.length
      depth += marker[0] === '/*' ? 1 : -1
    }
    return markers.lastIndex
  }

  function highlight(text, target) {
    const fragment = document.createDocumentFragment()
    const scan = new RegExp(tokens)
    let tactics = false
    let last = 0
    let match
    while ((match = scan.exec(text))) {
      if (match.groups.name && text[scan.lastIndex] !== '(') continue
      const kind = Object.keys(match.groups).find(name => match.groups[name] !== undefined)
      let token = match.groups[kind]
      if (token === '/*') {
        scan.lastIndex = commentEnd(text, scan.lastIndex)
        token = text.slice(match.index, scan.lastIndex)
      }
      const end = scan.lastIndex
      if (kind === 'kw' && token === 'by') tactics = true
      const span = document.createElement('span')
      span.className = kind === 'step' ? 'kw' : kind === 'name' ? 'fn' : kind
      span.textContent = token
      fragment.append(text.slice(last, end - token.length), span)
      last = end
    }
    fragment.append(text.slice(last))
    target.replaceChildren(fragment)
    return tactics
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

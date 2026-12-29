// Shared by the documentation editors and the jihoop playground.
window.FolioJihoop = (() => {
  const tokens = new RegExp([
    /(?<comment>\/\/[^\n]*|\/\*)/,
    /(?<str>`[^`]*(?:`|$)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/,
    /(?<kw>(?:import|pub|include|module(?=\s+[_\p{XID_Start}])|open(?=[ \t]+[_\p{XID_Start}])|type|fn|def|theorem|opaque|hit|mutual|verified|requires|ensures|invariant|decreases|ghost|with|path|let|var|const|struct|if|else|match|while|return|comptime|as|break|continue|by(?=\s*(?:\{|\?|[_\p{XID_Start}]))|via(?=\s+[_\p{XID_Start}]\p{XID_Continue}*\s*=>))(?!\p{XID_Continue}))/u,
    /[{;\n][ \t]*(?<step>(?:exact|apply)(?!\p{XID_Continue})[?]?|(?:intro|assumption|split|constructor|exists|cases|decide|symm|trans|funext|rw|simp|calc|congr|trace_state)(?!\p{XID_Continue}))/u,
    /(?<num>(?:[0-9]\w*|i64|bool|u8|true|false|null|Bool|Type\d*|i0|i1|refl|rfl)(?!\p{XID_Continue}))/u,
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
  return {highlight, runner}
})()

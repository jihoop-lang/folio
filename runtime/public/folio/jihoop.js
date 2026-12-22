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
  return {highlight, runner}
})()

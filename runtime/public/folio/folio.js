(() => {
  const {root, book} = document.currentScript.dataset
  const t = (en, ko) => document.documentElement.lang === 'ko' ? ko : en
  const element = (tag, className, text) => {
    const node = document.createElement(tag)
    if (className) node.className = className
    if (text != null) node.textContent = text
    return node
  }
  const icons = {
    copy: 'M8 8h12v13H8zM15 5V3H3v13h2',
    reset: 'M3 4v6h6M3.5 10a9 9 0 1 1 1 7',
    check: 'm4 12 5 5 11-11',
    run: 'M6 4v16l13-8z',
    stop: 'M5 5h14v14H5z',
    previous: 'M15 5l-7 7 7 7',
    next: 'M9 5l7 7-7 7',
    close: 'M5 5l14 14M19 5 5 19'
  }
  function closeOnBackdrop(e) {
    const dialog = e.currentTarget
    if (e.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  }

  function titledDialog(style, name, ...actions) {
    const panel = element('dialog', 'folio-dialog ' + style)
    const heading = element('div', 'folio-dialog-heading')
    const close = element('button')
    label(close, 'close', t('Close', '닫기'))
    close.onclick = () => panel.close()
    heading.append(element('strong', '', name), ...actions, close)
    panel.setAttribute('aria-label', name)
    panel.append(heading)
    panel.onclick = closeOnBackdrop
    return panel
  }

  // Embedded manuals can lack both clipboard access and native prompts.
  // Keep line breaks intact and let the reader use the device's Copy command.
  function manualCopy(name, text, button) {
    if (!button.isConnected || button.closest('dialog:not([open])')) return
    const open = document.querySelector('dialog[open]')
    if (open && !open.contains(button)) return
    const all = element('button', 'folio-select', t('Select all', '전체 선택'))
    const panel = titledDialog('folio-copy', name, all)
    const help = element('label', '', t('Press Ctrl+C or Cmd+C, or choose Copy from the selection menu.',
      'Ctrl+C나 Cmd+C를 누르거나 선택 메뉴에서 복사를 누르세요.'))
    const code = element('textarea')
    code.value = text
    code.readOnly = true
    code.autofocus = true
    code.autocomplete = 'off'
    code.wrap = 'off'
    code.rows = Math.min(12, Math.max(3, text.split('\n').length))
    function selectAll() {
      code.focus()
      code.select()
      code.scrollTop = code.scrollLeft = 0
    }
    all.onclick = selectAll
    help.append(code)
    panel.append(help)
    panel.onclose = () => panel.remove()
    document.body.append(panel)
    panel.showModal()
    selectAll()
  }

  function copyButton(name, read, subject) {
    const button = element('button')
    button.type = 'button'
    function update(copied) {
      const text = copied ? t('Copied', '복사됨') : name
      label(button, copied ? 'check' : 'copy', text)
      if (subject) {
        button.append(element('span', '', text))
        button.dataset.label = name
        button.setAttribute('aria-label', text + ' (' + subject + ')')
        if (!copied) button.title = read()
      }
    }
    update(false)
    let revert
    button.onclick = async () => {
      if (button.hasAttribute('aria-busy')) return
      const value = read()
      button.setAttribute('aria-busy', 'true')
      clearTimeout(revert)
      try {
        await navigator.clipboard.writeText(value)
        update(true)
        revert = setTimeout(() => update(false), 1400)
      } catch {
        update(false)
        manualCopy(name, value, button)
      } finally {
        button.removeAttribute('aria-busy')
      }
    }
    return button
  }

  function label(button, icon, text, show = false) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const path = document.createElementNS(svg.namespaceURI, 'path')
    path.setAttribute('d', icons[icon])
    if (icon === 'run' || icon === 'stop') path.setAttribute('fill', 'currentColor')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.append(path)
    button.replaceChildren(svg)
    button.title = text
    button.setAttribute('aria-label', text)
    if (show) button.append(text)
  }

  // The worker compiles each block as demo.jhp. Only that source is
  // editable here. Compiler columns count UTF-8 bytes, textarea offsets
  // count UTF-16 code units, and either can point just past the last token.
  function errorLocation(source, output) {
    const header = /^demo\.jhp:([1-9]\d*):([1-9]\d*)(?=: error: )/m.exec(output)
    if (!header) return
    const line = Number(header[1])
    const column = Number(header[2]) - 1
    const lines = source.split('\n')
    if (line > lines.length) return
    const text = lines[line - 1]
    const bytes = new TextEncoder().encode(text)
    if (column > bytes.length || (bytes[column] & 0xc0) === 0x80) return
    const prefix = new TextDecoder('utf-8', {ignoreBOM: true}).decode(bytes.subarray(0, column))
    const start = lines.slice(0, line - 1).reduce((at, s) => at + s.length + 1, prefix.length)
    const name = /^[_\p{XID_Start}]\p{XID_Continue}*/u.exec(text.slice(prefix.length))
    return {header, line, start, end: start + (name ? name[0].length : 0)}
  }

  // Measure the highlighted text itself. Tabs and mixed-width glyphs
  // make a character count unreliable for scrolling to long lines.
  function caretRange(code, offset) {
    const nodes = document.createTreeWalker(code, NodeFilter.SHOW_TEXT)
    while (nodes.nextNode()) {
      const node = nodes.currentNode
      if (offset < node.length) {
        const range = document.createRange()
        range.setStart(node, offset)
        range.collapse(true)
        return range
      }
      offset -= node.length
    }
  }

  for (const signature of document.querySelectorAll('.folio-signature code')) {
    FolioJihoop.highlight(signature.textContent, signature)
  }

  // Keep just the edited source in this tab. A rebuild can reorder the
  // examples or change the project under an otherwise identical program.
  const examples = []
  function draftFor(index, original, mode, project, withInput) {
    const key = 'folio:example:' + location.pathname + ':' + index
    const limit = 65536
    function clear() {
      try { sessionStorage.removeItem(key) } catch {}
    }
    function read(fallback = original) {
      try {
        const draft = JSON.parse(sessionStorage.getItem(key))
        if (draft && draft.original === original && draft.mode === mode &&
            draft.project === project && draft.withInput === withInput &&
            typeof draft.source === 'string' && draft.source.length <= limit) return draft.source
        if (draft) clear()
      } catch { return fallback }
      return original
    }
    function save(source) {
      if (source !== original && source.length <= limit) {
        try {
          sessionStorage.setItem(key, JSON.stringify({original, mode, project, withInput, source}))
          return true
        } catch {}
      }
      // Don't silently restore an older draft after hitting a storage limit.
      clear()
      return source === original
    }
    return {read, save}
  }

  const runner = FolioJihoop.runner(root + 'worker.js')
  for (const block of document.querySelectorAll('.folio-block')) {
    const {lang, mode, project} = block.dataset
    const pre = block.querySelector('pre')
    const code = pre.querySelector('code')
    const original = code.textContent.replace(/\n$/, '')
    const bar = element('div', 'folio-bar')
    const title = element('span', '', lang)
    let editor
    const copy = copyButton(t('Copy code', '코드 복사'), () => editor ? editor.value : original)
    bar.append(title, copy)
    block.prepend(bar)
    if (!mode) {
      if (lang === 'jihoop') FolioJihoop.highlight(original, code)
      continue
    }

    const check = mode === 'check'
    const action = check ? t('Check', '검사') : t('Run', '실행')
    const reset = element('button', 'folio-reset')
    const go = element('button', 'folio-go')
    const withInput = !check && block.hasAttribute('data-stdin')
    const example = block.closest('details.folio-example')
    const draft = draftFor(examples.length, original, mode, project, withInput)
    let saved = true
    title.setAttribute('role', 'status')
    label(reset, 'reset', withInput ? t('Reset code and input', '코드와 입력 초기화') : t('Reset code', '코드 초기화'))
    bar.insertBefore(reset, copy)
    bar.append(go)
    const area = element('div', 'folio-editor')
    const numbers = element('pre', 'folio-lines')
    numbers.setAttribute('aria-hidden', 'true')
    pre.setAttribute('aria-hidden', 'true')
    editor = element('textarea')
    // Native form restoration can replace the transparent textarea after
    // the visible code has been painted, without sending an input event.
    editor.autocomplete = 'off'
    editor.value = draft.read()
    editor.wrap = 'off'
    // Keyboard entry should start with the first line in view, even
    // when the last proof step is on a wide line.
    editor.setSelectionRange(0, 0)
    editor.spellcheck = false
    editor.setAttribute('autocapitalize', 'off')
    editor.setAttribute('autocorrect', 'off')
    editor.setAttribute('aria-label', check ? t('jihoop proof', 'jihoop 증명') : t('jihoop program', 'jihoop 프로그램'))
    const output = element('pre', 'folio-output')
    output.setAttribute('aria-live', 'polite')
    area.append(numbers, pre, editor)
    block.append(area)
    // A single tactic can serve several branches. Let the compiler report
    // all their contexts, either at the cursor or for the whole example.
    const goals = check ? element('div', 'folio-goals') : null
    function cursor() {
      const lines = editor.value.slice(0, editor.selectionStart).split('\n')
      return {line: lines.length, column: new TextEncoder().encode(lines.at(-1)).length + 1}
    }
    if (goals) {
      goals.setAttribute('role', 'group')
      goals.setAttribute('aria-label', t('Inspect proof goals', '증명 목표 확인'))
      const all = element('button', '', t('All goals', '모든 목표'))
      const here = element('button', '', t('Goal at cursor', '커서 위치의 목표'))
      all.type = here.type = 'button'
      all.onclick = () => { if (!running) execute(true) }
      here.onclick = () => { if (!running) execute(cursor()) }
      here.title = here.textContent + ' (Ctrl/⌘ + Shift + Enter)'
      here.setAttribute('aria-keyshortcuts', 'Control+Shift+Enter Meta+Shift+Enter')
      goals.append(all, here)
      block.append(goals)
    }
    let input
    if (withInput) {
      const name = t('Program input', '프로그램 입력')
      const optional = block.dataset.stdin === 'optional'
      const field = element(optional ? 'details' : 'label', 'folio-stdin')
      input = element('textarea')
      if (optional) {
        field.append(element('summary', '', name))
        input.setAttribute('aria-label', name)
      } else field.append(name)
      input.rows = 2
      input.spellcheck = false
      input.autocomplete = 'off'
      input.setAttribute('autocapitalize', 'off')
      input.setAttribute('autocorrect', 'off')
      field.append(input)
      block.append(field)
    }
    block.append(output)
    let running = false
    function busy(value) {
      running = value
      // Keep keyboard focus on the selected view while the worker runs.
      if (goals) for (const button of goals.children) button.setAttribute('aria-disabled', String(value))
      label(go, value ? 'stop' : mode, value ? t('Stop', '중지') : action, true)
      go.title += ' (Ctrl/⌘ + Enter)'
      go.classList.toggle('busy', value)
      output.setAttribute('aria-busy', String(value))
    }
    function goToError(start, end) {
      editor.focus({preventScroll: true})
      editor.setSelectionRange(start, end)
      const range = caretRange(code, start)
      if (!range) return editor.scrollIntoView({block: 'center'})
      const caret = range.getBoundingClientRect()
      const box = pre.getBoundingClientRect()
      editor.scrollTop = pre.scrollTop + caret.top - box.top - editor.clientHeight / 2
      editor.scrollLeft = pre.scrollLeft + caret.left - box.left - editor.clientWidth / 3
      scroll()
      window.scrollBy(0, range.getBoundingClientRect().top - innerHeight / 2)
    }
    function show(text, state = '', location) {
      output.hidden = !text
      output.dataset.state = state
      if (!location) {
        output.textContent = text
        return
      }
      const {header, line, start, end} = location
      const jump = element('button', 'folio-location', header[0])
      jump.type = 'button'
      jump.title = t('Go to error on line ' + line, line + '행 오류로 이동')
      jump.setAttribute('aria-label', header[0] + ', ' + jump.title)
      jump.onclick = () => goToError(start, end)
      output.replaceChildren(text.slice(0, header.index), jump, text.slice(header.index + header[0].length))
      output.scrollTop = 0
      // A long example can push the entire diagnostic below the viewport.
      // Don't follow a pending run if the reader has moved on.
      if (block.contains(document.activeElement)) {
        const focus = document.activeElement.getBoundingClientRect()
        if (focus.top < innerHeight && focus.bottom > 0) output.scrollIntoView({block: 'nearest'})
      }
    }
    function execute(view) {
      if (running) return runner.stop()
      busy(true)
      show(check ? t('Checking…', '검사 중…') : t('Compiling…', '컴파일 중…'))
      const request = {source: editor.value, mode, project}
      if (view) request.goals = view
      if (!check && document.documentElement.hasAttribute('data-runtime-errors')) request.runtimeErrors = true
      if (input) request.stdin = input.value
      runner.start(request, result => {
        busy(false)
        if (view && result.error === 2 && /^usage: jihoop /m.test(result.output)) {
          return show(t('This compiler cannot show proof goals. Use Check to verify the proof.',
            '이 컴파일러는 증명 목표를 표시할 수 없습니다. 검사로 증명을 확인하세요.'), 'error')
        }
        if (view && result.error === 0) {
          const empty = view === true ? t('No proof goals found.', '증명 목표가 없습니다.')
            : t('Place the cursor on a tactic or choose All goals.',
              '전술에 커서를 놓거나 모든 목표를 선택하세요.')
          show(result.output.trimEnd() || empty, 'success')
          output.scrollTop = 0
          const active = document.activeElement
          if (active === editor || goals.contains(active)) {
            const rect = active.getBoundingClientRect()
            if (rect.top < innerHeight && rect.bottom > 0) output.scrollIntoView({block: 'nearest'})
          }
          return
        }
        if (result.stopped) return show(t('Stopped.', '중지했습니다.'))
        if (result.timeout) return show(t('Stopped after 10 seconds.', '10초가 지나 중지했습니다.'), 'error')
        if (result.error) {
          const text = result.output || t('Compiler failed.', '컴파일러 오류')
          return show(text, 'error', result.error === 1 && errorLocation(request.source, text))
        }
        if (check) return show(t('✓ Type check passed.', '✓ 타입 검사를 통과했습니다.'), 'success')
        const status = 'exit ' + result.status
        const text = result.output.trimEnd()
        show(result.status && text ? text + '\n' + status : text || status, result.status ? 'error' : 'success')
      })
    }
    function scroll() {
      pre.scrollTop = numbers.scrollTop = editor.scrollTop
      pre.scrollLeft = editor.scrollLeft
    }
    function edited() {
      if (running) runner.stop()
      reset.disabled = editor.value === original && !input?.value
      show('')
    }
    function paint() {
      edited()
      const value = editor.value
      if (example && value !== original) example.open = true
      const name = value === original ? lang : saved ? t('Draft', '임시 저장') : t('Unsaved', '미저장')
      if (title.textContent !== name) {
        title.textContent = name
        title.title = value === original ? '' : saved
          ? t('Code saved in this tab', '이 탭에 코드를 저장했습니다')
          : t('Copy your code before leaving', '이 페이지를 떠나기 전에 코드를 복사하세요')
      }
      const count = value.split('\n').length
      area.style.setProperty('--rows', Math.min(21, Math.max(3, count)))
      numbers.textContent = Array.from({length: count}, (_, i) => i + 1).join('\n')
      const tactics = FolioJihoop.highlight(value + '\n', code)
      if (goals) goals.hidden = !tactics
      scroll()
    }
    function change() {
      saved = draft.save(editor.value)
      paint()
    }
    reset.onclick = () => {
      editor.value = original
      editor.setSelectionRange(0, 0)
      if (input) input.value = ''
      editor.scrollTop = editor.scrollLeft = 0
      change()
      editor.focus({preventScroll: true})
    }
    go.onclick = () => execute()
    editor.onkeydown = e => {
      if (e.isComposing) return
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        execute(e.shiftKey && goals && !goals.hidden && cursor())
      }
    }
    if (input) {
      input.onkeydown = editor.onkeydown
      input.oninput = edited
    }
    editor.onscroll = scroll
    editor.oninput = change
    examples.push(() => {
      if (!saved) return
      const latest = draft.read(editor.value)
      if (latest === editor.value) return
      editor.value = latest
      paint()
    })
    busy(false)
    paint()
  }

  // A cached page can predate a later edit or reset in the same tab.
  addEventListener('pageshow', event => {
    if (event.persisted) for (const restore of examples) restore()
  })

  // Long formulas and output need to be keyboard-scrollable, but short
  // examples should not add redundant tab stops.
  const scrollAreas = new ResizeObserver(records => {
    for (const {target} of records) {
      // MathML line boxes can extend vertically past the ink. Only the
      // horizontal direction is scrollable on a formula.
      const vertical = !target.classList.contains('folio-math') && target.scrollHeight > target.clientHeight
      if (target.scrollWidth > target.clientWidth || vertical) {
        target.tabIndex = 0
      } else {
        target.removeAttribute('tabindex')
      }
    }
  })
  for (const area of document.querySelectorAll('.folio-math, .folio-block>pre, .folio-table')) {
    scrollAreas.observe(area)
  }

  for (const heading of document.querySelectorAll('.folio-decl[data-import]')) {
    const subject = heading.querySelector('a').textContent
    const actions = element('span', 'folio-decl-actions')
    const source = heading.querySelector('.folio-source')
    if (source) actions.append(source)
    actions.append(copyButton(t('Copy import', 'import 복사'), () => heading.dataset.import, subject))
    heading.append(actions)
  }

  const translations = [...document.querySelectorAll('a.folio-locale[data-sections]')]
  if (translations.length) {
    const sections = [...document.querySelectorAll('article :is(h1,h2,h3,h4,h5,h6)[id]')]
    function syncLinks() {
      let hash
      try { hash = decodeURIComponent(location.hash.slice(1)) } catch {}
      const index = sections.findIndex(h => h.id === hash)
      for (const link of translations) {
        link.hash = link.dataset.sections.split(' ')[index] || ''
      }
    }
    addEventListener('hashchange', syncLinks)
    syncLinks()
  }

  function reveal(link, nav) {
    if (!nav.clientHeight) return
    const bounds = nav.getBoundingClientRect()
    const item = link.getBoundingClientRect()
    if (item.bottom > bounds.bottom) nav.scrollTop += item.bottom - bounds.bottom + 48
    if (item.top < bounds.top) nav.scrollTop -= bounds.top - item.top + 48
  }
  const menu = document.querySelector('details.folio-menu')
  if (menu) {
    const mobile = matchMedia('(max-width: 880px)')
    const adapt = () => { menu.open = !mobile.matches }
    const active = menu.querySelector('nav [aria-current=page]')
    mobile.addEventListener('change', adapt)
    adapt()
    if (active) {
      const nav = active.closest('nav')
      new ResizeObserver(() => reveal(active, nav)).observe(nav)
    }
  }

  // On small screens the side rail is hidden. Move its live list into a
  // modal while open so the links, tab order and current location stay in sync.
  function compactOutline(nav) {
    const main = document.querySelector('.folio-layout main')
    if (!main) return
    const rail = nav.parentElement
    const name = nav.getAttribute('aria-label') || t('On this page', '이 페이지에서')
    const toggle = element('button', 'folio-outline-toggle', name)
    const caption = element('span')
    toggle.type = 'button'
    toggle.setAttribute('aria-haspopup', 'dialog')
    toggle.setAttribute('aria-label', name)
    toggle.append(caption)
    main.prepend(toggle)
    const panel = titledDialog('folio-outline', name)
    toggle.onclick = () => {
      panel.append(nav)
      document.body.append(panel)
      panel.showModal()
      const link = current || links[0]
      link.focus({preventScroll: true})
      reveal(link, nav)
    }
    panel.onclose = () => {
      if (panel.open) return
      rail.append(nav)
      panel.remove()
      if (current) reveal(current, nav)
    }
    nav.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      if (panel.open && event.target.closest('a')) panel.close()
    })
    return {toggle, caption, panel}
  }
  const links = [...document.querySelectorAll('.folio-rail nav a[href^="#"]')]
  const headings = links.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1))))
  let current, margin, pinned, width = innerWidth
  const outline = links.length && compactOutline(links[0].closest('nav'))
  function track() {
    if (width !== innerWidth) return
    const bottom = document.documentElement.scrollHeight - scrollY - innerHeight < 2
    let position = bottom && scrollY > 0 ? headings.length - 1
      : headings.findLastIndex(h => h && h.getBoundingClientRect().top <= margin + 2)
    // The last few destinations may all scroll to the same position.
    if (bottom) {
      const target = document.querySelector(':target')
      const index = headings.indexOf(target)
      if (target && index >= 0 && target.getBoundingClientRect().top >= margin - 1) position = index
    }
    const link = links[position]
    const heading = headings[position]
    pinned = heading?.matches(':target') &&
      (bottom || Math.abs(heading.getBoundingClientRect().top - margin) < 2) ? heading : null
    if (current === link) return
    current?.removeAttribute('aria-current')
    link?.setAttribute('aria-current', 'location')
    if (outline) outline.caption.textContent = link?.textContent || ''
    if (link) reveal(link, link.parentElement)
    else links[0].parentElement.scrollTop = 0
    current = link
  }
  if (links.length) {
    function resize() {
      // Keep an explicitly followed link in view as the text reflows on
      // rotation. Leave the reader alone once they scroll away from it.
      const follow = width !== innerWidth && pinned?.matches(':target')
      width = innerWidth
      if (outline?.panel.open && !outline.toggle.offsetWidth) outline.panel.close()
      const heading = headings.find(Boolean)
      margin = heading ? parseFloat(getComputedStyle(heading).scrollMarginTop) : 0
      if (follow) pinned.scrollIntoView({block: 'start'})
      track()
      if (current) reveal(current, current.parentElement)
    }
    addEventListener('scroll', track, {passive: true})
    addEventListener('hashchange', track)
    addEventListener('resize', resize)
    resize()
  }

  const triggers = [...document.querySelectorAll('button.folio-search')]
  if (!triggers.length) return
  const dialog = element('dialog', 'folio-dialog')
  const close = element('button')
  const input = element('input')
  const results = element('div', 'folio-results')
  const message = element('p')
  const choice = element('span', 'folio-choice')
  const feedback = element('div', 'folio-feedback')
  const pages = element('div', 'folio-pages')
  const previous = element('button')
  const next = element('button')
  const row = element('div', 'folio-query')
  message.setAttribute('role', 'status')
  label(previous, 'previous', t('Previous results', '이전 검색 결과'))
  label(next, 'next', t('Next results', '다음 검색 결과'))
  previous.onclick = () => turnPage(-1)
  next.onclick = () => turnPage(1)
  pages.hidden = true
  pages.append(previous, next)
  feedback.append(message, pages)
  label(close, 'close', t('Close', '닫기'))
  close.onclick = () => dialog.close()
  input.type = 'search'
  input.autocomplete = 'off'
  row.append(input, close)
  dialog.append(row, feedback, results)
  document.body.append(dialog)
  const pageSize = 50
  const queryLimit = 2048
  let entries, loading, found, returning, declarations, lastModule
  const forwards = new Map(), foldedForwards = new Map(), bindings = new Map()
  const moduleFiles = new Map()

  // Share the search index, paging and keyboard controls. The filter and
  // checked names belong to this module, never to a Back history entry.
  const moduleNav = document.querySelector('.folio-module[data-file]')
  const picker = moduleNav && importPicker(moduleNav)
  let picking = false, otherQuery = ''
  function importPicker(nav) {
    const file = nav.dataset.file
    const choose = element('button', '', t('Choose imports', '가져올 이름 선택'))
    choose.type = 'button'
    choose.setAttribute('aria-haspopup', 'dialog')
    choose.onclick = () => open(true)
    nav.append(choose)
    const panel = element('div', 'folio-selection')
    const preview = element('pre')
    const actions = element('div', 'folio-decl-actions')
    const clear = element('button')
    const selected = new Set()
    panel.hidden = true
    panel.append(preview, actions)
    row.after(panel)
    scrollAreas.observe(preview)
    let copy
    function update() {
      const count = selected.size
      const text = count ? 'import "' + file + '" { ' + [...selected].join(', ') + ' }' : file
      preview.textContent = text
      clear.textContent = t('Clear', '선택 해제') + ' (' + count + ')'
      copy = copyButton(t('Copy import', 'import 복사'), () => text, file)
      copy.setAttribute('aria-keyshortcuts', 'Control+Enter Meta+Enter')
      clear.disabled = copy.disabled = !count
      actions.replaceChildren(clear, copy)
    }
    clear.onclick = () => {
      selected.clear()
      for (const box of results.querySelectorAll('input')) box.checked = false
      update()
      if (found) select(found.active)
      input.focus()
    }
    update()
    function item(index, binding, source) {
      const option = element('label')
      const box = element('input')
      box.type = 'checkbox'
      box.checked = selected.has(binding)
      box.onchange = () => {
        if (box.checked) selected.add(binding)
        else selected.delete(binding)
        update()
        select(index)
      }
      option.append(box, element('strong', '', binding))
      if (source) option.append(element('small', '', source))
      return option
    }
    function filter(names, query) {
      if (!query) return names
      // Enter should pick Ok ahead of is_ok. Preserve the source spelling
      // even if two identifiers normalize to the same string.
      const typed = input.value.trim()
      const groups = [[], [], [], []]
      for (const item of names) {
        const name = item.binding.normalize().toLowerCase()
        const at = name.indexOf(query)
        if (at < 0) continue
        const rank = item.binding === typed ? 0 : name === query ? 1 : at === 0 ? 2 : 3
        groups[rank].push(item)
      }
      return groups.flat()
    }
    return {file, panel, item, filter, copy: () => copy.click()}
  }

  // Keep the departing page's search with that history entry. Don't add
  // a Back step, put queries in links or open a dialog over a restored draft.
  function remember(url, binding) {
    if (input.value.length > queryLimit) return
    try {
      const host = history.state
      if (host !== null && (Object.getPrototypeOf(host) !== Object.prototype || 'folioSearch' in host)) return
      const folioSearch = {query: input.value, url, binding, empty: host === null}
      history.replaceState({...host, folioSearch}, '')
    } catch {}
  }
  function restore() {
    try {
      if (!history.state?.folioSearch) return
      const {folioSearch, ...host} = history.state
      if (typeof folioSearch.query !== 'string' || folioSearch.query.length > queryLimit ||
          typeof folioSearch.url !== 'string' || typeof folioSearch.empty !== 'boolean') return
      history.replaceState(folioSearch.empty && !Object.keys(host).length ? null : host, '')
      input.value = folioSearch.query
      returning = folioSearch
    } catch {}
  }

  // Keep the active index in the full ranked list. Only the visible page
  // needs snippets and DOM nodes, even for a library with thousands of hits.
  function select(index) {
    const first = index - index % pageSize
    if (found.active < first || found.active >= first + pageSize) showPage(first)
    else results.children[found.active - first].classList.remove('selected')
    found.active = index
    const selected = results.children[index - first]
    selected.classList.add('selected')
    selected.scrollIntoView({block: 'nearest'})
    const {e, binding} = found.matches[index]
    choice.textContent = ' ' + (index + 1) + '. ' + (binding || e.heading) + (e.heading === e.page && !binding ? '' : ' · ' + e.page)
    if (picking) choice.append(selected.firstChild.checked ? t(' · checked', ' · 선택됨') : t(' · unchecked', ' · 선택 안 됨'))
  }
  function turnPage(delta) {
    const first = (Math.floor(found.active / pageSize) + delta) * pageSize
    if (first < 0 || first >= found.matches.length) return
    const button = document.activeElement
    select(first)
    if (pages.contains(button) && button.disabled) input.focus({preventScroll: true})
  }
  let graphemes
  function excerpt(text, query, terms, formulas) {
    if (text.length <= 150) return text
    const body = text.toLowerCase()
    let at = body.indexOf(query)
    for (const term of terms) {
      if (at >= 0) break
      at = body.indexOf(term)
    }
    // Lowercasing can expand a letter (İ -> i plus a combining dot).
    // Translate the match back to an offset in the displayed text.
    if (at > 0 && body.length !== text.length) {
      let original = 0
      for (const ch of text) {
        at -= ch.toLowerCase().length
        if (at < 0) break
        original += ch.length
      }
      at = original
    }
    // A TeX command can match a formula far beyond the initial excerpt.
    // Its offset is already in the displayed text, before case folding.
    if (at < 0 && formulas) {
      at = formulas.find(({tex}) => terms.some(term => tex.includes(term)))?.start ?? -1
    }
    let start = Math.max(0, at - 45)
    let end = Math.min(text.length, start + 150)
    if (globalThis.Intl?.Segmenter) {
      graphemes ??= new Intl.Segmenter()
      const parts = graphemes.segment(text)
      if (start) start = parts.containing(start).index
      if (end < text.length) {
        const last = parts.containing(end - 1)
        end = last.index + last.segment.length
      }
    } else {
      if (/[\uDC00-\uDFFF]/.test(text[start])) start--
      if (/[\uDC00-\uDFFF]/.test(text[end])) end++
    }
    return (start ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '')
  }
  // Compatibility letters (ㄱ) and conjoining jamo (ᄀ) share an initial.
  // Keep single keystrokes and literal code on the ordinary search path.
  function initialKey(term) {
    const key = term.normalize('NFKD')
    return /^[\u1100-\u1112]{2,}$/.test(key) ? key : null
  }
  function initials(title) {
    if (!/[가-힣]/.test(title)) return ''
    return title.replace(/\s+/g, '').replace(/[가-힣]/g, ch => ch.normalize('NFD')[0])
  }
  function matchTerms(e, terms, keys) {
    let score = 1
    for (let i = 0; i < terms.length; i++) {
      const key = keys[i]
      if (key) {
        // A whole heading ranks above a prefix or chapter match and
        // below an exact literal heading. Cache initials on first use.
        const h = e.headingInitials ??= initials(e.heading)
        if (h.includes(key)) {
          score = Math.max(score, h === key ? 5 : h.startsWith(key) ? 4 : 3)
          continue
        }
        const p = e.pageInitials ??= initials(e.page)
        if (p.includes(key)) continue
      }
      if (!e.content.includes(terms[i])) return 0
    }
    return score
  }
  // A public alias need not share its target's spelling. Preserve both
  // graphs so even a chain of renamed imports can distinguish the two.
  function addForwards(graph, module, edges, spell, member = spell) {
    const path = spell(module)
    if (!graph.has(path)) graph.set(path, [])
    const rules = graph.get(path)
    for (const edge of edges) {
      rules.push({module: spell(edge.module), name: member(edge.name), alias: member(edge.alias)})
    }
  }
  // Accept one import copied from a declaration or a code block. Resolve
  // quoted paths through the index, including package and nested mod.jhp.
  function pastedImport(text) {
    if (text.length > queryLimit) return
    const parts = /^(?:pub\s+)?import\s+(?:"(@[^"]+)"|([^\s"{}*]+))\s*(.*)$/.exec(text)
    if (!parts) return
    const [, file, name, selection] = parts
    const path = file ? moduleFiles.get(file.includes('/') ? file : file + '/mod.jhp') : name
    if (!path) return
    if (!selection || selection === '*' || /^as\s+\S+$/.test(selection)) return {path, members: ['']}
    if (!selection.startsWith('{') || !selection.endsWith('}')) return
    const fields = selection.slice(1, -1).split(',')
    if (!fields.at(-1).trim()) fields.pop()
    const members = []
    for (const field of fields) {
      const words = field.trim().split(/\s+/)
      if (!words[0]) return
      if (words.length !== 1 && (words.length !== 3 || words[1] !== 'as')) return
      members.push(words[0])
    }
    if (members.length) return {path, members}
  }
  // Follow a qualified public name back to its definition. A wildcard
  // forwards every member, a selection can rename it, and a namespace
  // alias consumes one component. Keep the earliest selection for each
  // module/member pair even if several public paths reach it.
  function publicTargets(identifier, graph, selection) {
    const targets = new Map()
    const pending = []
    function visit(path, member, order = 0) {
      if (!targets.has(path)) targets.set(path, new Map())
      const members = targets.get(path)
      if (members.has(member) && members.get(member) <= order) return
      members.set(member, order)
      const rules = graph.get(path)
      if (rules && member) pending.push({rules, member, order})
    }
    if (selection) {
      selection.members.forEach((name, index) => visit(selection.path, name, index))
    } else {
      for (let i = identifier.indexOf('.'); i > 0 && i + 1 < identifier.length; i = identifier.indexOf('.', i + 1)) {
        const path = identifier.slice(0, i)
        if (graph.has(path)) visit(path, identifier.slice(i + 1))
      }
    }
    for (const {rules, member, order} of pending) {
      const dot = member.indexOf('.')
      const first = dot === -1 ? member : member.slice(0, dot)
      const rest = member.slice(first.length)
      for (const {module, name, alias} of rules) {
        const exposed = alias || name
        if (exposed && exposed !== first) continue
        const original = !exposed ? member : name ? name + rest : rest.slice(1)
        visit(module, original, order)
      }
    }
    return targets
  }
  // A trailing dot asks for names that can be selected in an import.
  // Build the lookup on first use. Nested declarations like Choice.value
  // are available by importing Choice, not as separate bindings.
  function moduleMembers(requested) {
    if (requested === lastModule?.path) return lastModule.members
    let path = requested
    if (!declarations) {
      declarations = new Map()
      for (const e of entries) {
        if (!e.module) continue
        if (!declarations.has(e.module)) declarations.set(e.module, new Map())
        const name = e.heading === e.page ? '' : e.spelling
        if (!name.includes('.')) declarations.get(e.module).set(name, e)
      }
    }
    if (!declarations.has(path)) {
      // The path itself can be a public namespace alias.
      for (const [module, names] of publicTargets(path, forwards)) {
        if (names.has('')) { path = module; break }
      }
      if (!declarations.has(path)) return
    }
    const visible = new Map()
    function expose(binding, e) {
      if (binding && e && !visible.has(binding)) visible.set(binding, {binding, e, viaImport: e.module !== path})
    }
    // Expand each wildcard once, including diamonds and cycles. Resolve a
    // selected or renamed binding by the same rules as a pasted import.
    const sources = new Set([path])
    for (const source of sources) {
      for (const [name, e] of declarations.get(source) || []) expose(name, e)
      for (const {module, name, alias} of bindings.get(source) || []) {
        if (!name && !alias) { sources.add(module); continue }
        const targets = publicTargets('', bindings, {path: module, members: [name || '']})
        for (const [target, members] of targets) {
          for (const member of members.keys()) expose(alias || name, declarations.get(target)?.get(member))
        }
      }
    }
    const members = [...visible.values()].sort((a, b) => a.binding.localeCompare(b.binding))
    lastModule = {path: requested, members}
    return members
  }
  function search() {
    if (!entries) return
    const typed = (picking ? input.value : input.value.normalize()).trim()
    if (!returning && found?.typed === typed) return select(found.active)
    const query = typed.normalize().toLowerCase()
    const target = returning?.query === input.value ? returning : null
    returning = null
    const terms = query.split(/\s+/)
    const identifier = terms.join('.')
    const spelling = typed.replace(/\s+/g, '.')
    const dotted = identifier.includes('.')
    results.replaceChildren()
    found = null
    pages.hidden = true
    if (picking) {
      const path = moduleFiles.get(picker.file.normalize())
      const names = path && moduleMembers(path)
      if (!names?.length) {
        message.textContent = t('No indexed names in this module.', '이 모듈의 색인에 이름이 없습니다.')
        return
      }
      return showMatches(picker.filter(names, query), typed, null, query, terms)
    }
    if (!query) {
      message.textContent = t('Search by topic, code or theorem name.', '주제, 코드 또는 정리 이름을 입력하세요.')
      return
    }
    const dot = typed.lastIndexOf('.')
    const prefixes = new Map()
    const start = typed.slice(dot + 1)
    if (moduleFiles.size && dot > 0 && terms.length === 1 && typed.length <= queryLimit) {
      const members = moduleMembers(typed.slice(0, dot))
      if (members && !start) return showMatches(members, typed, target, query, terms)
      // A prefix of a public alias may not occur anywhere on the page
      // it points to. Keep all names for the same declaration together.
      const folded = start.toLowerCase()
      for (const [order, item] of (members || []).entries()) {
        const name = item.binding.normalize()
        if (!name.toLowerCase().startsWith(folded)) continue
        if (!prefixes.has(item.e)) prefixes.set(item.e, [])
        prefixes.get(item.e).push({...item, order, score: name.startsWith(start) ? 11 : 10})
      }
    }
    const keys = terms.map(initialKey)
    const selection = pastedImport(typed)
    const exact = publicTargets(spelling, forwards, selection)
    const targets = publicTargets(identifier, foldedForwards)
    const matches = []
    for (const e of entries) {
      // Forwarding a module's members does not forward every file below it.
      const member = e.heading === e.page ? '' : e.heading
      const order = exact.get(e.module)?.get(member)
      const named = order !== undefined
      if (selection && named) {
        // Show the bindings in source order, then ordinary textual matches.
        matches.push({e, score: 16, order, viaImport: selection.path !== e.module})
        continue
      }
      const viaImport = e.symbol !== spelling && (named || (e.qualified !== identifier &&
        targets.get(e.foldedModule)?.has(member.toLowerCase())))
      if (!viaImport && e.qualified !== identifier && prefixes.has(e)) {
        for (const item of prefixes.get(e)) matches.push(item)
        continue
      }
      const termScore = viaImport ? 1 : matchTerms(e, terms, keys)
      if (!termScore) continue
      const h = e.heading.toLowerCase()
      // Rank exact qualified names and public aliases above folded matches.
      // For example std.arena.arena and std.arena.Arena are distinct.
      const score = e.symbol === spelling ? 15 : named ? 14
        : e.qualified === identifier ? 13 : viaImport ? 12
        : e.heading === typed ? 9 : h === query ? 8
        : dotted && e.symbol?.endsWith('.' + spelling) ? 7
        : dotted && e.qualified?.endsWith('.' + identifier) ? 6
        : h.startsWith(query) ? 5 : h.includes(query) ? 4
        : e.page.toLowerCase().includes(query) ? 3 : e.content.includes(query) ? 2 : 1
      // Keep the declaration heading on exact lookup, including constructors.
      const alias = viaImport && e.heading !== start && prefixes.get(e)?.some(item => item.binding.normalize() === start)
        ? start : undefined
      matches.push({e, score: Math.max(score, termScore), viaImport, alias})
    }
    matches.sort((a, b) => b.score - a.score || (a.order ?? 0) - (b.order ?? 0))
    showMatches(matches, typed, target, query, terms)
  }
  function showMatches(matches, typed, target, query, terms) {
    if (!matches.length) {
      message.textContent = t('No matches. Try a different phrase.', '검색 결과가 없습니다. 다른 표현을 입력해 보세요.')
      return
    }
    found = {matches, typed, query, terms, active: -1}
    // Updated manuals can move a result between pages or remove it.
    const index = target ? matches.findIndex(({e, binding}) => e.url === target.url && binding === target.binding) : 0
    select(Math.max(0, index))
  }
  function showPage(first) {
    const {matches, query, terms} = found
    const total = matches.length
    const last = Math.min(first + pageSize, total)
    pages.hidden = total <= pageSize
    previous.disabled = first === 0
    next.disabled = last === total
    const range = last === first + 1 ? last : (first + 1) + '–' + last
    message.textContent = pages.hidden ? t(total === 1 ? '1 result' : total + ' results', total + '개 항목')
      : t(range + ' of ' + total + ' results', total + '개 중 ' + range + '번째')
    message.append(choice)
    results.replaceChildren()
    for (const {e, viaImport, binding, alias} of matches.slice(first, last)) {
      const index = first + results.children.length
      const source = viaImport ? t('Re-exported from ', '원본 모듈 ') + e.page : e.page
      const other = alias || (binding && binding !== e.spelling && e.heading !== e.page ? e.spelling : '')
      const origin = other ? source + ' · ' + other : source
      if (picking) {
        results.append(picker.item(index, binding, viaImport && origin))
        continue
      }
      const a = element('a')
      a.href = book + e.url
      a.onclick = event => {
        select(index)
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        remember(e.url, binding)
        dialog.close()
      }
      if (e.heading !== e.page || binding) a.append(element('small', '', origin))
      a.append(element('strong', '', binding || e.heading))
      a.append(element('span', '', excerpt(e.clean, query, terms, e.formulas)))
      results.append(a)
    }
    results.scrollTop = 0
  }
  async function open(choose = false) {
    if (picking !== choose) {
      picking = choose
      dialog.classList.toggle('folio-picker', picking)
      picker.panel.hidden = !picking
      const previous = input.value
      input.value = otherQuery
      otherQuery = previous
      found = null
      returning = null
    }
    if (!picking) restore()
    input.placeholder = picking ? t('Filter names', '이름 검색') : t('Search the manual', '문서 전체 검색')
    input.setAttribute('aria-label', input.placeholder)
    dialog.setAttribute('aria-label', picking ? t('Choose imports', '가져올 이름 선택') + ' · ' + picker.file : input.placeholder)
    if (!dialog.open) dialog.showModal()
    input.focus()
    input.select()
    if (!entries && !loading) {
      loading = true
      message.textContent = t('Loading…', '불러오는 중…')
      try {
        const response = await fetch(book + 'search.json')
        if (!response.ok) throw Error()
        const encoder = new TextEncoder()
        const decoder = new TextDecoder('utf-8', {ignoreBOM: true})
        const compact = value => value.normalize().replace(/\s+/g, ' ')
        const normalize = name => name?.normalize()
        const fold = name => normalize(name)?.toLowerCase()
        forwards.clear()
        foldedForwards.clear()
        bindings.clear()
        moduleFiles.clear()
        entries = (await response.json()).map(({page, heading, url, text, markup, math, headingSource, module, reexports}) => {
          const path = normalize(module)
          if (path && page === heading) moduleFiles.set(page.normalize(), path)
          if (path && reexports) {
            // Filter canonically, but keep exact identifiers for Jihoop imports.
            addForwards(bindings, path, reexports, normalize, name => name)
            addForwards(forwards, path, reexports, normalize)
            addForwards(foldedForwards, path, reexports, fold)
          }
          // Only the Markdown parser knows whether a star is emphasis,
          // multiplication or part of a pointer type. Keep, then skip UTF-8 bytes.
          if (markup?.length) {
            const bytes = encoder.encode(text)
            let from = 0, to = 0
            for (let i = 0; i < markup.length; i += 2) {
              bytes.copyWithin(to, from, from + markup[i])
              to += markup[i]
              from += markup[i] + markup[i + 1]
            }
            bytes.copyWithin(to, from)
            text = decoder.decode(bytes.subarray(0, to + bytes.length - from))
          }
          const source = compact(text).trim()
          let clean = source, formulas
          if (math?.length) {
            // Replace only the byte ranges identified by the parser. The
            // same command in a code sample should keep its spelling.
            const bytes = encoder.encode(text)
            let from = 0
            clean = ''
            formulas = []
            const append = value => {
              const part = compact(value)
              clean += !clean || clean.endsWith(' ') ? part.trimStart() : part
            }
            for (let i = 0; i < math.length; i += 3) {
              const at = from + math[i]
              append(decoder.decode(bytes.subarray(from, at)))
              from = at + math[i + 1]
              const tex = compact(decoder.decode(bytes.subarray(at, from))).toLowerCase()
              formulas.push({tex, start: clean.length})
              append(math[i + 2])
            }
            append(decoder.decode(bytes.subarray(from)))
            clean = clean.trimEnd()
          }
          const fields = [page, heading, clean]
          const symbol = path && (heading === page ? path : path + '.' + heading.normalize())
          const qualified = symbol?.toLowerCase()
          if (qualified) fields.push(qualified)
          if (formulas) fields.push(source)
          if (headingSource) fields.push(headingSource)
          return {
            page: page.normalize(), heading: heading.normalize(), spelling: heading, url, clean, formulas,
            symbol, qualified, module: path, foldedModule: path?.toLowerCase(),
            content: fields.join(' ').normalize().toLowerCase()
          }
        })
      } catch {
        message.textContent = t('Search unavailable. Reopen to retry.', '색인을 불러오지 못했습니다. 다시 열어 보세요.')
      } finally {
        loading = false
      }
    }
    search()
  }
  input.oninput = search
  input.onkeydown = e => {
    if (!dialog.open || e.isComposing) return
    if (e.key === 'Escape') {
      e.preventDefault()
      dialog.close()
      return
    }
    if (picking && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      picker.copy()
      return
    }
    if (!found) return
    const n = found.matches.length
    if (e.key === 'Enter') {
      e.preventDefault()
      const link = results.children[found.active % pageSize]
      if (picking) link.querySelector('input').click()
      else if (e.ctrlKey || e.metaKey) window.open(link.href, '_blank', 'noopener')
      else link.click()
      return
    }
    if ((e.key === 'PageDown' || e.key === 'PageUp') && !pages.hidden && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault()
      turnPage(e.key === 'PageDown' ? 1 : -1)
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    select((found.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n)
  }
  dialog.onclick = closeOnBackdrop
  for (const button of triggers) {
    button.hidden = false
    button.onclick = () => open()
  }
  document.addEventListener('keydown', e => {
    // After Escape a browser may send the next key to the closed dialog
    // until it repaints. A quick slash should still reopen this search.
    if (dialog.open) return
    if (!dialog.contains(e.target) && e.target.closest('dialog,textarea,input,[contenteditable]')) return
    if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault()
      open()
    }
  })
})()

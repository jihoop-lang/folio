(() => {
  const menu = document.querySelector('.toggle')
  const header = menu.closest('header')
  menu.hidden = false
  const close = () => menu.setAttribute('aria-expanded', 'false')
  menu.onclick = () => {
    const opening = menu.getAttribute('aria-expanded') !== 'true'
    menu.setAttribute('aria-expanded', opening)
    if (opening) header.querySelector('nav a').focus()
  }
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) close()
  })
  header.addEventListener('focusout', e => {
    if (!header.contains(e.relatedTarget)) close()
  })
  header.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      close()
      menu.focus()
    }
  })
  matchMedia('(max-width: 880px)').addEventListener('change', close)
  document.querySelector('.folio-locale')?.addEventListener('click', e => {
    try { localStorage.setItem('jihoop-lang', e.currentTarget.hreflang) } catch {}
  })

  const examples = document.querySelector('.home article > section:nth-child(3)')
  if (!examples) return
  const panels = [...examples.querySelectorAll(':scope > section')]
  if (!panels.length) return
  examples.classList.add('showcase')
  const list = document.createElement('div')
  list.setAttribute('role', 'tablist')
  list.setAttribute('aria-orientation', 'vertical')
  list.setAttribute('aria-labelledby', examples.querySelector('h2').id)
  panels[0].before(list)
  // Headings such as “Example 0” already own their fragment identifiers.
  function availableId(id) {
    while (document.getElementById(id)) id += '-'
    return id
  }
  const tabs = panels.map((panel, i) => {
    const heading = panel.querySelector('h3')
    const anchor = heading.querySelector('.folio-anchor')
    const tab = document.createElement('button')
    tab.textContent = anchor.dataset.tabLabel ?? heading.textContent.slice(0, -1)
    tab.id = availableId('choice-' + i)
    tab.setAttribute('role', 'tab')
    panel.setAttribute('role', 'tabpanel')
    panel.id = availableId('example-' + i)
    panel.tabIndex = 0
    panel.setAttribute('aria-labelledby', tab.id)
    tab.setAttribute('aria-controls', panel.id)
    anchor.tabIndex = -1
    list.append(tab)
    tab.onclick = () => activate(i)
    tab.onkeydown = e => {
      const n = tabs.length
      const next = {ArrowDown:(i+1)%n, ArrowUp:(i+n-1)%n, Home:0, End:n-1}[e.key]
      if (next == null) return
      e.preventDefault()
      activate(next)
      tabs[next].focus()
    }
    return tab
  })
  function select(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', i === index)
      tab.tabIndex = i === index ? 0 : -1
      panels[i].hidden = i !== index
    })
  }
  function activate(index) {
    select(index)
    const id = panels[index].querySelector('h3').id
    history.replaceState(history.state, '', '#' + encodeURIComponent(id))
    // replaceState preserves scroll position and does not emit hashchange.
    window.dispatchEvent(new Event('hashchange'))
  }
  // Search results and translated links can point into a hidden example.
  function followFragment() {
    let id
    try { id = decodeURIComponent(location.hash.slice(1)) } catch { return }
    const target = document.getElementById(id)
    const index = panels.findIndex(p => p.contains(target))
    if (index < 0 || !panels[index].hidden) return
    select(index)
    // A tab replaces its h3 visually. Deeper headings are still visible.
    const destination = target.matches('h3') ? panels[index] : target
    destination.scrollIntoView({block:'start'})
  }
  select(0)
  followFragment()
  addEventListener('hashchange', followFragment)
})()

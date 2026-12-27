/* OpenUI Kit Docs — zero inline scripts, zero inline styles, strict CSP compatible */
(() => {
  const PM_PREFIX = { npm: 'npx', pnpm: 'pnpm dlx', yarn: 'yarn dlx', bun: 'bunx' }
  const MCP_CMDS = {
    npm: { command: 'npx', args: ['-y', '--package=@23f2004548/openui-kit', 'openui-mcp'] },
    pnpm: { command: 'pnpm', args: ['dlx', '--package=@23f2004548/openui-kit', 'openui-mcp'] },
    yarn: { command: 'yarn', args: ['dlx', '-p', '@23f2004548/openui-kit', 'openui-mcp'] },
    bun: { command: 'bunx', args: ['-p', '@23f2004548/openui-kit', 'openui-mcp'] },
  }
  const PKG = '@23f2004548/openui-kit'
  const PM_STORAGE_KEY = 'openui-pm'
  const SAFE_PATH_RE = /^components\/[a-zA-Z0-9/_-]+\.html$/
  const CATALOG = Array.isArray(window.OPENUI_CATALOG?.components) ? window.OPENUI_CATALOG.components : []
  const assetBase = (location.protocol === 'file:' || location.pathname.includes('/web/')) ? '../' : './'

  let activePm = 'npm'
  let activePageId = 'intro'
  let lastSearchFocus = null
  let searchActiveIdx = 0
  let currentSearchActions = []

  try {
    const saved = localStorage.getItem(PM_STORAGE_KEY)
    if (saved && PM_PREFIX[saved]) activePm = saved
  } catch {}

  const pages = Array.from(document.querySelectorAll('.doc-page'))
  const sbLinks = Array.from(document.querySelectorAll('.sb-link[data-doc]'))
  const pmPills = Array.from(document.querySelectorAll('.pm[data-pm]'))
  const codeTabs = Array.from(document.querySelectorAll('.code-tab[data-pm]'))
  const tocList = document.getElementById('toc-list')
  const bcGroup = document.getElementById('bc-group')
  const bcTitle = document.getElementById('bc-title')
  const prevBtn = document.getElementById('pager-prev')
  const nextBtn = document.getElementById('pager-next')
  const prevTitle = document.getElementById('pager-prev-title')
  const nextTitle = document.getElementById('pager-next-title')
  const sidebar = document.getElementById('sidebar')
  const sbBackdrop = document.getElementById('sb-backdrop')
  const menuBtn = document.getElementById('menu-btn')
  const searchModal = document.getElementById('search-modal')
  const searchInput = document.getElementById('search-input')
  const searchResults = document.getElementById('search-results')
  const searchTrigger = document.getElementById('search-trigger')
  const searchKbd = document.getElementById('search-kbd')
  const mcpPublishedCode = document.getElementById('mcp-published-code')

  // Platform-aware shortcut hint (⌘K on Apple, Ctrl K elsewhere)
  if (searchKbd && /Mac|iPhone|iPad|iPod/i.test(navigator.userAgentData?.platform || navigator.platform || '')) {
    searchKbd.textContent = '⌘K'
  }

  const pageMeta = pages.map((el) => ({
    id: el.dataset.doc,
    group: el.dataset.group || 'Docs',
    title: el.dataset.title || el.dataset.doc,
    text: (el.textContent || '').toLowerCase(),
  }))

  // 1. Global package manager sync + localStorage persistence
  function applyPm(pm) {
    if (!PM_PREFIX[pm]) return
    activePm = pm
    try { localStorage.setItem(PM_STORAGE_KEY, pm) } catch {}
    pmPills.forEach((b) => b.classList.toggle('is-act', b.dataset.pm === pm))
    codeTabs.forEach((b) => b.classList.toggle('is-act', b.dataset.pm === pm))
    document.querySelectorAll('[data-pm-cmd]').forEach((el) => {
      el.textContent = el.dataset.pmCmd
        .replaceAll('{RUN}', PM_PREFIX[pm])
        .replaceAll('{PKG}', PKG)
        .replaceAll('{PM}', pm)
    })
    if (mcpPublishedCode) {
      const mc = MCP_CMDS[pm]
      mcpPublishedCode.textContent = JSON.stringify({
        servers: {
          'openui-kit': {
            type: 'stdio',
            command: mc.command,
            args: mc.args,
          },
        },
      }, null, 2)
    }
  }
  pmPills.forEach((b) => b.addEventListener('click', () => applyPm(b.dataset.pm)))
  codeTabs.forEach((b) => b.addEventListener('click', () => applyPm(b.dataset.pm)))

  // 2. Format tabs inside docs (Vue SFC / Offline HTML / Online CDN)
  document.querySelectorAll('.fmt-tabs').forEach((group) => {
    const scope = group.closest('.fmt-scope')
    if (!scope) return
    const tabs = Array.from(group.querySelectorAll('.fmt-tab'))
    const panels = Array.from(scope.querySelectorAll('.fmt-panel'))
    tabs.forEach((t) => {
      t.addEventListener('click', () => {
        const key = t.dataset.fmt
        tabs.forEach((x) => x.classList.toggle('is-act', x.dataset.fmt === key))
        panels.forEach((p) => p.classList.toggle('is-act', p.dataset.fmt === key))
      })
    })
  })

  // 3. Copy helper + copy buttons
  async function writeClipboard(text) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.className = 'sr-copy'
        document.body.appendChild(ta)
        ta.select()
        const ok = document.execCommand('copy')
        ta.remove()
        return ok
      } catch {
        return false
      }
    }
  }

  document.querySelectorAll('.copy-btn').forEach((btn) => {
    const orig = btn.textContent
    btn.addEventListener('click', async () => {
      const wrap = btn.closest('.code-wrap')
      const code = wrap ? wrap.querySelector('code') : null
      if (!code) return
      const ok = await writeClipboard(code.textContent)
      btn.textContent = ok ? 'Copied!' : 'Failed'
      setTimeout(() => { btn.textContent = orig }, 1400)
    })
  })

  // 4. Add shareable '#' copy-anchor buttons to all h2/h3 headings
  document.querySelectorAll('.doc-page h2[id], .doc-page h3[id]').forEach((h) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'h-anchor'
    btn.textContent = '#'
    btn.title = 'Copy link to section'
    btn.setAttribute('aria-label', 'Copy link to ' + h.textContent)
    btn.addEventListener('click', async (e) => {
      e.stopPropagation()
      const pageEl = h.closest('.doc-page')
      const pageId = pageEl ? pageEl.dataset.doc : activePageId
      const url = location.href.split('#')[0] + '#' + pageId + ':' + h.id
      history.pushState(null, '', '#' + pageId + ':' + h.id)
      const ok = await writeClipboard(url)
      btn.textContent = ok ? '✓' : '#'
      setTimeout(() => { btn.textContent = '#' }, 1200)
    })
    h.appendChild(btn)
  })

  // 5. Right-hand "On this page" TOC + scroll-spy
  function buildToc(pageEl) {
    tocList.innerHTML = ''
    const headings = Array.from(pageEl.querySelectorAll('h2[id], h3[id]'))
    headings.forEach((h, i) => {
      const a = document.createElement('a')
      a.href = '#' + activePageId + ':' + h.id
      a.className = 'toc-link' + (i === 0 ? ' is-act' : '')
      // Strip trailing anchor button text
      a.textContent = h.firstChild ? h.firstChild.textContent.trim() : h.textContent.replace(/[#✓]$/, '').trim()
      a.addEventListener('click', (e) => {
        e.preventDefault()
        h.scrollIntoView({ behavior: 'smooth', block: 'start' })
        history.pushState(null, '', '#' + activePageId + ':' + h.id)
      })
      tocList.appendChild(a)
    })
  }

  let spyTick = false
  window.addEventListener('scroll', () => {
    if (spyTick) return
    spyTick = true
    requestAnimationFrame(() => {
      spyTick = false
      const activeEl = document.querySelector('.doc-page.is-act')
      if (!activeEl) return
      const headings = Array.from(activeEl.querySelectorAll('h2[id], h3[id]'))
      const links = Array.from(tocList.querySelectorAll('.toc-link'))
      let idx = 0
      for (let i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top <= 120) idx = i
      }
      links.forEach((l, i) => l.classList.toggle('is-act', i === idx))
    })
  }, { passive: true })

  // 6. Navigate between docs pages with Back/Forward history + dynamic <title>
  const closeDocs = document.getElementById('close-docs')
  closeDocs.onclick = () => {setSidebarOpen(false); menuBtn.focus()}
  matchMedia('(max-width:860px)').addEventListener('change',()=>setSidebarOpen(false))
  function setSidebarOpen(open) {
    sidebar.classList.toggle('is-open', open)
    if(open) closeDocs.focus()
    sbBackdrop.classList.toggle('is-open', open)
    menuBtn.setAttribute('aria-expanded', String(open))
  }

  function showPage(id, pushHistory = true, anchorId = '') {
    const idx = pageMeta.findIndex((p) => p.id === id)
    if (idx === -1) return
    activePageId = id
    const meta = pageMeta[idx]

    pages.forEach((p) => p.classList.toggle('is-act', p.dataset.doc === id))
    sbLinks.forEach((l) => l.classList.toggle('is-act', l.dataset.doc === id))
    bcGroup.textContent = meta.group
    bcTitle.textContent = meta.title
    document.title = `${meta.title} — OpenUI Kit Docs`

    if (idx > 0) {
      prevBtn.classList.remove('is-empty')
      prevBtn.dataset.go = pageMeta[idx - 1].id
      prevTitle.textContent = pageMeta[idx - 1].title
    } else {
      prevBtn.classList.add('is-empty')
    }

    if (idx < pageMeta.length - 1) {
      nextBtn.classList.remove('is-empty')
      nextBtn.dataset.go = pageMeta[idx + 1].id
      nextTitle.textContent = pageMeta[idx + 1].title
    } else {
      nextBtn.classList.add('is-empty')
    }

    buildToc(pages[idx])
    setSidebarOpen(false)

    const targetHash = '#' + id + (anchorId ? ':' + anchorId : '')
    if (pushHistory && location.hash !== targetHash) {
      history.pushState(null, '', targetHash)
    }
    if (anchorId) {
      const target = document.getElementById(anchorId)
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }

  sbLinks.forEach((l) => l.addEventListener('click', () => showPage(l.dataset.doc)))
  document.querySelectorAll('[data-jump]').forEach((el) => {
    el.addEventListener('click', () => showPage(el.dataset.jump))
  })
  prevBtn.addEventListener('click', () => prevBtn.dataset.go && showPage(prevBtn.dataset.go))
  nextBtn.addEventListener('click', () => nextBtn.dataset.go && showPage(nextBtn.dataset.go))

  menuBtn.addEventListener('click', () => setSidebarOpen(!sidebar.classList.contains('is-open')))
  sbBackdrop.addEventListener('click', () => setSidebarOpen(false))

  window.addEventListener('hashchange', () => {
    const hash = location.hash.replace(/^#/, '')
    const [p, a] = hash.split(':')
    if (!p) showPage('intro', false)
    else if (p && pageMeta.some((m) => m.id === p)) showPage(p, false, a || '')
  })

  // 7. Quick Search Modal (Docs + all 2,212 Components, Arrow keys + Enter + focus return)
  function openSearch() {
    lastSearchFocus = document.activeElement
    searchModal.classList.add('is-open')
    searchInput.value = ''
    renderSearch('')
    setTimeout(() => searchInput.focus(), 10)
  }
  function closeSearch() {
    searchModal.classList.remove('is-open')
    if (lastSearchFocus && typeof lastSearchFocus.focus === 'function') lastSearchFocus.focus()
    lastSearchFocus = null
  }
  function updateActiveItem() {
    const items = Array.from(searchResults.querySelectorAll('.s-item'))
    items.forEach((el, i) => {
      el.classList.toggle('is-act', i === searchActiveIdx)
      if (i === searchActiveIdx) el.scrollIntoView({ block: 'nearest' })
    })
  }
  function renderSearch(qRaw) {
    const q = qRaw.trim().toLowerCase()
    const docHits = pageMeta.filter((p) => !q || p.title.toLowerCase().includes(q) || p.group.toLowerCase().includes(q) || p.text.includes(q))
    const compHits = q.length >= 2
      ? CATALOG.filter((c) => c.slug.includes(q) || c.title.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)).slice(0, 8)
      : []

    searchResults.innerHTML = ''
    currentSearchActions = []
    searchActiveIdx = 0

    if (!docHits.length && !compHits.length) {
      const d = document.createElement('div')
      d.className = 's-empty'
      d.textContent = 'No docs or components match "' + qRaw + '".'
      searchResults.appendChild(d)
      return
    }

    if (docHits.length) {
      const g = document.createElement('div')
      g.className = 's-group'
      g.textContent = 'Documentation'
      searchResults.appendChild(g)
      docHits.forEach((h) => {
        const action = () => { closeSearch(); showPage(h.id) }
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 's-item' + (currentSearchActions.length === 0 ? ' is-act' : '')
        const title = document.createElement('b')
        title.textContent = h.title
        const sub = document.createElement('span')
        sub.textContent = h.group
        b.append(title, sub)
        b.addEventListener('click', action)
        currentSearchActions.push(action)
        searchResults.appendChild(b)
      })
    }

    if (compHits.length) {
      const g = document.createElement('div')
      g.className = 's-group'
      g.textContent = 'Components (opens standalone offline HTML)'
      searchResults.appendChild(g)
      compHits.forEach((c) => {
        if (!SAFE_PATH_RE.test(c.offlinePath)) return
        const action = () => {
          closeSearch()
          window.open(assetBase + c.offlinePath, '_blank', 'noopener,noreferrer')
        }
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 's-item' + (currentSearchActions.length === 0 ? ' is-act' : '')
        const title = document.createElement('b')
        title.textContent = c.title
        const sub = document.createElement('span')
        sub.textContent = `${c.category} · ${c.source}`
        b.append(title, sub)
        b.addEventListener('click', action)
        currentSearchActions.push(action)
        searchResults.appendChild(b)
      })
    }
  }

  searchTrigger.addEventListener('click', openSearch)
  searchInput.addEventListener('input', () => renderSearch(searchInput.value))
  searchInput.addEventListener('keydown', (e) => {
    if (!currentSearchActions.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      searchActiveIdx = (searchActiveIdx + 1) % currentSearchActions.length
      updateActiveItem()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      searchActiveIdx = (searchActiveIdx - 1 + currentSearchActions.length) % currentSearchActions.length
      updateActiveItem()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const fn = currentSearchActions[searchActiveIdx]
      if (fn) fn()
    }
  })
  searchModal.addEventListener('click', (e) => { if (e.target === searchModal) closeSearch() })
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (searchModal.classList.contains('is-open')) closeSearch()
      else openSearch()
    } else if (e.key === 'Escape') {
      if (searchModal.classList.contains('is-open')) closeSearch()
      else setSidebarOpen(false)
    } else if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault()
      openSearch()
    }
  })

  // 8. Live preview iframe URL (works on GitHub Pages, /web/, and file://)
  const previewFrame = document.getElementById('docs-preview-frame')
  const previewLink = document.getElementById('docs-preview-link')
  const previewUrl = assetBase + 'components/handcrafted/ai-fluid-blob-offline.html'
  if (previewFrame) previewFrame.src = previewUrl + '?embed=1'
  if (previewLink) previewLink.href = previewUrl

  // 9. Boot from localStorage PM + URL hash
  applyPm(activePm)
  const hash = location.hash.replace(/^#/, '')
  const [initPage, initAnchor] = hash.split(':')
  if (initPage && pageMeta.some((p) => p.id === initPage)) {
    showPage(initPage, false, initAnchor || '')
  } else {
    showPage('intro', false)
  }
})()


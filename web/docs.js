/* OpenUI Kit Docs — zero inline scripts, zero inline styles, strict CSP compatible */
(() => {
  const PM_PREFIX = {
    npm: 'npx',
    pnpm: 'pnpm dlx',
    yarn: 'yarn dlx',
    bun: 'bunx',
  }
  const PKG = '@23f2004548/openui-kit'
  let activePm = 'npm'
  let activePageId = 'intro'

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

  const pageMeta = pages.map((el) => ({
    id: el.dataset.doc,
    group: el.dataset.group || 'Docs',
    title: el.dataset.title || el.dataset.doc,
    text: (el.textContent || '').toLowerCase(),
  }))

  // 1. Package manager global sync (npm | pnpm | yarn | bun)
  function applyPm(pm) {
    if (!PM_PREFIX[pm]) return
    activePm = pm
    pmPills.forEach((b) => b.classList.toggle('is-act', b.dataset.pm === pm))
    codeTabs.forEach((b) => b.classList.toggle('is-act', b.dataset.pm === pm))
    document.querySelectorAll('[data-pm-cmd]').forEach((el) => {
      const template = el.dataset.pmCmd
      const prefix = PM_PREFIX[pm]
      el.textContent = template
        .replaceAll('{RUN}', prefix)
        .replaceAll('{PKG}', PKG)
        .replaceAll('{PM}', pm)
    })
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

  // 3. Copy buttons (Clipboard API + textarea fallback)
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    const orig = btn.textContent
    btn.addEventListener('click', async () => {
      const wrap = btn.closest('.code-wrap')
      const code = wrap ? wrap.querySelector('code') : null
      if (!code) return
      const text = code.textContent
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        try {
          const ta = document.createElement('textarea')
          ta.value = text
          ta.className = 'sr-copy'
          document.body.appendChild(ta)
          ta.select()
          document.execCommand('copy')
          ta.remove()
        } catch {
          btn.textContent = 'Failed'
          setTimeout(() => { btn.textContent = orig }, 1400)
          return
        }
      }
      btn.textContent = 'Copied!'
      setTimeout(() => { btn.textContent = orig }, 1400)
    })
  })

  // 4. Right-hand "On this page" TOC + scroll-spy
  function buildToc(pageEl) {
    tocList.innerHTML = ''
    const headings = Array.from(pageEl.querySelectorAll('h2[id], h3[id]'))
    if (!headings.length) return
    headings.forEach((h, i) => {
      const a = document.createElement('a')
      a.href = '#' + h.id
      a.className = 'toc-link' + (i === 0 ? ' is-act' : '')
      a.textContent = h.textContent
      a.addEventListener('click', (e) => {
        e.preventDefault()
        h.scrollIntoView({ behavior: 'smooth', block: 'start' })
        history.replaceState(null, '', '#' + activePageId + ':' + h.id)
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

  // 5. Navigate between docs pages
  function closeSidebar() {
    sidebar.classList.remove('is-open')
    sbBackdrop.classList.remove('is-open')
  }

  function showPage(id, pushHash = true, anchorId = '') {
    const idx = pageMeta.findIndex((p) => p.id === id)
    if (idx === -1) return
    activePageId = id
    const meta = pageMeta[idx]

    pages.forEach((p) => p.classList.toggle('is-act', p.dataset.doc === id))
    sbLinks.forEach((l) => l.classList.toggle('is-act', l.dataset.doc === id))
    bcGroup.textContent = meta.group
    bcTitle.textContent = meta.title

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

    const activeEl = pages[idx]
    buildToc(activeEl)
    closeSidebar()

    if (pushHash) {
      history.replaceState(null, '', '#' + id + (anchorId ? ':' + anchorId : ''))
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

  menuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('is-open')
    sbBackdrop.classList.toggle('is-open')
  })
  sbBackdrop.addEventListener('click', closeSidebar)

  // 6. Quick Search Modal (Ctrl+K / Cmd+K / '/')
  function openSearch() {
    searchModal.classList.add('is-open')
    searchInput.value = ''
    renderSearch('')
    setTimeout(() => searchInput.focus(), 10)
  }
  function closeSearch() {
    searchModal.classList.remove('is-open')
  }
  function renderSearch(qRaw) {
    const q = qRaw.trim().toLowerCase()
    const hits = pageMeta.filter((p) => !q || p.title.toLowerCase().includes(q) || p.group.toLowerCase().includes(q) || p.text.includes(q))
    searchResults.innerHTML = ''
    if (!hits.length) {
      const d = document.createElement('div')
      d.className = 's-empty'
      d.textContent = 'No docs sections match "' + qRaw + '".'
      searchResults.appendChild(d)
      return
    }
    hits.forEach((h) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 's-item'
      const title = document.createElement('b')
      title.textContent = h.title
      const sub = document.createElement('span')
      sub.textContent = h.group
      b.append(title, sub)
      b.addEventListener('click', () => {
        closeSearch()
        showPage(h.id)
      })
      searchResults.appendChild(b)
    })
  }

  searchTrigger.addEventListener('click', openSearch)
  searchInput.addEventListener('input', () => renderSearch(searchInput.value))
  searchModal.addEventListener('click', (e) => { if (e.target === searchModal) closeSearch() })
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (searchModal.classList.contains('is-open')) closeSearch()
      else openSearch()
    } else if (e.key === 'Escape') {
      closeSearch()
      closeSidebar()
    } else if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault()
      openSearch()
    }
  })

  // 7. Respect local/file:// asset paths for live preview iframe
  const assetBase = (location.protocol === 'file:' || location.pathname.includes('/web/')) ? '../' : './'
  const previewFrame = document.getElementById('docs-preview-frame')
  const previewLink = document.getElementById('docs-preview-link')
  const previewUrl = assetBase + 'components/handcrafted/ai-fluid-blob-offline.html'
  if (previewFrame) previewFrame.src = previewUrl
  if (previewLink) previewLink.href = previewUrl

  // 8. Boot from URL hash if present (#page or #page:heading)
  applyPm('npm')
  const hash = location.hash.replace(/^#/, '')
  const [initPage, initAnchor] = hash.split(':')
  if (initPage && pageMeta.some((p) => p.id === initPage)) {
    showPage(initPage, false, initAnchor || '')
  } else {
    showPage('intro', false)
  }
})()

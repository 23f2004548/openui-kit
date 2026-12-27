/* OpenUI Kit — Explore Page (OriginKit-style sidebar + interactive hover cards + full-screen view) */
(() => {
  const DATA = window.OPENUI_CATALOG || { components: [] }
  const ALL = Array.isArray(DATA.components) ? DATA.components : []
  const SAFE_PATH_RE = /^components\/[a-zA-Z0-9/_-]+\.html$/
  const ASSET_BASE = (location.protocol === 'file:' || location.pathname.includes('/web/')) ? '../' : './'
  const PM_PREFIX = { npm: 'npx', pnpm: 'pnpm dlx', yarn: 'yarn dlx', bun: 'bunx' }

  const FUNCTIONAL_CATS = new Set([
    'Analytics & KPI',
    'Forms & Auth',
    'Buttons',
    'Buttons & UI',
    'Buttons & Actions',
    'Buttons & Toggles',
    'Button',
    'Navigation',
    'Tabs & Selectors',
    'Sliders & Progress',
    'Inputs & Forms',
    'Blocks & Layout',
    'SaaS Blocks',
    'Cards & Borders',
    'Cards & Badges',
    'Widgets & Media',
    'AI Charts',
  ])

  let pm = 'npm'
  let mode = 'all' // 'creative' | 'functional'
  let quickFilter = 'all' // 'all' | 'handcrafted' | 'shaders' | 'originkit'
  let activeCat = 'all'
  let query = ''
  const PER_PAGE = 12
  let currentPage = 1
  let currentList = []
  let activeSlug = ''
  let fsMode = 'offline'
  let cardObserver = null

  try {
    const savedPm = localStorage.getItem('openui-pm')
    if (savedPm && PM_PREFIX[savedPm]) pm = savedPm
    const savedTheme = localStorage.getItem('openui-theme')
    if (savedTheme === 'light') document.documentElement.dataset.theme = 'light'
  } catch {}

  const qEl = document.getElementById('q')
  const catPillsEl = document.getElementById('cat-pills')
  const compNamesEl = document.getElementById('comp-names')
  const sbNamesCount = document.getElementById('sb-names-count')
  const mainCountEl = document.getElementById('main-count')
  const gridEl = document.getElementById('cards-grid')
  const paginationEl = document.getElementById('pagination')
  const sidebar = document.getElementById('sidebar')
  const sbBackdrop = document.getElementById('sb-backdrop')
  const menuBtn = document.getElementById('menu-btn')
  const themeBtn = document.getElementById('theme-toggle')

  const fsPage = document.getElementById('fs-page')
  let fsFrame = document.getElementById('fs-frame')
  const fsTitle = document.getElementById('fs-title')
  const fsSub = document.getElementById('fs-sub')
  const fsBack = document.getElementById('fs-back')
  const fsPrev = document.getElementById('fs-prev')
  const fsNext = document.getElementById('fs-next')
  const fsModeOff = document.getElementById('fs-mode-off')
  const fsModeOn = document.getElementById('fs-mode-on')
  const fsCopyCli = document.getElementById('fs-copy-cli')
  const fsCopyVue = document.getElementById('fs-copy-vue')
  const fsOpen = document.getElementById('fs-open')

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  const cmdFor = (slug, extra = '') => `${PM_PREFIX[pm]} @23f2004548/openui-kit add ${slug}${extra ? ' ' + extra : ''}`
  const isFunctional = (c) => FUNCTIONAL_CATS.has(c.category)

  function matchesQuick(c) {
    if (quickFilter === 'handcrafted') return c.source === 'handcrafted' || c.source === 'lightswind-10' || c.source === 'lightswind-20' || c.source === 'lightswind-50'
    if (quickFilter === 'shaders') return /3d|shader|aurora|webgl|glass|orb/i.test(c.category + ' ' + c.title)
    if (quickFilter === 'originkit') return c.source === 'originkit'
    return true
  }

  function getModePool() {
    return ALL.filter((c) => (mode === 'all' || (mode === 'functional' ? isFunctional(c) : !isFunctional(c))) && matchesQuick(c))
  }

  function renderCategories() {
    const pool = getModePool()
    const counts = Object.create(null)
    for (const c of pool) counts[c.category] = (counts[c.category] || 0) + 1
    if (activeCat !== 'all' && !counts[activeCat]) activeCat = 'all'
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
    catPillsEl.innerHTML = sorted.map(([name, n]) =>
      `<button type="button" class="sb-pill${activeCat === name ? ' is-act' : ''}" data-cat="${esc(name)}"><span>${esc(name)}</span><span class="sb-cnt">${n}</span></button>`
    ).join('')
    catPillsEl.querySelectorAll('.sb-pill').forEach((b) => {
      b.onclick = () => {
        activeCat = activeCat === b.dataset.cat ? 'all' : b.dataset.cat
        currentPage = 1
        renderAll()
      }
    })
  }

  function renderSidebarNames(list) {

    const slice = list.slice((currentPage-1)*PER_PAGE, currentPage*PER_PAGE)
    sbNamesCount.textContent = slice.length + " on this page"
    compNamesEl.innerHTML = slice.map((c) =>
      `<button type="button" class="cname-btn${c.slug === activeSlug ? ' is-act' : ''}" data-slug="${esc(c.slug)}"><span>${esc(c.title)}</span></button>`
    ).join('')
    compNamesEl.querySelectorAll('.cname-btn').forEach((b) => {
      b.onclick = () => {
        setSidebarOpen(false)
        openFullScreen(b.dataset.slug)
      }
    })
  }

  function renderPagination(totalItems, totalPages, startIdx, endIdx) {
    if (!paginationEl) return
    if (totalPages <= 1) {
      paginationEl.classList.add('hidden')
      paginationEl.innerHTML = ''
      return
    }
    paginationEl.classList.remove('hidden')

    // Build smart page list: 1 ... (cur-1) cur (cur+1) ... totalPages
    const nums = []
    const addPage = (p) => { if (!nums.includes(p) && p >= 1 && p <= totalPages) nums.push(p) }
    addPage(1)
    for (let p = currentPage - 1; p <= currentPage + 1; p++) addPage(p)
    addPage(totalPages)
    nums.sort((a, b) => a - b)

    let btnsHtml = `<button type="button" class="pg-btn" data-pg="${currentPage - 1}" ${currentPage <= 1 ? 'disabled' : ''} aria-label="Previous page">← Prev</button>`
    let prev = 0
    for (const p of nums) {
      if (prev && p - prev > 1) btnsHtml += `<span class="pg-gap" aria-hidden="true">…</span>`
      btnsHtml += `<button type="button" class="pg-btn${p === currentPage ? ' is-act' : ''}" data-pg="${p}" ${p === currentPage ? 'aria-current="page"' : ''}>${p}</button>`
      prev = p
    }
    btnsHtml += `<button type="button" class="pg-btn" data-pg="${currentPage + 1}" ${currentPage >= totalPages ? 'disabled' : ''} aria-label="Next page">Next →</button>`

    paginationEl.innerHTML =
      `<div class="pg-row">${btnsHtml}</div>` +
      `<div class="pg-meta">Showing <b>${(startIdx + 1).toLocaleString()}–${endIdx.toLocaleString()}</b> of <b>${totalItems.toLocaleString()}</b> · Page <b>${currentPage}</b> of <b>${totalPages}</b></div>`

    paginationEl.querySelectorAll('.pg-btn[data-pg]').forEach((btn) => {
      btn.onclick = () => {
        const next = Number(btn.dataset.pg)
        if (!next || next < 1 || next > totalPages || next === currentPage) return
        currentPage = next
        renderGrid(currentList)
        renderSidebarNames(currentList)
        saveList(true)
        gridEl.focus({preventScroll:true})
        gridEl.scrollIntoView({block:'start'})
      }
    })
  }

  function renderGrid(list) {
    if(!list.length) currentPage = 1
    const hasFilter = mode !== 'all' || activeCat !== 'all' || quickFilter !== 'all' || Boolean(query)
    mainCountEl.innerHTML =
      `Discover <b>${list.length.toLocaleString()}</b> ${mode === 'all' ? '' : mode === 'creative' ? 'Creative' : 'Functional'} Components` +
      (activeCat !== 'all' ? ` · <span>${esc(activeCat)}</span>` : '') +
      (hasFilter ? ' <button type="button" id="clear-exp" class="clear-btn">Clear</button>' : '')
    const cb = document.getElementById('clear-exp')
    if (cb) cb.onclick = () => {
      mode = 'all'; quickFilter = 'all'; activeCat = 'all'; query = ''; qEl.value = ''; currentPage = 1
      document.querySelectorAll('#explore-pills .sb-pill').forEach((x) => x.classList.toggle('is-act', x.dataset.filter === 'all'))
      renderAll()
    }

    if (!list.length) {
      gridEl.innerHTML = `<div class="empty">No components match your filter. Try clearing the search or switching Creative / Functional.</div>`
      if (paginationEl) { paginationEl.classList.add('hidden'); paginationEl.innerHTML = '' }
      return
    }

    const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE))
    if (currentPage > totalPages) currentPage = totalPages
    const startIdx = (currentPage - 1) * PER_PAGE
    const endIdx = Math.min(startIdx + PER_PAGE, list.length)
    const pageSlice = list.slice(startIdx, endIdx)

    gridEl.innerHTML = pageSlice.map((c, idx) => {
      const url = ASSET_BASE + c.offlinePath + '?embed=1&photos=1'
      return `
        <article class="ecard" data-slug="${esc(c.slug)}">
          <div class="ecard__media ecard__media--v${idx % 5}" data-preview="${esc(url)}">
            <span class="ecard__badge">${esc(c.category)}</span>
            <span class="ecard__hint">Loading live preview…</span>
            <button type="button" class="ecard__open" data-fs-slug="${esc(c.slug)}" aria-label="Open ${esc(c.title)} full screen">Full Screen ↗</button>
          </div>
          <button type="button" class="ecard__foot" data-fs-slug="${esc(c.slug)}">
            <span class="ecard__title">${esc(c.title)}</span>
            <span class="ecard__meta">${esc(c.source)}</span>
          </button>
        </article>
      `
    }).join('')

    // Disconnect previous observer before wiring new visible cards
    if (cardObserver) { cardObserver.disconnect(); cardObserver = null }

    // Auto-mount REAL interactive sandboxed iframes for every visible card (unloads far off-screen to avoid WebGL context limits)
    function mountCardFrame(media, title) {
      const src = media.dataset.preview
      if (!src || media.querySelector('iframe')) return
      const fr = document.createElement('iframe')
      fr.className = 'ecard__iframe'
      fr.setAttribute('sandbox', 'allow-scripts')
      fr.title = title + ' live interactive preview'
      fr.src = src
      media.appendChild(fr)
    }
    function unmountCardFrame(media) {
      const fr = media.querySelector('iframe')
      if (fr) { fr.remove() }
    }

    if ('IntersectionObserver' in window) {
      cardObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          const media = entry.target
          const title = media.closest('.ecard')?.querySelector('.ecard__title')?.textContent || 'Component'
          if (entry.isIntersecting) mountCardFrame(media, title)
          else unmountCardFrame(media)
        }
      }, { rootMargin: '240px 0px' })
      gridEl.querySelectorAll('.ecard__media').forEach((media) => cardObserver.observe(media))
    } else {
      gridEl.querySelectorAll('.ecard__media').forEach((media) => {
        const title = media.closest('.ecard')?.querySelector('.ecard__title')?.textContent || 'Component'
        mountCardFrame(media, title)
      })
    }

    // Only the footer & Full Screen button open full screen so visitors can interact freely inside every card!
    gridEl.querySelectorAll('[data-fs-slug]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation()
        openFullScreen(el.dataset.fsSlug)
      })
    })

    renderPagination(list.length, totalPages, startIdx, endIdx)
  }

  function renderAll() {
    renderCategories()
    const pool = getModePool()
    currentList = pool.filter((c) =>
      (activeCat === 'all' || c.category === activeCat) &&
      (!query || c.slug.includes(query) || c.title.toLowerCase().includes(query) || c.category.toLowerCase().includes(query) || c.description.toLowerCase().includes(query))
    )
    renderGrid(currentList)
    renderSidebarNames(currentList)
    syncControls()
    saveList(false)
  }

  // Full-Screen Component Page
  function applyFsFrame(item) {
    const offUrl = ASSET_BASE + item.offlinePath + '?photos=1'
    const onUrl = ASSET_BASE + item.onlinePath + '?photos=1'
    const fresh = fsFrame.cloneNode(false)
    fresh.title = item.title
    fresh.src = (fsMode === 'online' ? onUrl : offUrl) + '&embed=1'
    fsFrame.replaceWith(fresh)
    fsFrame = fresh
    fsOpen.href = fsMode === 'online' ? onUrl : offUrl
    fsModeOff.classList.toggle('is-act', fsMode === 'offline')
    fsModeOn.classList.toggle('is-act', fsMode === 'online')
  }

  function openFullScreen(slug, push = true) {
    const item = ALL.find((c) => c.slug === slug)
    if (!item || !SAFE_PATH_RE.test(item.offlinePath) || !SAFE_PATH_RE.test(item.onlinePath)) return
    if (!activeSlug) {
      openerElement = document.activeElement
      fsMode = 'offline'
      setSidebarOpen(false)
    }
    if (push && location.hash !== '#' + slug) {
      if (activeSlug) history.replaceState(history.state,'','#'+slug)
      else history.pushState({preview:true},'','#'+slug)
    }
    activeSlug = slug
    fsTitle.textContent = item.title
    fsSub.textContent = `${item.slug} · ${item.category} · ${item.source}`
    applyFsFrame(item)
    fsPage.classList.add('is-open')
    document.title = `${item.title} — OpenUI Kit Explore`
    document.querySelector('.layout').inert = true
    document.querySelector('header').inert = true
    if (!fsPage.contains(document.activeElement)) fsBack.focus({preventScroll:true})
    compNamesEl.querySelectorAll('.cname-btn').forEach((b) => b.classList.toggle('is-act', b.dataset.slug === slug))
  }

  function closeFullScreen(push = true) {
    if (push && history.state?.preview) return history.back()
    document.querySelector('.layout').inert = false
    document.querySelector('header').inert = false
    fsPage.classList.remove('is-open')
    const target = openerElement?.isConnected && !sidebar.contains(openerElement) && openerElement !== document.body ? openerElement : gridEl
    target.focus({preventScroll:true})
    fsFrame.removeAttribute('src')
    activeSlug = ''
    document.title = 'Explore Components — OpenUI Kit'
    if (push && location.hash) history.replaceState(null, '', location.pathname + location.search)
  }

  function stepFullScreen(delta) {
    const pool = currentList.some(c=>c.slug===activeSlug) ? currentList : ALL
    const idx = pool.findIndex((c) => c.slug === activeSlug)
    const next = pool[(Math.max(0, idx) + delta + pool.length) % pool.length]
    if (next) openFullScreen(next.slug)
  }

  async function copyText(text, btn, label) {
    try { await navigator.clipboard.writeText(text) }
    catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = text; ta.className = 'sr-copy'; document.body.appendChild(ta)
        ta.select(); document.execCommand('copy'); ta.remove()
      } catch { btn.textContent = 'Failed'; setTimeout(() => { btn.textContent = label }, 1200); return }
    }
    btn.textContent = 'Copied!'
    setTimeout(() => { btn.textContent = label }, 1200)
  }

  function setSidebarOpen(open) {
    open = open && small.matches
    sidebar.classList.toggle('is-open', open)
    document.querySelector('main').inert = open
    if (open) qEl.focus()
    else if (sidebar.contains(document.activeElement) && small.matches) menuBtn.focus()
    sbBackdrop.classList.toggle('is-open', open)
    menuBtn.setAttribute('aria-expanded', String(open))
  }

  // Events
  document.querySelectorAll('.seg-btn').forEach((b) => {
    b.onclick = () => {
      mode = b.dataset.mode; activeCat = 'all'; currentPage = 1
      document.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('is-act', x.dataset.mode === mode))
      renderAll()
    }
  })
  document.querySelectorAll('#explore-pills .sb-pill').forEach((b) => {
    b.onclick = () => {
      quickFilter = b.dataset.filter; activeCat = 'all'; currentPage = 1
      document.querySelectorAll('#explore-pills .sb-pill').forEach((x) => x.classList.toggle('is-act', x.dataset.filter === quickFilter))
      renderAll()
    }
  })
  qEl.addEventListener('input', () => { query = qEl.value.trim().toLowerCase(); currentPage = 1; renderAll() })
  menuBtn.onclick = () => setSidebarOpen(!sidebar.classList.contains('is-open'))
  sbBackdrop.onclick = () => setSidebarOpen(false)
  themeBtn.onclick = () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
    if (next === 'light') document.documentElement.dataset.theme = 'light'
    else delete document.documentElement.dataset.theme
    try { localStorage.setItem('openui-theme', next) } catch {}
  }

  fsBack.onclick = () => closeFullScreen()
  fsPrev.onclick = () => stepFullScreen(-1)
  fsNext.onclick = () => stepFullScreen(1)
  fsModeOff.onclick = () => { const it = ALL.find((c) => c.slug === activeSlug); if (it) { fsMode = 'offline'; applyFsFrame(it) } }
  fsModeOn.onclick = () => { const it = ALL.find((c) => c.slug === activeSlug); if (it) { fsMode = 'online'; applyFsFrame(it) } }
  fsCopyCli.onclick = () => activeSlug && copyText(cmdFor(activeSlug), fsCopyCli, 'Copy CLI')
  fsCopyVue.onclick = () => activeSlug && copyText(cmdFor(activeSlug, '--format vue'), fsCopyVue, 'Copy Vue')

  window.addEventListener('keydown', (e) => {
    if (fsPage.classList.contains('is-open')) {
      if (e.key === 'Escape') closeFullScreen()
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); stepFullScreen(1) }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); stepFullScreen(-1) }
      return
    }
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault(); setSidebarOpen(true); qEl.focus()
    } else if (e.key === 'Escape') {
      setSidebarOpen(false)
    }
  })

  window.addEventListener('hashchange', () => {
    const slug = location.hash.replace(/^#/, '')
    if (slug && ALL.some((c) => c.slug === slug)) openFullScreen(slug, false)
    else if (fsPage.classList.contains('is-open')) closeFullScreen(false)
  })

  const small = matchMedia('(max-width:900px)')
  let openerElement, listURL
  small.addEventListener('change',()=>setSidebarOpen(false))
  document.getElementById('done').onclick = () => {
    setSidebarOpen(false)
    gridEl.focus({preventScroll:true})
    window.scrollTo(0,0)
  }
  qEl.addEventListener('keydown',e=>{
    if(e.key==='Enter' && small.matches) document.getElementById('done').click()
  })
  function syncControls(){
    for(const key of ['mode','filter','cat']){
      const value = {mode,filter:quickFilter,cat:activeCat}[key]
      document.querySelectorAll('[data-'+key+']').forEach(b=>{
        const on = b.dataset[key]===value
        b.classList.toggle('is-act',on)
        b.setAttribute('aria-pressed',String(on))
      })
    }
    document.getElementById('done').textContent = 'Show results ('+currentList.length+')'
  }
  function saveList(push){
    const url = new URL(location.href)
    for(const [key,value] of Object.entries({mode,filter:quickFilter,cat:activeCat,q:query,page:currentPage})){
      if(!value || (key==='page' ? value===1 : key!=='q' && value==='all')) url.searchParams.delete(key)
      else url.searchParams.set(key,value)
    }
    if(url.href!==location.href) history[push?'pushState':'replaceState'](history.state,'',url)
    listURL = location.search
  }
  function restore(){
    const p = new URLSearchParams(location.search)
    mode = ['creative','functional'].includes(p.get('mode')) ? p.get('mode') : 'all'
    quickFilter = ['handcrafted','shaders','originkit'].includes(p.get('filter')) ? p.get('filter') : 'all'
    activeCat = ALL.some(c=>c.category===p.get('cat')) ? p.get('cat') : 'all'
    query = (p.get('q')||'').trim().toLowerCase()
    qEl.value = query
    currentPage = Math.max(1,parseInt(p.get('page'),10)||1)
    renderAll()
  }
  window.addEventListener('popstate',()=>{if(location.search!==listURL) restore()})
  restore()
  const slug = location.hash.slice(1)
  if(slug) openFullScreen(slug,false)
})()


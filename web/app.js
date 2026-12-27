/* OpenUI Kit — Landing Page Interactivity (zero inline scripts, zero inline styles, strict CSP) */
const DATA = window.OPENUI_CATALOG || { totalComponents: 0, components: [], sources: {}, categories: {} }
const ALL = Array.isArray(DATA.components) ? DATA.components : []
const PM_PREFIX = { npm: 'npx', pnpm: 'pnpm dlx', yarn: 'yarn dlx', bun: 'bunx' }
const SAFE_PATH_RE = /^components\/[a-zA-Z0-9/_-]+\.html$/
const ASSET_BASE = (location.protocol === 'file:' || location.pathname.includes('/web/')) ? '../' : './'

let pm = 'npm', source = 'all', cat = 'all', query = '', sortBy = 'featured', limit = 12, activeItem = null, modalMode = 'offline', gridObserver = null
try {
  const savedPm = localStorage.getItem('openui-pm')
  if (savedPm && PM_PREFIX[savedPm]) pm = savedPm
  const savedTheme = localStorage.getItem('openui-theme')
  if (savedTheme === 'light') document.documentElement.dataset.theme = 'light'
} catch {}

const cmdFor = (slug, extra = '') => `${PM_PREFIX[pm]} @23f2004548/openui-kit add ${slug}${extra ? ' ' + extra : ''}`
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

// Clipboard helper
async function copyText(text, btn, label) {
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
      setTimeout(() => { btn.textContent = label }, 1300)
      return
    }
  }
  btn.textContent = 'Copied!'
  setTimeout(() => { btn.textContent = label }, 1300)
}

// Theme toggle + navbar search shortcut
const themeBtn = document.getElementById('theme-toggle')
if (themeBtn) {
  themeBtn.onclick = () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
    if (next === 'light') document.documentElement.dataset.theme = 'light'
    else delete document.documentElement.dataset.theme
    try { localStorage.setItem('openui-theme', next) } catch {}
  }
}
const navSearchBtn = document.getElementById('nav-search')
const qEl = document.getElementById('q')
if (navSearchBtn && qEl) {
  navSearchBtn.onclick = () => {
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' })
    setTimeout(() => qEl.focus(), 350)
  }
}

// Hero & MCP copy buttons
const heroCmd = document.getElementById('hero-cmd')
if (heroCmd) heroCmd.textContent = cmdFor('ai-fluid-blob')
const heroCopy = document.getElementById('hero-copy')
if (heroCopy && heroCmd) heroCopy.onclick = () => copyText(heroCmd.textContent, heroCopy, 'Copy')
const mcpCmd = document.getElementById('mcp-cmd')
const mcpCopy = document.getElementById('mcp-copy')
if (mcpCopy && mcpCmd) mcpCopy.onclick = () => copyText(mcpCmd.textContent, mcpCopy, 'Copy')

// 1. Curved 3D Library Carousel
const CAROUSEL_ITEMS = [
  { slug: 'ai-fluid-blob', art: 'blob', photo: 'spectrum', label: 'WebGL Orb' },
  { slug: '3d-cards-carousel', art: 'glass', photo: 'lake', label: '3D Gallery' },
  { slug: 'core-aurora-amber', art: 'aurora', photo: 'nordic-aurora', label: 'GLSL Shader' },
  { slug: '3d-holographic-deck', art: 'deck', photo: 'prism-studio', label: 'Holo Deck' },
  { slug: 'ai-code-block', art: 'code', photo: 'code', label: 'AI Code' },
  { slug: 'snake-grid', art: 'snake', photo: 'arcade', label: 'Canvas Game' },
  { slug: 'neon-border', art: 'neon', photo: 'neon', label: 'Glow Border' },
].filter((x) => ALL.some((c) => c.slug === x.slug))
let c3dIdx = 0
const c3dTrack = document.getElementById('c3d-track')
const c3dMeta = document.getElementById('c3d-meta')

function renderCarousel() {
  if (!c3dTrack || !CAROUSEL_ITEMS.length) return
  if (!c3dTrack.children.length) {
    c3dTrack.innerHTML = CAROUSEL_ITEMS.map((ci, i) => {
      const item = ALL.find((c) => c.slug === ci.slug)
      return `<article class="c3d-card" data-i="${i}">
        <div class="c3d-art c3d-art--${ci.art}"><img src="${ASSET_BASE}components/photos/${ci.photo}.jpg" alt="" decoding="async"><span>${escHtml(ci.label)}</span></div>
        <div><b>${escHtml(item.title)}</b><small>${escHtml(item.category)} · ${escHtml(item.source)}</small></div>
      </article>`
    }).join('')
    c3dTrack.querySelectorAll('.c3d-card').forEach((el) => {
      el.onclick = () => {
        const i = Number(el.dataset.i)
        if (i === c3dIdx) openModal(CAROUSEL_ITEMS[i].slug)
        else { c3dIdx = i; renderCarousel() }
      }
    })
  }
  const n = CAROUSEL_ITEMS.length
  Array.from(c3dTrack.children).forEach((el, i) => {
    let diff = (i - c3dIdx + n) % n
    if (diff > n / 2) diff -= n
    el.className = 'c3d-card'
    if (diff === 0) el.classList.add('c3d-pos-0', 'is-center')
    else if (diff === -1) el.classList.add('c3d-pos-m1')
    else if (diff === -2) el.classList.add('c3d-pos-m2')
    else if (diff === 1) el.classList.add('c3d-pos-p1')
    else if (diff === 2) el.classList.add('c3d-pos-p2')
    else el.classList.add('c3d-pos-hide')
  })
  const cur = ALL.find((c) => c.slug === CAROUSEL_ITEMS[c3dIdx].slug)
  if (cur && c3dMeta) c3dMeta.textContent = `Component · ${cur.title}`
}
const c3dPrev = document.getElementById('c3d-prev')
const c3dNext = document.getElementById('c3d-next')
const c3dOpen = document.getElementById('c3d-open')
if (c3dPrev) c3dPrev.onclick = () => { c3dIdx = (c3dIdx - 1 + CAROUSEL_ITEMS.length) % CAROUSEL_ITEMS.length; renderCarousel() }
if (c3dNext) c3dNext.onclick = () => { c3dIdx = (c3dIdx + 1) % CAROUSEL_ITEMS.length; renderCarousel() }
if (c3dOpen) c3dOpen.onclick = () => CAROUSEL_ITEMS[c3dIdx] && openModal(CAROUSEL_ITEMS[c3dIdx].slug)
renderCarousel()

// 2. Live Interactive Bento Micro-Widgets
// 2a. Particle burst canvas
;(function initBurst() {
  const cv = document.getElementById('b-burst-cv')
  const btn = document.getElementById('b-burst-btn')
  if (!cv || !btn) return
  const ctx = cv.getContext('2d')
  let pts = [], raf = null
  const cols = ['#38bdf8', '#818cf8', '#c084fc', '#34d399', '#fbbf24', '#fb7185']
  function spawn() {
    cv.width = cv.clientWidth || 300
    cv.height = cv.clientHeight || 126
    const cx = cv.width / 2, cy = cv.height / 2
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1.6 + Math.random() * 4.5
      pts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 1, r: 2 + Math.random() * 3, c: cols[i % cols.length] })
    }
    if (!raf) tick()
  }
  function tick() {
    ctx.clearRect(0, 0, cv.width, cv.height)
    pts = pts.filter((p) => p.life > 0.02)
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life *= 0.96
      ctx.globalAlpha = p.life; ctx.fillStyle = p.c
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
    raf = pts.length ? requestAnimationFrame(tick) : null
  }
  btn.onclick = spawn
  spawn()
})()

// 2b. Stacked 3D card deck
;(function initDeck() {
  const deck = document.getElementById('b-deck')
  if (!deck) return
  let offset = 0
  const cards = Array.from(deck.querySelectorAll('.sd-card'))
  function cycle() {
    offset = (offset + 1) % cards.length
    cards.forEach((c, i) => {
      c.className = 'sd-card sd-pos-' + ((i + offset) % cards.length)
    })
  }
  deck.onclick = cycle
  deck.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycle() } }
})()

// 2c. Reaction pills
document.querySelectorAll('#b-reacts .react-btn').forEach((btn) => {
  btn.onclick = () => {
    const b = btn.querySelector('b')
    if (b) b.textContent = String(Number(b.textContent) + 1)
  }
})

// 2d. Mini chat thread
;(function initChat() {
  const form = document.getElementById('b-chat-form')
  const inp = document.getElementById('b-chat-in')
  const log = document.getElementById('b-chat-log')
  if (!form || !inp || !log) return
  form.onsubmit = (e) => {
    e.preventDefault()
    const v = inp.value.trim()
    if (!v) return
    const div = document.createElement('div')
    div.className = 'chat-msg chat-msg--me'
    div.textContent = v
    log.appendChild(div)
    while (log.children.length > 3) log.removeChild(log.firstChild)
    inp.value = ''
  }
})()

// 2e. Star rating
;(function initStars() {
  const btns = Array.from(document.querySelectorAll('#b-stars .star-btn'))
  const msg = document.getElementById('b-star-msg')
  btns.forEach((b) => {
    b.onclick = () => {
      const val = Number(b.dataset.star)
      btns.forEach((x) => x.classList.toggle('is-on', Number(x.dataset.star) <= val))
      if (msg) msg.textContent = `${val} / 5 stars`
    }
  })
})()

// 2f. Revenue counter
;(function initRev() {
  let rev = 48250
  const valEl = document.getElementById('b-rev-val')
  const btn = document.getElementById('b-rev-btn')
  if (!valEl || !btn) return
  btn.onclick = () => {
    rev += 1250
    valEl.textContent = '$' + rev.toLocaleString()
  }
})()

// 2g. Generative Truchet pattern canvas
;(function initTruchet() {
  const cv = document.getElementById('b-truchet-cv')
  const btn = document.getElementById('b-truchet-btn')
  if (!cv || !btn) return
  const ctx = cv.getContext('2d')
  function draw() {
    cv.width = cv.clientWidth || 620
    cv.height = cv.clientHeight || 126
    ctx.fillStyle = '#050508'
    ctx.fillRect(0, 0, cv.width, cv.height)
    const sz = 28
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 2.4
    for (let y = 0; y < cv.height; y += sz) {
      for (let x = 0; x < cv.width; x += sz) {
        const flip = Math.random() > 0.5
        ctx.globalAlpha = 0.35 + Math.random() * 0.55
        ctx.beginPath()
        if (flip) {
          ctx.arc(x, y, sz / 2, 0, Math.PI / 2)
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(x + sz, y + sz, sz / 2, Math.PI, Math.PI * 1.5)
        } else {
          ctx.arc(x + sz, y, sz / 2, Math.PI / 2, Math.PI)
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(x, y + sz, sz / 2, Math.PI * 1.5, Math.PI * 2)
        }
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
  }
  btn.onclick = draw
  draw()
})()

// 3. Purple Orbital Vortex Canvas (MCP Section)
;(function initVortex() {
  const cv = document.getElementById('mcp-vortex')
  if (!cv) return
  const ctx = cv.getContext('2d')
  let t = 0
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  function draw() {
    cv.width = cv.clientWidth || 440
    cv.height = cv.clientHeight || 310
    const cx = cv.width / 2, cy = cv.height / 2
    ctx.clearRect(0, 0, cv.width, cv.height)
    for (let i = 1; i <= 4; i++) {
      const r = i * 32
      ctx.strokeStyle = `rgba(192,132,252,${0.36 - i * 0.06})`
      ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke()
      const a = t * (0.9 - i * 0.14) + i * 1.7
      ctx.fillStyle = i % 2 ? '#e9d5ff' : '#38bdf8'
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 4, 0, Math.PI * 2); ctx.fill()
    }
    ctx.fillStyle = '#a855f7'
    ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#fff'; ctx.font = '700 10px Inter,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('MCP', cx, cy)
    if (!reduce) { t += 0.018; requestAnimationFrame(draw) }
  }
  draw()
})()

// 4. Featured Components Sticky Showcase
const FEAT_SLUGS = ['ai-fluid-blob', '3d-cards-carousel', '3d-holographic-deck', 'ai-code-block', 'core-aurora-amber', 'snake-grid', 'neon-border', 'tubelight-navbar']
const featNav = document.getElementById('feat-nav')
const featIframe = document.getElementById('feat-iframe')
const featTitle = document.getElementById('feat-title')
const featDesc = document.getElementById('feat-desc')
const featOpen = document.getElementById('feat-open')
let activeFeatSlug = 'ai-fluid-blob'

function selectFeat(slug) {
  const item = ALL.find((c) => c.slug === slug)
  if (!item || !SAFE_PATH_RE.test(item.offlinePath)) return
  activeFeatSlug = slug
  if (featIframe) featIframe.src = ASSET_BASE + item.offlinePath + '?embed=1&photos=1'
  if (featTitle) featTitle.textContent = item.title
  if (featDesc) featDesc.textContent = item.description
  if (featNav) featNav.querySelectorAll('.feat-item').forEach((b) => b.classList.toggle('is-act', b.dataset.slug === slug))
}
if (featNav) {
  const list = FEAT_SLUGS.map((s) => ALL.find((c) => c.slug === s)).filter(Boolean)
  featNav.innerHTML = list.map((c, i) => `<button type="button" class="feat-item${i === 0 ? ' is-act' : ''}" data-slug="${escHtml(c.slug)}"><span>${escHtml(c.title)}</span><span>→</span></button>`).join('')
  featNav.querySelectorAll('.feat-item').forEach((b) => { b.onclick = () => selectFeat(b.dataset.slug) })
  if (list[0]) selectFeat(list[0].slug)
}
if (featOpen) featOpen.onclick = () => openModal(activeFeatSlug)

// 5. Expandable Blocks Accordion
const BLOCK_SLUGS = ['ai-fluid-blob', '3d-cards-carousel', 'ai-code-block', 'core-aurora-amber', 'editorial-badge-indigo']
const accList = document.getElementById('acc-list')
if (accList) {
  const bItems = BLOCK_SLUGS.map((s) => ALL.find((c) => c.slug === s)).filter(Boolean)
  accList.innerHTML = bItems.map((c, i) => `
    <div class="acc-item${i === 0 ? ' is-open' : ''}" data-slug="${escHtml(c.slug)}">
      <button type="button" class="acc-head">
        <span>${escHtml(c.title)}<span class="meta">${escHtml(c.category)} · ${escHtml(c.source)}</span></span>
        <span>${i === 0 ? '−' : '+'}</span>
      </button>
      <div class="acc-body">
        <iframe class="acc-frame" data-src="${escHtml(ASSET_BASE + c.offlinePath + '?embed=1&photos=1')}" ${i === 0 ? `src="${escHtml(ASSET_BASE + c.offlinePath + '?embed=1&photos=1')}"` : ''} title="${escHtml(c.title)} block preview" sandbox="allow-scripts" loading="lazy"></iframe>
      </div>
    </div>
  `).join('')
  accList.querySelectorAll('.acc-head').forEach((btn) => {
    btn.onclick = () => {
      const item = btn.closest('.acc-item')
      const open = !item.classList.contains('is-open')
      item.classList.toggle('is-open', open)
      btn.querySelector('span:last-child').textContent = open ? '−' : '+'
      if (open) {
        const fr = item.querySelector('.acc-frame')
        if (fr && !fr.getAttribute('src')) fr.src = fr.dataset.src
      }
    }
  })
}

// 6. Full Searchable Catalog (dynamic pack-aware dropdown & chips)
const catSel = document.getElementById('cat-sel')
const sortSel = document.getElementById('sort-sel')
const srcChips = document.getElementById('source-chips')
const countEl = document.getElementById('count')
const gridEl = document.getElementById('grid')
const moreEl = document.getElementById('more')

function matchesQuery(c) {
  return !query || c.slug.includes(query) || c.title.toLowerCase().includes(query) || c.category.toLowerCase().includes(query) || c.description.toLowerCase().includes(query)
}

function renderCatSelect() {
  const pool = ALL.filter((c) => (source === 'all' || c.source === source) && matchesQuery(c))
  const counts = Object.create(null)
  pool.forEach((c) => { counts[c.category] = (counts[c.category] || 0) + 1 })
  if (cat !== 'all' && !counts[cat]) {
    const globalCount = ALL.filter((c) => c.category === cat && matchesQuery(c)).length
    if (globalCount > 0) {
      source = 'all'
      Object.keys(counts).forEach((k) => delete counts[k])
      ALL.filter(matchesQuery).forEach((c) => { counts[c.category] = (counts[c.category] || 0) + 1 })
    } else {
      cat = 'all'
    }
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
  const totalInPool = Object.values(counts).reduce((a, b) => a + b, 0)
  catSel.innerHTML =
    `<option value="all">All categories (${totalInPool.toLocaleString()})</option>` +
    sorted.map(([k, v]) => `<option value="${escHtml(k)}">${escHtml(k)} (${v})</option>`).join('')
  catSel.value = cat
}
catSel.onchange = () => { cat = catSel.value; limit = 12; renderSrcChips(); renderGrid() }
sortSel.onchange = () => { sortBy = sortSel.value; renderGrid() }

const srcOrder = ['all', ...Object.keys(DATA.sources || {})]
function renderSrcChips() {
  const srcCounts = Object.create(null)
  srcCounts.all = 0
  Object.keys(DATA.sources || {}).forEach((k) => { srcCounts[k] = 0 })
  ALL.filter((c) => (cat === 'all' || c.category === cat) && matchesQuery(c)).forEach((c) => {
    srcCounts.all++
    srcCounts[c.source] = (srcCounts[c.source] || 0) + 1
  })
  srcChips.innerHTML = srcOrder
    .map((k) => `<button type="button" class="chip${source === k ? ' is-act' : ''}" data-src="${escHtml(k)}">${k === 'all' ? 'All packs' : escHtml(k)} (${(srcCounts[k] || 0).toLocaleString()})</button>`)
    .join('')
  srcChips.querySelectorAll('.chip').forEach((b) => {
    b.onclick = () => {
      source = b.dataset.src
      limit = 12
      if (cat !== 'all' && source !== 'all' && !ALL.some((c) => c.source === source && c.category === cat)) cat = 'all'
      renderCatSelect(); renderSrcChips(); renderGrid()
    }
  })
}

function resetFilters() {
  source = 'all'; cat = 'all'; query = ''; sortBy = 'featured'; limit = 12
  qEl.value = ''; sortSel.value = 'featured'
  renderCatSelect(); renderSrcChips(); renderGrid()
}

function renderGrid() {
  let list = ALL.filter((c) => (source === 'all' || c.source === source) && (cat === 'all' || c.category === cat) && matchesQuery(c))
  if (sortBy === 'az') list = list.slice().sort((a, b) => a.title.localeCompare(b.title))
  else if (sortBy === 'pack') list = list.slice().sort((a, b) => a.source.localeCompare(b.source) || a.title.localeCompare(b.title))

  const hasFilter = source !== 'all' || cat !== 'all' || Boolean(query)
  countEl.innerHTML =
    `Showing ${Math.min(limit, list.length).toLocaleString()} of ${list.length.toLocaleString()} matching components` +
    (hasFilter ? ' <button type="button" id="clear-filters" class="copy-mini">Clear filters</button>' : '')
  const clearBtn = document.getElementById('clear-filters')
  if (clearBtn) clearBtn.onclick = resetFilters

  if (!list.length) {
    gridEl.innerHTML = `<div class="empty-state"><p>No components match the active filters.</p><button type="button" id="empty-reset" class="pill-btn pill-btn--pri">Reset all filters (${ALL.length.toLocaleString()})</button></div>`
    const eb = document.getElementById('empty-reset'); if (eb) eb.onclick = resetFilters
    moreEl.classList.add('hidden')
    return
  }

  gridEl.innerHTML = list.slice(0, limit).map((c, idx) => {
    const url = ASSET_BASE + c.offlinePath + '?embed=1&photos=1'
    return `
      <article class="card" data-slug="${escHtml(c.slug)}">
        <div class="card__media card__media--v${idx % 3}" data-preview="${escHtml(url)}">
          <span class="card__hint">Loading live canvas…</span>
          <button type="button" class="card__open" data-open-slug="${escHtml(c.slug)}" aria-label="Open ${escHtml(c.title)}">Inspect ↗</button>
        </div>
        <div class="card__body" data-open-slug="${escHtml(c.slug)}">
          <div class="card__top">
            <span class="tag${c.source === 'handcrafted' ? ' tag--hc' : ''}">${escHtml(c.source)}</span>
            <span>${escHtml(c.category)}</span>
          </div>
          <h3>${escHtml(c.title)}</h3>
          <p>${escHtml(c.description)}</p>
          <div class="card__cmd">$ ${escHtml(cmdFor(c.slug))}</div>
        </div>
      </article>
    `
  }).join('')

  if (gridObserver) { gridObserver.disconnect(); gridObserver = null }
  function mountCard(media, title) {
    const src = media.dataset.preview
    if (!src || media.querySelector('iframe')) return
    const fr = document.createElement('iframe')
    fr.className = 'card__iframe'
    fr.setAttribute('sandbox', 'allow-scripts')
    fr.title = title + ' live interactive canvas'
    fr.src = src
    media.appendChild(fr)
  }
  function unmountCard(media) {
    const fr = media.querySelector('iframe')
    if (fr) { fr.remove() }
  }
  if ('IntersectionObserver' in window) {
    gridObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const media = entry.target
        const title = media.closest('.card')?.querySelector('h3')?.textContent || 'Component'
        if (entry.isIntersecting) mountCard(media, title)
        else unmountCard(media)
      }
    }, { rootMargin: '200px 0px' })
    gridEl.querySelectorAll('.card__media').forEach((media) => gridObserver.observe(media))
  } else {
    gridEl.querySelectorAll('.card__media').forEach((media) => {
      const title = media.closest('.card')?.querySelector('h3')?.textContent || 'Component'
      mountCard(media, title)
    })
  }

  gridEl.querySelectorAll('[data-open-slug]').forEach((el) => {
    el.onclick = (e) => { e.stopPropagation(); openModal(el.dataset.openSlug) }
  })
  if (list.length > limit) {
    moreEl.classList.remove('hidden')
    moreEl.textContent = `Load ${Math.min(12, list.length - limit)} more (${(list.length - limit).toLocaleString()} remaining)`
  } else {
    moreEl.classList.add('hidden')
  }
}

// 7. Preview Modal (Offline / Vue CDN toggle)
const modal = document.getElementById('modal')
const mTitle = document.getElementById('m-title')
const mSub = document.getElementById('m-sub')
let mFrame = document.getElementById('m-frame')
const mCmd = document.getElementById('m-cmd')
const mOnline = document.getElementById('m-online')
const mOffline = document.getElementById('m-offline')
const mModeOff = document.getElementById('m-mode-off')
const mModeOn = document.getElementById('m-mode-on')

function applyModalFrame() {
  if (!activeItem) return
  const offUrl = ASSET_BASE + activeItem.offlinePath + '?photos=1'
  const onUrl = ASSET_BASE + activeItem.onlinePath + '?photos=1'
  mOffline.href = offUrl; mOnline.href = onUrl
  const frame = mFrame.cloneNode(false)
  frame.title = activeItem.title
  frame.src = (modalMode === 'online' ? onUrl : offUrl) + '&embed=1'
  mFrame.replaceWith(frame)
  mFrame = frame
  mModeOff.classList.toggle('is-act', modalMode === 'offline')
  mModeOn.classList.toggle('is-act', modalMode === 'online')
}

let returnFocus
function openModal(slug, push = true) {
  const item = ALL.find((c) => c.slug === slug)
  if (!item || !SAFE_PATH_RE.test(item.offlinePath) || !SAFE_PATH_RE.test(item.onlinePath)) return
  returnFocus = document.activeElement
  if(push) history.pushState({inspect:slug},'',location.href)
  activeItem = item; modalMode = 'offline'
  mTitle.textContent = item.title
  mSub.textContent = `${item.slug} · ${item.category} · ${item.source}`
  mCmd.textContent = cmdFor(item.slug)
  applyModalFrame()
  modal.classList.add('is-open')
  for(const el of document.querySelectorAll('main,.nav-wrap,footer')) el.inert = true
  document.getElementById('m-close').focus()
}

function closeModal(fromHistory = false) {
  if (!activeItem) return
  if (fromHistory !== true && history.state?.inspect) return history.back()
  modal.classList.remove('is-open')
  mFrame.removeAttribute('src')
  activeItem = null
  for(const el of document.querySelectorAll('main,.nav-wrap,footer')) el.inert = false
  returnFocus?.focus({preventScroll:true})
}
window.addEventListener('popstate',()=>{
  if(history.state?.inspect) openModal(history.state.inspect,false)
  else closeModal(true)
})
if(history.state?.inspect) openModal(history.state.inspect,false)
mModeOff.onclick = () => { modalMode = 'offline'; applyModalFrame() }
mModeOn.onclick = () => { modalMode = 'online'; applyModalFrame() }
document.getElementById('m-close').onclick = closeModal
modal.onclick = (e) => { if (e.target === modal) closeModal() }
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal() })
document.getElementById('m-copy').onclick = (e) => activeItem && copyText(cmdFor(activeItem.slug), e.currentTarget, 'Copy CLI')
document.getElementById('m-copy-vue').onclick = (e) => activeItem && copyText(cmdFor(activeItem.slug, '--format vue'), e.currentTarget, 'Copy Vue CLI')

qEl.addEventListener('input', () => { query = qEl.value.trim().toLowerCase(); limit = 12; renderCatSelect(); renderSrcChips(); renderGrid() })
moreEl.onclick = () => { limit += 12; renderGrid() }

renderCatSelect()
renderSrcChips()
renderGrid()


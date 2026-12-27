/* OpenUI Kit v2 — Spatial Showcase (externalized for strict CSP: script-src 'self'; style-src 'self') */
const DATA = window.OPENUI_CATALOG || { totalComponents: 0, components: [], sources: {}, categories: {} }
const ALL = Array.isArray(DATA.components) ? DATA.components : []
const PM_PREFIX = { npm: 'npx', pnpm: 'pnpm dlx', yarn: 'yarn dlx', bun: 'bunx' }
const SAFE_PATH_RE = /^components\/[a-zA-Z0-9/_-]+\.html$/
const ASSET_BASE = (location.protocol === 'file:' || location.pathname.includes('/web/')) ? '../' : './'

let pm = 'npm', source = 'all', cat = 'all', query = '', sortBy = 'featured', limit = 60, activeItem = null, modalMode = 'offline'
try {
  const savedPm = localStorage.getItem('openui-pm')
  if (savedPm && PM_PREFIX[savedPm]) pm = savedPm
} catch {}

// Curated real components dogfooded directly inside the hero switcher & featured bento
const HERO_SHOWCASE = [
  { slug: 'ai-fluid-blob', label: 'AI Fluid Blob' },
  { slug: '3d-cards-carousel', label: '3D Carousel' },
  { slug: 'core-aurora-amber', label: 'Aurora Shader' },
  { slug: '3d-holographic-deck', label: 'Holo Deck' },
  { slug: 'ai-code-block', label: 'AI Code Block' },
  { slug: 'snake-grid', label: 'Snake Grid' },
]
const FEATURED_BENTO = [
  { slug: '3d-cards-carousel', subtitle: '3D & Galleries · lightswind-10' },
  { slug: 'ai-code-block', subtitle: 'AI & Neural · lightswind-200' },
  { slug: 'neon-border', subtitle: 'Border · originkit' },
]

const qEl = document.getElementById('q')
const catSel = document.getElementById('cat-sel')
const sortSel = document.getElementById('sort-sel')
const srcChips = document.getElementById('source-chips')
const countEl = document.getElementById('count')
const gridEl = document.getElementById('grid')
const moreEl = document.getElementById('more')
const heroCmd = document.getElementById('hero-cmd')
const heroStats = document.getElementById('hero-stats')
const heroIframe = document.getElementById('hero-iframe')
const heroStageTitle = document.getElementById('hero-stage-title')
const heroStageOpen = document.getElementById('hero-stage-open')
const heroSwitcher = document.getElementById('hero-switcher')
const featuredGrid = document.getElementById('featured-grid')
const modal = document.getElementById('modal')
const mTitle = document.getElementById('m-title')
const mSub = document.getElementById('m-sub')
const mFrame = document.getElementById('m-frame')
const mCmd = document.getElementById('m-cmd')
const mOnline = document.getElementById('m-online')
const mOffline = document.getElementById('m-offline')
const mModeOff = document.getElementById('m-mode-off')
const mModeOn = document.getElementById('m-mode-on')

const cmdFor = (slug, extra = '') => `${PM_PREFIX[pm]} @23f2004548/openui-kit add ${slug}${extra ? ' ' + extra : ''}`
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

// 1. Ambient animated aurora backdrop (lightweight 2D canvas shader-style mesh)
function startAmbientBackdrop() {
  const cv = document.getElementById('bg-canvas')
  if (!cv) return
  const ctx = cv.getContext('2d')
  if (!ctx) return
  let w = 0, h = 0, t = 0
  const orbs = [
    { x: 0.2, y: 0.25, r: 0.42, c: 'rgba(56,189,248,0.16)', sp: 0.28, ph: 0 },
    { x: 0.78, y: 0.22, r: 0.44, c: 'rgba(139,92,246,0.18)', sp: 0.22, ph: 2.1 },
    { x: 0.52, y: 0.78, r: 0.40, c: 'rgba(52,211,153,0.11)', sp: 0.19, ph: 4.2 },
  ]
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  function resize() {
    w = cv.width = Math.max(1, window.innerWidth)
    h = cv.height = Math.max(1, window.innerHeight)
  }
  function draw() {
    ctx.clearRect(0, 0, w, h)
    for (const o of orbs) {
      const cx = (o.x + Math.sin(t * o.sp + o.ph) * 0.08) * w
      const cy = (o.y + Math.cos(t * o.sp * 0.8 + o.ph) * 0.07) * h
      const R = Math.max(w, h) * o.r
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R)
      g.addColorStop(0, o.c)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cy, R, 0, Math.PI * 2)
      ctx.fill()
    }
    if (!reduceMotion) {
      t += 0.012
      requestAnimationFrame(draw)
    }
  }
  window.addEventListener('resize', resize, { passive: true })
  resize()
  draw()
}

// 2. Hero Live Component Switcher (dogfooding real sandboxed components)
function selectHeroComponent(slug) {
  const item = ALL.find((c) => c.slug === slug)
  if (!item || !SAFE_PATH_RE.test(item.offlinePath)) return
  const url = ASSET_BASE + item.offlinePath
  heroIframe.src = url
  heroStageOpen.href = url
  heroStageTitle.textContent = `${item.title} · ${item.source}`
  heroSwitcher.querySelectorAll('.hs-btn').forEach((b) => b.classList.toggle('is-act', b.dataset.slug === slug))
}

function renderHeroSwitcher() {
  heroSwitcher.innerHTML = HERO_SHOWCASE
    .filter((x) => ALL.some((c) => c.slug === x.slug))
    .map((x, i) => `<button type="button" class="hs-btn${i === 0 ? ' is-act' : ''}" data-slug="${escHtml(x.slug)}">${escHtml(x.label)}</button>`)
    .join('')
  heroSwitcher.querySelectorAll('.hs-btn').forEach((b) => {
    b.addEventListener('click', () => selectHeroComponent(b.dataset.slug))
  })
  const first = heroSwitcher.querySelector('.hs-btn')
  if (first) selectHeroComponent(first.dataset.slug)
}

// 3. KPI Bento Strip (dogfooding KPI card pattern)
function renderStats() {
  const cats = Object.keys(DATA.categories || {}).length
  const packs = Object.keys(DATA.sources || {}).length
  heroStats.innerHTML = `
    <div class="kpi-card"><div class="kpi-label">Unique Components</div><div class="kpi-val">${ALL.length.toLocaleString()}</div><div class="kpi-sub">✓ 100% clean-room &amp; MIT</div></div>
    <div class="kpi-card"><div class="kpi-label">Categories</div><div class="kpi-val">${cats}</div><div class="kpi-sub">Shaders · Glass · 3D · AI · KPI</div></div>
    <div class="kpi-card"><div class="kpi-label">Collections</div><div class="kpi-val">${packs}</div><div class="kpi-sub">Handcrafted + OriginKit</div></div>
    <div class="kpi-card"><div class="kpi-label">Offline Files</div><div class="kpi-val">${(ALL.length * 2).toLocaleString()}</div><div class="kpi-sub">Zero backend required</div></div>
  `
}

// 4. Featured Live Bento Grid (3 live sandboxed components right on the landing page)
function renderFeaturedBento() {
  featuredGrid.innerHTML = FEATURED_BENTO.map((f) => {
    const item = ALL.find((c) => c.slug === f.slug)
    if (!item || !SAFE_PATH_RE.test(item.offlinePath)) return ''
    const url = ASSET_BASE + item.offlinePath
    return `
      <article class="feat-card">
        <iframe class="feat-frame" src="${escHtml(url)}" title="${escHtml(item.title)} live preview" sandbox="allow-scripts" loading="lazy"></iframe>
        <div class="feat-body">
          <div>
            <b>${escHtml(item.title)}</b>
            <span>${escHtml(f.subtitle)}</span>
          </div>
          <button type="button" class="copy-sm" data-open-slug="${escHtml(item.slug)}">Inspect</button>
        </div>
      </article>
    `
  }).join('')
  featuredGrid.querySelectorAll('[data-open-slug]').forEach((b) => {
    b.addEventListener('click', () => openModal(b.dataset.openSlug))
  })
}

// 5. Filtering, Sorting & Dynamic Pack/Category Sync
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
      const allPool = ALL.filter(matchesQuery)
      Object.keys(counts).forEach((k) => delete counts[k])
      allPool.forEach((c) => { counts[c.category] = (counts[c.category] || 0) + 1 })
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
catSel.onchange = () => { cat = catSel.value; limit = 60; renderSrcChips(); renderGrid() }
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
      limit = 60
      if (cat !== 'all' && source !== 'all' && !ALL.some((c) => c.source === source && c.category === cat)) {
        cat = 'all'
      }
      renderCatSelect()
      renderSrcChips()
      renderGrid()
    }
  })
}

function resetFilters() {
  source = 'all'
  cat = 'all'
  query = ''
  sortBy = 'featured'
  limit = 60
  qEl.value = ''
  sortSel.value = 'featured'
  renderCatSelect()
  renderSrcChips()
  renderGrid()
}

function renderGrid() {
  let list = ALL.filter((c) =>
    (source === 'all' || c.source === source) &&
    (cat === 'all' || c.category === cat) &&
    matchesQuery(c),
  )
  if (sortBy === 'az') list = list.slice().sort((a, b) => a.title.localeCompare(b.title))
  else if (sortBy === 'pack') list = list.slice().sort((a, b) => a.source.localeCompare(b.source) || a.title.localeCompare(b.title))

  const hasFilter = source !== 'all' || cat !== 'all' || Boolean(query)
  countEl.innerHTML =
    `Showing ${Math.min(limit, list.length).toLocaleString()} of ${list.length.toLocaleString()} matching components` +
    (hasFilter ? ' <button type="button" id="clear-filters" class="copy-sm">Clear filters</button>' : '')
  const clearBtn = document.getElementById('clear-filters')
  if (clearBtn) clearBtn.onclick = resetFilters

  if (list.length === 0) {
    gridEl.innerHTML = `
      <div class="empty-state">
        <p>
          No components match <b>${escHtml(source === 'all' ? 'All packs' : source)}</b>
          ${cat !== 'all' ? ` + <b>${escHtml(cat)}</b>` : ''}
          ${query ? ` + &ldquo;${escHtml(query)}&rdquo;` : ''}.
        </p>
        <button type="button" id="empty-reset" class="btn btn--pri">Reset all filters (${ALL.length.toLocaleString()} components)</button>
      </div>`
    const emptyBtn = document.getElementById('empty-reset')
    if (emptyBtn) emptyBtn.onclick = resetFilters
    moreEl.classList.add('hidden')
    return
  }

  gridEl.innerHTML = list.slice(0, limit).map((c) => `
    <article class="card" data-slug="${escHtml(c.slug)}" data-pack="${escHtml(c.source)}">
      <div class="card__top">
        <span class="tag${c.source === 'handcrafted' ? ' tag--hc' : ''}">${escHtml(c.source)}</span>
        <span>${escHtml(c.category)}</span>
      </div>
      <h3>${escHtml(c.title)}</h3>
      <p>${escHtml(c.description)}</p>
      <div class="card__cmd">$ ${escHtml(cmdFor(c.slug))}</div>
      <div class="card__foot">
        <span>Live Preview</span>
        <span>→</span>
      </div>
    </article>
  `).join('')
  gridEl.querySelectorAll('.card').forEach((el) => {
    el.onclick = () => openModal(el.dataset.slug)
  })
  if (list.length > limit) {
    moreEl.classList.remove('hidden')
    moreEl.textContent = `Load ${Math.min(90, list.length - limit)} more (${(list.length - limit).toLocaleString()} remaining)`
  } else {
    moreEl.classList.add('hidden')
  }
}

// 6. Upgraded Preview Modal with live Offline / Vue CDN switcher
function applyModalFrame() {
  if (!activeItem) return
  const offUrl = ASSET_BASE + activeItem.offlinePath
  const onUrl = ASSET_BASE + activeItem.onlinePath
  mOffline.href = offUrl
  mOnline.href = onUrl
  mFrame.src = modalMode === 'online' ? onUrl : offUrl
  mModeOff.classList.toggle('is-act', modalMode === 'offline')
  mModeOn.classList.toggle('is-act', modalMode === 'online')
}

function openModal(slug) {
  const item = ALL.find((c) => c.slug === slug)
  if (!item) return
  if (!SAFE_PATH_RE.test(item.offlinePath) || !SAFE_PATH_RE.test(item.onlinePath)) return
  activeItem = item
  modalMode = 'offline'
  mTitle.textContent = item.title
  mSub.textContent = `${item.slug} · ${item.category} · ${item.source}`
  mCmd.textContent = cmdFor(item.slug)
  applyModalFrame()
  modal.classList.add('is-open')
}

function closeModal() {
  modal.classList.remove('is-open')
  mFrame.src = 'about:blank'
  activeItem = null
}

mModeOff.onclick = () => { modalMode = 'offline'; applyModalFrame() }
mModeOn.onclick = () => { modalMode = 'online'; applyModalFrame() }
document.getElementById('m-close').onclick = closeModal
modal.onclick = (e) => { if (e.target === modal) closeModal() }
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal() })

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
      btn.textContent = 'Copy failed'
      setTimeout(() => { btn.textContent = label }, 1300)
      return
    }
  }
  btn.textContent = 'Copied!'
  setTimeout(() => { btn.textContent = label }, 1300)
}

document.getElementById('hero-copy').onclick = (e) => copyText(heroCmd.textContent, e.currentTarget, 'Copy')
document.getElementById('m-copy').onclick = (e) => activeItem && copyText(cmdFor(activeItem.slug), e.currentTarget, 'Copy CLI')
document.getElementById('m-copy-vue').onclick = (e) => activeItem && copyText(cmdFor(activeItem.slug, '--format vue'), e.currentTarget, 'Copy Vue CLI')

function renderDocs() {
  const run = PM_PREFIX[pm]
  heroCmd.textContent = cmdFor('ai-fluid-blob')
  document.getElementById('cli-docs').innerHTML = `
    <div class="doc-card"><h3>1. Run Locally (Right Now)</h3><p>Run the zero-dependency CLI directly from a local clone:</p><pre class="code">node packages/cli/bin/openui.mjs categories
node packages/cli/bin/openui.mjs search aurora
node packages/cli/bin/openui.mjs add ai-fluid-blob --format vue</pre></div>
    <div class="doc-card"><h3>2. With ${pm.toUpperCase()} (Once Published)</h3><p>Works identically with npx, pnpm dlx, yarn dlx, and bunx (fetches over HTTPS):</p><pre class="code">${run} @23f2004548/openui-kit init --framework vue
${run} @23f2004548/openui-kit search "plasma"
${run} @23f2004548/openui-kit info ai-fluid-blob
${run} @23f2004548/openui-kit add ai-fluid-blob --format vue
${run} @23f2004548/openui-kit add velour-bolster --format offline</pre></div>
    <div class="doc-card"><h3>3. Config File (openui.json)</h3><p>Point your project to your HTTPS GitHub Pages registry URL:</p><pre class="code">{
  "name": "openui-kit",
  "framework": "vue",
  "componentsDir": "src/components/openui",
  "defaultFormat": "vue",
  "registryUrl": "https://23f2004548.github.io/openui-kit"
}</pre></div>`

  const mcpCmds = {
    npm: { command: 'npx', args: ['-y', '--package=@23f2004548/openui-kit', 'openui-mcp'] },
    pnpm: { command: 'pnpm', args: ['dlx', '--package=@23f2004548/openui-kit', 'openui-mcp'] },
    yarn: { command: 'yarn', args: ['dlx', '-p', '@23f2004548/openui-kit', 'openui-mcp'] },
    bun: { command: 'bunx', args: ['-p', '@23f2004548/openui-kit', 'openui-mcp'] },
  }
  const mc = mcpCmds[pm]
  document.getElementById('mcp-docs').innerHTML = `
    <div class="doc-card"><h3>Antigravity / Claude Desktop / Cursor</h3><p>Clone the repo and add to your MCP config JSON:</p><pre class="code">{
  "mcpServers": {
    "openui-kit": {
      "command": "node",
      "args": ["&lt;path-to-openui-kit&gt;/packages/mcp/src/server.mjs"],
      "env": { "OPENUI_ALLOWED_ROOT": "&lt;your-project&gt;" }
    }
  }
}</pre></div>
    <div class="doc-card"><h3>Windsurf / Cline / VS Code Copilot</h3><p>Use the same zero-dependency stdio MCP server once published (${pm.toUpperCase()}):</p><pre class="code">{
  "servers": {
    "openui-kit": {
      "type": "stdio",
      "command": "${mc.command}",
      "args": ${JSON.stringify(mc.args)}
    }
  }
}</pre></div>
    <div class="doc-card"><h3>Available MCP Tools</h3><p>Every AI agent automatically gets 4 ready-to-use tools:</p><pre class="code">• list_categories   → All 44 categories &amp; counts
• search_components → Search by query/category/pack
• get_component     → Metadata, CLI cmds &amp; source code
• install_component → Write .vue/.html (with root &amp; overwrite guards)</pre></div>`
}

document.querySelectorAll('.pm').forEach((b) => {
  b.classList.toggle('is-act', b.dataset.pm === pm)
  b.onclick = () => {
    pm = b.dataset.pm
    try { localStorage.setItem('openui-pm', pm) } catch {}
    document.querySelectorAll('.pm').forEach((x) => x.classList.toggle('is-act', x.dataset.pm === pm))
    renderDocs()
    renderGrid()
    if (activeItem) mCmd.textContent = cmdFor(activeItem.slug)
  }
})

document.querySelectorAll('.ntab[data-view]').forEach((b) => {
  b.onclick = () => {
    const v = b.dataset.view
    document.querySelectorAll('.ntab[data-view]').forEach((x) => x.classList.toggle('is-act', x.dataset.view === v))
    ;['browse', 'cli', 'mcp'].forEach((k) => document.getElementById('view-' + k).classList.toggle('hidden', k !== v))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
})

qEl.addEventListener('input', () => { query = qEl.value.trim().toLowerCase(); limit = 60; renderCatSelect(); renderSrcChips(); renderGrid() })
moreEl.onclick = () => { limit += 90; renderGrid() }

startAmbientBackdrop()
renderHeroSwitcher()
renderStats()
renderFeaturedBento()
renderCatSelect()
renderSrcChips()
renderDocs()
renderGrid()

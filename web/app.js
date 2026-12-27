/* OpenUI Kit Portal (externalized for strict CSP: script-src 'self') */
const DATA = window.OPENUI_CATALOG || { totalComponents: 0, components: [], sources: {}, categories: {} }
const ALL = Array.isArray(DATA.components) ? DATA.components : []
const PM_PREFIX = { npm: 'npx', pnpm: 'pnpm dlx', yarn: 'yarn dlx', bun: 'bunx' }
const SAFE_PATH_RE = /^components\/[a-zA-Z0-9/_-]+\.html$/
let pm = 'npm', source = 'all', cat = 'all', query = '', limit = 60, activeItem = null
try {
  const savedPm = localStorage.getItem('openui-pm')
  if (savedPm && PM_PREFIX[savedPm]) pm = savedPm
} catch {}

const qEl = document.getElementById('q')
const catSel = document.getElementById('cat-sel')
const srcChips = document.getElementById('source-chips')
const countEl = document.getElementById('count')
const gridEl = document.getElementById('grid')
const moreEl = document.getElementById('more')
const heroCmd = document.getElementById('hero-cmd')
const heroStats = document.getElementById('hero-stats')
const modal = document.getElementById('modal')
const mTitle = document.getElementById('m-title')
const mSub = document.getElementById('m-sub')
const mFrame = document.getElementById('m-frame')
const mCmd = document.getElementById('m-cmd')
const mOnline = document.getElementById('m-online')
const mOffline = document.getElementById('m-offline')

const cmdFor = (slug, extra = '') => `${PM_PREFIX[pm]} @23f2004548/openui-kit add ${slug}${extra ? ' ' + extra : ''}`
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

heroStats.innerHTML = `<span><b>${ALL.length.toLocaleString()}</b> unique components</span><span><b>${Object.keys(DATA.categories || {}).length}</b> categories</span><span><b>${Object.keys(DATA.sources || {}).length}</b> collections</span><span><b>MIT</b> free forever</span>`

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
  limit = 60
  qEl.value = ''
  renderCatSelect()
  renderSrcChips()
  renderGrid()
}

function renderGrid() {
  const list = ALL.filter((c) =>
    (source === 'all' || c.source === source) &&
    (cat === 'all' || c.category === cat) &&
    matchesQuery(c),
  )
  const hasFilter = source !== 'all' || cat !== 'all' || Boolean(query)
  countEl.innerHTML =
    `Showing ${Math.min(limit, list.length).toLocaleString()} of ${list.length.toLocaleString()} matching components` +
    (hasFilter ? ' &middot; <button type="button" id="clear-filters" class="copy-sm" style="margin-left:6px">Clear filters</button>' : '')
  const clearBtn = document.getElementById('clear-filters')
  if (clearBtn) clearBtn.onclick = resetFilters

  if (list.length === 0) {
    gridEl.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:42px 20px;border:1px dashed var(--border-strong);border-radius:16px;background:var(--surface)">
        <p style="margin:0 0 12px;color:var(--muted);font-size:14px">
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
    <article class="card" data-slug="${escHtml(c.slug)}">
      <div class="card__top">
        <span class="tag${c.source === 'handcrafted' ? ' tag--hc' : ''}">${escHtml(c.source)}</span>
        <span>${escHtml(c.category)}</span>
      </div>
      <h3>${escHtml(c.title)}</h3>
      <p>${escHtml(c.description)}</p>
      <div class="card__cmd">$ ${escHtml(cmdFor(c.slug))}</div>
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

function openModal(slug) {
  const item = ALL.find((c) => c.slug === slug)
  if (!item) return
  if (!SAFE_PATH_RE.test(item.offlinePath) || !SAFE_PATH_RE.test(item.onlinePath)) return
  activeItem = item
  mTitle.textContent = item.title
  mSub.textContent = `${item.slug} · ${item.category} · ${item.source}`
  mCmd.textContent = cmdFor(item.slug)
  const assetBase = (location.protocol === 'file:' || location.pathname.includes('/web/')) ? '../' : './'
  const offUrl = assetBase + item.offlinePath
  const onUrl = assetBase + item.onlinePath
  mOffline.href = offUrl
  mOnline.href = onUrl
  mFrame.src = offUrl
  modal.classList.add('is-open')
}

function closeModal() {
  modal.classList.remove('is-open')
  mFrame.src = 'about:blank'
  activeItem = null
}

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
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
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
    <div class="doc-card"><h3>1. Run Locally (Right Now)</h3><p>Before publishing to npm, run the zero-dependency CLI directly from the repo folder:</p><pre class="code">node packages/cli/bin/openui.mjs categories
node packages/cli/bin/openui.mjs search aurora
node packages/cli/bin/openui.mjs add ai-fluid-blob --format vue</pre></div>
    <div class="doc-card"><h3>2. With ${pm.toUpperCase()} (Once Published)</h3><p>Works identically with npx, pnpm dlx, yarn dlx, and bunx (fetches from GitHub Pages automatically over HTTPS):</p><pre class="code">${run} @23f2004548/openui-kit init --framework vue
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
    <div class="doc-card"><h3>Antigravity / Claude Desktop / Cursor</h3><p>Clone the repo and add to your MCP config JSON (<code>mcp_config.json</code>, <code>claude_desktop_config.json</code>, or <code>.cursor/mcp.json</code>):</p><pre class="code">{
  "mcpServers": {
    "openui-kit": {
      "command": "node",
      "args": ["&lt;path-to-openui-kit&gt;/packages/mcp/src/server.mjs"]
    }
  }
}</pre></div>
    <div class="doc-card"><h3>Windsurf / Cline / VS Code Copilot</h3><p>Use the same zero-dependency stdio MCP server once published (via ${pm.toUpperCase()}):</p><pre class="code">{
  "servers": {
    "openui-kit": {
      "type": "stdio",
      "command": "${mc.command}",
      "args": ${JSON.stringify(mc.args)}
    }
  }
}</pre></div>
    <div class="doc-card"><h3>Available MCP Tools</h3><p>Every AI agent automatically gets 4 ready-to-use tools:</p><pre class="code">• list_categories   → All categories & counts
• search_components → Search by query/category/pack
• get_component     → Metadata, CLI cmds & source code
• install_component → Write .vue/.html (with overwrite & root guards)</pre></div>`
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

document.querySelectorAll('.ntab').forEach((b) => {
  b.onclick = () => {
    const v = b.dataset.view
    document.querySelectorAll('.ntab').forEach((x) => x.classList.toggle('is-act', x.dataset.view === v))
    ;['browse', 'cli', 'mcp'].forEach((k) => document.getElementById('view-' + k).classList.toggle('hidden', k !== v))
  }
})

qEl.addEventListener('input', () => { query = qEl.value.trim().toLowerCase(); limit = 60; renderCatSelect(); renderSrcChips(); renderGrid() })
moreEl.onclick = () => { limit += 90; renderGrid() }

renderCatSelect()
renderSrcChips()
renderDocs()
renderGrid()

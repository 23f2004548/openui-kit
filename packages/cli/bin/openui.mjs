#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..', '..')
const LOCAL_REGISTRY_PATH = path.join(ROOT, 'registry', 'index.json')

const args = process.argv.slice(2)
const cmd = args[0] || 'help'

function readConfig() {
  const cfgPath = path.resolve(process.cwd(), 'openui.json')
  if (fs.existsSync(cfgPath)) {
    try { return JSON.parse(fs.readFileSync(cfgPath, 'utf8')) } catch {}
  }
  return {}
}

const DEFAULT_REMOTE_BASE = 'https://23f2004548.github.io/openui-kit'
const SLUG_RE = /^[a-z0-9-]+$/
const MAX_REGISTRY_BYTES = 5 * 1024 * 1024
const MAX_ASSET_BYTES = 2 * 1024 * 1024
const FETCH_TIMEOUT_MS = 10000

function validateRemoteBase(raw) {
  const cleaned = String(raw || '').trim().replace(/\/+$/, '')
  if (!cleaned) return ''
  let u
  try { u = new URL(cleaned) } catch { throw new Error(`Invalid registry URL: ${cleaned}`) }
  const isLocalHttp = u.protocol === 'http:' && ['localhost', '127.0.0.1', '::1', '[::1]'].includes(u.hostname)
  if (u.protocol !== 'https:' && !isLocalHttp) {
    throw new Error(`Insecure registry URL rejected (must use https://): ${cleaned}`)
  }
  return cleaned
}

const cfg = readConfig()
const rawRemote = process.env.OPENUI_REGISTRY_URL || cfg.registryUrl || DEFAULT_REMOTE_BASE
const REMOTE_BASE = validateRemoteBase(rawRemote)
if (cfg.registryUrl && !process.env.OPENUI_REGISTRY_URL && REMOTE_BASE !== DEFAULT_REMOTE_BASE) {
  console.warn(`[openui] Warning: openui.json overrides registryUrl to third-party host: ${REMOTE_BASE}`)
}

async function fetchWithLimits(url, maxBytes) {
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), redirect: 'follow' })
  if (!res.ok) return { ok: false, status: res.status, text: '' }
  const cl = Number(res.headers.get('content-length') || '0')
  if (cl > maxBytes) throw new Error(`Remote response too large (${cl} bytes > ${maxBytes}): ${url}`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length > maxBytes) throw new Error(`Remote response exceeded limit (${buf.length} bytes > ${maxBytes}): ${url}`)
  return { ok: true, status: res.status, text: buf.toString('utf8') }
}

function getFlag(name, fallback = undefined) {
  const idx = args.indexOf(`--${name}`)
  if (idx !== -1 && idx + 1 < args.length && !args[idx + 1].startsWith('--')) return args[idx + 1]
  const eq = args.find((a) => a.startsWith(`--${name}=`))
  if (eq) return eq.slice(name.length + 3)
  return fallback
}

function getPositionalArgs(start = 1) {
  const out = []
  const valueFlags = new Set(['--framework', '--dir', '--registry', '--limit', '--format'])
  for (let i = start; i < args.length; i++) {
    const a = args[i]
    if (valueFlags.has(a)) { i++; continue }
    if (a.startsWith('--')) continue
    out.push(a)
  }
  return out
}

function validateRelPath(relPath) {
  let decoded
  try { decoded = decodeURIComponent(String(relPath || '')) } catch { throw new Error(`Malformed asset path: ${relPath}`) }
  const normalized = decoded.replace(/\\/g, '/').replace(/^\/+/, '')
  if (!normalized || normalized.includes('\0') || normalized.split('/').some((seg) => seg === '..' || seg === '.')) {
    throw new Error(`Unsafe component path rejected: ${relPath}`)
  }
  return normalized
}

function safeResolveInside(base, relPath) {
  const clean = validateRelPath(relPath)
  const resolvedBase = path.resolve(base)
  const normalized = path.resolve(resolvedBase, clean)
  const prefix = resolvedBase.endsWith(path.sep) ? resolvedBase : resolvedBase + path.sep
  if (normalized !== resolvedBase && !normalized.startsWith(prefix)) {
    throw new Error(`Unsafe component path rejected: ${relPath}`)
  }
  return normalized
}

async function loadRegistry() {
  if (REMOTE_BASE) {
    try {
      const res = await fetchWithLimits(`${REMOTE_BASE}/registry/index.json`, MAX_REGISTRY_BYTES)
      if (res.ok) {
        const data = JSON.parse(res.text)
        if (data && Array.isArray(data.components)) return data
        console.warn('[openui] Remote registry returned invalid JSON shape, falling back to local registry.')
      } else {
        console.warn(`[openui] Remote registry unavailable (${res.status}), falling back to local registry.`)
      }
    } catch (err) {
      console.warn(`[openui] Remote registry unreachable (${err.message}), falling back to local registry.`)
    }
  }
  if (fs.existsSync(LOCAL_REGISTRY_PATH)) {
    return JSON.parse(fs.readFileSync(LOCAL_REGISTRY_PATH, 'utf8'))
  }
  console.error('Registry not found locally and no OPENUI_REGISTRY_URL / registryUrl configured.')
  process.exit(1)
}

async function readComponentAsset(relPath) {
  const cleanRel = validateRelPath(relPath)
  // 1) Try local repo copy first (instant, works offline) with traversal guard
  const absLocal = safeResolveInside(ROOT, cleanRel)
  if (fs.existsSync(absLocal)) return fs.readFileSync(absLocal, 'utf8')
  // 2) Fetch from configured remote host (HTTPS-enforced, timeout & size capped)
  if (REMOTE_BASE) {
    const url = `${REMOTE_BASE}/${cleanRel}`
    const res = await fetchWithLimits(url, MAX_ASSET_BYTES)
    if (!res.ok) throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`)
    return res.text
  }
  throw new Error(`File not found locally (${absLocal}). Set OPENUI_REGISTRY_URL or registryUrl in openui.json.`)
}

function toPascal(slug) {
  return slug.split(/[^a-zA-Z0-9]+/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('')
}

function wrapHtmlAsVueSfc(html, item) {
  const styleMatch = html.match(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/i)
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .filter((m) => !/\bsrc=/i.test(m[0].slice(0, m[0].indexOf('>'))))
  const fullJs = scripts.at(-1)?.[1]?.trim() || ''
  const css = styleMatch?.[1]?.trim() || ''
  const name = toPascal(item.slug)

  // Extract pure component engine code without demo panel DOM wiring (#controls/#snippet/#stage)
  const factoryMatch = fullJs.match(/window\.(create\w+)\s*=/)
  const factoryName = factoryMatch?.[1] || ''
  const cutMarkers = [
    '\nconst state =',
    '\nconst inst =',
    '\nwindow.createComponent(',
    ';window.createComponent(',
    'window.createComponent(document.getElementById',
  ]
  let pureJs = fullJs
  for (const marker of cutMarkers) {
    const idx = pureJs.indexOf(marker)
    if (idx !== -1) pureJs = pureJs.slice(0, idx)
  }
  const safeJs = pureJs.replace(/<\/script>/gi, '<\\/script>').trim()
  const initCall = factoryName && factoryName !== 'createComponent'
    ? `const factory = window.${factoryName}\n    if (typeof factory === 'function') inst = factory(el, { ...props.options })`
    : `if (typeof createEngineComponent === 'function') inst = createEngineComponent(el, SPEC, { ...props.options })`

  return `<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  options: { type: Object, default: () => ({}) },
})

const elRef = ref(null)
let inst = null

onMounted(() => {
  const el = elRef.value
  if (!el) return
  try {
    ${safeJs}
    ${initCall}
  } catch (err) {
    console.warn('[${name}] init error:', err)
  }
})

watch(() => props.options, (next) => {
  if (inst && typeof inst.update === 'function') inst.update({ ...next })
}, { deep: true })

onBeforeUnmount(() => {
  if (inst && typeof inst.destroy === 'function') inst.destroy()
  inst = null
})

defineExpose({
  replay: () => inst && typeof inst.replay === 'function' && inst.replay(),
  update: (next) => inst && typeof inst.update === 'function' && inst.update(next),
})
</script>
<template>
  <div ref="elRef" class="openui-component" />
</template>
<style scoped>
.openui-component { position: relative; width: 100%; height: 100%; min-height: 360px; }
${css}
</style>
`
}

function printHelp() {
  console.log(`
OpenUI Kit CLI (zero dependencies · npm / pnpm / yarn / bun compatible)

Usage:
  npx @23f2004548/openui-kit <command>
  pnpm dlx @23f2004548/openui-kit <command>
  yarn dlx @23f2004548/openui-kit <command>
  bunx @23f2004548/openui-kit <command>

Environment / Config:
  OPENUI_REGISTRY_URL   Remote base URL (default: https://23f2004548.github.io/openui-kit)

Commands:
  init [--framework vue|html] [--dir src/components] [--registry <url>]
  categories                                           List all categories and counts
  list [category] [--limit 30]                         List components
  search <query> [--limit 20]                          Search components
  info <slug>                                          Show details & install commands
  add <slug> [--format offline|online|vue] [--dir .] [--force]  Install component into your project
  help                                                 Show this help message
`)
}

async function main() {
  if (cmd === 'help' || cmd === '--help' || cmd === '-h') { printHelp(); return }
  const registry = await loadRegistry()
  const items = registry.components

  if (cmd === 'init') {
    const fw = getFlag('framework', 'vue')
    if (fw !== 'vue' && fw !== 'html') {
      console.error(`Invalid --framework "${fw}". Expected "vue" or "html".`)
      process.exit(1)
    }
    const dir = getFlag('dir', fw === 'vue' ? 'src/components/openui' : 'components/openui')
    const regUrl = validateRemoteBase(getFlag('registry', cfg.registryUrl || DEFAULT_REMOTE_BASE))
    const outCfg = { name: 'openui-kit', version: registry.version, framework: fw, componentsDir: dir, defaultFormat: fw === 'vue' ? 'vue' : 'offline', registryUrl: regUrl }
    const out = path.resolve(process.cwd(), 'openui.json')
    fs.writeFileSync(out, JSON.stringify(outCfg, null, 2) + '\n', 'utf8')
    console.log(`Created ${out}`)
    return
  }

  if (cmd === 'categories') {
    const counts = Object.create(null)
    for (const c of items) counts[c.category] = (counts[c.category] || 0) + 1
    const rows = Object.entries(counts).sort((a, b) => b[1] - a[1])
    console.log(`\n${items.length} total components across ${rows.length} categories:\n`)
    for (const [k, v] of rows) console.log(`  ${String(v).padStart(4)}  ${k}`)
    console.log()
    return
  }

  const pos = getPositionalArgs(1)

  if (cmd === 'list') {
    const cat = (pos[0] || '').toLowerCase()
    const limit = Math.max(1, parseInt(getFlag('limit', '30'), 10) || 30)
    const filtered = cat ? items.filter((c) => c.category.toLowerCase().includes(cat) || c.source.toLowerCase().includes(cat)) : items
    console.log(`\nShowing ${Math.min(limit, filtered.length)} of ${filtered.length} components:\n`)
    for (const c of filtered.slice(0, limit)) console.log(`  ${c.slug.padEnd(36)} ${c.category.padEnd(22)} ${c.source}`)
    console.log()
    return
  }

  if (cmd === 'search') {
    const q = (pos[0] || '').toLowerCase()
    const limit = Math.max(1, parseInt(getFlag('limit', '20'), 10) || 20)
    if (!q) { console.error('Usage: openui search <query> [--limit 20]'); process.exit(1) }
    const hits = items.filter((c) => c.slug.toLowerCase().includes(q) || c.title.toLowerCase().includes(q) || c.category.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
    console.log(`\nFound ${hits.length} match(es) for "${q}":\n`)
    for (const c of hits.slice(0, limit)) console.log(`  ${c.slug.padEnd(36)} ${c.title} (${c.category})`)
    console.log()
    return
  }

  if (cmd === 'info') {
    const slug = pos[0]
    const item = items.find((c) => c.slug === slug)
    if (!item) { console.error(`Component not found: ${slug}`); process.exit(1) }
    const pkg = '@23f2004548/openui-kit'
    console.log(`\n${item.title} (${item.slug})`)
    console.log(`Category:    ${item.category}`)
    console.log(`Collection:  ${item.source}`)
    console.log(`Description: ${item.description}`)
    console.log(`\nInstall commands:`)
    console.log(`  npm:   npx ${pkg} add ${item.slug}`)
    console.log(`  pnpm:  pnpm dlx ${pkg} add ${item.slug}`)
    console.log(`  yarn:  yarn dlx ${pkg} add ${item.slug}`)
    console.log(`  bun:   bunx ${pkg} add ${item.slug}`)
    console.log(`  vue:   npx ${pkg} add ${item.slug} --format vue\n`)
    return
  }

  if (cmd === 'add') {
    const slug = pos[0]
    if (!slug) { console.error('Usage: openui add <slug> [--format offline|online|vue] [--dir <path>]'); process.exit(1) }
    const item = items.find((c) => c.slug === slug)
    if (!item) { console.error(`Component not found: ${slug}\nTry: openui search ${slug}`); process.exit(1) }

    if (!SLUG_RE.test(item.slug)) {
      console.error(`Unsafe component slug rejected: ${item.slug}`)
      process.exit(1)
    }
    const format = getFlag('format', cfg.defaultFormat || (item.vuePath ? 'vue' : 'offline'))
    if (!['offline', 'online', 'vue'].includes(format)) {
      console.error(`Invalid --format "${format}". Expected "offline", "online", or "vue".`)
      process.exit(1)
    }
    const force = args.includes('--force')
    const targetDir = path.resolve(process.cwd(), getFlag('dir', cfg.componentsDir || 'src/components/openui'))
    fs.mkdirSync(targetDir, { recursive: true })

    if (format === 'vue') {
      const code = item.vuePath
        ? await readComponentAsset(item.vuePath)
        : wrapHtmlAsVueSfc(await readComponentAsset(item.offlinePath), item)
      const outPath = safeResolveInside(targetDir, `${toPascal(item.slug)}.vue`)
      if (fs.existsSync(outPath) && !force) throw new Error(`Refusing to overwrite existing file (pass --force): ${outPath}`)
      fs.writeFileSync(outPath, code, 'utf8')
      console.log(`Installed Vue SFC -> ${outPath}`)
    } else if (format === 'online') {
      const code = await readComponentAsset(item.onlinePath)
      const outPath = safeResolveInside(targetDir, `${item.slug}.html`)
      if (fs.existsSync(outPath) && !force) throw new Error(`Refusing to overwrite existing file (pass --force): ${outPath}`)
      fs.writeFileSync(outPath, code, 'utf8')
      console.log(`Installed online Vue CDN HTML -> ${outPath}`)
    } else {
      const code = await readComponentAsset(item.offlinePath)
      const outPath = safeResolveInside(targetDir, `${item.slug}-offline.html`)
      if (fs.existsSync(outPath) && !force) throw new Error(`Refusing to overwrite existing file (pass --force): ${outPath}`)
      fs.writeFileSync(outPath, code, 'utf8')
      console.log(`Installed offline HTML -> ${outPath}`)
    }
    return
  }

  printHelp()
}

main().catch((err) => { console.error(err.message || err); process.exit(1) })

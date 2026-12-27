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

const cfg = readConfig()
const REMOTE_BASE = (process.env.OPENUI_REGISTRY_URL || cfg.registryUrl || 'https://23f2004548.github.io/openui-kit').replace(/\/+$/, '')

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

function safeResolveInside(base, relPath) {
  const normalized = path.resolve(base, String(relPath || ''))
  const prefix = base.endsWith(path.sep) ? base : base + path.sep
  if (normalized !== base && !normalized.startsWith(prefix)) {
    throw new Error(`Unsafe component path rejected: ${relPath}`)
  }
  return normalized
}

async function loadRegistry() {
  if (REMOTE_BASE) {
    try {
      const res = await fetch(`${REMOTE_BASE}/registry/index.json`)
      if (res.ok) {
        const data = await res.json()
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
  // 1) Try local repo copy first (instant, works offline) with traversal guard
  const absLocal = safeResolveInside(ROOT, relPath)
  if (fs.existsSync(absLocal)) return fs.readFileSync(absLocal, 'utf8')
  // 2) Fetch from configured remote host (GitHub Pages / Vercel / Cloudflare Pages / GitHub Raw)
  if (REMOTE_BASE) {
    const cleanRel = String(relPath).replace(/^\/+/, '')
    if (cleanRel.includes('..')) throw new Error(`Unsafe remote asset path rejected: ${relPath}`)
    const url = `${REMOTE_BASE}/${cleanRel}`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`)
    return await res.text()
  }
  throw new Error(`File not found locally (${absLocal}). Set OPENUI_REGISTRY_URL or registryUrl in openui.json.`)
}

function toPascal(slug) {
  return slug.split(/[^a-zA-Z0-9]+/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('')
}

function wrapHtmlAsVueSfc(html, item) {
  const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/i)
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)]
  const js = scripts.at(-1)?.[1]?.trim() || ''
  const css = styleMatch?.[1]?.trim() || ''
  return `<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
const elRef = ref(null)
let cleanup = null
onMounted(() => {
  const el = elRef.value
  if (!el) return
  try {
    ${js
      .replace(/document\.getElementById\(["'](?:mount|blob-mount)["']\)/g, 'el')
      .replace(/const inst = (window\.create\w+\()/g, 'const inst = $1')
      .replace(/<\/script>/gi, '<\\/script>')}
    if (typeof inst !== 'undefined' && inst && typeof inst.destroy === 'function') {
      cleanup = () => inst.destroy()
    }
  } catch (err) {
    console.warn('[${toPascal(item.slug)}] init error:', err)
  }
})
onBeforeUnmount(() => { if (typeof cleanup === 'function') cleanup() })
</script>
<template><div ref="elRef" class="openui-component" /></template>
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
  add <slug> [--format offline|online|vue] [--dir .]   Install component into your project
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
    const regUrl = getFlag('registry', cfg.registryUrl || 'https://23f2004548.github.io/openui-kit')
    const outCfg = { name: 'openui-kit', version: registry.version, framework: fw, componentsDir: dir, defaultFormat: fw === 'vue' ? 'vue' : 'offline', registryUrl: regUrl }
    const out = path.resolve(process.cwd(), 'openui.json')
    fs.writeFileSync(out, JSON.stringify(outCfg, null, 2) + '\n', 'utf8')
    console.log(`Created ${out}`)
    return
  }

  if (cmd === 'categories') {
    const counts = {}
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

    const format = getFlag('format', cfg.defaultFormat || (item.vuePath ? 'vue' : 'offline'))
    if (!['offline', 'online', 'vue'].includes(format)) {
      console.error(`Invalid --format "${format}". Expected "offline", "online", or "vue".`)
      process.exit(1)
    }
    const targetDir = path.resolve(process.cwd(), getFlag('dir', cfg.componentsDir || 'src/components/openui'))
    fs.mkdirSync(targetDir, { recursive: true })

    if (format === 'vue') {
      const code = item.vuePath
        ? await readComponentAsset(item.vuePath)
        : wrapHtmlAsVueSfc(await readComponentAsset(item.offlinePath), item)
      const outPath = path.join(targetDir, `${toPascal(item.slug)}.vue`)
      fs.writeFileSync(outPath, code, 'utf8')
      console.log(`Installed Vue SFC -> ${outPath}`)
    } else if (format === 'online') {
      const code = await readComponentAsset(item.onlinePath)
      const outPath = path.join(targetDir, `${item.slug}.html`)
      fs.writeFileSync(outPath, code, 'utf8')
      console.log(`Installed online Vue CDN HTML -> ${outPath}`)
    } else {
      const code = await readComponentAsset(item.offlinePath)
      const outPath = path.join(targetDir, `${item.slug}-offline.html`)
      fs.writeFileSync(outPath, code, 'utf8')
      console.log(`Installed offline HTML -> ${outPath}`)
    }
    return
  }

  printHelp()
}

main().catch((err) => { console.error(err.message || err); process.exit(1) })

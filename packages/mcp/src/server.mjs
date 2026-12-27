#!/usr/bin/env node
/**
 * OpenUI Kit — Zero-dependency stdio MCP Server (JSON-RPC 2.0)
 * Supports local repo files AND remote GitHub Pages / HTTP registry via OPENUI_REGISTRY_URL.
 */
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..', '..')
const LOCAL_REGISTRY_PATH = path.join(ROOT, 'registry', 'index.json')
const REMOTE_BASE = (process.env.OPENUI_REGISTRY_URL || 'https://23f2004548.github.io/openui-kit').replace(/\/+$/, '')

function safeResolveInside(base, relPath) {
  const normalized = path.resolve(base, String(relPath || ''))
  const prefix = base.endsWith(path.sep) ? base : base + path.sep
  if (normalized !== base && !normalized.startsWith(prefix)) {
    throw new Error(`Unsafe asset path rejected: ${relPath}`)
  }
  return normalized
}

let cachedRegistry = null
async function getRegistry() {
  if (cachedRegistry) return cachedRegistry
  if (REMOTE_BASE) {
    try {
      const res = await fetch(`${REMOTE_BASE}/registry/index.json`)
      if (res.ok) {
        const data = await res.json()
        if (data && Array.isArray(data.components)) {
          cachedRegistry = data
          return cachedRegistry
        }
      }
    } catch {}
  }
  cachedRegistry = JSON.parse(fs.readFileSync(LOCAL_REGISTRY_PATH, 'utf8'))
  return cachedRegistry
}

async function readAsset(relPath) {
  const local = safeResolveInside(ROOT, relPath)
  if (fs.existsSync(local)) return fs.readFileSync(local, 'utf8')
  if (REMOTE_BASE) {
    const cleanRel = String(relPath).replace(/^\/+/, '')
    if (cleanRel.includes('..')) throw new Error(`Unsafe remote asset path rejected: ${relPath}`)
    const res = await fetch(`${REMOTE_BASE}/${cleanRel}`)
    if (res.ok) return await res.text()
    throw new Error(`Remote fetch failed (${res.status}): ${relPath}`)
  }
  throw new Error(`Asset missing locally (${relPath}); set OPENUI_REGISTRY_URL.`)
}

const TOOLS = [
  { name: 'list_categories', description: 'List all OpenUI Kit component categories and counts.', inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  {
    name: 'search_components',
    description: 'Search the OpenUI Kit registry by keyword, category, or source pack.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        category: { type: 'string' },
        source: { type: 'string' },
        limit: { type: 'number' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_component',
    description: 'Get metadata, install commands (npm/pnpm/yarn/bun), and optional source code.',
    inputSchema: {
      type: 'object',
      properties: { slug: { type: 'string' }, format: { type: 'string', enum: ['meta', 'offline', 'online', 'vue'] } },
      required: ['slug'],
      additionalProperties: false,
    },
  },
  {
    name: 'install_component',
    description: 'Install an OpenUI Kit component directly into a target directory on disk.',
    inputSchema: {
      type: 'object',
      properties: { slug: { type: 'string' }, targetDir: { type: 'string' }, format: { type: 'string', enum: ['offline', 'online', 'vue'] } },
      required: ['slug', 'targetDir'],
      additionalProperties: false,
    },
  },
]

const toPascal = (slug) => slug.split(/[^a-zA-Z0-9]+/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('')
const textResult = (obj) => ({ content: [{ type: 'text', text: typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2) }] })

async function handleToolCall(name, args = {}) {
  const reg = await getRegistry()
  const items = reg.components
  if (name === 'list_categories') {
    const counts = {}
    for (const c of items) counts[c.category] = (counts[c.category] || 0) + 1
    return textResult({ totalComponents: items.length, categories: counts })
  }
  if (name === 'search_components') {
    const q = String(args.query || '').toLowerCase()
    const cat = String(args.category || '').toLowerCase()
    const src = String(args.source || '').toLowerCase()
    const limit = Math.max(1, Math.min(100, Number(args.limit) || 20))
    const hits = items.filter((c) => (!cat || c.category.toLowerCase().includes(cat)) && (!src || c.source.toLowerCase().includes(src)) && (!q || c.slug.toLowerCase().includes(q) || c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)))
    return textResult({ totalMatches: hits.length, returned: Math.min(limit, hits.length), results: hits.slice(0, limit) })
  }
  if (name === 'get_component') {
    const item = items.find((c) => c.slug === args.slug)
    if (!item) return { isError: true, ...textResult(`Component not found: ${args.slug}`) }
    const fmt = args.format || 'meta'
    const pkg = '@23f2004548/openui-kit'
    const payload = { ...item, install: { npm: `npx ${pkg} add ${item.slug}`, pnpm: `pnpm dlx ${pkg} add ${item.slug}`, yarn: `yarn dlx ${pkg} add ${item.slug}`, bun: `bunx ${pkg} add ${item.slug}` } }
    if (fmt === 'offline') payload.code = await readAsset(item.offlinePath)
    else if (fmt === 'online') payload.code = await readAsset(item.onlinePath)
    else if (fmt === 'vue' && item.vuePath) payload.code = await readAsset(item.vuePath)
    return textResult(payload)
  }
  if (name === 'install_component') {
    const item = items.find((c) => c.slug === args.slug)
    if (!item) return { isError: true, ...textResult(`Component not found: ${args.slug}`) }
    if (!args.targetDir || !String(args.targetDir).trim()) {
      return { isError: true, ...textResult('Missing required argument: targetDir') }
    }
    const dest = path.resolve(String(args.targetDir).trim())
    fs.mkdirSync(dest, { recursive: true })
    const fmt = args.format || (item.vuePath ? 'vue' : 'offline')
    let outFile = ''
    if (fmt === 'vue' && item.vuePath) { outFile = path.join(dest, `${toPascal(item.slug)}.vue`); fs.writeFileSync(outFile, await readAsset(item.vuePath), 'utf8') }
    else if (fmt === 'online') { outFile = path.join(dest, `${item.slug}.html`); fs.writeFileSync(outFile, await readAsset(item.onlinePath), 'utf8') }
    else { outFile = path.join(dest, `${item.slug}-offline.html`); fs.writeFileSync(outFile, await readAsset(item.offlinePath), 'utf8') }
    return textResult({ installed: true, slug: item.slug, format: fmt, file: outFile })
  }
  return { isError: true, ...textResult(`Unknown tool: ${name}`) }
}

const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n')
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
rl.on('line', async (line) => {
  const trimmed = line.trim()
  if (!trimmed) return
  let req; try { req = JSON.parse(trimmed) } catch { return }
  const { id, method, params } = req
  if (method === 'initialize') send({ jsonrpc: '2.0', id, result: { protocolVersion: params?.protocolVersion || '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'openui-kit-mcp', version: '1.0.0' } } })
  else if (method === 'notifications/initialized') {}
  else if (method === 'ping') send({ jsonrpc: '2.0', id, result: {} })
  else if (method === 'tools/list') send({ jsonrpc: '2.0', id, result: { tools: TOOLS } })
  else if (method === 'tools/call') {
    try { send({ jsonrpc: '2.0', id, result: await handleToolCall(params?.name, params?.arguments) }) }
    catch (err) { send({ jsonrpc: '2.0', id, result: { isError: true, ...textResult(err.message) } }) }
  } else if (id !== undefined) send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } })
})

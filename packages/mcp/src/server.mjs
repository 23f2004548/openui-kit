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
const DEFAULT_REMOTE_BASE = 'https://23f2004548.github.io/openui-kit'
const SLUG_RE = /^[a-z0-9-]+$/
const MAX_REGISTRY_BYTES = 5 * 1024 * 1024
const MAX_ASSET_BYTES = 2 * 1024 * 1024
const FETCH_TIMEOUT_MS = 10000

function validateRemoteBase(raw) {
  const cleaned = String(raw || '').trim().replace(/\/+$/, '')
  if (!cleaned) return ''
  let u
  try { u = new URL(cleaned) } catch { throw new Error(`Invalid OPENUI_REGISTRY_URL: ${cleaned}`) }
  const isLocalHttp = u.protocol === 'http:' && ['localhost', '127.0.0.1', '::1', '[::1]'].includes(u.hostname)
  if (u.protocol !== 'https:' && !isLocalHttp) {
    throw new Error(`Insecure OPENUI_REGISTRY_URL rejected (must use https://): ${cleaned}`)
  }
  return cleaned
}

const REMOTE_BASE = validateRemoteBase(process.env.OPENUI_REGISTRY_URL || DEFAULT_REMOTE_BASE)
const ALLOWED_ROOT = process.env.OPENUI_ALLOWED_ROOT ? path.resolve(process.env.OPENUI_ALLOWED_ROOT) : null

function validateRelPath(relPath) {
  let decoded
  try { decoded = decodeURIComponent(String(relPath || '')) } catch { throw new Error(`Malformed asset path: ${relPath}`) }
  const normalized = decoded.replace(/\\/g, '/').replace(/^\/+/, '')
  if (!normalized || normalized.includes('\0') || normalized.split('/').some((seg) => seg === '..' || seg === '.')) {
    throw new Error(`Unsafe asset path rejected: ${relPath}`)
  }
  return normalized
}

function safeResolveInside(base, relPath) {
  const clean = validateRelPath(relPath)
  const resolvedBase = path.resolve(base)
  const normalized = path.resolve(resolvedBase, clean)
  const prefix = resolvedBase.endsWith(path.sep) ? resolvedBase : resolvedBase + path.sep
  if (normalized !== resolvedBase && !normalized.startsWith(prefix)) {
    throw new Error(`Unsafe asset path rejected: ${relPath}`)
  }
  return normalized
}

async function fetchWithLimits(url, maxBytes) {
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), redirect: 'follow' })
  if (!res.ok) return { ok: false, status: res.status, text: '' }
  const cl = Number(res.headers.get('content-length') || '0')
  if (cl > maxBytes) throw new Error(`Remote response too large (${cl} bytes > ${maxBytes})`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length > maxBytes) throw new Error(`Remote response exceeded limit (${buf.length} bytes > ${maxBytes})`)
  return { ok: true, status: res.status, text: buf.toString('utf8') }
}

let cachedRegistry = null
async function getRegistry() {
  if (cachedRegistry) return cachedRegistry
  if (REMOTE_BASE) {
    try {
      const res = await fetchWithLimits(`${REMOTE_BASE}/registry/index.json`, MAX_REGISTRY_BYTES)
      if (res.ok) {
        const data = JSON.parse(res.text)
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
  const cleanRel = validateRelPath(relPath)
  const local = safeResolveInside(ROOT, cleanRel)
  if (fs.existsSync(local)) return fs.readFileSync(local, 'utf8')
  if (REMOTE_BASE) {
    const res = await fetchWithLimits(`${REMOTE_BASE}/${cleanRel}`, MAX_ASSET_BYTES)
    if (res.ok) return res.text
    throw new Error(`Remote fetch failed (${res.status}): ${cleanRel}`)
  }
  throw new Error(`Asset missing locally (${cleanRel}); set OPENUI_REGISTRY_URL.`)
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
      properties: {
        slug: { type: 'string' },
        targetDir: { type: 'string' },
        format: { type: 'string', enum: ['offline', 'online', 'vue'] },
        overwrite: { type: 'boolean' },
      },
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
    const counts = Object.create(null)
    for (const c of items) counts[c.category] = (counts[c.category] || 0) + 1
    return textResult({ totalComponents: items.length, categories: { ...counts } })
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
    if (!SLUG_RE.test(item.slug)) return { isError: true, ...textResult(`Unsafe component slug rejected: ${item.slug}`) }
    if (!args.targetDir || !String(args.targetDir).trim()) {
      return { isError: true, ...textResult('Missing required argument: targetDir') }
    }
    const dest = path.resolve(String(args.targetDir).trim())
    if (ALLOWED_ROOT) {
      const prefix = ALLOWED_ROOT.endsWith(path.sep) ? ALLOWED_ROOT : ALLOWED_ROOT + path.sep
      if (dest !== ALLOWED_ROOT && !dest.startsWith(prefix)) {
        return { isError: true, ...textResult(`targetDir outside OPENUI_ALLOWED_ROOT (${ALLOWED_ROOT})`) }
      }
    }
    fs.mkdirSync(dest, { recursive: true })
    const fmt = args.format || (item.vuePath ? 'vue' : 'offline')
    let fileName = `${item.slug}-offline.html`
    let content = ''
    if (fmt === 'vue' && item.vuePath) { fileName = `${toPascal(item.slug)}.vue`; content = await readAsset(item.vuePath) }
    else if (fmt === 'online') { fileName = `${item.slug}.html`; content = await readAsset(item.onlinePath) }
    else { content = await readAsset(item.offlinePath) }
    const outFile = safeResolveInside(dest, fileName)
    if (fs.existsSync(outFile) && !args.overwrite) {
      return { isError: true, ...textResult(`Refusing to overwrite existing file without overwrite=true: ${outFile}`) }
    }
    fs.writeFileSync(outFile, content, 'utf8')
    return textResult({ installed: true, slug: item.slug, format: fmt, file: outFile })
  }
  return { isError: true, ...textResult(`Unknown tool: ${name}`) }
}

const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n')
async function handleLine(line) {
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
}

let queue = Promise.resolve()
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
rl.on('line', (line) => {
  queue = queue.then(() => handleLine(line)).catch((err) => {
    process.stderr.write(`[openui-mcp] line error: ${err?.message || err}\n`)
  })
})

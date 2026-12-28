import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(__dirname, '..')
const results = []

function record(suite, name, ok, detail = '') {
  results.push({ suite, name, ok, detail })
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${suite} :: ${name}${detail ? ' — ' + detail : ''}`)
}

// 1. JS syntax checks
for (const rel of ['packages/cli/bin/openui.mjs', 'packages/mcp/src/server.mjs', 'web/app.js', 'web/docs.js', 'web/explore.js']) {
  try {
    execFileSync(process.execPath, ['--check', path.join(REPO, rel)], { stdio: 'pipe' })
    record('Syntax', rel, true)
  } catch (e) {
    record('Syntax', rel, false, e.stderr?.toString().trim() || e.message)
  }
}

// 2. Web portal & docs CSP / security hygiene
for (const rel of ['web/index.html', 'web/docs.html', 'web/explore.html']) {
  const html = fs.readFileSync(path.join(REPO, rel), 'utf8')
  const ok =
    !/<script>/.test(html) &&
    /Content-Security-Policy/i.test(html) &&
    /name="referrer" content="no-referrer"/i.test(html) &&
    /\bsandbox="allow-scripts"/i.test(html) &&
    !/target="_blank"(?![^>]*rel="noopener noreferrer")/i.test(html)
  record('Security', `${rel} CSP, sandbox & rel headers`, ok)
}

// 3. Registry vs catalog.js vs filesystem
const reg = JSON.parse(fs.readFileSync(path.join(REPO, 'registry/index.json'), 'utf8'))
const catRaw = fs.readFileSync(path.join(REPO, 'web/catalog.js'), 'utf8')
const cat = JSON.parse(catRaw.replace(/^window\.OPENUI_CATALOG\s*=\s*/, '').replace(/;\s*$/, ''))
record('Registry', 'count parity (registry vs catalog.js)', reg.components.length === cat.components.length, `registry=${reg.components.length}, catalog=${cat.components.length}`)

const slugs = new Set()
let dups = 0, odd = 0, missing = 0
for (const c of reg.components) {
  if (slugs.has(c.slug)) dups++
  slugs.add(c.slug)
  if (!/^[a-z0-9-]+$/.test(c.slug)) odd++
  for (const k of ['offlinePath', 'onlinePath', 'vuePath']) {
    if (c[k] && !fs.existsSync(path.join(REPO, c[k]))) missing++
  }
}
record('Registry', 'unique valid slugs', dups === 0 && odd === 0, `dups=${dups}, odd=${odd}`)
record('Registry', 'all referenced files exist', missing === 0, `missing=${missing}`)

// 4. All component HTML files
const compRoot = path.join(REPO, 'components')
let totalHtml = 0, jsFails = 0, specFails = 0, extOffline = 0, unpinnedVue = 0, brokenRel = 0
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name.endsWith('.html')) {
      totalHtml++
      const s = fs.readFileSync(p, 'utf8')
      const scripts = [...s.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
        .filter((m) => !/\bsrc=/i.test(m[0].slice(0, m[0].indexOf('>'))))
        .map((m) => m[1])
      for (const sc of scripts) {
        if (!sc.trim()) continue
        try { new vm.Script(sc, { filename: e.name }) } catch { jsFails++ }
      }
      const sm = s.match(/const SPEC=(\{.*?\});/)
      if (sm) {
        try { JSON.parse(sm[1]) } catch { specFails++ }
      }
      // Only an exact pinned GSAP or Three.js bundle contains license and XML namespace URLs.
      // Check all other inline code and markup, including changes to the vendor block.
      const offlineContent = s.replace(/<script>([\s\S]*?)<\/script>/g, (block, js) =>
        ['96c01b81f44a3290e2b4532f55e2c9534b2adc43273a19f3756b2cb41f0fd0b6', '73439d58a78b99f48cd8855fcaee68802388a28fff2332f02a3f5bfc42bb92cd'].includes(createHash('sha256').update(js.replaceAll('\r', '')).digest('hex')) ? '' : block)
      if (e.name.endsWith('-offline.html') && /https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(offlineContent)) extOffline++
      if (/unpkg\.com\/vue@3\//.test(s) || (/unpkg\.com\/vue@/.test(s) && !/integrity="sha384-/.test(s))) unpinnedVue++
      if (e.name === 'index.html') {
        for (const m of s.matchAll(/(?:src|href)=["']([^"']+)["']/gi)) {
          const u = m[1]
          if (/^(https?:|#|data:|mailto:|javascript:)/.test(u) || u.includes('${')) continue
          if (!fs.existsSync(path.resolve(path.dirname(p), u.split('?')[0].split('#')[0]))) brokenRel++
        }
      }
    }
  }
}
walk(compRoot)
record('Components', 'all HTML JS syntax valid', jsFails === 0, `${totalHtml - jsFails}/${totalHtml}`)
record('Components', 'all SPEC JSON valid', specFails === 0, `fails=${specFails}`)
record('Components', 'offline HTML zero external URLs', extOffline === 0, `leaks=${extOffline}`)
record('Components', 'online Vue CDN pinned + SRI', unpinnedVue === 0, `unpinned=${unpinnedVue}`)
record('Components', 'pack index relative links valid', brokenRel === 0, `broken=${brokenRel}`)

// 5. CLI functional + security tests (offline-safe via unreachable localhost fallback)
const CLI = path.join(REPO, 'packages/cli/bin/openui.mjs')
const cliTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openui-ci-cli-'))
const cliEnv = { ...process.env, OPENUI_REGISTRY_URL: 'http://127.0.0.1:1' }
try {
  const rCat = spawnSync(process.execPath, [CLI, 'categories'], { cwd: cliTmp, encoding: 'utf8', env: cliEnv })
  record('CLI', 'categories (local fallback)', rCat.status === 0 && rCat.stdout.includes('1436'))

  const rBadHttp = spawnSync(process.execPath, [CLI, 'categories'], { cwd: cliTmp, encoding: 'utf8', env: { ...process.env, OPENUI_REGISTRY_URL: 'http://evil.example.com' } })
  record('CLI', 'rejects insecure http:// registry', rBadHttp.status !== 0 && /https/i.test(rBadHttp.stderr))

  const rBadFmt = spawnSync(process.execPath, [CLI, 'add', 'ai-fluid-blob', '--format', 'react'], { cwd: cliTmp, encoding: 'utf8', env: cliEnv })
  record('CLI', 'rejects invalid --format', rBadFmt.status !== 0)

  const rAdd1 = spawnSync(process.execPath, [CLI, 'add', 'ai-code-block', '--format', 'offline'], { cwd: cliTmp, encoding: 'utf8', env: cliEnv })
  const rAdd2 = spawnSync(process.execPath, [CLI, 'add', 'ai-code-block', '--format', 'offline'], { cwd: cliTmp, encoding: 'utf8', env: cliEnv })
  const rAdd3 = spawnSync(process.execPath, [CLI, 'add', 'ai-code-block', '--format', 'offline', '--force'], { cwd: cliTmp, encoding: 'utf8', env: cliEnv })
  record('CLI', 'refuses overwrite without --force & allows with --force', rAdd1.status === 0 && rAdd2.status !== 0 && rAdd3.status === 0)

  const vueDir = path.join(cliTmp, 'vue')
  const rVue = spawnSync(process.execPath, [CLI, 'add', 'ai-code-block', '--format', 'vue', '--dir', vueDir], { cwd: cliTmp, encoding: 'utf8', env: cliEnv })
  const vueCode = fs.existsSync(path.join(vueDir, 'AiCodeBlock.vue')) ? fs.readFileSync(path.join(vueDir, 'AiCodeBlock.vue'), 'utf8') : ''
  record('CLI', 'wrapped Vue SFC strips demo DOM lookups', rVue.status === 0 && vueCode.length > 0 && !vueCode.includes('getElementById("mount")') && !vueCode.includes("getElementById('controls')"))
} finally {
  fs.rmSync(cliTmp, { recursive: true, force: true })
}

// 6. MCP serialized JSON-RPC 2.0 + security tests
const MCP = path.join(REPO, 'packages/mcp/src/server.mjs')
const mcpTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'openui-ci-mcp-'))
const mcpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'openui-ci-out-'))
try {
  const rBadMcp = spawnSync(process.execPath, [MCP], { input: '', encoding: 'utf8', env: { ...process.env, OPENUI_REGISTRY_URL: 'http://evil.example.com' } })
  record('MCP', 'rejects insecure http:// registry', rBadMcp.status !== 0 && /https/i.test(rBadMcp.stderr))

  const reqs = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'ci', version: '1.0' } } },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'install_component', arguments: { slug: 'ai-code-block', format: 'offline', targetDir: mcpOut } } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'install_component', arguments: { slug: 'ai-code-block', format: 'offline', targetDir: mcpTmp } } },
    { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'install_component', arguments: { slug: 'ai-code-block', format: 'offline', targetDir: mcpTmp } } },
    { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'install_component', arguments: { slug: 'ai-code-block', format: 'offline', targetDir: mcpTmp, overwrite: true } } },
  ]
  const proc = spawnSync(process.execPath, [MCP], {
    input: reqs.map((q) => JSON.stringify(q)).join('\n') + '\n',
    encoding: 'utf8',
    env: { ...process.env, OPENUI_REGISTRY_URL: 'http://127.0.0.1:1', OPENUI_ALLOWED_ROOT: mcpTmp },
  })
  const map = new Map()
  for (const line of (proc.stdout || '').split('\n').filter(Boolean)) {
    try { const o = JSON.parse(line); if (o.id !== undefined) map.set(o.id, o) } catch {}
  }
  record('MCP', 'initialize & tools/list (4 tools)', map.get(1)?.result?.serverInfo?.name === 'openui-kit-mcp' && (map.get(2)?.result?.tools || []).length === 4)
  record('MCP', 'blocks install outside OPENUI_ALLOWED_ROOT', Boolean(map.get(3)?.result?.isError))
  record('MCP', 'serialized install -> block overwrite -> allow overwrite', !map.get(4)?.result?.isError && Boolean(map.get(5)?.result?.isError) && !map.get(6)?.result?.isError)
} finally {
  fs.rmSync(mcpTmp, { recursive: true, force: true })
  fs.rmSync(mcpOut, { recursive: true, force: true })
}

const failed = results.filter((r) => !r.ok).length
console.log(`\nSUMMARY: ${results.length - failed} PASSED, ${failed} FAILED (out of ${results.length} checks)`)
process.exit(failed ? 1 : 0)

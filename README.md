# OpenUI Kit

[![CI](https://github.com/23f2004548/openui-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/23f2004548/openui-kit/actions/workflows/ci.yml)
[![Deploy Pages](https://github.com/23f2004548/openui-kit/actions/workflows/pages.yml/badge.svg)](https://github.com/23f2004548/openui-kit/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Free, MIT-licensed open-source UI component platform containing **2,212+ unique clean-room components** with:

- **Self-contained Web Portal (`web/index.html`)** — Lightswind/OriginKit-style searchable catalog with live interactive iframe previews, package manager switcher, and MCP config generator.
- **Full Documentation Site (`web/docs.html`)** — 13-page Lightswind / shadcn / Vue-inspired docs with `Ctrl+K` docs + component search, global PM tabs, API tables, and strict CSP.
- **Zero-Dependency CLI (`packages/cli/bin/openui.mjs`)** — Supports **npm (`npx`)**, **pnpm (`pnpm dlx`)**, **yarn (`yarn dlx`)**, and **bun (`bunx`)**. Fetches from your GitHub Pages URL automatically (with local repo fallback!).
- **Zero-Dependency stdio MCP Server (`packages/mcp/src/server.mjs`)** — Works with **Antigravity**, **Claude Desktop**, **Cursor**, **Windsurf**, **Cline**, **Zed**, and **VS Code Copilot**.
- **Auto GitHub Pages Workflow (`.github/workflows/pages.yml`)** — Pushing to `main` automatically publishes the website, docs, `registry/index.json`, and all 4,400+ HTML files free on GitHub Pages.

**Live Portal:** https://23f2004548.github.io/openui-kit/  
**Live Docs:** https://23f2004548.github.io/openui-kit/docs.html

## Quick Start

### 1. Local development
Serve locally (bound to `127.0.0.1` only):
```bash
npm run web
```

### 2. GitHub Pages (auto-deploys website + remote registry)
Pushing to `main` runs `.github/workflows/pages.yml` and publishes to:
`https://23f2004548.github.io/openui-kit/`

### 3. Publish CLI + MCP to npm (~92 kB gzipped!)
```bash
npm login
npm publish --access public
```
*(Because `"files"` excludes `components/`, the npm package stays tiny while fetching all 2,212 components live from GitHub Pages.)*

Friends can then run from anywhere:
```bash
npx @23f2004548/openui-kit init --framework vue --registry https://23f2004548.github.io/openui-kit
npx @23f2004548/openui-kit add ai-fluid-blob --format vue
pnpm dlx @23f2004548/openui-kit add ai-fluid-blob
yarn dlx @23f2004548/openui-kit add ai-fluid-blob
bunx @23f2004548/openui-kit add ai-fluid-blob
```

## Community & Security

- [Contributing Guide](./CONTRIBUTING.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [Security Policy](./SECURITY.md)
- [Changelog](./CHANGELOG.md)

## License
MIT © 2026 OpenUI Kit Contributors

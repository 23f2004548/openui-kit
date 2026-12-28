# OpenUI Kit

[![CI](https://github.com/23f2004548/openui-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/23f2004548/openui-kit/actions/workflows/ci.yml)
[![Deploy Pages](https://github.com/23f2004548/openui-kit/actions/workflows/pages.yml/badge.svg)](https://github.com/23f2004548/openui-kit/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/23f2004548/openui-kit/blob/main/LICENSE)

OpenUI Kit provides a CLI and MCP server for a catalog of 1,436 components.

- **Self-contained Web Portal (`web/index.html`)** — Searchable catalog with live interactive iframe previews, package manager switcher, and MCP config generator.
- **Full Documentation Site (`web/docs.html`)** — 13-page Lightswind / shadcn / Vue-inspired docs with `Ctrl+K` docs + component search, global PM tabs, API tables, and strict CSP.
- **Zero-Dependency CLI (`packages/cli/bin/openui.mjs`)** — Supports **npm (`npx`)**, **pnpm (`pnpm dlx`)**, **yarn (`yarn dlx`)**, and **bun (`bunx`)**. Fetches from your GitHub Pages URL automatically (with local repo fallback!).
- **Zero-Dependency stdio MCP Server (`packages/mcp/src/server.mjs`)** — Works with **Antigravity**, **Claude Desktop**, **Cursor**, **Windsurf**, **Cline**, **Zed**, and **VS Code Copilot**.
- **Auto GitHub Pages Workflow (`.github/workflows/pages.yml`)** — Pushing to `main` automatically publishes the website, docs, `registry/index.json`, and the component previews free on GitHub Pages.

**Live Portal:** https://23f2004548.github.io/openui-kit/  
**Live Docs:** https://23f2004548.github.io/openui-kit/docs.html

## Quick Start

The package includes the CLI, the MCP server and a catalog snapshot. It downloads selected component files from the [live registry](https://23f2004548.github.io/openui-kit/registry/index.json).

Use Node.js 18 or newer. From your project directory, run the following commands.

```bash
npx @datasatyam/openui-kit init --framework vue
npx @datasatyam/openui-kit add ai-fluid-blob --format vue
```

### MCP server

```bash
npm install --save-dev @datasatyam/openui-kit
npx openui-mcp
```

### GitHub Packages

The GitHub Packages build uses the repository owner's scope. Authenticate with GitHub Packages before installing it.

```bash
npm install @23f2004548/openui-kit --registry=https://npm.pkg.github.com
```

## Community and security

- [Contributing guide](https://github.com/23f2004548/openui-kit/blob/main/CONTRIBUTING.md)
- [Security policy](https://github.com/23f2004548/openui-kit/blob/main/SECURITY.md)
- [Changelog](https://github.com/23f2004548/openui-kit/blob/main/CHANGELOG.md)

## License

MIT © 2026 OpenUI Kit Contributors

Third-party CAD studies have [individual licenses and source notes](https://github.com/23f2004548/openui-kit/tree/main/cad-source). Their geometry is not bundled in the npm package.

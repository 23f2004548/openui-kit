# Changelog

All notable changes to **OpenUI Kit** are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-27

### Added
- **2,212 unique clean-room components** across 7 packs (`handcrafted`, `lightswind-10`, `lightswind-20`, `lightswind-50`, `lightswind-200`, `lightswind-1000`, `originkit`) and 44 categories.
- **Web Portal (`web/index.html`)** with live sandboxed iframe previews, dynamic pack/category filters, package manager switcher, and MCP config generator.
- **13-page Documentation site (`web/docs.html`)** with `Ctrl+K` / `⌘K` Docs + Component search, scroll-spy TOC, heading anchor links, Back/Forward history, `localStorage` PM persistence, and all 13 engine API tables.
- **Zero-dependency CLI (`packages/cli/bin/openui.mjs`)** for `npm`, `pnpm`, `yarn`, and `bun`, including clean mount-only Vue SFC wrapping (`--format vue`).
- **Zero-dependency stdio MCP server (`packages/mcp/src/server.mjs`)** exposing `list_categories`, `search_components`, `get_component`, and `install_component`.
- **Automated test suite (`tests/run-tests.mjs`)**, GitHub Actions CI (`.github/workflows/ci.yml`), GitHub Pages deploy (`.github/workflows/pages.yml`), Dependabot, `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, issue/PR templates, `robots.txt`, and `sitemap.xml`.

### Security
- Strict CSP (`script-src 'self'`), `Referrer-Policy: no-referrer`, opaque-origin `sandbox="allow-scripts"` preview iframes, and `rel="noopener noreferrer"` on external links.
- Pinned `vue@3.5.48` with SHA-384 Subresource Integrity across all 2,212 online HTML files.
- HTTPS-only remote registry enforcement, request timeouts and byte-size caps, strict slug validation, URL-decoded traversal protection, overwrite guards (`--force` / `overwrite: true`), `OPENUI_ALLOWED_ROOT` MCP confinement, and SHA-pinned GitHub Actions.

### Fixed
- Serialized MCP stdio JSON-RPC request queue to eliminate concurrent write races.
- Fixed fake copy button in `ai:code` (286 files), in-place `calc` slider updates (258 files), stroke/neon text color sync (440 files), WebGL cleanup & fallback (1,054 files), and pointer listener leaks (1,064 files).

# Contributing to OpenUI Kit

Thank you for contributing to **OpenUI Kit**! Every contribution must keep the library **free, MIT-licensed, offline-first, and secure**.

## Local Setup

Requires **Node.js 18+** (tested on Node 22). No `npm install` is needed — the CLI, MCP server, web portal, docs, and test suite are zero-dependency.

```bash
git clone https://github.com/23f2004548/openui-kit.git
cd openui-kit
npm test        # runs syntax, CSP, registry, 4,430 HTML, CLI & MCP checks
npm run web     # serves locally on http://127.0.0.1:4321
```

## Contribution Rules

1. **Clean-room & MIT only:** Do not submit proprietary or paid source code. Components must be original creations licensed under MIT.
2. **Offline-first:** Every `*-offline.html` file must contain **zero** external network URLs (`http://` / `https://`, except the XML SVG namespace).
3. **Pinned CDN + SRI:** Online Vue 3 HTML files must pin an exact Vue version with a verified SHA-384 `integrity` hash and `crossorigin="anonymous"`.
4. **Strict CSP:** Keep portal and docs JavaScript/CSS external (no inline `<script>` tags, no `eval`/`new Function`).
5. **Run checks before opening a PR:** `npm test` and `npm pack --dry-run` must pass.

## Reporting Bugs & Security Issues

- General bugs & feature requests: use the GitHub Issue Templates.
- Security vulnerabilities: **do not** open a public issue — follow [SECURITY.md](./SECURITY.md).

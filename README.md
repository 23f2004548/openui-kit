# OpenUI Kit

Free, MIT-licensed open-source UI component platform containing **2,212+ unique clean-room components** with:

- **Self-contained Web Portal (`web/index.html`)** — Lightswind/OriginKit-style searchable catalog with live interactive iframe previews, package manager switcher, and MCP config generator.
- **Zero-Dependency CLI (`packages/cli/bin/openui.mjs`)** — Supports **npm (`npx`)**, **pnpm (`pnpm dlx`)**, **yarn (`yarn dlx`)**, and **bun (`bunx`)**. Fetches from your GitHub Pages URL automatically (with local repo fallback!).
- **Zero-Dependency stdio MCP Server (`packages/mcp/src/server.mjs`)** — Works with **Antigravity**, **Claude Desktop**, **Cursor**, **Windsurf**, **Cline**, **Zed**, and **VS Code Copilot**.
- **Auto GitHub Pages Workflow (`.github/workflows/pages.yml`)** — Pushing to `main` automatically publishes the website, `registry/index.json`, and all 4,400+ HTML files free on GitHub Pages.

## Final 3 Commands to Publish Live for Friends

### 1. Replace placeholder username
Replace `YOUR_USERNAME` / `@your-username` in:
- `package.json`
- `packages/cli/bin/openui.mjs`
- `packages/mcp/src/server.mjs`
- `web/index.html`

### 2. Push to GitHub (auto-deploys website + remote registry!)
Create an empty public GitHub repository named `openui-kit`, then run:
```bash
cd openui-kit
git add .
git commit -m "feat: initial OpenUI Kit release (2,212 components, CLI, MCP, Pages)"
git remote add origin https://github.com/23f2004548/openui-kit.git
git push -u origin main
```
Enable **Settings → Pages → Source: GitHub Actions**. Your live site & remote registry will be at:
`https://23f2004548.github.io/openui-kit/`

### 3. Publish CLI + MCP to npm (~20 KB package!)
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

## License
MIT © 2026 OpenUI Kit Contributors

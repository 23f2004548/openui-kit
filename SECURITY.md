# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `1.x` (`main`) | Yes |

## Reporting a Vulnerability

If you discover a security vulnerability in **OpenUI Kit** (the web portal, CLI, MCP server, or component files), please do **not** open a public issue with exploit details.

Instead, report it privately via GitHub **Security Advisories**:
1. Go to `https://github.com/23f2004548/openui-kit/security/advisories/new`
2. Include a clear description, affected file(s), and reproduction steps.

We aim to acknowledge reports within 72 hours and ship a fix as promptly as possible.

## Security Design Notes

- **Static Portal:** Hosted on GitHub Pages with no backend, database, auth, or user uploads. Uses strict CSP (`script-src 'self'`), `Referrer-Policy: no-referrer`, sandboxed preview iframes, and `rel="noopener noreferrer"` on external links.
- **CDN Integrity:** Online Vue 3 HTML files pin an exact version of Vue with a SHA-384 Subresource Integrity (`integrity`) hash.
- **CLI & MCP Guards:** Enforces HTTPS remote registry URLs (with `localhost` exception), request timeouts and byte-size caps, strict slug validation (`/^[a-z0-9-]+$/`), path-traversal protection (`safeResolveInside`), overwrite protection (`--force` / `overwrite: true`), and optional `OPENUI_ALLOWED_ROOT` confinement for MCP installs.

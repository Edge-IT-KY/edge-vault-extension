# Edge IT Vault client portal pages

Web versions of the user guides in `docs/guides/`, for clients to read online:

| Page | What it covers |
| --- | --- |
| `index.html` | Overview, the four setup steps, printable guides |
| `install.html` | Install and pin the extension in Chrome or Edge |
| `sign-in.html` | Accept the invitation and sign in, with email and master password or with a work account (single sign-on) |
| `import.html` | Export browser passwords to CSV, import, delete the CSV |
| `emergency-access.html` | Optional emergency access to vault-recovery@edgeitky.com |
| `help.html` | Common questions and contact details |

Build the uploadable site with `node scripts/edge/build-portal.mjs`. It writes `dist/portal/` with these pages plus the PDFs from
`docs/guides/pdf/` under `pdf/`, and fails if a local link is broken. The output is plain static files with relative links, so it can
be served from any folder (for example `edgeitky.com/vault/`) on Cloudflare Pages or any other static host.

When a step changes, update both the guide in `docs/guides/` (then `node scripts/edge/build-guides.mjs` for the PDF) and the matching
page here. Keep third-party logos and product names off these pages; say "work account".

**Update (2026-12-04):** the published pages at https://edgeitky.com/vault/ now use the website's own header, footer and styles and live in the edgeitky-site repo (`site/vault/`). Edit them there. The pages in this folder keep the original standalone look and are no longer what gets published; `docs/guides/` stays the source for the printable PDFs.

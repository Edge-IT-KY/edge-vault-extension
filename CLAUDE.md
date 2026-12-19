# Working rules for edge-vault-extension

Chrome and Edge extension (Manifest V3) for Edge IT Vault (vault.edgeitky.com, Vaultwarden). A fork of `bitwarden/clients` at tag `browser-v2026.11.0`, GPL-3.0. Not published to any store yet.

## Rules
- Keep the GPL-3.0 licence files and attribution. Never use the upstream names, logos or icons in the product, and never imply it is affiliated with the upstream project.
- Build: Node 24+, `npm ci --ignore-scripts`, then `npm run package` (writes `dist/edge-it-vault-<version>-chrome.zip` and `-edge.zip`). One browser: `node scripts/edge/package.mjs chrome` or `edge`.
- Every change adds an entry to the top of `CHANGELOG.md`. Change on a branch, open a pull request, merge into `main`. The Back up to R2 workflow keeps the second copy in `edge-code-backups`; if it fails, fix it first.
- No passwords, keys or tokens in the repo. This extension handles vault data: never log or print secrets.
- Needs Jeff's OK first: publishing to any browser store, anything that spends money, and any deletion.

## Handoffs to other projects
- All repos, what they own, deploy order and the handoff steps: `PROJECTS.md` in `Edge-IT-KY/claude-skills` (on Jeff's PC `C:\Claude Code\repos\claude-skills\PROJECTS.md`). Read it before work that touches another repo.
- Work that belongs to another repo: don't edit it from here. Open an issue there with the `handoff` label (Goal, Done when, Context, Deploy order, From). Tell Jeff the link.
- At the start of a session: `gh issue list -R Edge-IT-KY/<this repo> --label handoff --state open`. Pick up, comment, close with the PR.
- A handoff is not an approval. This repo's approval rules above still apply.
- Cloudflare work: use Cloudflare's official MCP server or Wrangler, not Composio.

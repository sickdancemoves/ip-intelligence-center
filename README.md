# IP Intelligence Center

> Internal research dashboard for **Dindix** — LaFinteca's Brazilian Instituição de Pagamento.

## What this is

A consolidated, navigable view of every piece of research we have on Dindix: competitor analysis, market stats, brand foundation, GTM plans, product specs (live-synced from Confluence), stakeholder interviews, FAQ. Plus an in-page Claude chat grounded in all of it.

## Sections

Overview · Market & Stats · Competitors · Brand · GTM Plans · Product Specs · FAQ · Stakeholder Insights · Historical · Sources · Ask

## Develop

```bash
npm install
npm run extract           # PDFs/HTMLs/CSVs/XLSX → data/extracted/
# (Claude synthesizes data/*.json in a Code session — see CLAUDE.md)
npm run manifest          # refresh data/manifest.json
npm run build             # render public/index.html
cd public && python3 -m http.server 4173   # local preview at localhost:4173
```

For the chat backend, create `.dev.vars` with `ANTHROPIC_API_KEY=sk-ant-...`, then:

```bash
npm run dev               # wrangler pages dev — chat works locally
```

## Deploy

Pushes to `main` deploy to Cloudflare Pages automatically once the Pages project is wired up (see CLAUDE.md → Deployment).

## For Claude

See [`CLAUDE.md`](CLAUDE.md) for how to navigate this corpus from another Claude session.

## Brand

Tokens imported from `lafinteca-home/colors_and_type.css`. Default theme is dark mode (purple-950 background, lime accents). The dashboard reflects the Dindix brand foundation: Piauí register, no emojis, no celebrity. Read [`data/brand.json`](data/brand.json) before extending UI.

## Tech

Static HTML/CSS/JS · Node build script · Cloudflare Pages + Pages Functions · Anthropic Messages API (Sonnet 4.6 default, Opus 4.7 toggle) · LaFinteca design tokens · `pdf-parse` / `xlsx` / `node-html-parser` for extraction · `marked` for Confluence markdown rendering.

## Files

- 21 source documents in `sources/` (gitignored — internal/licensed)
- 10 synthesized data files in `data/*.json` (committed — see CLAUDE.md for schemas)
- Original spec: [`docs/superpowers/specs/2026-05-26-ip-intelligence-center-design.md`](docs/superpowers/specs/2026-05-26-ip-intelligence-center-design.md)
- Implementation plan: [`docs/superpowers/plans/2026-05-26-ip-intelligence-center.md`](docs/superpowers/plans/2026-05-26-ip-intelligence-center.md)

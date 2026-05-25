# IP Intelligence Center — Design Spec

**Date:** 2026-05-26
**Owner:** Diego Ampuero (`sickdancemoves`)
**Repo (to be created):** `sickdancemoves/ip-intelligence-center`
**Status:** Draft pending user approval

---

## 1. Purpose

A private-feeling but publicly-hosted intelligence dashboard that consolidates all research for **Dindix**, LaFinteca's new Brazilian Instituição de Pagamento. The dashboard is the single source of truth for competitor intel, market statistics, brand development, GTM plans, and product specs, with an in-page Claude chat for analytical questions ("compare this new competitor", "what do we know about pricing in fintech X?").

The repo doubles as a knowledge base that parallel Claude sessions (claude.ai or other Claude Code instances) can browse to answer questions or work on adjacent Dindix tickets.

## 2. Non-goals

- **Not a CMS.** No in-browser editing of research. Research lives in files; the dashboard is read-only after ingest.
- **Not a real-time data system.** No live BCB API pulls, no scraping cron. Refreshes are manual: drop files → re-run ingest → redeploy.
- **Not multi-tenant.** Single dashboard, single org.
- **Not authenticated.** Public URL by user choice; cost protection comes from rate-limit + budget caps, not auth.
- **No RAG vector store in v1.** Keyword/section retrieval is enough for the corpus size; revisit if it grows past ~500 documents.

## 3. Architecture (Approach A — Static + Worker + Synthesis JSON)

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser                                                         │
│  ┌────────────────────┐    ┌────────────────────────────────┐  │
│  │  Dashboard (HTML)  │◄──►│  Chat panel (fetch /api/chat)  │  │
│  └─────────┬──────────┘    └───────────────┬────────────────┘  │
└────────────┼─────────────────────────────────┼──────────────────┘
             ▼                                  ▼
   ┌──────────────────┐              ┌───────────────────────┐
   │ Cloudflare Pages │              │  Pages Function       │
   │ (static /public) │              │  /api/chat.js         │
   └──────────────────┘              │  - rate-limit (KV)    │
                                     │  - load /data context │
                                     │  - call Anthropic     │
                                     │  - stream SSE back    │
                                     └──────────┬────────────┘
                                                ▼
                                     ┌───────────────────────┐
                                     │  Anthropic API        │
                                     │  (Cloudflare AI       │
                                     │   Gateway w/ budget)  │
                                     └───────────────────────┘

   Build pipeline (local, manual):
   sources/ ── ingest.mjs ──► data/*.json ── build.mjs ──► public/
              (Claude-classified)              (renders)

   Confluence sync (local, manual):
   Atlassian MCP ── confluence-sync.mjs ──► data/confluence-*.json
```

### Deploy flow
1. `npm run build` locally (or in GitHub Actions) — populates `public/`
2. Push to `main` → Cloudflare Pages auto-deploys from the repo
3. Pages Functions in `functions/` deploy alongside as Workers

## 4. Repo layout

```
ip-intelligence-center/
├── public/
│   ├── index.html             # single-page dashboard
│   ├── styles.css             # imports from lf-design tokens
│   ├── app.js                 # nav, search, chat client
│   └── assets/                # icons, logos, charts
├── functions/
│   ├── api/
│   │   ├── chat.js            # POST /api/chat — Anthropic proxy
│   │   └── health.js          # GET  /api/health — status
│   └── _middleware.js         # IP rate-limit, CORS
├── data/                      # processed JSON — committed
│   ├── manifest.json          # canonical index — schema in §6
│   ├── competitors.json
│   ├── statistics.json
│   ├── gtm-plans.json
│   ├── brand.json
│   ├── timeline.json
│   ├── confluence-product-specs.json
│   ├── glossary.json
│   └── overview.json
├── sources/                   # raw research — GITIGNORED
│   └── (IP Research 2026 contents)
├── scripts/
│   ├── ingest.mjs             # /sources → /data (Claude-classified)
│   ├── confluence-sync.mjs    # Atlassian MCP → /data/confluence-*.json
│   ├── build.mjs              # /data + partials → /public/index.html
│   └── classify-prompt.md     # system prompt for the ingest classifier
├── partials/
│   ├── header.html
│   ├── sidebar.html
│   ├── section-*.html         # one per dashboard section
│   └── chat.html
├── design-tokens/
│   └── lf-tokens.css          # copied/adapted from lafinteca-home
├── docs/
│   └── superpowers/specs/2026-05-26-ip-intelligence-center-design.md
├── CLAUDE.md                  # navigation map for parallel Claude sessions
├── README.md
├── wrangler.toml              # Pages Functions config + AI Gateway binding
├── .gitignore                 # excludes sources/, .env, node_modules
└── package.json
```

## 5. Dashboard sections (left-rail nav)

| # | Section | What it shows | Data source |
|---|---|---|---|
| 1 | **Overview** | Dindix elevator, 6 KPIs strip, 5 timeline beats, "what we're sure of / what we're still validating" panels | `overview.json` (hand-curated after ingest) |
| 2 | **Market & Stats** | BR payments TAM/SAM, PIX adoption curve, BCB licensing landscape, key charts. Bulk from `LF Marketing - B2B Digital Bank Research v2.pdf`. | `statistics.json` |
| 3 | **Competitors** | Card grid → click → comparison drawer with positioning, pricing, weaknesses. Embeds pre-existing channel reports (asaas, cora, conta-simples, nubank, stone) + competitive matrix CSV. | `competitors.json` |
| 4 | **Brand** | Logo evolution, color/voice exploration, naming notes, visual moodboard. Brand Guidelines PDF + foundation + platform views + photo direction + Figma link. | `brand.json` |
| 5 | **GTM Plans** | Phased launch (T-6mo, T-3mo, launch, +30d, +90d), channels, narrative. From `Dindix_GTM_Plan_LaFinteca.pdf`. | `gtm-plans.json` |
| 6 | **Product Specs** | Live snapshot of Confluence Dindix PJ Specs page, sectioned and searchable | `confluence-product-specs.json` |
| 7 | **FAQ** | Live Dindix FAQ rendered from `FAQ Dindix 25052026.xlsx`, searchable by question | `faq.json` |
| 8 | **Stakeholder Insights** | Internal team perspectives — synthesized from Questionario_Stakeholders V2 (Omar), V3 (Diego), V4 (Dima). Side-by-side or aggregated view. | `stakeholders.json` |
| 9 | **Historical** | Decision/research milestones with links to source artifacts | `timeline.json` |
| 10 | **Sources** | Full index of every original doc, tagged by section, with raw-file links | derived from `manifest.json` |
| 11 | **Ask** | Full-page chat with Claude grounded in all `/data` | calls `/api/chat` |

Chat is also available as a floating panel from any section.

### Initial corpus inventory (added after folder access granted)
21 files, 27 MB total in `~/IP Research 2026/` (will be moved to `sources/`):
- **7 PDFs** — brand guidelines, brand foundation, GTM plan, market research (12.9 MB), 3 stakeholder questionarios
- **9 HTMLs** — 5 competitor channel reports, 3 brand views, 1 photo direction (8 MB, image-heavy)
- **2 CSVs** — competitive matrix, brand platform matrix
- **1 XLSX** — FAQ
- **1 PPTX** — GTM plan (dup of PDF)
- **1 FIG** — Dindix landing page (binary; link only)

## 6. `manifest.json` schema (the cornerstone file)

```jsonc
{
  "version": "1.0",
  "generated_at": "2026-05-26T...",
  "sections": {
    "competitors": {
      "title": "Competitors",
      "summary": "12 Brazilian payment institutions analyzed across 8 dimensions...",
      "data_file": "data/competitors.json",
      "record_count": 12,
      "source_files": ["sources/competitors/nubank.pdf", "..."],
      "keywords": ["pix", "fintech", "neobank", "ip", "bcb"]
    },
    "...": { "...": "..." }
  },
  "documents": [
    {
      "id": "comp-nubank-2026q1",
      "title": "Nubank — Q1 2026 product update analysis",
      "section": "competitors",
      "source_file": "sources/competitors/nubank-q1.pdf",
      "summary": "Two-sentence summary of what this doc says.",
      "tags": ["nubank", "pricing", "pj"],
      "extracted_text_preview": "First 500 chars..."
    }
  ]
}
```

**Two consumers, one file:**
1. The chat Worker reads `manifest.json` + relevant section JSON to build context for each Claude call.
2. Parallel Claude sessions (claude.ai or another Claude Code) read `manifest.json` first via the GitHub integration to navigate the corpus before answering Dindix-adjacent questions.

## 7. Chat backend (`functions/api/chat.js`)

**Request shape:**
```json
POST /api/chat
{
  "messages": [{ "role": "user", "content": "Compare Mercado Pago vs Asaas on PJ pricing" }],
  "section_hint": "competitors"   // optional, narrows retrieval
}
```

**Worker logic:**
1. **Rate-limit check** — KV lookup on `ratelimit:<ip>`, max 15 msgs / rolling hour. 429 if exceeded.
2. **Retrieval** — Load `data/manifest.json` always. If `section_hint` is set, load that section's JSON. Otherwise simple keyword match across section summaries picks top 2 sections.
3. **System prompt** — Templated: "You are the IP Intelligence Center analyst for Dindix. Here is what we know: [section summaries + retrieved JSON]. Cite source files by their `source_file` field. If asked about something not in the data, say so explicitly and offer to research."
4. **Anthropic call** — `claude-sonnet-4-6` by default (fast + cheap), with a UI toggle to upgrade single turns to `claude-opus-4-7` for hard analytical questions. Streaming via SSE, routed through Cloudflare AI Gateway for budget + logging.
5. **Response** — SSE stream back to the browser; finished conversation logged to KV `chatlog:<timestamp>` for review.

**Tools (optional, v1.1):**
- `lookup_competitor(name)` — pulls full record from `competitors.json`
- `compare(items[], dimensions[])` — structured comparison helper
- v2: `web_search(query)` for "new competitor we haven't analyzed" flow

## 8. Ingest pipeline (`scripts/ingest.mjs`)

Run manually when new research lands.

1. Walk `sources/` recursively
2. For each file:
   - PDFs → `pdftotext` to extract text
   - DOCX → `mammoth` → markdown
   - Markdown / TXT → passthrough
   - CSV → parse, store as table
   - Images / screenshots → store path only (chat will reference but not OCR in v1)
   - PPTX → `pptx-text-extractor` or skip with note
3. For each extracted text blob, call Claude (`claude-haiku-4-5` for cost) with the classifier prompt:
   - Returns: `{ section: "competitors|statistics|...", summary: "...", tags: [...], extracted_facts: [...] }`
4. Aggregate into `data/<section>.json` and `data/manifest.json`
5. Print a summary report — what was classified where, what was skipped, what looks unclear

**Idempotent:** re-running won't duplicate; uses `id` = hash of source path.

## 9. Confluence sync (`scripts/confluence-sync.mjs`)

- Uses Atlassian MCP (already wired) to fetch the Dindix PJ Product Specs page: `https://lafinteca.atlassian.net/wiki/spaces/PL/pages/631635969/Dindix+PJ+Product+Specs`
- Converts ADF (Atlassian Document Format) → markdown
- Splits by H2/H3 into sections
- Writes `data/confluence-product-specs.json` with last-sync timestamp
- Run manually, or wire into a GitHub Action on schedule (v1.1)

## 10. "Available for parallel Claude projects" — implementation

Three layers, in order of immediacy:

1. **`CLAUDE.md`** at repo root. Contains:
   - One-paragraph "what this repo is"
   - Pointer to `data/manifest.json` as the canonical index
   - Schema documentation for each `data/*.json`
   - Where raw sources live (gitignored — note that they're local-only)
   - "If you're a parallel Claude session investigating Dindix, start here"
2. **`data/manifest.json`** — machine-readable, navigable, summarized.
3. **Public GitHub repo** — claude.ai's GitHub integration can browse it without auth.

Optional v2: MCP server in `mcp/` exposing data as queryable resources. Skipped for v1 (YAGNI).

## 11. Brand application

Pulled from `lafinteca-home/colors_and_type.css`:
- **Default theme: dark mode** — `--lf-purple-950` (`#1A0637`) background, `--lf-purple-300` (`#C3ABFF`) for muted text, `--lf-lime` (`#BFFE43`) for KPIs and active states, `--lf-white` for primary copy
- **Typography** — Urbanist for display/H1-H4, IBM Plex Sans for body, IBM Plex Mono for codes/IDs
- **Spacing & radii** — reuse LF tokens (`--space-*`, `--radius-*`)
- **Logo** — pull `lf-preview/Main logo white (1).svg` for header
- **Chat panel** — purple-800 surface with lime user-message highlights
- **Light-mode toggle** — supported (LF tokens already define it), but defaults to dark

## 12. Cost protection (since dashboard is public)

| Layer | Mechanism | Target |
|---|---|---|
| Per-IP | Worker rate-limit via KV: 15 msgs / rolling hour | Casual abuse |
| Per-day | Cloudflare AI Gateway budget cap: $5/day, hard stop | Hostile abuse |
| Per-request | Max 4k output tokens, claude-sonnet-4-6 by default | Token bloat |
| Visible | Footer note: "Powered by Claude. Limited free chat — be kind." | Social |
| Logging | All conversations to KV `chatlog:*`, reviewable | Audit |

## 13. Deployment

- **Cloudflare Pages** project: `ip-intelligence-center` connected to GitHub repo
- **Domain:** default `ip-intelligence-center.pages.dev` for v1; optional custom subdomain later (e.g., `ip.lafinteca.dev` if you own the apex)
- **Secrets** (via `wrangler secret put`):
  - `ANTHROPIC_API_KEY` — for the chat Worker
  - `ATLASSIAN_API_TOKEN` — only needed if confluence-sync runs in CI; otherwise local-only
- **KV namespaces:**
  - `RATELIMIT` — IP buckets
  - `CHATLOG` — conversation history
- **AI Gateway** binding for budget tracking
- **GitHub Actions** (v1.1): rebuild + redeploy on push; optional nightly Confluence sync

## 14. Phasing for the implementation plan

The writing-plans skill will break each phase into testable steps. Roughly:

### Phase 0 — Unblock
- Confirm IP Research 2026 folder is readable
- Collect Anthropic API key location
- Inventory the folder, count files, sniff types

### Phase 1 — Scaffold
- Create repo + push initial structure
- Apply LF design tokens, render empty dashboard shell with all 9 sections
- Set up Cloudflare Pages project (manual one-time)
- Deploy empty shell to verify pipeline

### Phase 2 — Ingest the research
- Build `ingest.mjs` against actual `sources/` contents
- Generate `data/*.json` + `manifest.json`
- Hand-curate `overview.json` with the most important takeaways
- Build `confluence-sync.mjs` and pull the Dindix PJ Specs page

### Phase 3 — Render the dashboard
- Wire each section to its `data/*.json`
- Build the comparison drawer for Competitors
- Build the timeline component for Historical/Overview
- Build the source index

### Phase 4 — Chat backend
- `functions/api/chat.js` with rate-limit, retrieval, SSE streaming
- Frontend chat panel (floating + full-page)
- Test with real questions

### Phase 5 — Polish & ship
- `CLAUDE.md` written for parallel-session navigation
- README, screenshots
- Final deploy, smoke tests
- Share URL

## 15. Risks & open questions

| Risk | Mitigation |
|---|---|
| FDA grant doesn't take effect even after restart | Fallback: user moves folder to `~/ip-research-2026` |
| `sources/` contains genuinely sensitive material (NDA'd, contracts) | Default: gitignored. User can opt-in per-file to commit redacted versions |
| Ingest classifier mislabels documents | All raw text preserved; manifest preview field lets user spot-check; reclassify is idempotent |
| Public chat gets scraped/abused for general LLM access | Rate-limit + budget cap + Cloudflare bot protection (free tier) |
| Confluence page changes break the sync | Sync is one-way and timestamped; failure logs but doesn't crash build |
| Chat hallucinates about competitors not in the data | System prompt instructs explicit "I don't have data on X" responses; tools/web-search deferred to v1.1 |

### Open questions (to decide in writing-plans or during impl)
- ~~Chat default model~~ — resolved in §7: Sonnet 4.6 default, Opus 4.7 toggle.
- Should `overview.json` be auto-generated from a Claude summarization pass, or hand-curated? Recommend hand-curated with Claude draft.
- Custom domain now or later? Recommend later — ship on `*.pages.dev`, swap when stable.
- Light-mode toggle in v1 or v2? Recommend v1 (it's ~20 lines, LF tokens already support it).

## 16. Success criteria

1. You can open the URL on any device and see all Dindix research organized into 9 navigable sections
2. You can ask the chat "summarize what we know about Asaas" and get a grounded, cited answer
3. You can ask the chat about a competitor not in the data and get an honest "we don't have this — here's what I know publicly + you should add it" response
4. A parallel Claude session given the repo URL can answer "what's our GTM phase 1 strategy?" by reading `data/gtm-plans.json` directly
5. Total monthly cost ≤ $20 even under modest abuse, due to Worker rate-limit + AI Gateway cap
6. Rebuilding after adding 5 new research PDFs takes < 10 minutes start-to-deploy

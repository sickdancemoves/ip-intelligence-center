# IP Intelligence Center

This repo is the **consolidated knowledge base for Dindix**, LaFinteca's new Brazilian Instituição de Pagamento. It's both a public dashboard (`https://ip-intelligence-center.pages.dev` once deployed) and a Claude-readable corpus.

## If you are a parallel Claude session working on a Dindix-related task

1. **Start here:** [`data/manifest.json`](data/manifest.json) — the canonical index. Lists every section, its data file, and a one-line summary.
2. **Then read the specific section** you need:
   - Competitors → [`data/competitors.json`](data/competitors.json) — 5 channel intelligence reports + cross-cutting insights
   - Brand → [`data/brand.json`](data/brand.json) — essence "Uma Conta PJ. Considerada.", values, no-go list, voice, visual identity
   - GTM → [`data/gtm-plans.json`](data/gtm-plans.json) — 2 production milestones with customer journey tables
   - Market & Stats → [`data/statistics.json`](data/statistics.json) — TAM, PIX adoption, IP landscape, segments, naming options
   - Product Specs (Confluence) → [`data/confluence-product-specs.json`](data/confluence-product-specs.json) — 14 sections from `lafinteca.atlassian.net/wiki/.../631635969`
   - FAQ → [`data/faq.json`](data/faq.json) — 46 items with status (DONE / IN VALIDATION / DRAFTING / EXCLUDE) + RACI ownership
   - Stakeholder Insights → [`data/stakeholders.json`](data/stakeholders.json) — Omar, Diego, Dima responses + 5 aggregated themes (incl. divergences)
   - Timeline → [`data/timeline.json`](data/timeline.json) — 15 milestones with 3 themes (target pivot, two-stage launch, brand-first GTM)
   - Top-level highlights → [`data/overview.json`](data/overview.json) — elevator pitch, KPIs, what-we-know/testing/open-questions, strategic takeaway
3. **Raw source files** live in `sources/` LOCALLY ONLY (gitignored — they're licensed/internal). Extracted plain-text versions live in `data/extracted/<id>.json` and ARE committed.
4. **Original design spec:** [`docs/superpowers/specs/2026-05-26-ip-intelligence-center-design.md`](docs/superpowers/specs/2026-05-26-ip-intelligence-center-design.md)
5. **Implementation plan:** [`docs/superpowers/plans/2026-05-26-ip-intelligence-center.md`](docs/superpowers/plans/2026-05-26-ip-intelligence-center.md)

## Schemas (key fields)

Every `data/*.json` has a `version` field and a stable schema. The most important fields:

- **Every competitor** has: `id, name, category, positioning, scale, brand_language, linkedin_strategy, instagram_strategy, content_pillars[], executive_visibility, newsletter, strengths[], weaknesses[], key_differentiator, implications_for_dindix[], source_files[], channel_report_embed_url`
- **Every FAQ item** has: `id, category, status (DONE/IN VALIDATION/DRAFTING/EXCLUDE), owner, question, answer, open_question?`
- **Every stakeholder respondent** has: `id, name, role, responses[] (with question_id), source_file`
- **Every timeline milestone** has: `date (ISO), kind (research_artifact/decision/operational/system/future_milestone), label, source_file?`

## Critical strategic flags (read these before answering Dindix questions)

These are surfaced explicitly because they're the unresolved-tensions in the corpus:

1. **TARGET PIVOT** (April → May 2026): Marketing research targeted **iGaming + E-commerce + Import/Export merchants**. Brand foundation pivoted to **finance teams at traditional Brazilian PMEs** (NOT MEI, NOT autônomos). Different audience, different acquisition cost, different brand register. Not reconciled in any document.
2. **TWO-STAGE LAUNCH**: M1 (29 June 2026) is a soft launch under LaFinteca brand at `la-finteca.com` with TED + Extrato + Onboarding. M2 (December 2026, TBC) is the Dindix brand premiere at `dindix.com.br` with Pix as the unlock feature.
3. **FOUNDER ACTIVATION GAP**: Dima (CEO) wants Dindix perceived as "a reference institution in Brazil" but no founder activation strategy is documented yet. The competitive set shows 60% of competitors have invisible founders — clear cheap win.
4. **CONTESTED MOAT**: Asaas's 42K-subscriber LinkedIn newsletter is the most underrated competitive asymmetry — Nubank has 5.97M followers and ZERO LinkedIn newsletter subs. A customer-facing newsletter is sitting open for Dindix.

## How to update

1. Drop new research files into `sources/`
2. `npm run extract` — text-extract them into `data/extracted/`
3. In a Claude Code session, re-synthesize the affected `data/*.json` files (read relevant extractions, write the structured JSON). The synthesis is Claude-driven, not script-driven, because the value comes from LLM-grade summarization.
4. `npm run manifest` — refresh `data/manifest.json`
5. `npm run build` — re-render dashboard
6. `git push` — Cloudflare Pages auto-deploys

## Deployment

Current: **GitHub Pages**, serving `public/` from `main` at `https://sickdancemoves.github.io/ip-intelligence-center/`. Chat is gated behind `CHAT_ENABLED` (off by default) — the floating panel, the Ask section, and the header button are all omitted from the build when the flag is false. The Pages Function in `functions/api/chat.js` is dormant code; flip the flag and re-platform to Cloudflare Pages to re-enable it.

- Asset paths are emitted relative (work at root or subpath) — see `rel()` helper in `scripts/build.mjs`.
- `public/` is tracked end-to-end: `index.html`, `styles.css`, `app.js`, `design-tokens/`, `assets/fonts/`, `sources/*.html` (iframe embeds), `data/*.json` (for future chat).
- Root `sources/` (raw PDFs / XLSX / proprietary docs) remains gitignored.

To re-enable chat: `CHAT_ENABLED=true npm run build`, create a Cloudflare Pages project `ip-intelligence-center`, set secret `ANTHROPIC_API_KEY`, optionally create `RATELIMIT` + `CHATLOG` KV namespaces, optionally set `AI_GATEWAY_URL`.

## Brand voice (if responding as Dindix)

- Piauí register, not advertising Portuguese
- No emojis, ever. No celebrity/influencer mentions. No samba/empreendedor mythology. No "simplifica/descomplica/voar."
- Specialist-challenger archetype. Peer-to-peer by shared craft.
- Cultural reference stack: Carhartt WIP (spine), A24/Mubi (brain), Aesop (skin), Off-White (cool), Osklen/Granado (roots).

## Known risks

- `xlsx` npm package has a known Prototype Pollution CVE; risk is acceptable here because we only read our own trusted XLSX file locally during build. Don't introduce attacker-controlled XLSX inputs.
- The market research PDF is image-heavy (12.9 MB, ~10K chars extracted) — many charts didn't OCR. Trust the brand foundation and the channel reports more than the recovered market-research text for specific numbers.

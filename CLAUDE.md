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
3. **Raw source files** live in `sources/` LOCALLY ONLY (gitignored — they're licensed/internal). Extracted plain-text versions live in `data/extracted/<id>.json` and ARE committed. The v3 research HTML (`sources/dindix_b2b_research_v3.html`) is also copied to `public/sources/` for iframe embed.
   - **Per-section v3 callouts**: every section's JSON has `key_findings_v3` (array) and `watch_list_v3` (array of `{trigger, signal, implication, source?, date_window?}`). Renderer in `scripts/build.mjs` (`renderV3Callout`) emits a uniform cyan-accented block at the top of each section.
4. **Original design spec:** [`docs/superpowers/specs/2026-05-26-ip-intelligence-center-design.md`](docs/superpowers/specs/2026-05-26-ip-intelligence-center-design.md)
5. **Implementation plan:** [`docs/superpowers/plans/2026-05-26-ip-intelligence-center.md`](docs/superpowers/plans/2026-05-26-ip-intelligence-center.md)

## Schemas (key fields)

Every `data/*.json` has a `version` field and a stable schema. The most important fields:

- **Every competitor** has: `id, name, category, positioning, scale, brand_language, linkedin_strategy, instagram_strategy, content_pillars[], executive_visibility, newsletter, strengths[], weaknesses[], key_differentiator, implications_for_dindix[], source_files[], channel_report_embed_url`
- **Every FAQ item** has: `id, category, status (DONE/IN VALIDATION/DRAFTING/EXCLUDE), owner, question, answer, open_question?`
- **Every stakeholder respondent** has: `id, name, role, responses[] (with question_id), source_file`
- **Every timeline milestone** has: `date (ISO), kind (research_artifact/decision/operational/system/future_milestone), label, source_file?`

## Critical strategic flags (read these before answering Dindix questions)

These are surfaced explicitly because they're the unresolved-tensions (or recently resolved ones) in the corpus:

1. **TARGET PIVOT — RECONCILED IN V3** (May 26 2026): The April vs May tension is resolved. Verticals (iGaming/e-com/import-export/creators/fintechs) and buyer (finance teams) are the intersection, not competitors. Two personas pin it down: **Renata** (Founder-CFO iGaming) + **Thiago** (Ops/Finance Manager e-com). NOT "traditional PMEs."
2. **V3 STRATEGIC POSITION** (May 26 2026): "The Pix-native payments OS for the modern Brazilian CFO." Category analogue: "The Modern Treasury for Brazil." Corridor between Conta Simples (CFO voice, expense mgmt) and Asaas (payment infra, brand-only) is unowned.
3. **THE PIX PARADOX** (v3 central thesis): B2B Pix = 46% of value but only ~3% of count, +50% YoY (Mar 2025). BCB only began publishing inter-sector flow data (EPAE) in Oct 2025. "Brazil built the rails before it built the readouts."
4. **REGULATORY MOAT** (v3): 4 BCB regulations in late 2025 (Res. Conj. 17/2025, 16/2025, 494–498/2025, 495/2025) actively favor a properly-named IP launching clean. Dindix's regulatory posture is itself a competitive advantage. Compliance deadline for 'banco' rename: Nov 28 2026.
5. **STAT CORRECTION** (v3): The "16% of SMEs switched banks" figure was misinterpreted — it's actually 16% of CREDIT-DENIED SMEs. Switching is **trigger-driven** (credit denial, volume spike, reconciliation failure), NOT awareness-driven. Rewrites GTM from campaign to capture-at-trigger.
6. **TWO-STAGE LAUNCH**: M1 (29 June 2026) is a soft launch under LaFinteca brand at `la-finteca.com` with TED + Extrato + Onboarding. M2 (December 2026, TBC) is the Dindix brand premiere at `dindix.com.br` with Pix as the unlock feature.
7. **3-PHASE V3 BUILD PLAN**: Phase 1 (0–6mo) — CFO credibility via 3–5 named case studies + dev layer + LinkedIn pipeline + Dima founder activation. Phase 2 (6–18mo) — flagship authority asset (magazine/podcast/benchmark). Phase 3 (18–36mo) — Ramp-style creative stunt only after CFO trust earned.
8. **FOUNDER ACTIVATION GAP**: Dima (CEO) wants Dindix perceived as "a reference institution in Brazil" but no founder activation strategy is documented yet. V3 makes this a Phase 1 deliverable (Tognini/Gottschalk model).
9. **CONTESTED MOAT**: Asaas's 42K-subscriber LinkedIn newsletter is the most underrated competitive asymmetry — Nubank has 5.97M followers and ZERO LinkedIn newsletter subs. A customer-facing newsletter is sitting open for Dindix.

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

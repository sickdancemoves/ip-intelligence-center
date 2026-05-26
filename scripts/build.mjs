// scripts/build.mjs
import { readFileSync, writeFileSync, readdirSync, mkdirSync, cpSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PARTIALS = join(ROOT, 'partials');
const DATA = join(ROOT, 'data');
const PUBLIC = join(ROOT, 'public');

// Chat is gated behind a flag so the static build can ship without a backend.
// Flip to true (and set ANTHROPIC_API_KEY) when the Pages Function is live.
const CHAT_ENABLED = process.env.CHAT_ENABLED === 'true';

// Strip a leading "/" so emitted URLs work at any base path (GitHub Pages subpath).
const rel = (p) => String(p == null ? '' : p).replace(/^\//, '');

// ── Load data ────────────────────────────────────────────────────────────────
const overview     = JSON.parse(readFileSync(join(DATA, 'overview.json'),                 'utf8'));
const statistics   = JSON.parse(readFileSync(join(DATA, 'statistics.json'),               'utf8'));
const competitors  = JSON.parse(readFileSync(join(DATA, 'competitors.json'),              'utf8'));
const brand        = JSON.parse(readFileSync(join(DATA, 'brand.json'),                    'utf8'));
const gtm          = JSON.parse(readFileSync(join(DATA, 'gtm-plans.json'),                'utf8'));
const product      = JSON.parse(readFileSync(join(DATA, 'confluence-product-specs.json'), 'utf8'));
const faq          = JSON.parse(readFileSync(join(DATA, 'faq.json'),                      'utf8'));
const stakeholders = JSON.parse(readFileSync(join(DATA, 'stakeholders.json'),             'utf8'));
const timeline     = JSON.parse(readFileSync(join(DATA, 'timeline.json'),                 'utf8'));
const manifest     = JSON.parse(readFileSync(join(DATA, 'manifest.json'),                 'utf8'));

const ALL_SECTIONS = [
  { id: 'overview',     title: 'Overview',              sub: "Dindix at a glance — what we know, what we're testing." },
  { id: 'market',       title: 'Market & Stats',        sub: 'Brazilian payments landscape, PIX adoption, IP regulation.' },
  { id: 'competitors',  title: 'Competitors',           sub: 'Channel reports + comparative matrix.' },
  { id: 'brand',        title: 'Brand',                 sub: 'Identity, voice, visual direction.' },
  { id: 'gtm',          title: 'GTM Plans',             sub: 'Phased launch strategy and channels.' },
  { id: 'product',      title: 'Product Specs',         sub: 'Synced from Confluence (Dindix PJ Product Specs).' },
  { id: 'faq',          title: 'FAQ',                   sub: 'Live FAQ from the working sheet.' },
  { id: 'stakeholders', title: 'Stakeholder Insights',  sub: 'Internal team perspectives — Omar, Diego, Dima.' },
  { id: 'historical',   title: 'Historical',            sub: 'Decision and research milestones.' },
  { id: 'sources',      title: 'Sources',               sub: 'Index of every original document.' },
  { id: 'ask',          title: 'Ask',                   sub: 'Full-page chat — grounded in all the data.' },
];

const SECTIONS = ALL_SECTIONS.filter(s => CHAT_ENABLED || s.id !== 'ask');

const chat = CHAT_ENABLED ? readFileSync(join(PARTIALS, 'chat.html'), 'utf8') : '';

function renderSidebar() {
  const links = SECTIONS.map((s, i) => {
    const labels = { market: 'Market &amp; Stats', gtm: 'GTM Plans', stakeholders: 'Stakeholder Insights', product: 'Product Specs' };
    const label = labels[s.id] || s.title;
    const active = i === 0 ? ' is-active' : '';
    return `    <a class="sidebar__link${active}" href="#${s.id}" data-section="${s.id}">${label}</a>`;
  }).join('\n');
  return `<aside class="sidebar">
  <div class="sidebar__logo">IP INTELLIGENCE</div>
  <div class="sidebar__sub">DINDIX · LaFinteca</div>
  <nav class="sidebar__nav">
${links}
  </nav>
</aside>`;
}

// ── HTML helpers (escape only at the leaves where user-derived strings land) ─
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const list = (arr) => '<ul>' + (arr || []).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';

// ── Section renderers ────────────────────────────────────────────────────────
function renderOverview() {
  return `
<section class="section is-active" data-section="overview" id="section-overview">
  <h1 class="section__h">Overview</h1>
  <p class="section__sub">${esc(overview.elevator_pitch)}</p>
  <div class="grid grid--3">
    ${(overview.kpis || []).map(k => `
      <div class="kpi">
        <div class="kpi__label">${esc(k.label)}</div>
        <div class="kpi__value">${esc(k.value)}</div>
        ${k.note ? `<div class="kpi__note">${esc(k.note)}</div>` : ''}
      </div>`).join('')}
  </div>
  <div class="grid grid--2" style="margin-top:32px">
    <div class="card"><div class="card__h">What we know</div>${list(overview.what_we_know)}</div>
    <div class="card"><div class="card__h">What we're testing</div>${list(overview.what_were_testing)}</div>
  </div>
  <div class="card" style="margin-top:16px">
    <div class="card__h">Open questions</div>${list(overview.open_questions)}
  </div>
  ${overview.strategic_takeaway ? `<div class="card" style="margin-top:16px;border-color:rgba(191,254,67,0.30)"><div class="card__h" style="color:var(--lf-lime)">Strategic takeaway</div><p>${esc(overview.strategic_takeaway)}</p></div>` : ''}
  ${(overview.next_actions_implied || []).length ? `<div class="card" style="margin-top:16px"><div class="card__h">Next actions implied</div>${list(overview.next_actions_implied)}</div>` : ''}
</section>`;
}

function renderMarket() {
  return `
<section class="section" data-section="market" id="section-market">
  <h1 class="section__h">Market &amp; Stats</h1>
  <p class="section__sub">${esc(statistics.market_overview || '')}</p>
  <div class="grid grid--3">
    ${(statistics.kpis || []).map(k => `
      <div class="kpi">
        <div class="kpi__label">${esc(k.label)}</div>
        <div class="kpi__value">${esc(k.value)}</div>
        <div class="kpi__note">${esc(k.source || '')}${k.year ? ' · ' + esc(k.year) : ''}</div>
      </div>`).join('')}
  </div>
  ${statistics.pix_adoption ? `<div class="card" style="margin-top:24px"><div class="card__h">PIX adoption</div><p>${esc(statistics.pix_adoption.growth_curve_notes || '')}</p><p style="color:var(--lf-purple-300);margin-top:8px">${esc(statistics.pix_adoption.operational_impact || '')}</p></div>` : ''}
  ${statistics.ip_landscape ? `<div class="card"><div class="card__h">IP landscape</div><p>${esc(statistics.ip_landscape.bcb_notes || '')}</p>${list(statistics.ip_landscape.license_types_in_market)}</div>` : ''}
  ${(statistics.segments || []).length ? `<div class="card"><div class="card__h">Segments</div>${statistics.segments.map(s => `<div style="margin-bottom:16px"><strong>${esc(s.name)}</strong> — size ${esc(s.size || '?')}<br><span style="color:var(--lf-purple-300);font-size:14px">${(s.trends || []).map(esc).join(' · ')}</span>${s.note ? `<br><em style="color:var(--lf-lime);font-size:13px">${esc(s.note)}</em>` : ''}</div>`).join('')}</div>` : ''}
  ${(statistics.key_quotes || []).length ? `<div class="card"><div class="card__h">Key quotes</div>${statistics.key_quotes.map(q => `<blockquote style="border-left:3px solid var(--lf-lime);padding-left:16px;margin:12px 0;color:var(--lf-purple-300)"><p>"${esc(q.quote)}"</p>${q.context ? `<p style="font-size:13px;margin-top:4px">— ${esc(q.context)}</p>` : ''}</blockquote>`).join('')}</div>` : ''}
  ${(statistics.naming_options_explored || []).length ? `<div class="card"><div class="card__h">Naming options explored</div><div class="competitor-card__tags">${statistics.naming_options_explored.map(n => `<span class="competitor-card__tag">${esc(n)}</span>`).join('')}</div></div>` : ''}
</section>`;
}

function renderCompetitors() {
  const cards = competitors.competitors.map(c => `
    <div class="card competitor-card" data-competitor-id="${esc(c.id)}">
      <div class="card__h">${esc(c.name)}</div>
      <div class="card__meta">${esc(c.category || '')}</div>
      <div class="competitor-card__pos">${esc((c.positioning || '').slice(0, 160))}${(c.positioning || '').length > 160 ? '…' : ''}</div>
      <div class="competitor-card__tags">
        ${(c.strengths || []).slice(0, 3).map(t => `<span class="competitor-card__tag">${esc((t || '').slice(0, 60))}</span>`).join('')}
      </div>
    </div>`).join('');

  const details = competitors.competitors.map(c => `
    <div class="drawer-detail" id="comp-detail-${esc(c.id)}">
      <div class="drawer__category">${esc(c.category || '')}</div>
      <h2 class="drawer__title">${esc(c.name)}${c.ticker ? ' <span style="font-size:14px;color:var(--lf-purple-300)">· ' + esc(c.ticker) + '</span>' : ''}</h2>
      <div class="drawer__section"><h4>Positioning</h4><p>${esc(c.positioning || '—')}</p></div>
      ${c.scale ? `<div class="drawer__section"><h4>Scale</h4>${Object.entries(c.scale).map(([k, v]) => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(195,171,255,0.08)"><span style="color:var(--lf-purple-300)">${esc(k.replace(/_/g, ' '))}</span><span>${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</span></div>`).join('')}</div>` : ''}
      ${c.tagline || c.tagline_linkedin ? `<div class="drawer__section"><h4>Tagline</h4><p><em>${esc(c.tagline || c.tagline_linkedin)}</em></p></div>` : ''}
      ${(c.brand_language || []).length ? `<div class="drawer__section"><h4>Brand language</h4><div class="competitor-card__tags">${c.brand_language.map(t => `<span class="competitor-card__tag">${esc(t)}</span>`).join('')}</div></div>` : ''}
      <div class="drawer__section"><h4>LinkedIn strategy</h4><p>${esc(c.linkedin_strategy || '—')}</p></div>
      <div class="drawer__section"><h4>Instagram strategy</h4><p>${esc(c.instagram_strategy || '—')}</p></div>
      ${c.executive_visibility ? `<div class="drawer__section"><h4>Executive visibility</h4><p>${esc(c.executive_visibility)}</p></div>` : ''}
      ${c.newsletter ? `<div class="drawer__section"><h4>Newsletter</h4>${Object.entries(c.newsletter).map(([k, v]) => `<p><strong>${esc(k)}:</strong> ${esc(v)}</p>`).join('')}</div>` : ''}
      <div class="drawer__section"><h4>Strengths</h4>${list(c.strengths)}</div>
      <div class="drawer__section"><h4>Weaknesses</h4>${list(c.weaknesses)}</div>
      ${c.key_differentiator ? `<div class="drawer__section"><h4>Key differentiator</h4><p>${esc(c.key_differentiator)}</p></div>` : ''}
      ${(c.implications_for_dindix || []).length ? `<div class="drawer__section"><h4 style="color:var(--lf-lime)">Implications for Dindix</h4>${list(c.implications_for_dindix)}</div>` : ''}
      ${c.channel_report_embed_url ? `<div class="drawer__section"><h4>Full channel report</h4><iframe class="drawer__embed" src="${esc(rel(c.channel_report_embed_url))}"></iframe></div>` : ''}
    </div>`).join('');

  const insights = competitors.cross_competitor_insights || {};
  const insightCards = Object.entries(insights).map(([key, val]) => `
    <div class="card">
      <div class="card__meta">${esc(key.replace(/_/g, ' '))}</div>
      ${val.takeaway ? `<div class="card__h" style="font-size:16px">${esc(val.takeaway)}</div>` : ''}
      ${val.leaderboard ? `<table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:14px"><tbody>${val.leaderboard.map(row => `<tr><td style="padding:4px 8px;color:var(--lf-purple-300)">${esc(row.brand)}</td><td style="padding:4px 8px;text-align:right">${esc(row.subscribers)} subs</td><td style="padding:4px 8px;text-align:right;color:var(--lf-purple-300)">${esc(row.editions)} eds</td></tr>`).join('')}</tbody></table>` : ''}
      ${val.high ? `<p style="margin-top:8px"><strong>High:</strong> ${val.high.map(esc).join(', ')}</p>` : ''}
      ${val.absent ? `<p><strong>Absent:</strong> ${val.absent.map(esc).join(', ')}</p>` : ''}
      ${val.examples ? `<p style="margin-top:8px"><strong>Examples:</strong> ${val.examples.map(esc).join(', ')}</p>` : ''}
      ${val.leader ? `<p style="margin-top:8px"><strong>Leader:</strong> ${esc(val.leader)}</p>` : ''}
      ${val.tier_1_fully_codified ? `<p><strong>Tier 1:</strong> ${val.tier_1_fully_codified.map(esc).join(', ')}</p>` : ''}
      ${val.tier_2_distinctive_but_underbuilt ? `<p><strong>Tier 2:</strong> ${val.tier_2_distinctive_but_underbuilt.map(esc).join(', ')}</p>` : ''}
      ${val.tier_3_repositioning ? `<p><strong>Tier 3:</strong> ${val.tier_3_repositioning.map(esc).join(', ')}</p>` : ''}
    </div>`).join('');

  return `
<section class="section" data-section="competitors" id="section-competitors">
  <h1 class="section__h">Competitors</h1>
  <p class="section__sub">${competitors.competitors.length} analyzed. Click a card for the full channel report.</p>
  <div class="grid grid--3">${cards}</div>
  ${insightCards ? `<h2 class="section__h" style="font-size:24px;margin-top:48px">Cross-competitor insights</h2>${insightCards}` : ''}
  <aside class="drawer" id="competitor-drawer">
    <button class="drawer__close" id="drawer-close" aria-label="Close drawer">×</button>
    <div id="drawer-body">${details}</div>
  </aside>
</section>`;
}

function renderBrand() {
  return `
<section class="section" data-section="brand" id="section-brand">
  <h1 class="section__h">Brand</h1>
  <p class="section__sub">${esc(brand.identity?.essence || '')} — <em>${esc(brand.identity?.essence_note || '')}</em></p>

  <div class="grid grid--2">
    <div class="card">
      <div class="card__h">Identity</div>
      <p><strong>Mission:</strong> ${esc(brand.identity?.mission || '')}</p>
      <p style="margin-top:8px"><strong>Vision:</strong> ${esc(brand.identity?.vision || '')}</p>
      <p style="margin-top:8px"><strong>Promise:</strong> ${esc(brand.identity?.promise || '')}</p>
      <p style="margin-top:8px"><strong>Tagline (launch):</strong> ${esc(brand.identity?.tagline_launch || '')}</p>
      <p style="margin-top:8px"><strong>Archetype:</strong> ${esc(brand.identity?.archetype || '')}</p>
    </div>
    <div class="card">
      <div class="card__h">Personality</div>
      <p>${esc(brand.identity?.personality || '')}</p>
      <p style="margin-top:12px"><strong>Tensions:</strong></p>
      ${list(brand.identity?.personality_traits)}
      <p style="margin-top:8px"><strong>Tone:</strong> ${esc(brand.identity?.tone_of_voice || '')}</p>
    </div>
  </div>

  <div class="card" style="margin-top:16px">
    <div class="card__h">Values</div>
    <div class="grid grid--3">
      ${(brand.values || []).map(v => `
        <div>
          <div style="color:var(--lf-lime);font-weight:600">${esc(v.name)}</div>
          <p style="font-size:14px;color:var(--lf-purple-300)">${esc(v.description)}</p>
        </div>`).join('')}
    </div>
  </div>

  <div class="card" style="margin-top:16px">
    <div class="card__h">Visual identity</div>
    <p><strong>Display:</strong> ${esc(brand.visual?.typography?.display || '')} · <strong>Body:</strong> ${esc(brand.visual?.typography?.body || '')}</p>
    <p style="margin-top:12px"><strong>Primary colors:</strong></p>
    <div style="display:flex;gap:16px;margin-top:8px;flex-wrap:wrap">
      ${(brand.visual?.primary_colors || []).map(c => `
        <div style="display:flex;align-items:center;gap:8px">
          <div style="width:32px;height:32px;background:${esc(c.hex)};border-radius:6px;border:1px solid rgba(195,171,255,0.20)"></div>
          <div><div style="font-weight:600">${esc(c.name)}</div><div style="font-size:11px;color:var(--lf-purple-300)">${esc(c.hex)}</div></div>
        </div>`).join('')}
    </div>
    <p style="margin-top:16px"><strong>Logo concept:</strong> ${esc(brand.visual?.logo?.concept || '')}</p>
  </div>

  <div class="grid grid--2" style="margin-top:16px">
    <div class="card">
      <div class="card__h">No-go list</div>
      ${list(brand.voice_and_register?.no_go_list)}
    </div>
    <div class="card">
      <div class="card__h">Cultural reference stack</div>
      ${brand.voice_and_register?.cultural_reference_stack ? Object.entries(brand.voice_and_register.cultural_reference_stack).map(([k, v]) => `<p><strong style="text-transform:uppercase;letter-spacing:0.1em;font-size:12px;color:var(--lf-lime)">${esc(k)}:</strong> ${esc(v)}</p>`).join('') : ''}
    </div>
  </div>

  <div class="card" style="margin-top:16px">
    <div class="card__h">Growth arc</div>
    ${(brand.growth_arc || []).map(g => `<p><strong>Year ${esc(g.year)}:</strong> <em>${esc(g.narrative)}</em></p>`).join('')}
  </div>

  ${(brand.embeds || []).map(e => `
    <div class="card" style="margin-top:16px">
      <div class="card__h">${esc(e.title)}</div>
      <iframe src="${esc(rel(e.url))}" style="width:100%;height:70vh;border:0;border-radius:8px;background:white;margin-top:8px"></iframe>
    </div>`).join('')}

  ${brand.figma_url ? `<p style="margin-top:16px"><a href="${esc(brand.figma_url)}" style="color:var(--lf-lime)">${esc(brand.figma_url)}</a></p>` : ''}
</section>`;
}

function renderGTM() {
  return `
<section class="section" data-section="gtm" id="section-gtm">
  <h1 class="section__h">GTM Plans</h1>
  <p class="section__sub">${esc(gtm.document_note || '')}</p>

  <div class="grid grid--2">
    ${(gtm.production_milestones || []).map(m => `
      <div class="card">
        <div class="card__meta">${esc(m.id)} · ${esc(m.go_live_target || '')}</div>
        <div class="card__h">${esc(m.name)}</div>
        <p><strong>Domain:</strong> ${esc(m.domain || '')}</p>
        <p><strong>Look &amp; feel:</strong> ${esc(m.look_and_feel || '')}</p>
        <p style="margin-top:8px"><strong>Features:</strong></p>
        ${list(m.features)}
      </div>`).join('')}
  </div>

  ${(gtm.customer_journeys || []).map(area => `
    <div class="card" style="margin-top:16px">
      <div class="card__h">${esc(area.area)}</div>
      <table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:14px">
        <thead><tr>
          <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.10);color:var(--lf-purple-300)">Journey</th>
          <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.10);color:var(--lf-purple-300)">Deliverable</th>
          <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.10);color:var(--lf-purple-300)">M1 (LaFinteca)</th>
          <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.10);color:var(--lf-purple-300)">M2 (Dindix)</th>
        </tr></thead>
        <tbody>
          ${(area.steps || []).map(s => `<tr>
            <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05)">${esc(s.journey)}</td>
            <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05);color:var(--lf-purple-300);font-size:13px">${esc(s.deliverable)}</td>
            <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05)">${esc(s.lafinteca)}</td>
            <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05)">${esc(s.dindix)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`).join('')}

  ${(gtm.key_user_flows || []).length ? `<div class="card" style="margin-top:16px"><div class="card__h">Key user flows</div>${gtm.key_user_flows.map(f => `<p><strong>${esc(f.name)}:</strong> <span style="color:var(--lf-purple-300)">${(f.steps || []).map(esc).join(' → ')}</span></p>`).join('')}</div>` : ''}

  ${(gtm.gaps_and_open_questions || []).length ? `<div class="card" style="margin-top:16px;border-color:rgba(191,254,67,0.30)"><div class="card__h" style="color:var(--lf-lime)">Gaps &amp; open questions</div>${list(gtm.gaps_and_open_questions)}</div>` : ''}
</section>`;
}

function renderProduct() {
  return `
<section class="section" data-section="product" id="section-product">
  <h1 class="section__h">Product Specs</h1>
  <p class="section__sub">Synced ${esc((product.synced_at || '').slice(0, 10))} from <a href="${esc(product.page_url)}" target="_blank" style="color:var(--lf-lime)">${esc(product.title)}</a> · ${esc(product.sync_note || '')}</p>
  ${(product.sections || []).map(s => `
    <div class="card">
      <div class="card__meta">H${esc(s.level)} · ${esc(s.completeness || 'populated')}</div>
      <div class="card__h">${esc(s.heading)}</div>
      <div style="color:var(--lf-purple-300);font-size:14px;line-height:1.7">${marked.parse(s.content_markdown || '_(empty)_')}</div>
    </div>`).join('')}
</section>`;
}

function renderFAQ() {
  return `
<section class="section" data-section="faq" id="section-faq">
  <h1 class="section__h">FAQ</h1>
  <p class="section__sub">${faq.items.length} items · source last updated ${esc(faq.last_source_update || '')} · ${(faq.summary?.done || 0)} DONE · ${(faq.summary?.in_validation || 0)} IN VALIDATION · ${(faq.summary?.drafting || 0)} DRAFTING</p>
  <input id="faq-search" placeholder="Search FAQ…" style="width:100%;padding:12px;background:rgba(0,0,0,0.30);border:1px solid rgba(255,255,255,0.10);border-radius:8px;color:white;margin-bottom:16px;font-family:var(--font-body);font-size:14px" />
  <div id="faq-list">
    ${faq.items.map(i => {
      const q = esc((i.question || '').toLowerCase());
      const a = esc((i.answer || '').toLowerCase());
      const statusColor = i.status === 'DONE' ? 'var(--lf-lime)' : (i.status === 'IN VALIDATION' ? '#63A0FF' : '#FFB454');
      return `
      <div class="card faq-item" data-q="${q}" data-a="${a}">
        <div class="card__meta">${esc(i.category || '')} · <span style="color:${statusColor}">${esc(i.status || '')}</span>${i.owner ? ' · ' + esc(i.owner) : ''}</div>
        <div class="card__h" style="font-size:16px">${esc(i.question)}</div>
        ${i.answer ? `<p style="white-space:pre-wrap;color:rgba(255,255,255,0.85)">${esc(i.answer)}</p>` : '<p style="color:var(--lf-purple-300);font-style:italic">(no answer yet)</p>'}
        ${i.open_question ? `<p style="margin-top:8px;color:var(--lf-lime);font-size:13px"><strong>Open:</strong> ${esc(i.open_question)}</p>` : ''}
      </div>`;
    }).join('')}
  </div>
</section>`;
}

function renderStakeholders() {
  const cols = Math.min(stakeholders.respondents.length, 3);
  return `
<section class="section" data-section="stakeholders" id="section-stakeholders">
  <h1 class="section__h">Stakeholder Insights</h1>
  <p class="section__sub">${stakeholders.respondents.length} respondents · ${(stakeholders.aggregated_themes || []).length} themes · ${esc(stakeholders.context || '')}</p>
  <div class="grid grid--${cols}">
    ${stakeholders.respondents.map(r => `
      <div class="card">
        <div class="card__h">${esc(r.name)}</div>
        <div class="card__meta">${esc(r.role || '')}</div>
        ${(r.responses || []).slice(0, 4).map(q => {
          const question = stakeholders.questions.find(qq => qq.id === q.question_id);
          let answerBlock = '';
          if (q.three_words) answerBlock = '<div class="competitor-card__tags" style="margin-top:6px">' + q.three_words.map(w => `<span class="competitor-card__tag" style="background:rgba(191,254,67,0.10);color:var(--lf-lime)">${esc(w)}</span>`).join('') + '</div>';
          else if (q.three_word_groups) answerBlock = q.three_word_groups.map(g => '<div class="competitor-card__tags" style="margin-top:6px">' + g.words.map(w => `<span class="competitor-card__tag" style="background:rgba(191,254,67,0.10);color:var(--lf-lime)">${esc(w)}</span>`).join('') + '</div>').join('');
          else if (q.answer) answerBlock = `<p style="font-size:13px;color:rgba(255,255,255,0.80);margin-top:4px">${esc((q.answer || '').slice(0, 320))}${(q.answer || '').length > 320 ? '…' : ''}</p>`;
          return `<div style="margin-top:12px"><p style="font-size:12px;text-transform:uppercase;letter-spacing:0.1em;color:var(--lf-purple-300)">${esc(question?.label || ('Q' + q.question_id))}</p>${answerBlock}</div>`;
        }).join('')}
      </div>`).join('')}
  </div>
  ${(stakeholders.aggregated_themes || []).length ? `
    <h2 class="section__h" style="font-size:24px;margin-top:48px">Aggregated themes</h2>
    ${stakeholders.aggregated_themes.map(t => `
      <div class="card">
        <div class="card__meta">Theme</div>
        <div class="card__h">${esc(t.theme)}</div>
        ${(t.supporting_quotes || []).map(q => `<p style="margin-top:8px">"${esc(q.quote)}" <span style="color:var(--lf-purple-300)">— ${esc(q.respondent)}</span></p>`).join('')}
        ${t.takeaway ? `<p style="margin-top:12px;color:var(--lf-lime);font-size:14px"><strong>Takeaway:</strong> ${esc(t.takeaway)}</p>` : ''}
      </div>`).join('')}` : ''}
</section>`;
}

function renderHistorical() {
  const sorted = (timeline.milestones || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  return `
<section class="section" data-section="historical" id="section-historical">
  <h1 class="section__h">Historical</h1>
  <p class="section__sub">${sorted.length} milestones across the Dindix research arc</p>
  ${sorted.map(m => {
    const accent = m.kind === 'decision' ? 'var(--lf-lime)' : (m.kind === 'future_milestone' ? '#63A0FF' : (m.kind === 'system' ? 'var(--lf-purple-300)' : 'rgba(195,171,255,0.40)'));
    return `
    <div class="card" style="border-left:3px solid ${accent};padding-left:24px">
      <div class="card__meta">${esc(m.date)} · ${esc(m.kind || '')}</div>
      <div class="card__h" style="font-size:16px">${esc(m.label)}</div>
      ${m.source_file ? `<p style="color:var(--lf-purple-300);font-size:13px;margin-top:4px">${esc(m.source_file)}</p>` : ''}
      ${m.source_files ? `<p style="color:var(--lf-purple-300);font-size:13px;margin-top:4px">${m.source_files.map(esc).join(' · ')}</p>` : ''}
    </div>`;
  }).join('')}
  ${(timeline.themes || []).length ? `<h2 class="section__h" style="font-size:24px;margin-top:48px">Themes</h2>${timeline.themes.map(t => `<div class="card"><div class="card__h">${esc(t.theme)}</div><p>${esc(t.narrative)}</p></div>`).join('')}` : ''}
</section>`;
}

function renderSources() {
  return `
<section class="section" data-section="sources" id="section-sources">
  <h1 class="section__h">Sources</h1>
  <p class="section__sub">${manifest.documents.length} original documents · raw files are local-only (gitignored); HTML reports are embeddable.</p>
  <table style="width:100%;border-collapse:collapse">
    <thead><tr>
      <th style="text-align:left;padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.1);color:var(--lf-purple-300);font-size:12px;text-transform:uppercase;letter-spacing:0.1em">File</th>
      <th style="text-align:left;padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.1);color:var(--lf-purple-300);font-size:12px;text-transform:uppercase;letter-spacing:0.1em">Type</th>
      <th style="text-align:right;padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.1);color:var(--lf-purple-300);font-size:12px;text-transform:uppercase;letter-spacing:0.1em">Chars</th>
    </tr></thead>
    <tbody>
      ${manifest.documents.map(d => `<tr>
        <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05);font-size:14px">${esc(d.filename)}</td>
        <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05);color:var(--lf-purple-300);font-size:13px;text-transform:uppercase;letter-spacing:0.08em">${esc(d.kind)}</td>
        <td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05);text-align:right;color:var(--lf-purple-300);font-size:13px">${(d.chars || 0).toLocaleString()}</td>
      </tr>`).join('')}
    </tbody>
  </table>
</section>`;
}

function renderAsk() {
  return `
<section class="section" data-section="ask" id="section-ask">
  <h1 class="section__h">Ask</h1>
  <p class="section__sub">Grounded in everything you see in this dashboard. Sonnet by default, Opus on demand.</p>
  <div class="ask">
    <div class="ask__msgs" id="ask-msgs">
      <div class="ask__msg ask__msg--assistant">Hi. Ask me about competitors, the brand foundation, stakeholder responses, GTM milestones, the FAQ, or the Confluence product specs. Examples:
• "Compare Asaas and Cora on newsletter strategy."
• "What's the strategic pivot between marketing research and brand foundation?"
• "Summarize the M1 vs M2 deliverables."
• "What did Dima say about brand risk?"</div>
    </div>
    <div class="ask__input-wrap">
      <input class="ask__input" id="ask-input" placeholder="e.g. Compare Asaas and Cora on PJ pricing" />
      <button class="ask__send" id="ask-send">Ask</button>
    </div>
    <div class="ask__model">
      <label><input type="radio" name="ask-model" value="sonnet" checked> Sonnet 4.6 (fast)</label>
      <label><input type="radio" name="ask-model" value="opus"> Opus 4.7 (deep)</label>
      <span style="margin-left:auto">⚠ Backend not deployed locally — set ANTHROPIC_API_KEY in .dev.vars + run \`npm run dev\` to enable chat.</span>
    </div>
  </div>
</section>`;
}

function renderEmpty(s) {
  return `<section class="section" data-section="${esc(s.id)}" id="section-${esc(s.id)}"><h1 class="section__h">${esc(s.title)}</h1><p class="section__sub">${esc(s.sub)}</p><div class="card"><p>Coming soon — data ingest pending.</p></div></section>`;
}

function renderSection(s) {
  switch (s.id) {
    case 'overview':     return renderOverview();
    case 'market':       return renderMarket();
    case 'competitors':  return renderCompetitors();
    case 'brand':        return renderBrand();
    case 'gtm':          return renderGTM();
    case 'product':      return renderProduct();
    case 'faq':          return renderFAQ();
    case 'stakeholders': return renderStakeholders();
    case 'historical':   return renderHistorical();
    case 'sources':      return renderSources();
    case 'ask':          return renderAsk();
    default:             return renderEmpty(s);
  }
}

const sectionsHtml = SECTIONS.map(renderSection).join('\n');

const html = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>IP Intelligence Center · Dindix</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  ${renderSidebar()}
  <header class="header">
    <div class="header__title" id="header-title">Overview</div>
    ${CHAT_ENABLED ? '<button class="header__chat-btn" id="open-chat">Ask the data</button>' : ''}
  </header>
  <main class="main">
    ${sectionsHtml}
  </main>
  ${chat}
  <script src="app.js"></script>
</body>
</html>`;

writeFileSync(join(PUBLIC, 'index.html'), html);

// Copy design tokens into /public
mkdirSync(join(PUBLIC, 'design-tokens'), { recursive: true });
cpSync(join(ROOT, 'design-tokens'), join(PUBLIC, 'design-tokens'), { recursive: true });

// Copy public-safe source HTMLs into public/sources/ for iframe embeds
mkdirSync(join(PUBLIC, 'sources'), { recursive: true });
const sourceFiles = readdirSync(join(ROOT, 'sources')).filter(f => /\.html?$/i.test(f));
sourceFiles.forEach(f => cpSync(join(ROOT, 'sources', f), join(PUBLIC, 'sources', f)));

// Copy data/*.json into public/data/ so the chat Worker can fetch them
mkdirSync(join(PUBLIC, 'data'), { recursive: true });
readdirSync(DATA).filter(f => f.endsWith('.json')).forEach(f => cpSync(join(DATA, f), join(PUBLIC, 'data', f)));

console.log(`Built public/index.html with ${SECTIONS.length} sections.`);
console.log(`Copied ${sourceFiles.length} HTML sources + ${readdirSync(DATA).filter(f => f.endsWith('.json')).length} data files.`);

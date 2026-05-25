// scripts/build-manifest.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA = join(__dirname, '..', 'data');

const SECTION_MAP = {
  overview:     { title: 'Overview',             file: 'overview.json' },
  market:       { title: 'Market & Stats',       file: 'statistics.json' },
  competitors:  { title: 'Competitors',          file: 'competitors.json' },
  brand:        { title: 'Brand',                file: 'brand.json' },
  gtm:          { title: 'GTM Plans',            file: 'gtm-plans.json' },
  product:      { title: 'Product Specs',        file: 'confluence-product-specs.json' },
  faq:          { title: 'FAQ',                  file: 'faq.json' },
  stakeholders: { title: 'Stakeholder Insights', file: 'stakeholders.json' },
  historical:   { title: 'Historical',           file: 'timeline.json' },
};

function summarize(file, data) {
  if (file === 'competitors.json') return (data.competitors?.length || 0) + ' competitors (channel intelligence): ' + (data.competitors || []).map(c => c.name).join(', ');
  if (file === 'brand.json')       return 'Identity: ' + (data.identity?.name || '') + '. Essence: ' + (data.identity?.essence || '') + '. ' + (data.embeds?.length || 0) + ' embeds.';
  if (file === 'gtm-plans.json')   return (data.production_milestones?.length || 0) + ' production milestones, ' + (data.customer_journeys?.length || 0) + ' customer journey areas, ' + (data.key_user_flows?.length || 0) + ' user flows.';
  if (file === 'statistics.json')  return (data.kpis?.length || 0) + ' KPIs, ' + (data.segments?.length || 0) + ' segments, ' + (data.naming_options_explored?.length || 0) + ' naming options explored.';
  if (file === 'stakeholders.json')return (data.respondents?.length || 0) + ' respondents, ' + (data.aggregated_themes?.length || 0) + ' themes (incl. notable divergences on target and personality).';
  if (file === 'faq.json')         return (data.items?.length || 0) + ' FAQ items across ' + (data.categories?.length || 0) + ' categories. Status: ' + JSON.stringify(data.summary || {});
  if (file === 'overview.json')    return 'Elevator pitch, ' + (data.kpis?.length || 0) + ' KPIs, what-we-know/testing/open-questions.';
  if (file === 'timeline.json')    return (data.milestones?.length || 0) + ' milestones, ' + (data.themes?.length || 0) + ' themes.';
  if (file === 'confluence-product-specs.json') return (data.sections?.length || 0) + ' sections from Confluence page ' + (data.page_id || '') + '. Status: ' + (data.status || '');
  return '';
}

const sections = {};
for (const [id, meta] of Object.entries(SECTION_MAP)) {
  try {
    const data = JSON.parse(readFileSync(join(DATA, meta.file), 'utf8'));
    sections[id] = { title: meta.title, data_file: 'data/' + meta.file, summary: summarize(meta.file, data) };
  } catch (e) {
    sections[id] = { title: meta.title, data_file: 'data/' + meta.file, missing: true, error: e.code || e.message };
  }
}

const report = JSON.parse(readFileSync(join(DATA, 'extracted', '_report.json'), 'utf8'));
const documents = report.filter(r => !r.error).map(r => ({
  id: r.id,
  filename: r.filename,
  kind: r.kind,
  chars: r.chars,
  source_file: 'sources/' + r.filename,
  extracted_file: 'data/extracted/' + r.id + '.json',
}));

writeFileSync(join(DATA, 'manifest.json'), JSON.stringify({
  version: '1.0',
  generated_at: new Date().toISOString(),
  project: 'IP Intelligence Center — Dindix research consolidation',
  sections,
  documents,
}, null, 2));

console.log('Manifest written. Sections: ' + Object.keys(sections).length + ', Documents: ' + documents.length + '.');

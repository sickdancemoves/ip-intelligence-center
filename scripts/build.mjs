// scripts/build.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, cpSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PARTIALS = join(ROOT, 'partials');
const DATA = join(ROOT, 'data');
const PUBLIC = join(ROOT, 'public');

const SECTIONS = [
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

const sidebar = readFileSync(join(PARTIALS, 'sidebar.html'), 'utf8');
const chat = readFileSync(join(PARTIALS, 'chat.html'), 'utf8');
const emptyTpl = readFileSync(join(PARTIALS, 'section-empty.html'), 'utf8');

// Section renderers will be added in Phase 3. For now, every section uses the empty template.
function renderSection(s) {
  return emptyTpl
    .replaceAll('__ID__', s.id)
    .replace('__TITLE__', s.title)
    .replace('__SUB__', s.sub);
}

const sectionsHtml = SECTIONS.map(renderSection).join('\n');

const html = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>IP Intelligence Center · Dindix</title>
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  ${sidebar}
  <header class="header">
    <div class="header__title" id="header-title">Overview</div>
    <button class="header__chat-btn" id="open-chat">Ask the data</button>
  </header>
  <main class="main">
    ${sectionsHtml}
  </main>
  ${chat}
  <script src="/app.js"></script>
</body>
</html>`;

writeFileSync(join(PUBLIC, 'index.html'), html);

// Copy design tokens into /public so they're served at /design-tokens/lf-tokens.css
mkdirSync(join(PUBLIC, 'design-tokens'), { recursive: true });
cpSync(join(ROOT, 'design-tokens'), join(PUBLIC, 'design-tokens'), { recursive: true });

console.log(`Built public/index.html with ${SECTIONS.length} sections.`);

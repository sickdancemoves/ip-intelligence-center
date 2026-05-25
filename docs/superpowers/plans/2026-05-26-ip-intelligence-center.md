# IP Intelligence Center Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a public, brand-consistent dashboard at `ip-intelligence-center.pages.dev` that consolidates 21 research files (and a Confluence page) on Dindix into a navigable interface with an in-page Claude chat.

**Architecture:** Static HTML rendered from `data/*.json` (synthesized in-session by Claude from the raw files in `sources/`), served by Cloudflare Pages, with a Pages Function (`functions/api/chat.js`) acting as a rate-limited proxy to Anthropic for the chat. Repo doubles as a knowledge base for parallel Claude sessions via `CLAUDE.md` + `data/manifest.json`.

**Tech Stack:** Plain HTML/CSS/JS (no framework), Node.js build script, npm packages: `pdf-parse` (PDF text), `xlsx` (FAQ), `node-html-parser` (HTML data), `marked` (chat markdown render). Cloudflare Pages + Pages Functions (Workers) + KV (rate-limit + chat log) + AI Gateway (budget cap). Anthropic Messages API via `fetch`.

**Repo:** `sickdancemoves/ip-intelligence-center` (public, created at Task 25)

**Spec reference:** `docs/superpowers/specs/2026-05-26-ip-intelligence-center-design.md`

### Safety pattern (read first)

- All HTML is rendered at **build time** by `scripts/build.mjs` using template literals — equivalent to any static site generator. The output is a static file. JSON inputs are authored by Claude in this session, never visitor-provided.
- At **runtime**, dynamic DOM updates use `textContent`, `createElement`, `appendChild`, `replaceChildren(cloneNode(...))`, and `<template>` elements. Runtime code never assigns to `.innerHTML`. This keeps the door shut on XSS even though our current data is trusted.

---

## File structure (locked from spec)

```
ip-intelligence-center/
├── public/
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   └── assets/
├── functions/
│   ├── api/
│   │   ├── chat.js
│   │   └── health.js
│   └── _middleware.js
├── data/
│   ├── manifest.json
│   ├── overview.json
│   ├── competitors.json
│   ├── statistics.json
│   ├── gtm-plans.json
│   ├── brand.json
│   ├── stakeholders.json
│   ├── faq.json
│   ├── timeline.json
│   └── confluence-product-specs.json
├── sources/                          # gitignored
├── scripts/
│   ├── extract-text.mjs
│   ├── build.mjs
│   ├── build-manifest.mjs
│   ├── confluence-sync.mjs
│   └── validate-data.mjs
├── partials/
│   ├── sidebar.html
│   ├── chat.html
│   └── section-*.html
├── design-tokens/lf-tokens.css
├── docs/superpowers/{specs,plans}/
├── CLAUDE.md
├── README.md
├── wrangler.toml
├── .gitignore
├── .dev.vars.example
└── package.json
```

---

## Phase 0 — Unblock

### Task 1: Set up project skeleton and move source files

**Files:**
- Create: `~/ip-intelligence-center/.gitignore` (extend existing)
- Create: `~/ip-intelligence-center/sources/` (directory)
- Move: `~/IP Research 2026/*` → `~/ip-intelligence-center/sources/`

- [ ] **Step 1:** Update `.gitignore`

```bash
cat > /Users/diegoampuero/ip-intelligence-center/.gitignore <<'EOF'
node_modules/
sources/
.env
.dev.vars
.wrangler/
public/sources/
public/data/
.DS_Store
*.log
EOF
```

- [ ] **Step 2:** Create sources/ and move the research files

```bash
mkdir -p /Users/diegoampuero/ip-intelligence-center/sources
mv "/Users/diegoampuero/IP Research 2026"/* /Users/diegoampuero/ip-intelligence-center/sources/
rmdir "/Users/diegoampuero/IP Research 2026"
ls /Users/diegoampuero/ip-intelligence-center/sources/ | wc -l
```

Expected: `21`

- [ ] **Step 3:** Verify gitignore works

```bash
cd /Users/diegoampuero/ip-intelligence-center
git status --porcelain | grep -c "^?? sources/"
```

Expected: `0`

- [ ] **Step 4:** Commit

```bash
cd /Users/diegoampuero/ip-intelligence-center
git add .gitignore
git commit -m "chore: gitignore sources/ and secret files"
```

---

### Task 2: Initialize package.json and install build dependencies

**Files:**
- Create: `~/ip-intelligence-center/package.json`

- [ ] **Step 1:** Initialize package.json

```bash
cd /Users/diegoampuero/ip-intelligence-center
cat > package.json <<'EOF'
{
  "name": "ip-intelligence-center",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "extract": "node scripts/extract-text.mjs",
    "manifest": "node scripts/build-manifest.mjs",
    "build": "node scripts/build.mjs",
    "dev": "wrangler pages dev public --compatibility-date=2026-01-01",
    "deploy": "wrangler pages deploy public"
  },
  "dependencies": {
    "marked": "^14.1.0"
  },
  "devDependencies": {
    "pdf-parse": "^1.1.1",
    "xlsx": "^0.18.5",
    "node-html-parser": "^7.0.0",
    "wrangler": "^4.0.0"
  }
}
EOF
npm install
```

Expected: install completes without errors.

- [ ] **Step 2:** Commit

```bash
git add package.json package-lock.json
git commit -m "chore: initialize package.json with build deps"
```

---

## Phase 1 — Scaffold

### Task 3: Copy LaFinteca design tokens

**Files:**
- Create: `~/ip-intelligence-center/design-tokens/lf-tokens.css`
- Copy: `~/lafinteca-home/colors_and_type.css` → `design-tokens/lf-tokens.css`
- Copy: `~/lafinteca-home/fonts/*.ttf` → `~/ip-intelligence-center/public/assets/fonts/`

- [ ] **Step 1:** Copy tokens + fonts

```bash
cd /Users/diegoampuero/ip-intelligence-center
mkdir -p design-tokens public/assets/fonts
cp /Users/diegoampuero/lafinteca-home/colors_and_type.css design-tokens/lf-tokens.css
cp /Users/diegoampuero/lafinteca-home/fonts/*.ttf public/assets/fonts/
ls public/assets/fonts/ | wc -l
```

Expected: 14

- [ ] **Step 2:** Fix font paths

```bash
sed -i '' "s|url('fonts/|url('/assets/fonts/|g" design-tokens/lf-tokens.css
grep -c "url('/assets/fonts/" design-tokens/lf-tokens.css
```

Expected: 14

- [ ] **Step 3:** Commit

```bash
git add design-tokens/ public/assets/fonts/
git commit -m "feat: import LaFinteca design tokens and fonts"
```

---

### Task 4: Dashboard CSS (dark-mode default)

**Files:**
- Create: `~/ip-intelligence-center/public/styles.css`

- [ ] **Step 1:** Write the CSS

```css
/* public/styles.css */
@import url('/design-tokens/lf-tokens.css');

* { box-sizing: border-box; margin: 0; padding: 0; }
html { font-size: 16px; }
body {
  font-family: var(--font-body);
  background: var(--lf-purple-950);
  color: var(--lf-white);
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
  display: grid;
  grid-template-columns: 260px 1fr;
  grid-template-rows: auto 1fr;
  grid-template-areas:
    "sidebar header"
    "sidebar main";
}

.sidebar {
  grid-area: sidebar;
  background: #12042A;
  border-right: 1px solid rgba(195,171,255,0.15);
  padding: var(--space-6);
  position: sticky; top: 0; height: 100vh; overflow-y: auto;
}
.sidebar__logo {
  font-family: var(--font-display);
  font-weight: 700; font-size: var(--text-lg);
  letter-spacing: var(--tracking-tight);
  margin-bottom: var(--space-2);
  color: var(--lf-lime);
}
.sidebar__sub {
  font-size: var(--text-xs); color: var(--lf-purple-300);
  letter-spacing: var(--tracking-wider); text-transform: uppercase;
  margin-bottom: var(--space-6);
}
.sidebar__nav { display: flex; flex-direction: column; gap: 2px; }
.sidebar__link {
  display: block; padding: var(--space-2) var(--space-3);
  color: var(--lf-purple-300); text-decoration: none;
  border-radius: var(--radius-md);
  font-size: var(--text-sm); font-weight: 500;
  transition: background 120ms, color 120ms;
}
.sidebar__link:hover { background: rgba(195,171,255,0.08); color: var(--lf-white); }
.sidebar__link.is-active { background: rgba(191,254,67,0.10); color: var(--lf-lime); }

.header {
  grid-area: header;
  padding: var(--space-6) var(--space-8);
  display: flex; align-items: center; justify-content: space-between;
  border-bottom: 1px solid rgba(195,171,255,0.15);
}
.header__title { font-family: var(--font-display); font-size: var(--text-2xl); font-weight: 600; }
.header__chat-btn {
  background: var(--lf-lime); color: var(--lf-purple-950);
  border: 0; padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-full);
  font-family: var(--font-body); font-weight: 600; cursor: pointer;
}
.header__chat-btn:hover { background: var(--lf-lime-dark); }

.main { grid-area: main; padding: var(--space-8); max-width: 1280px; }
.section { display: none; }
.section.is-active { display: block; }
.section__h { font-family: var(--font-display); font-size: var(--text-4xl); font-weight: 700; letter-spacing: var(--tracking-tight); margin-bottom: var(--space-2); }
.section__sub { font-size: var(--text-base); color: var(--lf-purple-300); margin-bottom: var(--space-8); }

.card {
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(195,171,255,0.10);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
  margin-bottom: var(--space-4);
}
.card__h { font-family: var(--font-display); font-weight: 600; font-size: var(--text-xl); margin-bottom: var(--space-2); }
.card__meta { font-size: var(--text-xs); color: var(--lf-purple-300); text-transform: uppercase; letter-spacing: var(--tracking-wider); margin-bottom: var(--space-3); }

.grid { display: grid; gap: var(--space-4); }
.grid--2 { grid-template-columns: repeat(2, 1fr); }
.grid--3 { grid-template-columns: repeat(3, 1fr); }
@media (max-width: 1100px) { .grid--3 { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 800px) { .grid--2, .grid--3 { grid-template-columns: 1fr; } }

.kpi {
  background: rgba(191,254,67,0.06);
  border: 1px solid rgba(191,254,67,0.20);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
}
.kpi__label { font-size: var(--text-xs); text-transform: uppercase; letter-spacing: var(--tracking-wider); color: var(--lf-purple-300); margin-bottom: var(--space-2); }
.kpi__value { font-family: var(--font-display); font-size: var(--text-4xl); font-weight: 700; color: var(--lf-lime); line-height: 1; }
.kpi__note { font-size: var(--text-sm); color: rgba(255,255,255,0.6); margin-top: var(--space-2); }

.competitor-card { cursor: pointer; transition: border-color 120ms; }
.competitor-card:hover { border-color: var(--lf-lime); }
.competitor-card__pos { color: var(--lf-purple-300); font-size: var(--text-sm); margin-bottom: var(--space-3); }
.competitor-card__tags { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.competitor-card__tag { font-size: var(--text-xs); padding: 2px 8px; border-radius: var(--radius-full); background: rgba(195,171,255,0.10); color: var(--lf-purple-300); }

.drawer { position: fixed; top: 0; right: -540px; width: 540px; max-width: 90vw; height: 100vh; background: #12042A; border-left: 1px solid rgba(195,171,255,0.20); padding: var(--space-6); overflow-y: auto; transition: right 220ms ease; z-index: 200; }
.drawer.is-open { right: 0; }
.drawer__close { background: none; border: 0; color: var(--lf-purple-300); cursor: pointer; font-size: var(--text-xl); float: right; }
.drawer-detail { display: none; }
.drawer-detail.is-active { display: block; }
.drawer__category { color: var(--lf-lime); font-size: var(--text-sm); text-transform: uppercase; letter-spacing: var(--tracking-wider); margin-bottom: var(--space-4); }
.drawer__title { font-family: var(--font-display); font-size: var(--text-2xl); font-weight: 700; margin-bottom: var(--space-2); }
.drawer__section { margin-bottom: var(--space-5); }
.drawer__section h4 { font-family: var(--font-display); font-size: var(--text-sm); text-transform: uppercase; letter-spacing: var(--tracking-wider); color: var(--lf-purple-300); margin-bottom: var(--space-2); }
.drawer__embed { width: 100%; height: 60vh; border: 1px solid rgba(195,171,255,0.10); border-radius: var(--radius-md); margin-top: var(--space-3); background: white; }

.chat {
  position: fixed; bottom: var(--space-6); right: var(--space-6);
  width: 380px; max-height: 70vh;
  background: var(--lf-purple-800);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-purple);
  display: none; flex-direction: column;
  z-index: 100;
}
.chat.is-open { display: flex; }
.chat__header { padding: var(--space-4); border-bottom: 1px solid rgba(255,255,255,0.10); display: flex; justify-content: space-between; align-items: center; }
.chat__title { font-weight: 600; color: var(--lf-lime); }
.chat__close { background: none; border: 0; color: var(--lf-purple-300); cursor: pointer; font-size: var(--text-lg); }
.chat__messages { flex: 1; overflow-y: auto; padding: var(--space-4); display: flex; flex-direction: column; gap: var(--space-3); }
.chat__msg { padding: var(--space-3); border-radius: var(--radius-md); font-size: var(--text-sm); line-height: var(--leading-relaxed); white-space: pre-wrap; }
.chat__msg--user { background: rgba(191,254,67,0.15); color: var(--lf-lime); align-self: flex-end; max-width: 80%; }
.chat__msg--assistant { background: rgba(0,0,0,0.25); color: var(--lf-white); max-width: 90%; }
.chat__input-row { display: flex; gap: var(--space-2); padding: var(--space-4); border-top: 1px solid rgba(255,255,255,0.10); }
.chat__input { flex: 1; background: rgba(0,0,0,0.30); border: 1px solid rgba(255,255,255,0.10); color: var(--lf-white); padding: var(--space-2) var(--space-3); border-radius: var(--radius-md); font-family: var(--font-body); }
.chat__send { background: var(--lf-lime); color: var(--lf-purple-950); border: 0; padding: var(--space-2) var(--space-4); border-radius: var(--radius-md); font-weight: 600; cursor: pointer; }

.ask { display: flex; flex-direction: column; height: calc(100vh - 180px); max-width: 880px; }
.ask__msgs { flex: 1; overflow-y: auto; padding-right: 8px; margin-bottom: 16px; }
.ask__msg { padding: 16px; border-radius: 12px; margin-bottom: 12px; line-height: 1.6; white-space: pre-wrap; }
.ask__msg--user { background: rgba(191,254,67,0.10); border: 1px solid rgba(191,254,67,0.30); }
.ask__msg--assistant { background: rgba(195,171,255,0.06); border: 1px solid rgba(195,171,255,0.15); }
.ask__input-wrap { display: flex; gap: 8px; padding-top: 12px; border-top: 1px solid rgba(195,171,255,0.15); }
.ask__input { flex: 1; padding: 14px; background: rgba(0,0,0,0.30); border: 1px solid rgba(255,255,255,0.10); border-radius: 8px; color: white; font-family: var(--font-body); font-size: 16px; }
.ask__send { padding: 14px 24px; background: var(--lf-lime); color: var(--lf-purple-950); border: 0; border-radius: 8px; font-weight: 600; cursor: pointer; }
.ask__model { display: flex; gap: 8px; align-items: center; font-size: 12px; color: var(--lf-purple-300); margin-top: 8px; }
```

- [ ] **Step 2:** Commit

```bash
git add public/styles.css
git commit -m "feat: dashboard CSS with LF brand dark theme"
```

---

### Task 5: Base HTML partials

**Files:**
- Create: `~/ip-intelligence-center/partials/sidebar.html`
- Create: `~/ip-intelligence-center/partials/chat.html`
- Create: `~/ip-intelligence-center/partials/section-empty.html`

- [ ] **Step 1:** Sidebar partial

```bash
mkdir -p /Users/diegoampuero/ip-intelligence-center/partials
cat > /Users/diegoampuero/ip-intelligence-center/partials/sidebar.html <<'EOF'
<aside class="sidebar">
  <div class="sidebar__logo">IP INTELLIGENCE</div>
  <div class="sidebar__sub">DINDIX · LaFinteca</div>
  <nav class="sidebar__nav">
    <a class="sidebar__link is-active" href="#overview" data-section="overview">Overview</a>
    <a class="sidebar__link" href="#market" data-section="market">Market &amp; Stats</a>
    <a class="sidebar__link" href="#competitors" data-section="competitors">Competitors</a>
    <a class="sidebar__link" href="#brand" data-section="brand">Brand</a>
    <a class="sidebar__link" href="#gtm" data-section="gtm">GTM Plans</a>
    <a class="sidebar__link" href="#product" data-section="product">Product Specs</a>
    <a class="sidebar__link" href="#faq" data-section="faq">FAQ</a>
    <a class="sidebar__link" href="#stakeholders" data-section="stakeholders">Stakeholder Insights</a>
    <a class="sidebar__link" href="#historical" data-section="historical">Historical</a>
    <a class="sidebar__link" href="#sources" data-section="sources">Sources</a>
    <a class="sidebar__link" href="#ask" data-section="ask">Ask</a>
  </nav>
</aside>
EOF
```

- [ ] **Step 2:** Chat partial

```bash
cat > /Users/diegoampuero/ip-intelligence-center/partials/chat.html <<'EOF'
<div class="chat" id="chat-panel">
  <div class="chat__header">
    <span class="chat__title">Ask the data</span>
    <button class="chat__close" id="chat-close">×</button>
  </div>
  <div class="chat__messages" id="chat-messages"></div>
  <div class="chat__input-row">
    <input class="chat__input" id="chat-input" placeholder="Ask about competitors, GTM, brand…" />
    <button class="chat__send" id="chat-send">Send</button>
  </div>
</div>
EOF
```

- [ ] **Step 3:** Empty section template

```bash
cat > /Users/diegoampuero/ip-intelligence-center/partials/section-empty.html <<'EOF'
<section class="section" data-section="__ID__" id="section-__ID__">
  <h1 class="section__h">__TITLE__</h1>
  <p class="section__sub">__SUB__</p>
  <div class="card"><p>Coming soon — data ingest pending.</p></div>
</section>
EOF
```

- [ ] **Step 4:** Verify partials exist

```bash
ls /Users/diegoampuero/ip-intelligence-center/partials/
```

Expected: `chat.html  section-empty.html  sidebar.html`

- [ ] **Step 5:** Commit

```bash
git add partials/
git commit -m "feat: HTML partials for sidebar, chat panel, section template"
```

---

### Task 6: Build script (Phase 1 version — empty sections)

**Files:**
- Create: `~/ip-intelligence-center/scripts/build.mjs`

This is the **scaffold version** of build.mjs. It will be incrementally expanded in Tasks 18-21 to render each data-backed section.

- [ ] **Step 1:** Write build.mjs

```javascript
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

// Section renderers will be added in Tasks 18-21. For now, every section uses the empty template.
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
```

- [ ] **Step 2:** Build

```bash
cd /Users/diegoampuero/ip-intelligence-center
node scripts/build.mjs
```

Expected: `Built public/index.html with 11 sections.`

- [ ] **Step 3:** Verify

```bash
test -f public/index.html && grep -c 'class="section"' public/index.html
```

Expected: `11`

- [ ] **Step 4:** Commit

```bash
git add scripts/build.mjs public/index.html public/design-tokens/
git commit -m "feat: scaffold build script rendering 11 empty sections"
```

---

### Task 7: Frontend app.js — routing + chat panel

**Files:**
- Create: `~/ip-intelligence-center/public/app.js`

This is the scaffold version. It will be extended in Tasks 19 (drawer interaction) and 21 (Ask wiring).

- [ ] **Step 1:** Write app.js

```javascript
// public/app.js
(function () {
  // === Section routing via hash ===
  const links = document.querySelectorAll('.sidebar__link');
  const sections = document.querySelectorAll('.section');
  const headerTitle = document.getElementById('header-title');

  function activate(id) {
    const targetId = id || 'overview';
    let title = 'Overview';
    sections.forEach(s => {
      const match = s.dataset.section === targetId;
      s.classList.toggle('is-active', match);
      if (match) {
        const h = s.querySelector('.section__h');
        if (h) title = h.textContent;
      }
    });
    links.forEach(l => l.classList.toggle('is-active', l.dataset.section === targetId));
    if (headerTitle) headerTitle.textContent = title;
  }

  function fromHash() {
    activate((location.hash || '#overview').slice(1));
  }

  window.addEventListener('hashchange', fromHash);
  fromHash();

  // === Floating chat panel toggle ===
  const chatPanel = document.getElementById('chat-panel');
  const openBtn = document.getElementById('open-chat');
  const closeBtn = document.getElementById('chat-close');
  if (openBtn) openBtn.addEventListener('click', () => chatPanel.classList.add('is-open'));
  if (closeBtn) closeBtn.addEventListener('click', () => chatPanel.classList.remove('is-open'));

  // === Floating chat send (calls /api/chat in Phase 4) ===
  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send');
  const messages = document.getElementById('chat-messages');

  function appendMsg(role, text) {
    const div = document.createElement('div');
    div.className = 'chat__msg chat__msg--' + role;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }

  async function send() {
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    appendMsg('user', text);
    const placeholder = appendMsg('assistant', '…');
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: text }] }),
      });
      if (!r.ok) {
        placeholder.textContent = '(' + r.status + ') ' + (await r.text());
        return;
      }
      placeholder.textContent = '';
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        placeholder.textContent += decoder.decode(value);
        messages.scrollTop = messages.scrollHeight;
      }
    } catch (e) {
      placeholder.textContent = 'Error: ' + e.message;
    }
  }

  if (sendBtn) sendBtn.addEventListener('click', send);
  if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
})();
```

- [ ] **Step 2:** Smoke test

```bash
cd /Users/diegoampuero/ip-intelligence-center
node scripts/build.mjs
npx http-server public -p 4173 &
sleep 2
open http://localhost:4173
```

Expected: dashboard loads with sidebar, dark theme, lime accents. Clicking nav items swaps sections (each currently empty). `kill %1` to stop.

- [ ] **Step 3:** Commit

```bash
git add public/app.js
git commit -m "feat: frontend routing + floating chat panel scaffold"
```

---

## Phase 2 — Ingest the research

### Task 8: Text extraction utility

**Files:**
- Create: `~/ip-intelligence-center/scripts/extract-text.mjs`
- Output: `~/ip-intelligence-center/data/extracted/*.json` (one per source file)

- [ ] **Step 1:** Write the extractor

```javascript
// scripts/extract-text.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, basename, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const SOURCES = join(ROOT, 'sources');
const OUT = join(ROOT, 'data', 'extracted');
mkdirSync(OUT, { recursive: true });

const pdfParse = (await import('pdf-parse')).default;
const xlsx = await import('xlsx');
const { parse: parseHTML } = await import('node-html-parser');

function idFor(path) {
  return createHash('md5').update(path).digest('hex').slice(0, 10);
}

async function extractPDF(path) {
  const buf = readFileSync(path);
  const r = await pdfParse(buf);
  return { kind: 'pdf', pages: r.numpages, text: r.text };
}

function extractHTML(path) {
  const raw = readFileSync(path, 'utf8');
  const root = parseHTML(raw);
  root.querySelectorAll('script,style').forEach(n => n.remove());
  const text = root.text.replace(/\s+/g, ' ').trim();
  return { kind: 'html', text, raw_bytes: raw.length, embed_url: '/sources/' + basename(path) };
}

function extractCSV(path) {
  const raw = readFileSync(path, 'utf8');
  const lines = raw.split(/\r?\n/).filter(Boolean);
  const headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, ''));
  const rows = lines.slice(1).map(line => {
    const cells = (line.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || [])
      .slice(0, -1)
      .map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'));
    const obj = {};
    headers.forEach((h, i) => { obj[h] = cells[i] || ''; });
    return obj;
  });
  return { kind: 'csv', headers, rows, text: raw };
}

function extractXLSX(path) {
  const wb = xlsx.readFile(path);
  const sheets = {};
  wb.SheetNames.forEach(name => {
    sheets[name] = xlsx.utils.sheet_to_json(wb.Sheets[name], { defval: '' });
  });
  return { kind: 'xlsx', sheet_names: wb.SheetNames, sheets };
}

async function extract(path) {
  const ext = extname(path).toLowerCase();
  if (ext === '.pdf') return extractPDF(path);
  if (ext === '.html' || ext === '.htm') return extractHTML(path);
  if (ext === '.csv') return extractCSV(path);
  if (ext === '.xlsx') return extractXLSX(path);
  if (ext === '.pptx') return { kind: 'pptx', text: '', note: 'binary, see PDF version' };
  if (ext === '.fig')  return { kind: 'fig',  text: '', note: 'Figma binary, link only' };
  return { kind: 'unknown', text: '' };
}

const files = readdirSync(SOURCES).filter(f => !f.startsWith('.')).sort();
const report = [];
for (const f of files) {
  const path = join(SOURCES, f);
  const stat = statSync(path);
  if (!stat.isFile()) continue;
  const id = idFor(f);
  try {
    const meta = await extract(path);
    writeFileSync(
      join(OUT, id + '.json'),
      JSON.stringify({ id, filename: f, size: stat.size, mtime: stat.mtime.toISOString(), ...meta }, null, 2)
    );
    report.push({ id, filename: f, kind: meta.kind, chars: (meta.text || '').length });
    console.log('✓ ' + f + ' → ' + id + '.json (' + meta.kind + ')');
  } catch (e) {
    console.error('✗ ' + f + ': ' + e.message);
    report.push({ id, filename: f, error: e.message });
  }
}
writeFileSync(join(OUT, '_report.json'), JSON.stringify(report, null, 2));
console.log('\nExtracted ' + report.filter(r => !r.error).length + '/' + report.length + ' files.');
```

- [ ] **Step 2:** Run it

```bash
cd /Users/diegoampuero/ip-intelligence-center
npm run extract
```

Expected: 21 ✓ lines.

- [ ] **Step 3:** Spot-check the biggest file

```bash
node -e "const fs=require('fs');const files=fs.readdirSync('data/extracted').filter(f=>f!=='_report.json');let big=files.map(f=>{const d=JSON.parse(fs.readFileSync('data/extracted/'+f,'utf8'));return{file:d.filename,chars:(d.text||'').length};}).sort((a,b)=>b.chars-a.chars)[0];console.log('Biggest:',big);"
```

Expected: the market research PDF with hundreds of thousands of chars.

- [ ] **Step 4:** Commit (the extracted/ dir IS committed; only sources/ is gitignored)

```bash
git add scripts/extract-text.mjs data/extracted/
git commit -m "feat: extract text from all source files into data/extracted/"
```

---

### Task 9: Synthesize competitors.json (Claude in-session)

**This task is performed by Claude reading `data/extracted/` files and writing `data/competitors.json` directly.** No script — synthesis IS the work.

**Source extractions to read:**
- `asaas-channel-report.html`
- `conta-simples-channel-report.html`
- `cora-channel-report.html`
- `nubank-mega-report.html`
- `stone-channel-report.html`
- `dindix-competitive-matrix - Competitive Matrix.csv`
- `dindix_competitive_brand_report_v3.html`

**Schema for `data/competitors.json`:**

```jsonc
{
  "version": "1.0",
  "generated_at": "2026-05-26T...",
  "competitors": [
    {
      "id": "nubank",
      "name": "Nubank",
      "category": "Neobank / PF + PJ",
      "positioning": "...",
      "pricing": { "pix_in": "...", "pix_out": "...", "monthly_fee": "...", "notes": "..." },
      "strengths": ["..."],
      "weaknesses": ["..."],
      "key_differentiator": "...",
      "channels": ["..."],
      "source_files": ["sources/nubank-mega-report.html", "sources/dindix-competitive-matrix - Competitive Matrix.csv"],
      "channel_report_embed_url": "/sources/nubank-mega-report.html",
      "last_updated_in_research": "2026-05-25"
    }
  ],
  "matrix_dimensions": ["pricing", "ux", "pj_features", "api_support", "regulatory_status"],
  "comparative_matrix": [ /* parsed rows from competitive-matrix CSV */ ]
}
```

- [ ] **Step 1:** Read each of the 7 source extractions via the Read tool.
- [ ] **Step 2:** Write `data/competitors.json` with the schema above. Include ALL competitors found across the 5 channel reports + matrix CSV (typically 5+). Be faithful to source content; mark as `"unknown"` anything not stated.
- [ ] **Step 3:** Validate

```bash
node -e "const d=JSON.parse(require('fs').readFileSync('data/competitors.json','utf8'));console.log('Competitors:',d.competitors.length);d.competitors.forEach(c=>{if(!c.name||!c.source_files)throw new Error('Missing fields on '+c.id);});console.log('OK');"
```

Expected: `Competitors: 5` (minimum), `OK`.

- [ ] **Step 4:** Commit

```bash
git add data/competitors.json
git commit -m "data: synthesize competitors.json from 5 channel reports + matrix"
```

---

### Task 10: Synthesize brand.json

**Source extractions:**
- `Brand Guidelines - Dindix.pdf`
- `dindix_brand_foundation.pdf`
- `dindix_brand_platform_three_views.html`
- `dindix_brand_unified_print.html`
- `dindix_competitive_brand_report_v3.html`
- `dindix_photo_direction_v3.html`
- `dindix-brand-platform-matrix - Brand Platform Matrix.csv`
- `Dindix Landing Page (Internal).fig` (link only — no extracted text)

**Schema for `data/brand.json`:**

```jsonc
{
  "version": "1.0",
  "generated_at": "...",
  "identity": {
    "name": "Dindix",
    "tagline_options": ["..."],
    "value_proposition": "...",
    "personality_traits": ["..."],
    "tone_of_voice": "..."
  },
  "visual": {
    "primary_colors": [{ "name": "...", "hex": "..." }],
    "secondary_colors": [{ "name": "...", "hex": "..." }],
    "typography": { "display": "...", "body": "..." },
    "logo_variants": ["..."],
    "photo_direction_summary": "..."
  },
  "platform_matrix": [ /* parsed from CSV */ ],
  "embeds": [
    { "title": "Brand Platform — 3 Views", "url": "/sources/dindix_brand_platform_three_views.html" },
    { "title": "Brand Unified Print",      "url": "/sources/dindix_brand_unified_print.html" },
    { "title": "Photo Direction v3",        "url": "/sources/dindix_photo_direction_v3.html" }
  ],
  "figma_url": "(link to the Figma file if discoverable, else null)",
  "source_files": ["sources/Brand Guidelines - Dindix.pdf", "..."]
}
```

- [ ] **Step 1:** Read the 8 source extractions.
- [ ] **Step 2:** Write `data/brand.json`.
- [ ] **Step 3:** Validate

```bash
node -e "const d=JSON.parse(require('fs').readFileSync('data/brand.json','utf8'));if(!d.identity||!d.identity.name)throw new Error('no name');console.log('OK',d.identity.name);"
```

- [ ] **Step 4:** Commit

```bash
git add data/brand.json
git commit -m "data: synthesize brand.json from 8 brand artifacts"
```

---

### Task 11: Synthesize gtm-plans.json

**Source extraction:**
- `Dindix_GTM_Plan_LaFinteca.pdf`

**Schema for `data/gtm-plans.json`:**

```jsonc
{
  "version": "1.0",
  "generated_at": "...",
  "phases": [
    {
      "id": "t-minus-6mo",
      "name": "Pre-launch (T-6mo)",
      "objectives": ["..."],
      "tactics": ["..."],
      "channels": ["..."],
      "kpis": ["..."],
      "owner": "..."
    }
  ],
  "channels_detail": [{ "channel": "...", "strategy": "...", "budget_notes": "..." }],
  "narrative_pillars": ["..."],
  "source_files": ["sources/Dindix_GTM_Plan_LaFinteca.pdf"]
}
```

- [ ] **Step 1:** Read the GTM PDF extraction.
- [ ] **Step 2:** Write `data/gtm-plans.json` — extract whatever phasing actually appears in the doc (don't force the template structure if it's different).
- [ ] **Step 3:** Validate

```bash
node -e "const d=JSON.parse(require('fs').readFileSync('data/gtm-plans.json','utf8'));console.log('Phases:',d.phases.length);"
```

- [ ] **Step 4:** Commit

```bash
git add data/gtm-plans.json
git commit -m "data: synthesize gtm-plans.json from GTM plan PDF"
```

---

### Task 12: Synthesize statistics.json (biggest synthesis)

**Source extraction:**
- `LF Marketing - B2B Digital Bank Research v2.pdf` (the 12.9MB doc — biggest)

**Schema for `data/statistics.json`:**

```jsonc
{
  "version": "1.0",
  "generated_at": "...",
  "market_overview": "...",
  "kpis": [{ "label": "BR Payments TAM (2026)", "value": "...", "source": "...", "year": 2026 }],
  "pix_adoption": { "current_users": "...", "growth_curve_notes": "...", "chart_data": [{ "year": 2020, "value": 0 }] },
  "ip_landscape": { "total_ips": "...", "new_2026": "...", "bcb_notes": "..." },
  "segments": [{ "name": "PJ MEI", "size": "...", "trends": ["..."] }],
  "regulatory_state": { "current_phase": "...", "upcoming_changes": ["..."] },
  "key_quotes": [{ "quote": "...", "page": 12 }],
  "source_files": ["sources/LF Marketing - B2B Digital Bank Research v2.pdf"]
}
```

- [ ] **Step 1:** Read the market research extraction. Synthesize in passes if needed (this file is large).
- [ ] **Step 2:** Write `data/statistics.json`. Be honest about what's actually present; do not fabricate numbers.
- [ ] **Step 3:** Validate

```bash
node -e "const d=JSON.parse(require('fs').readFileSync('data/statistics.json','utf8'));console.log('KPIs:',d.kpis.length,'| Segments:',d.segments.length);"
```

- [ ] **Step 4:** Commit

```bash
git add data/statistics.json
git commit -m "data: synthesize statistics.json from market research PDF"
```

---

### Task 13: Synthesize stakeholders.json

**Source extractions:**
- `Questionario_Stakeholders_V2 (Omar).pdf`
- `Questionario_Stakeholders_V3 (Diego).pdf`
- `Questionario_Stakeholders_V4 (Dima).pdf`

**Schema for `data/stakeholders.json`:**

```jsonc
{
  "version": "1.0",
  "generated_at": "...",
  "respondents": [
    {
      "id": "omar",
      "name": "Omar",
      "role": "...",
      "responses": [{ "question": "...", "answer": "..." }],
      "source_file": "sources/Questionario_Stakeholders_V2 (Omar).pdf"
    },
    { "id": "diego", "name": "Diego", "role": "...", "responses": [], "source_file": "..." },
    { "id": "dima",  "name": "Dima",  "role": "...", "responses": [], "source_file": "..." }
  ],
  "questions": [ /* the unique question set, in order */ ],
  "aggregated_themes": [{ "theme": "...", "supporting_quotes": [{ "respondent": "omar", "quote": "..." }] }]
}
```

- [ ] **Step 1:** Read all 3 questionario extractions.
- [ ] **Step 2:** Write `data/stakeholders.json` with side-by-side responses + thematic synthesis.
- [ ] **Step 3:** Validate

```bash
node -e "const d=JSON.parse(require('fs').readFileSync('data/stakeholders.json','utf8'));console.log('Respondents:',d.respondents.length);"
```

Expected: `Respondents: 3`

- [ ] **Step 4:** Commit

```bash
git add data/stakeholders.json
git commit -m "data: synthesize stakeholders.json from 3 questionario PDFs"
```

---

### Task 14: Synthesize faq.json

**Source extraction:**
- `FAQ Dindix 25052026.xlsx`

**Schema for `data/faq.json`:**

```jsonc
{
  "version": "1.0",
  "generated_at": "...",
  "last_source_update": "2026-05-25",
  "categories": ["..."],
  "items": [
    { "id": "f001", "category": "...", "question": "...", "answer": "...", "audience": "PJ|PF|Both", "status": "approved|draft" }
  ],
  "source_files": ["sources/FAQ Dindix 25052026.xlsx"]
}
```

- [ ] **Step 1:** Read the FAQ xlsx extraction (has `sheets` field).
- [ ] **Step 2:** Write `data/faq.json` — map xlsx columns to the schema.
- [ ] **Step 3:** Validate

```bash
node -e "const d=JSON.parse(require('fs').readFileSync('data/faq.json','utf8'));console.log('FAQ items:',d.items.length);"
```

- [ ] **Step 4:** Commit

```bash
git add data/faq.json
git commit -m "data: synthesize faq.json from FAQ xlsx"
```

---

### Task 15: Generate timeline.json and overview.json

**Files:**
- Create: `~/ip-intelligence-center/data/timeline.json`
- Create: `~/ip-intelligence-center/data/overview.json`

- [ ] **Step 1:** Write `data/timeline.json` from source file mtimes + key decisions surfaced during synthesis

```jsonc
{
  "version": "1.0",
  "milestones": [
    { "date": "2026-04-30", "kind": "research_artifact", "label": "Brand Guidelines published", "source_file": "sources/Brand Guidelines - Dindix.pdf" },
    { "date": "2026-04-30", "kind": "research_artifact", "label": "Stakeholder questionarios collected", "source_files": ["sources/Questionario_Stakeholders_V2 (Omar).pdf"] },
    { "date": "2026-05-14", "kind": "research_artifact", "label": "Brand Foundation finalized" },
    { "date": "2026-05-22", "kind": "research_artifact", "label": "GTM Plan v1 delivered" },
    { "date": "2026-05-25", "kind": "research_artifact", "label": "Competitor channel reports + Nubank deep-dive" },
    { "date": "2026-05-26", "kind": "system",            "label": "IP Intelligence Center built" }
  ]
}
```

- [ ] **Step 2:** Write `data/overview.json` — hand-curate from across all other data files

```jsonc
{
  "version": "1.0",
  "elevator_pitch": "Dindix is LaFinteca's new Brazilian Instituição de Pagamento, targeting [fill in based on synthesis]",
  "kpis": [
    { "label": "Competitors analyzed", "value": "5", "note": "Asaas, Cora, Conta Simples, Nubank, Stone" },
    { "label": "Source documents",     "value": "21" },
    { "label": "Stakeholders interviewed", "value": "3" },
    { "label": "GTM phases",           "value": "(from gtm-plans.json)" }
  ],
  "what_we_know": ["..."],
  "what_were_testing": ["..."],
  "open_questions": ["..."]
}
```

(Fill these from actual synthesized data; the bullets are derived from the work in Tasks 9-14.)

- [ ] **Step 3:** Commit

```bash
git add data/timeline.json data/overview.json
git commit -m "data: timeline.json and overview.json"
```

---

### Task 16: Confluence sync

**Files:**
- Create: `~/ip-intelligence-center/scripts/confluence-sync.mjs` (documentation shim)
- Create: `~/ip-intelligence-center/data/confluence-product-specs.json`

Confluence page: `https://lafinteca.atlassian.net/wiki/spaces/PL/pages/631635969/Dindix+PJ+Product+Specs`

The Claude Code session has the Atlassian MCP wired up; the actual sync is performed via MCP tool calls in-session, not by a runtime script.

- [ ] **Step 1:** Use the Atlassian MCP to fetch page `631635969` and convert to markdown.
- [ ] **Step 2:** Write `data/confluence-product-specs.json`

```jsonc
{
  "version": "1.0",
  "synced_at": "2026-05-26T...",
  "page_id": "631635969",
  "page_url": "https://lafinteca.atlassian.net/wiki/spaces/PL/pages/631635969/Dindix+PJ+Product+Specs",
  "title": "Dindix PJ Product Specs",
  "sections": [{ "heading": "...", "level": 2, "content_markdown": "..." }],
  "raw_markdown": "..."
}
```

- [ ] **Step 3:** Write a self-documenting shim script

```javascript
// scripts/confluence-sync.mjs
// Confluence sync is performed by a Claude Code session with the Atlassian MCP.
// To re-sync:
//   1. Call mcp__plugin_atlassian_atlassian to fetch page 631635969
//   2. Convert ADF → markdown
//   3. Write data/confluence-product-specs.json with the schema documented in
//      docs/superpowers/specs/2026-05-26-ip-intelligence-center-design.md §9
console.log('Confluence sync is Claude-driven (Atlassian MCP). See header for steps.');
process.exit(0);
```

- [ ] **Step 4:** Commit

```bash
git add scripts/confluence-sync.mjs data/confluence-product-specs.json
git commit -m "data: sync Confluence Dindix PJ Product Specs"
```

---

### Task 17: Generate manifest.json

**Files:**
- Create: `~/ip-intelligence-center/scripts/build-manifest.mjs`
- Create: `~/ip-intelligence-center/data/manifest.json`

- [ ] **Step 1:** Write build-manifest.mjs

```javascript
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
  if (file === 'competitors.json') return (data.competitors?.length || 0) + ' competitors with pricing, positioning, strengths, weaknesses.';
  if (file === 'brand.json')       return 'Identity (' + (data.identity?.name || '') + '), visual system, ' + (data.embeds?.length || 0) + ' embeds.';
  if (file === 'gtm-plans.json')   return (data.phases?.length || 0) + ' GTM phases, ' + (data.channels_detail?.length || 0) + ' channels.';
  if (file === 'statistics.json')  return (data.kpis?.length || 0) + ' KPIs, ' + (data.segments?.length || 0) + ' segments, regulatory state.';
  if (file === 'stakeholders.json')return (data.respondents?.length || 0) + ' respondents, ' + (data.aggregated_themes?.length || 0) + ' themes.';
  if (file === 'faq.json')         return (data.items?.length || 0) + ' FAQ items across ' + (data.categories?.length || 0) + ' categories.';
  if (file === 'overview.json')    return 'Elevator pitch, ' + (data.kpis?.length || 0) + ' KPIs, what-we-know/testing/open-questions.';
  if (file === 'timeline.json')    return (data.milestones?.length || 0) + ' milestones.';
  if (file === 'confluence-product-specs.json') return (data.sections?.length || 0) + ' sections from Confluence page ' + (data.page_id || '');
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
  sections,
  documents,
}, null, 2));

console.log('Manifest written. Sections: ' + Object.keys(sections).length + ', Documents: ' + documents.length + '.');
```

- [ ] **Step 2:** Run it

```bash
cd /Users/diegoampuero/ip-intelligence-center
node scripts/build-manifest.mjs
```

Expected: `Manifest written. Sections: 9, Documents: 21.`

- [ ] **Step 3:** Commit

```bash
git add scripts/build-manifest.mjs data/manifest.json
git commit -m "data: generate manifest.json as canonical index"
```

---

## Phase 3 — Render the dashboard (incrementally expand build.mjs)

### Task 18: Render Overview + KPI strip

**Files:**
- Modify: `~/ip-intelligence-center/scripts/build.mjs`

- [ ] **Step 1:** Add data loading at the top of build.mjs (after PUBLIC constant)

Insert:

```javascript
const overview     = JSON.parse(readFileSync(join(DATA, 'overview.json'),                'utf8'));
```

- [ ] **Step 2:** Replace `renderSection` body with section-aware version

```javascript
function renderSection(s) {
  if (s.id === 'overview') return renderOverview();
  return emptyTpl.replaceAll('__ID__', s.id).replace('__TITLE__', s.title).replace('__SUB__', s.sub);
}

function renderOverview() {
  return `
<section class="section is-active" data-section="overview" id="section-overview">
  <h1 class="section__h">Overview</h1>
  <p class="section__sub">${overview.elevator_pitch || ''}</p>
  <div class="grid grid--3">
    ${(overview.kpis || []).map(k => `
      <div class="kpi">
        <div class="kpi__label">${k.label}</div>
        <div class="kpi__value">${k.value}</div>
        ${k.note ? '<div class="kpi__note">' + k.note + '</div>' : ''}
      </div>`).join('')}
  </div>
  <div class="grid grid--2" style="margin-top:32px">
    <div class="card">
      <div class="card__h">What we know</div>
      <ul>${(overview.what_we_know || []).map(x => '<li>' + x + '</li>').join('')}</ul>
    </div>
    <div class="card">
      <div class="card__h">What we're testing</div>
      <ul>${(overview.what_were_testing || []).map(x => '<li>' + x + '</li>').join('')}</ul>
    </div>
  </div>
  <div class="card" style="margin-top:16px">
    <div class="card__h">Open questions</div>
    <ul>${(overview.open_questions || []).map(x => '<li>' + x + '</li>').join('')}</ul>
  </div>
</section>`;
}
```

- [ ] **Step 3:** Build and verify

```bash
cd /Users/diegoampuero/ip-intelligence-center
node scripts/build.mjs
grep -c "kpi__value" public/index.html
```

Expected: count >= number of KPIs in overview.json.

- [ ] **Step 4:** Commit

```bash
git add scripts/build.mjs
git commit -m "feat: render Overview section with KPI strip"
```

---

### Task 19: Render Competitors (card grid + drawer via templates)

**Safety pattern:** every competitor's drawer detail is emitted at build time as a hidden `<div class="drawer-detail" id="comp-detail-{id}">`. At runtime, the click handler toggles `is-active` on the relevant detail. No runtime `.innerHTML` assignment.

**Files:**
- Modify: `~/ip-intelligence-center/scripts/build.mjs`
- Modify: `~/ip-intelligence-center/public/app.js`

- [ ] **Step 1:** Add competitors data loading + renderer to build.mjs

Add to imports near the top of build.mjs (where overview is loaded):

```javascript
const competitors  = JSON.parse(readFileSync(join(DATA, 'competitors.json'),             'utf8'));
```

Extend `renderSection`:

```javascript
function renderSection(s) {
  if (s.id === 'overview')    return renderOverview();
  if (s.id === 'competitors') return renderCompetitors();
  return emptyTpl.replaceAll('__ID__', s.id).replace('__TITLE__', s.title).replace('__SUB__', s.sub);
}

function renderCompetitors() {
  const cards = competitors.competitors.map(c => `
    <div class="card competitor-card" data-competitor-id="${c.id}">
      <div class="card__h">${c.name}</div>
      <div class="card__meta">${c.category || ''}</div>
      <div class="competitor-card__pos">${c.positioning || ''}</div>
      <div class="competitor-card__tags">
        ${(c.strengths || []).slice(0, 3).map(t => '<span class="competitor-card__tag">' + t + '</span>').join('')}
      </div>
    </div>`).join('');

  const details = competitors.competitors.map(c => `
    <div class="drawer-detail" id="comp-detail-${c.id}">
      <div class="drawer__category">${c.category || ''}</div>
      <h2 class="drawer__title">${c.name}</h2>
      <div class="drawer__section"><h4>Positioning</h4><p>${c.positioning || '—'}</p></div>
      <div class="drawer__section"><h4>Pricing</h4>
        <ul>${Object.entries(c.pricing || {}).map(([k, v]) => '<li><strong>' + k + ':</strong> ' + v + '</li>').join('')}</ul>
      </div>
      <div class="drawer__section"><h4>Strengths</h4>
        <ul>${(c.strengths || []).map(x => '<li>' + x + '</li>').join('')}</ul>
      </div>
      <div class="drawer__section"><h4>Weaknesses</h4>
        <ul>${(c.weaknesses || []).map(x => '<li>' + x + '</li>').join('')}</ul>
      </div>
      <div class="drawer__section"><h4>Key differentiator</h4><p>${c.key_differentiator || '—'}</p></div>
      ${c.channel_report_embed_url ? '<div class="drawer__section"><h4>Full channel report</h4><iframe class="drawer__embed" src="' + c.channel_report_embed_url + '"></iframe></div>' : ''}
    </div>`).join('');

  return `
<section class="section" data-section="competitors" id="section-competitors">
  <h1 class="section__h">Competitors</h1>
  <p class="section__sub">${competitors.competitors.length} analyzed. Click a card to open the full channel report.</p>
  <div class="grid grid--3">${cards}</div>
  <aside class="drawer" id="competitor-drawer">
    <button class="drawer__close" id="drawer-close">×</button>
    <div id="drawer-body">${details}</div>
  </aside>
</section>`;
}
```

- [ ] **Step 2:** Add the drawer interaction in `public/app.js` (append inside the IIFE, after the floating-chat block)

```javascript
  // === Competitor drawer (template-driven; no runtime HTML injection) ===
  const drawer = document.getElementById('competitor-drawer');
  const drawerClose = document.getElementById('drawer-close');
  const allDetails = document.querySelectorAll('.drawer-detail');

  document.addEventListener('click', (e) => {
    const card = e.target.closest('.competitor-card');
    if (!card) return;
    allDetails.forEach(d => d.classList.remove('is-active'));
    const detail = document.getElementById('comp-detail-' + card.dataset.competitorId);
    if (detail) detail.classList.add('is-active');
    drawer.classList.add('is-open');
  });
  if (drawerClose) drawerClose.addEventListener('click', () => drawer.classList.remove('is-open'));
```

- [ ] **Step 3:** Extend build.mjs to copy public-safe sources + data into /public

Append at the bottom of build.mjs (after `cpSync` for design-tokens):

```javascript
// Copy public-safe source files (HTML reports embeddable in iframes)
mkdirSync(join(PUBLIC, 'sources'), { recursive: true });
const PUBLIC_EXTS = ['.html', '.htm'];
const sourceFiles = readdirSync(join(ROOT, 'sources')).filter(f => PUBLIC_EXTS.some(e => f.toLowerCase().endsWith(e)));
sourceFiles.forEach(f => cpSync(join(ROOT, 'sources', f), join(PUBLIC, 'sources', f)));

// Copy data/*.json so the chat Worker can fetch them
mkdirSync(join(PUBLIC, 'data'), { recursive: true });
readdirSync(DATA).filter(f => f.endsWith('.json')).forEach(f => cpSync(join(DATA, f), join(PUBLIC, 'data', f)));
```

- [ ] **Step 4:** Rebuild + smoke test

```bash
cd /Users/diegoampuero/ip-intelligence-center
node scripts/build.mjs
npx http-server public -p 4173 &
sleep 2
open http://localhost:4173/#competitors
```

Click a competitor card → drawer opens → iframe loads the channel report. `kill %1` when done.

- [ ] **Step 5:** Commit

```bash
git add scripts/build.mjs public/app.js
git commit -m "feat: Competitors section with card grid and template-driven drawer"
```

---

### Task 20: Render remaining content sections

**Files:**
- Modify: `~/ip-intelligence-center/scripts/build.mjs`

Add to imports:

```javascript
import { marked } from 'marked';
const brand        = JSON.parse(readFileSync(join(DATA, 'brand.json'),                   'utf8'));
const gtm          = JSON.parse(readFileSync(join(DATA, 'gtm-plans.json'),               'utf8'));
const statistics   = JSON.parse(readFileSync(join(DATA, 'statistics.json'),              'utf8'));
const product      = JSON.parse(readFileSync(join(DATA, 'confluence-product-specs.json'),'utf8'));
const faq          = JSON.parse(readFileSync(join(DATA, 'faq.json'),                     'utf8'));
const stakeholders = JSON.parse(readFileSync(join(DATA, 'stakeholders.json'),            'utf8'));
const timeline     = JSON.parse(readFileSync(join(DATA, 'timeline.json'),                'utf8'));
const manifest     = JSON.parse(readFileSync(join(DATA, 'manifest.json'),                'utf8'));
```

Extend renderSection:

```javascript
function renderSection(s) {
  if (s.id === 'overview')     return renderOverview();
  if (s.id === 'competitors')  return renderCompetitors();
  if (s.id === 'market')       return renderMarket();
  if (s.id === 'brand')        return renderBrand();
  if (s.id === 'gtm')          return renderGTM();
  if (s.id === 'product')      return renderProduct();
  if (s.id === 'faq')          return renderFAQ();
  if (s.id === 'stakeholders') return renderStakeholders();
  if (s.id === 'historical')   return renderHistorical();
  if (s.id === 'sources')      return renderSources();
  if (s.id === 'ask')          return renderAsk();
  return emptyTpl.replaceAll('__ID__', s.id).replace('__TITLE__', s.title).replace('__SUB__', s.sub);
}
```

- [ ] **Step 1:** Market & Stats

```javascript
function renderMarket() {
  return `
<section class="section" data-section="market" id="section-market">
  <h1 class="section__h">Market &amp; Stats</h1>
  <p class="section__sub">${statistics.market_overview || ''}</p>
  <div class="grid grid--3">
    ${(statistics.kpis || []).map(k => `
      <div class="kpi">
        <div class="kpi__label">${k.label}</div>
        <div class="kpi__value">${k.value}</div>
        <div class="kpi__note">${k.source || ''}${k.year ? ' · ' + k.year : ''}</div>
      </div>`).join('')}
  </div>
  ${statistics.pix_adoption ? '<div class="card" style="margin-top:24px"><div class="card__h">PIX adoption</div><p>' + (statistics.pix_adoption.growth_curve_notes || '') + '</p></div>' : ''}
  ${statistics.ip_landscape ? '<div class="card"><div class="card__h">IP landscape</div><p>' + (statistics.ip_landscape.bcb_notes || '') + '</p></div>' : ''}
  ${(statistics.segments || []).length ? '<div class="card"><div class="card__h">Segments</div>' + statistics.segments.map(seg => '<p><strong>' + seg.name + '</strong> — size ' + (seg.size || '?') + '<br>' + (seg.trends || []).join(' · ') + '</p>').join('') + '</div>' : ''}
</section>`;
}
```

- [ ] **Step 2:** Brand

```javascript
function renderBrand() {
  return `
<section class="section" data-section="brand" id="section-brand">
  <h1 class="section__h">Brand</h1>
  <p class="section__sub">${brand.identity?.value_proposition || ''}</p>
  <div class="grid grid--2">
    <div class="card">
      <div class="card__h">Identity</div>
      <p><strong>Name:</strong> ${brand.identity?.name || ''}</p>
      <p><strong>Tagline options:</strong> ${(brand.identity?.tagline_options || []).join(' · ')}</p>
      <p><strong>Personality:</strong> ${(brand.identity?.personality_traits || []).join(', ')}</p>
      <p><strong>Tone:</strong> ${brand.identity?.tone_of_voice || ''}</p>
    </div>
    <div class="card">
      <div class="card__h">Visual</div>
      <p><strong>Display font:</strong> ${brand.visual?.typography?.display || ''}</p>
      <p><strong>Body font:</strong> ${brand.visual?.typography?.body || ''}</p>
      <p><strong>Primary colors:</strong> ${(brand.visual?.primary_colors || []).map(c => '<span style="display:inline-block;width:14px;height:14px;background:' + c.hex + ';border-radius:3px;vertical-align:middle"></span> ' + c.name).join(' ')}</p>
      ${brand.figma_url ? '<p><a href="' + brand.figma_url + '" target="_blank" style="color:var(--lf-lime)">Open Figma →</a></p>' : ''}
    </div>
  </div>
  ${(brand.embeds || []).map(e => '<div class="card" style="margin-top:16px"><div class="card__h">' + e.title + '</div><iframe src="' + e.url + '" style="width:100%;height:70vh;border:0;border-radius:8px;background:white"></iframe></div>').join('')}
</section>`;
}
```

- [ ] **Step 3:** GTM

```javascript
function renderGTM() {
  return `
<section class="section" data-section="gtm" id="section-gtm">
  <h1 class="section__h">GTM Plans</h1>
  <p class="section__sub">${(gtm.narrative_pillars || []).join(' · ')}</p>
  <div class="grid grid--3">
    ${(gtm.phases || []).map(p => `
      <div class="card">
        <div class="card__meta">${p.id || ''}</div>
        <div class="card__h">${p.name || ''}</div>
        <p><strong>Objectives</strong></p>
        <ul>${(p.objectives || []).map(x => '<li>' + x + '</li>').join('')}</ul>
        <p><strong>Tactics</strong></p>
        <ul>${(p.tactics || []).map(x => '<li>' + x + '</li>').join('')}</ul>
        <p><strong>KPIs:</strong> ${(p.kpis || []).join(' · ')}</p>
      </div>`).join('')}
  </div>
  ${(gtm.channels_detail || []).length ? `
    <div class="card" style="margin-top:24px">
      <div class="card__h">Channels</div>
      <table style="width:100%;border-collapse:collapse">
        <thead><tr><th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.1)">Channel</th><th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.1)">Strategy</th></tr></thead>
        <tbody>${gtm.channels_detail.map(c => '<tr><td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05)">' + c.channel + '</td><td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05)">' + c.strategy + '</td></tr>').join('')}</tbody>
      </table>
    </div>` : ''}
</section>`;
}
```

- [ ] **Step 4:** Product Specs (Confluence)

```javascript
function renderProduct() {
  return `
<section class="section" data-section="product" id="section-product">
  <h1 class="section__h">Product Specs</h1>
  <p class="section__sub">Synced ${(product.synced_at || '').slice(0, 10)} from <a href="${product.page_url}" target="_blank" style="color:var(--lf-lime)">${product.title}</a></p>
  ${(product.sections || []).map(sec => '<div class="card"><div class="card__h">' + sec.heading + '</div><div>' + marked.parse(sec.content_markdown || '') + '</div></div>').join('')}
</section>`;
}
```

- [ ] **Step 5:** FAQ (searchable)

```javascript
function renderFAQ() {
  return `
<section class="section" data-section="faq" id="section-faq">
  <h1 class="section__h">FAQ</h1>
  <p class="section__sub">${faq.items.length} items · source last updated ${faq.last_source_update || ''}</p>
  <input id="faq-search" placeholder="Search FAQ…" style="width:100%;padding:12px;background:rgba(0,0,0,0.30);border:1px solid rgba(255,255,255,0.10);border-radius:8px;color:white;margin-bottom:16px" />
  <div id="faq-list">
    ${faq.items.map(i => `
      <div class="card faq-item" data-q="${(i.question || '').toLowerCase().replace(/"/g, '&quot;')}" data-a="${(i.answer || '').toLowerCase().replace(/"/g, '&quot;')}">
        <div class="card__meta">${i.category || ''} · ${i.audience || ''}</div>
        <div class="card__h">${i.question}</div>
        <p>${i.answer}</p>
      </div>`).join('')}
  </div>
</section>`;
}
```

Add to `public/app.js` (append):

```javascript
  const faqSearch = document.getElementById('faq-search');
  if (faqSearch) {
    faqSearch.addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('.faq-item').forEach(el => {
        const qm = el.dataset.q.indexOf(q) >= 0;
        const am = el.dataset.a.indexOf(q) >= 0;
        el.style.display = (qm || am) ? '' : 'none';
      });
    });
  }
```

- [ ] **Step 6:** Stakeholders

```javascript
function renderStakeholders() {
  const cols = Math.min(stakeholders.respondents.length, 3);
  return `
<section class="section" data-section="stakeholders" id="section-stakeholders">
  <h1 class="section__h">Stakeholder Insights</h1>
  <p class="section__sub">${stakeholders.respondents.length} respondents · ${(stakeholders.aggregated_themes || []).length} themes</p>
  <div class="grid grid--${cols}">
    ${stakeholders.respondents.map(r => `
      <div class="card">
        <div class="card__h">${r.name}</div>
        <div class="card__meta">${r.role || ''}</div>
        ${(r.responses || []).map(q => '<p><strong>' + q.question + '</strong><br>' + q.answer + '</p>').join('')}
      </div>`).join('')}
  </div>
  ${(stakeholders.aggregated_themes || []).length ? `
    <h2 class="section__h" style="font-size:24px;margin-top:32px">Themes</h2>
    ${stakeholders.aggregated_themes.map(t => '<div class="card"><div class="card__h">' + t.theme + '</div>' + (t.supporting_quotes || []).map(q => '<p>"' + q.quote + '" <span style="color:var(--lf-purple-300)">— ' + q.respondent + '</span></p>').join('') + '</div>').join('')}` : ''}
</section>`;
}
```

- [ ] **Step 7:** Historical

```javascript
function renderHistorical() {
  const sorted = (timeline.milestones || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  return `
<section class="section" data-section="historical" id="section-historical">
  <h1 class="section__h">Historical</h1>
  <p class="section__sub">${sorted.length} milestones</p>
  ${sorted.map(m => `
    <div class="card" style="border-left:3px solid var(--lf-lime);padding-left:24px">
      <div class="card__meta">${m.date}</div>
      <div class="card__h">${m.label}</div>
      ${m.source_file ? '<p style="color:var(--lf-purple-300);font-size:14px">' + m.source_file + '</p>' : ''}
    </div>`).join('')}
</section>`;
}
```

- [ ] **Step 8:** Sources (from manifest.documents)

```javascript
function renderSources() {
  return `
<section class="section" data-section="sources" id="section-sources">
  <h1 class="section__h">Sources</h1>
  <p class="section__sub">${manifest.documents.length} original documents · raw files local-only; HTML reports embeddable.</p>
  <table style="width:100%;border-collapse:collapse">
    <thead><tr>
      <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.1)">File</th>
      <th style="text-align:left;padding:8px;border-bottom:1px solid rgba(255,255,255,0.1)">Type</th>
      <th style="text-align:right;padding:8px;border-bottom:1px solid rgba(255,255,255,0.1)">Chars</th>
    </tr></thead>
    <tbody>
      ${manifest.documents.map(d => '<tr>' +
        '<td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05)">' + d.filename + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05);color:var(--lf-purple-300)">' + d.kind + '</td>' +
        '<td style="padding:8px;border-bottom:1px solid rgba(255,255,255,0.05);text-align:right;color:var(--lf-purple-300)">' + (d.chars || 0).toLocaleString() + '</td>' +
      '</tr>').join('')}
    </tbody>
  </table>
</section>`;
}
```

- [ ] **Step 9:** Build + smoke

```bash
cd /Users/diegoampuero/ip-intelligence-center
node scripts/build.mjs
npx http-server public -p 4173 &
sleep 2
open http://localhost:4173
```

Click every nav item — every section renders without JS console errors. `kill %1` when done.

- [ ] **Step 10:** Commit

```bash
git add scripts/build.mjs public/app.js
git commit -m "feat: render all content sections (Market, Brand, GTM, Product, FAQ, Stakeholders, Historical, Sources)"
```

---

### Task 21: Render Ask (full-page chat) + wire backend client

**Files:**
- Modify: `~/ip-intelligence-center/scripts/build.mjs`
- Modify: `~/ip-intelligence-center/public/app.js`

- [ ] **Step 1:** Add the Ask renderer

```javascript
function renderAsk() {
  return `
<section class="section" data-section="ask" id="section-ask">
  <h1 class="section__h">Ask</h1>
  <p class="section__sub">Grounded in everything you see in this dashboard. Sonnet by default, Opus on demand.</p>
  <div class="ask">
    <div class="ask__msgs" id="ask-msgs"></div>
    <div class="ask__input-wrap">
      <input class="ask__input" id="ask-input" placeholder="e.g. Compare Asaas and Cora on PJ pricing" />
      <button class="ask__send" id="ask-send">Ask</button>
    </div>
    <div class="ask__model">
      <label><input type="radio" name="ask-model" value="sonnet" checked> Sonnet 4.6 (fast)</label>
      <label><input type="radio" name="ask-model" value="opus"> Opus 4.7 (deep)</label>
    </div>
  </div>
</section>`;
}
```

- [ ] **Step 2:** Wire it in app.js (append inside the IIFE)

```javascript
  // === Ask (full-page) ===
  const askInput = document.getElementById('ask-input');
  const askSend = document.getElementById('ask-send');
  const askMsgs = document.getElementById('ask-msgs');

  function appendAsk(role, text) {
    const div = document.createElement('div');
    div.className = 'ask__msg ask__msg--' + role;
    div.textContent = text;
    askMsgs.appendChild(div);
    askMsgs.scrollTop = askMsgs.scrollHeight;
    return div;
  }

  async function askSendFn() {
    const text = askInput.value.trim();
    if (!text) return;
    askInput.value = '';
    appendAsk('user', text);
    const placeholder = appendAsk('assistant', '…');
    const modelRadio = document.querySelector('input[name="ask-model"]:checked');
    const model = modelRadio ? modelRadio.value : 'sonnet';
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: text }], model }),
      });
      if (!r.ok) { placeholder.textContent = '(' + r.status + ') ' + (await r.text()); return; }
      placeholder.textContent = '';
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        placeholder.textContent += decoder.decode(value);
        askMsgs.scrollTop = askMsgs.scrollHeight;
      }
    } catch (e) {
      placeholder.textContent = 'Error: ' + e.message;
    }
  }

  if (askSend) askSend.addEventListener('click', askSendFn);
  if (askInput) askInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') askSendFn(); });
```

- [ ] **Step 3:** Build

```bash
node scripts/build.mjs
```

- [ ] **Step 4:** Commit

```bash
git add scripts/build.mjs public/app.js
git commit -m "feat: Ask section full-page chat with model toggle"
```

---

## Phase 4 — Chat backend (Cloudflare Pages Function)

### Task 22: Chat Worker — functions/api/chat.js

**Files:**
- Create: `~/ip-intelligence-center/functions/api/chat.js`
- Create: `~/ip-intelligence-center/.dev.vars.example`
- Create: `~/ip-intelligence-center/wrangler.toml`

- [ ] **Step 1:** .dev.vars.example

```bash
cat > /Users/diegoampuero/ip-intelligence-center/.dev.vars.example <<'EOF'
ANTHROPIC_API_KEY=sk-ant-...
EOF
```

- [ ] **Step 2:** Write the Worker

```javascript
// functions/api/chat.js
// Cloudflare Pages Function: POST /api/chat
// Env: ANTHROPIC_API_KEY (secret)
// Optional bindings: RATELIMIT (KV), CHATLOG (KV), AI_GATEWAY_URL (var)

const SYSTEM_TEMPLATE = `You are the IP Intelligence Center analyst for Dindix, LaFinteca's new Brazilian Instituição de Pagamento (Payment Institution).

You have access to internal research. Below is the canonical index of what we know:

<MANIFEST>
__MANIFEST__
</MANIFEST>

<RETRIEVED_DATA>
__RETRIEVED__
</RETRIEVED_DATA>

Rules:
- Cite source files when you make claims (use the source_file field from the data).
- If asked about something not in the data, say so explicitly and offer to research. Do not fabricate.
- Be concise. Use bullet points and tables where they aid scannability.
- When asked to "compare" a competitor not in our data, use what you publicly know but explicitly flag that it isn't from our internal research.`;

const MODEL_MAP = {
  sonnet: 'claude-sonnet-4-6',
  opus:   'claude-opus-4-7',
};

async function rateLimit(env, ip) {
  if (!env.RATELIMIT) return { allowed: true };
  const bucket = Math.floor(Date.now() / (60 * 60 * 1000)); // hourly
  const key = 'rl:' + ip + ':' + bucket;
  const cur = parseInt((await env.RATELIMIT.get(key)) || '0', 10);
  if (cur >= 15) return { allowed: false, retryAfter: 3600 };
  await env.RATELIMIT.put(key, String(cur + 1), { expirationTtl: 3700 });
  return { allowed: true };
}

function pickSection(manifest, messages) {
  // Naive: look at last user message; choose section whose summary shares most word overlap
  const last = (messages[messages.length - 1]?.content || '').toLowerCase();
  let best = { id: null, score: 0 };
  for (const [id, s] of Object.entries(manifest.sections || {})) {
    if (s.missing) continue;
    const haystack = ((s.summary || '') + ' ' + (s.title || '')).toLowerCase();
    let score = 0;
    for (const w of last.split(/\W+/)) {
      if (w.length >= 4 && haystack.indexOf(w) >= 0) score++;
    }
    if (score > best.score) best = { id, score };
  }
  return best.id || Object.keys(manifest.sections || {})[0];
}

async function loadContext(env, request, hint, messages) {
  const url = new URL(request.url);
  const origin = url.origin;
  const manifest = await fetch(origin + '/data/manifest.json').then(r => r.json()).catch(() => ({ sections: {}, documents: [] }));
  const sectionId = hint || pickSection(manifest, messages);
  const file = manifest.sections?.[sectionId]?.data_file;
  let section = null;
  if (file) section = await fetch(origin + '/' + file).then(r => r.json()).catch(() => null);
  return { manifest, section, sectionId };
}

export async function onRequestPost({ request, env }) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const rl = await rateLimit(env, ip);
  if (!rl.allowed) {
    return new Response('Rate limit exceeded — try again in an hour.', {
      status: 429,
      headers: { 'Retry-After': String(rl.retryAfter) },
    });
  }
  if (!env.ANTHROPIC_API_KEY) {
    return new Response('Server misconfigured (no API key).', { status: 500 });
  }

  let body;
  try { body = await request.json(); } catch { return new Response('Bad JSON', { status: 400 }); }
  const { messages, model = 'sonnet', section_hint } = body || {};
  if (!Array.isArray(messages) || !messages.length) {
    return new Response('messages required', { status: 400 });
  }

  const { manifest, section } = await loadContext(env, request, section_hint, messages);
  const system = SYSTEM_TEMPLATE
    .replace('__MANIFEST__', JSON.stringify(manifest.sections || {}, null, 2))
    .replace('__RETRIEVED__', section ? JSON.stringify(section, null, 2) : '(no specific section retrieved)');

  const upstreamUrl = env.AI_GATEWAY_URL
    ? env.AI_GATEWAY_URL + '/v1/messages'
    : 'https://api.anthropic.com/v1/messages';

  const upstream = await fetch(upstreamUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL_MAP[model] || MODEL_MAP.sonnet,
      max_tokens: 2048,
      stream: true,
      system,
      messages,
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const errText = await upstream.text().catch(() => '');
    return new Response('Upstream error (' + upstream.status + '): ' + errText, { status: 502 });
  }

  // Convert Anthropic SSE → plain text stream of deltas
  const { readable, writable } = new TransformStream();
  (async () => {
    const writer = writable.getWriter();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    const reader = upstream.body.getReader();
    let buf = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          if (!line.startsWith('data:')) continue;
          const json = line.slice(5).trim();
          if (!json || json === '[DONE]') continue;
          try {
            const evt = JSON.parse(json);
            if (evt.type === 'content_block_delta' && evt.delta && evt.delta.text) {
              await writer.write(encoder.encode(evt.delta.text));
            }
          } catch {}
        }
      }
    } finally {
      try { await writer.close(); } catch {}
    }
  })();

  // Best-effort log
  if (env.CHATLOG) {
    env.CHATLOG.put('log:' + Date.now() + ':' + ip, JSON.stringify({ messages, model }), { expirationTtl: 60 * 60 * 24 * 30 }).catch(() => {});
  }

  return new Response(readable, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
```

- [ ] **Step 3:** wrangler.toml

```bash
cat > /Users/diegoampuero/ip-intelligence-center/wrangler.toml <<'EOF'
name = "ip-intelligence-center"
compatibility_date = "2026-01-01"
pages_build_output_dir = "public"

# After running `npx wrangler kv namespace create RATELIMIT` and `... create CHATLOG`,
# paste the printed IDs here and uncomment:
# [[kv_namespaces]]
# binding = "RATELIMIT"
# id = "..."
#
# [[kv_namespaces]]
# binding = "CHATLOG"
# id = "..."

# Optional: route through Cloudflare AI Gateway for budget cap + logging
# [vars]
# AI_GATEWAY_URL = "https://gateway.ai.cloudflare.com/v1/<account>/<gateway>/anthropic"
EOF
```

- [ ] **Step 4:** Local smoke test (requires user to have created `.dev.vars` with their API key)

```bash
cd /Users/diegoampuero/ip-intelligence-center
test -f .dev.vars || echo "REMINDER: create .dev.vars from .dev.vars.example before running this test"
node scripts/build.mjs
npx wrangler pages dev public --compatibility-date=2026-01-01 &
sleep 4
curl -N -X POST http://localhost:8788/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"messages":[{"role":"user","content":"List every competitor we have data on, with one-line positioning."}]}'
kill %1
```

Expected: streamed plain-text response that names the competitors from `competitors.json`.

- [ ] **Step 5:** Commit

```bash
git add functions/ wrangler.toml .dev.vars.example
git commit -m "feat: chat Worker with rate-limit, retrieval, SSE→text streaming"
```

---

## Phase 5 — Polish & ship

### Task 23: CLAUDE.md (parallel-session navigation contract)

**Files:**
- Create: `~/ip-intelligence-center/CLAUDE.md`

- [ ] **Step 1:** Write CLAUDE.md

```bash
cat > /Users/diegoampuero/ip-intelligence-center/CLAUDE.md <<'EOF'
# IP Intelligence Center

This repo is the **consolidated knowledge base for Dindix**, LaFinteca's new Brazilian Instituição de Pagamento. It is both a public dashboard (`https://ip-intelligence-center.pages.dev`) and a Claude-readable corpus.

## If you are a parallel Claude session working on a Dindix-related task

1. **Start here:** `data/manifest.json` — the canonical index. Lists every section, its data file, and a summary.
2. **Then read the specific section** you need:
   - Competitors → `data/competitors.json`
   - Brand → `data/brand.json`
   - GTM → `data/gtm-plans.json`
   - Market & Stats → `data/statistics.json`
   - Product Specs (from Confluence) → `data/confluence-product-specs.json`
   - FAQ → `data/faq.json`
   - Stakeholder Insights → `data/stakeholders.json`
   - Timeline → `data/timeline.json`
   - Top-level highlights → `data/overview.json`
3. **Raw source files** live in `sources/` LOCALLY ONLY (gitignored — they are licensed/internal). Extracted plain-text versions live in `data/extracted/<id>.json` and ARE committed.
4. **Original spec:** `docs/superpowers/specs/2026-05-26-ip-intelligence-center-design.md`
5. **Implementation plan:** `docs/superpowers/plans/2026-05-26-ip-intelligence-center.md`

## Schemas (key fields)

- Every competitor has: `id, name, category, positioning, pricing, strengths, weaknesses, key_differentiator, source_files`
- Every FAQ item has: `id, category, question, answer, audience, status`
- Every stakeholder respondent has: `id, name, role, responses[], source_file`

All `data/*.json` files have a `version` field and a stable schema documented in the spec.

## How to update

1. Drop new files into `sources/`
2. `npm run extract` — text-extract into `data/extracted/`
3. In a Claude Code session, re-synthesize the affected `data/*.json` files (read the relevant extractions, write the JSON — see plan Tasks 9-14 for the pattern)
4. `npm run manifest` — refresh `data/manifest.json`
5. `npm run build` — re-render dashboard
6. `git push` — Cloudflare Pages auto-deploys

## Deployment

- Cloudflare Pages project `ip-intelligence-center`, connected to this repo's `main` branch
- Pages Function `functions/api/chat.js` is the Claude chat backend
- Secret: `ANTHROPIC_API_KEY` (via `wrangler pages secret put`)
- KV namespaces: `RATELIMIT` (15 msgs/hr/IP), `CHATLOG` (30-day rolling log)
- Optional: Cloudflare AI Gateway for daily budget cap
EOF
```

- [ ] **Step 2:** Commit

```bash
git add CLAUDE.md
git commit -m "docs: CLAUDE.md as parallel-session navigation contract"
```

---

### Task 24: README.md

**Files:**
- Create: `~/ip-intelligence-center/README.md`

- [ ] **Step 1:** Write README.md

```bash
cat > /Users/diegoampuero/ip-intelligence-center/README.md <<'EOF'
# IP Intelligence Center

> Internal research dashboard for **Dindix** — LaFinteca's Brazilian Instituição de Pagamento.

## What this is

A consolidated, navigable view of every piece of research we have on Dindix: competitor analysis, market stats, brand development, GTM plans, product specs (live-synced from Confluence), stakeholder interviews, FAQ. Plus an in-page Claude chat grounded in all of it.

## Sections

Overview · Market & Stats · Competitors · Brand · GTM Plans · Product Specs · FAQ · Stakeholder Insights · Historical · Sources · Ask

## Develop

```
npm install
npm run extract     # PDFs/HTMLs/CSVs/XLSX → data/extracted/
# (Claude synthesizes data/*.json in a Code session — see CLAUDE.md)
npm run manifest    # refresh data/manifest.json
npm run build       # render public/index.html
npx http-server public -p 4173
```

For the chat backend, create `.dev.vars` with `ANTHROPIC_API_KEY=sk-ant-...`, then `npm run dev`.

## Deploy

Pushes to `main` deploy to Cloudflare Pages automatically.

## For Claude

See `CLAUDE.md` for how to navigate this corpus from another Claude session.

## Tech

Static HTML/CSS/JS · Node build script · Cloudflare Pages + Pages Functions · Anthropic Messages API · LaFinteca design tokens.
EOF
```

- [ ] **Step 2:** Commit

```bash
git add README.md
git commit -m "docs: README"
```

---

### Task 25: Create GitHub repo + push

- [ ] **Step 1:** Create and push

```bash
cd /Users/diegoampuero/ip-intelligence-center
gh repo create sickdancemoves/ip-intelligence-center --public --description "Dindix research dashboard with in-page Claude chat. Cloudflare Pages + Worker."
git branch -M main
git remote add origin https://github.com/sickdancemoves/ip-intelligence-center.git
git push -u origin main
```

Expected: `Branch 'main' set up to track 'origin/main'.`

- [ ] **Step 2:** Verify

```bash
gh repo view sickdancemoves/ip-intelligence-center --web
```

---

### Task 26: Cloudflare Pages connect + deploy

This task is partly manual (Cloudflare dashboard or wrangler interactive prompts).

- [ ] **Step 1:** Create the Pages project

```bash
cd /Users/diegoampuero/ip-intelligence-center
npx wrangler pages project create ip-intelligence-center --production-branch main
```

- [ ] **Step 2:** Create KV namespaces and capture IDs

```bash
npx wrangler kv namespace create RATELIMIT
npx wrangler kv namespace create CHATLOG
```

Paste the two printed IDs into `wrangler.toml` (uncomment the `[[kv_namespaces]]` blocks).

- [ ] **Step 3:** Push the API key as a secret

```bash
npx wrangler pages secret put ANTHROPIC_API_KEY --project-name ip-intelligence-center
# Paste the sk-ant-... value when prompted
```

- [ ] **Step 4:** Deploy

```bash
npx wrangler pages deploy public --project-name ip-intelligence-center --commit-dirty=true
```

Expected: deployment URL printed (e.g., `https://ip-intelligence-center.pages.dev`).

- [ ] **Step 5:** Smoke test the live deployment

```bash
open https://ip-intelligence-center.pages.dev
curl -N -X POST https://ip-intelligence-center.pages.dev/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"messages":[{"role":"user","content":"List every competitor with one-line positioning."}]}'
```

Expected: dashboard loads in all 11 sections; curl streams a Claude response naming the competitors from `competitors.json`.

- [ ] **Step 6:** Commit wrangler.toml updates

```bash
git add wrangler.toml
git commit -m "chore: wire KV namespace IDs"
git push
```

---

## Self-Review

**Spec coverage** — every section of the spec maps to at least one task:
- §3 Architecture → Tasks 5-7 (scaffold) + 22 (Worker)
- §4 Repo layout → Tasks 1-7
- §5 Dashboard sections (11) → Tasks 18-21
- §6 Manifest schema → Task 17
- §7 Chat backend → Task 22
- §8 Ingest pipeline → Tasks 8-15
- §9 Confluence sync → Task 16
- §10 Parallel Claude → Task 23 (CLAUDE.md)
- §11 Brand application → Tasks 3-4
- §12 Cost protection → Task 22 (rate-limit) + Task 26 (AI Gateway wiring)
- §13 Deployment → Tasks 25-26
- §14 Phasing → reflects this plan's structure

**Placeholder scan** — no TBDs in any code block. Tasks 9-15 explicitly delegate synthesis to Claude with schemas; that is the work, not a placeholder.

**Type consistency** — data file names match across `scripts/build.mjs`, `scripts/build-manifest.mjs`, `CLAUDE.md`, and `functions/api/chat.js`:
- `competitors.json`, `brand.json`, `gtm-plans.json`, `statistics.json`, `stakeholders.json`, `faq.json`, `timeline.json`, `overview.json`, `confluence-product-specs.json`, `manifest.json`
- Section IDs match: `overview, market, competitors, brand, gtm, product, faq, stakeholders, historical, sources, ask`
- Variable names in build.mjs (`competitors, brand, gtm, statistics, product, faq, stakeholders, timeline, manifest`) match the data file names

**Safety pattern compliance** — All runtime DOM updates use `textContent`, `createElement`, `appendChild`, `replaceChildren`, or `classList`. The only place templated strings touch the DOM at runtime is build-time `writeFileSync` (a static-site-generator pattern). Drawer details are pre-rendered server-side and shown/hidden via CSS class toggles.

**Scope** — single project, single deploy, ships incrementally section-by-section. Good fit for one plan.

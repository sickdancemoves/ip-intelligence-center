// scripts/extract-text.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, basename, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const SOURCES = join(ROOT, 'sources');
const OUT = join(ROOT, 'data', 'extracted');
mkdirSync(OUT, { recursive: true });

// pdf-parse exports a function via CommonJS default; load via createRequire
const pdfParse = require('pdf-parse');
const xlsx = require('xlsx');
const { parse: parseHTML } = require('node-html-parser');

function idFor(p) {
  return createHash('md5').update(p).digest('hex').slice(0, 10);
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
  if (!lines.length) return { kind: 'csv', headers: [], rows: [], text: raw };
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
    console.log('OK  ' + f + ' -> ' + id + '.json (' + meta.kind + ')');
  } catch (e) {
    console.error('ERR ' + f + ': ' + e.message);
    report.push({ id, filename: f, error: e.message });
  }
}
writeFileSync(join(OUT, '_report.json'), JSON.stringify(report, null, 2));
console.log('\nExtracted ' + report.filter(r => !r.error).length + '/' + report.length + ' files.');

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

// Compile the actual TSX component for Node's dependency-free regression tests.
require.extensions['.tsx'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  module._compile(ts.transpileModule(source, {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText, filename);
};

const { FormattedChatMessage, TableModalView, chatPlainText, formatTableTSV, cleanContentForDisplay, parseTableRow } =
  require('../src/components/AIChat/ChatMessage.tsx');

const title = 'Ringkasan Inventaris Kamar Berdasarkan Kebersihan';
const headers = ['Kategori Status', 'Jumlah Kamar', 'Prioritas Kerja', 'Keterangan Operasional'];
const rows = [
  ['**Vacant Clean (VC)**', '16 unit', '✨ Siap Pakai', 'Kamar sudah bersih.'],
  ['**Occupied Clean (OC)**', '5 unit', 'Terproteksi', 'Tamu menginap.'],
  ['Vacant Dirty (VD)', '3 unit', 'Prioritas', 'Menunggu cleaning.'],
  ['**Occupied Dirty (OD)**', '1 unit', 'Prioritas utama', 'Koordinasi akses.'],
  ['**Out of Order (OOO)**', '1 unit', '⚠️ **Diabaikan (Maintenance)**', 'Kamar rusak berat.'],
];
const sample = [
  '## 🧹 Status Operasional Housekeeping (HK) Hari Ini',
  '### 📊 ' + title,
  '📋',
  '| ' + headers.join(' | ') + ' |',
  '| --- | ---: | --- | --- |',
  ...rows.map(row => '| ' + row.join(' | ') + ' |'),
  '### Daftar Detail Kamar',
  '•',
  'Kamar 104: menunggu pembersihan.',
  '•',
  '**Kamar 205:** menunggu pembersihan.',
  '- Kamar 301: menunggu pembersihan.',
  '### Jadwal',
  '1. Shift pagi',
  '2. Shift sore',
  '  3. Inspeksi',
].join('\n');

const panel = (content, role = 'assistant') => renderToStaticMarkup(
  React.createElement(FormattedChatMessage, { content, role, onOpenTableModal() {} })
);

test('Housekeeping sample displays its five rows with clean status badges and no repeated title', () => {
  const html = panel(sample);
  assert.ok(!html.includes('**'));
  assert.ok(!html.includes('📋'));
  assert.equal(html.split(title).length - 1, 1);
  assert.equal((html.match(/<tr/g) || []).length, 6);
  assert.match(html, /color:#34d399[^>]*>Vacant Clean \(VC\)/);
  assert.match(html, /color:#2dd4bf[^>]*>Occupied Clean \(OC\)/);
  assert.match(html, /color:#fbbf24[^>]*>Occupied Dirty \(OD\)/);
  assert.match(html, /color:#f87171[^>]*>Out of Order \(OOO\)/);
  assert.match(html, /<strong[^>]*>Diabaikan \(Maintenance\)<\/strong>/);
  assert.match(html, /5 baris/);
  assert.match(html, /Perbesar Tampilan Tabel/);
  assert.match(html, /<li[^>]*>Kamar 104: menunggu pembersihan/);
  assert.match(html, /<li[^>]*><strong[^>]*>Kamar 205:/);
  assert.match(html, /<ol/);
  assert.match(html, /<li value="2"[^>]*>Shift sore/);
});

test('expanded table also renders badges and all cells, without Markdown in title', () => {
  const html = renderToStaticMarkup(React.createElement(TableModalView, {
    data: { headers, rows, alignments: ['left', 'right', 'left', 'left'], title: '**' + title + '**' },
    onClose() {},
  }));
  assert.ok(!html.includes('**'));
  assert.match(html, /Vacant Clean \(VC\)/);
  assert.match(html, /Diabaikan \(Maintenance\)/);
  assert.match(html, /Salin Tabel/);
  assert.equal((html.match(/<td/g) || []).length, 25);
});

test('clipboard retains all table rows and values as clean TSV', () => {
  const tsv = formatTableTSV(headers, rows);
  assert.equal(tsv.split('\n').length, 6);
  assert.ok(!tsv.includes('**'));
  assert.ok(tsv.includes('Vacant Clean (VC)\t16 unit'));
  assert.ok(tsv.includes('Out of Order (OOO)\t1 unit'));
  assert.ok(tsv.includes('Diabaikan (Maintenance)'));
  const text = chatPlainText(sample);
  assert.ok(!text.includes('**'));
  assert.ok(!text.includes('| ---'));
  assert.ok(text.includes('Kamar 104: menunggu pembersihan.'));
});

test('supported emphasis, code, safe links and line breaks render in all cells', () => {
  const html = panel([
    '#### **Catatan**',
    '| Status | Catatan |',
    '| --- | --- |',
    '| __Vacant Clean (VC)__ | **Periksa** AC<br>_siang_ |',
    '| Occupied Dirty (OD) | ~~Selesai~~ |',
    '[Stay View](/hotel/stay-view)',
    '[Tidak aman](javascript:alert)',
    'Nomor 5 * 3, kode ' + String.fromCharCode(96) + 'A_B' + String.fromCharCode(96),
  ].join('\n'));
  assert.match(html, /<strong[^>]*>Periksa<\/strong>/);
  assert.match(html, /<br\/>/);
  assert.match(html, /<em>siang<\/em>/);
  assert.match(html, /<s>Selesai<\/s>/);
  assert.match(html, /href="\/hotel\/stay-view"/);
  assert.ok(!html.includes('javascript:'));
  assert.ok(html.includes('5 * 3'));
  assert.match(html, /<code[^>]*>A_B<\/code>/);
});

test('literal user messages stay unchanged and standalone markers never leave empty bullets', () => {
  assert.match(panel('**Vacant Clean**', 'user'), /\*\*Vacant Clean\*\*/);
  assert.equal(cleanContentForDisplay('•\n\n**Kamar 104**\n•\n## Catatan'), '• **Kamar 104**\n## Catatan');
  assert.deepEqual(parseTableRow('| A \\| B | 3 |'), ['A | B', '3']);
  assert.ok(!panel('Kamar **belum tersedia').includes('**'));
});

const { VisualReport, NumericChart, chartsFromTable } = require('../src/components/AIChat/ReportVisuals.tsx');

test('visual report renders all status labels, KPI values and actual table rows', () => {
  const report = {
    title: 'Dashboard Housekeeping', source: 'Snapshot PMS tenant aktif',
    kpis: [{ label: 'Kamar fisik', value: 26, unit: 'kamar' }],
    charts: [{ title: 'Status kamar', type: 'bar', unit: 'kamar', points: [
      { label: 'Vacant Clean', value: 16, color: '#34d399' },
      { label: 'Occupied Dirty', value: 1, color: '#fbbf24' },
      { label: 'Vacant Inspected', value: 0 },
    ] }],
    tables: [{ title: 'Kamar perlu dibersihkan', headers: ['Kamar', 'Status'], rows: [['104', 'Vacant Dirty']] }],
  };
  const html = renderToStaticMarkup(React.createElement(VisualReport, { report, onExpand() {}, onOpenTable() {} }));
  assert.match(html, /26 kamar/);
  assert.match(html, /16 kamar/);
  assert.match(html, /1 kamar/);
  assert.match(html, /0 kamar/);
  assert.match(html, />104</);
  assert.match(html, /Perbesar laporan/);
  assert.match(html, /Salin/);
});

test('line chart breaks the line at missing dates rather than plotting zero', () => {
  const chart = { title: 'Okupansi', type: 'line', unit: '%', points: [
    { label: '2026-12-25', value: 50 }, { label: '2026-12-26', value: null }, { label: '2026-12-27', value: 75 },
  ] };
  const html = renderToStaticMarkup(React.createElement(NumericChart, { chart }));
  assert.match(html, /<svg/);
  assert.equal((html.match(/<circle/g) || []).length, 2);
  assert.ok(!html.includes('2026-12-26: 0'));
  assert.match(html, /2026-12-25: 50%/);
  assert.match(html, /2026-12-27: 75%/);
  const path = html.match(/<path d="([^"]*)" fill="none"/)[1];
  assert.equal((path.match(/M/g) || []).length, 2);
  assert.ok(!path.includes('L'));
});

test('generic numeric tables chart only compatible metrics, not codes, percentages mixed with units, or totals', () => {
  const charts = chartsFromTable(['Status', 'Jumlah Kamar', 'ID'], [
    ['VC', '16 unit', '101'], ['VD', '3 unit', '102'], ['Total', '19 unit', '999'],
  ]);
  assert.equal(charts.length, 1);
  assert.deepEqual(charts[0].points, [{label:'VC', value:16}, {label:'VD', value:3}]);
  assert.equal(charts[0].unit, 'kamar');
  assert.deepEqual(chartsFromTable(['Kategori','Jumlah'], [['A','4 tiket'], ['B','10%']]), []);
  assert.deepEqual(chartsFromTable(['Kategori','Jumlah'], [['A','—'], ['B','10']]), []);
  assert.deepEqual(chartsFromTable(['Kategori','Nomor'], [['A','101'], ['B','102']]), []);
  const trend = chartsFromTable(['Tanggal', 'Pendapatan (Rp)'], [['2026-12-27','Rp 200.000'], ['2026-12-26','Rp 100.000']]);
  assert.equal(trend[0].type, 'line');
  assert.equal(trend[0].points[0].value, 100000);
});

test('generic chart is clearly marked as AI-table data, not verified PMS', () => {
  const html = renderToStaticMarkup(React.createElement(FormattedChatMessage, {
    role: 'assistant', visualizeTables: true,
    content: '| Status | Jumlah Kamar |\n| --- | --- |\n| VC | 16 |\n| VD | 3 |',
  }));
  assert.match(html, /Grafik dari tabel jawaban AI/);
  assert.match(html, /belum diverifikasi/);
  assert.match(html, /16 kamar/);
});

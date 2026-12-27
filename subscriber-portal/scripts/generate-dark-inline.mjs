// Membuat src/app/dark-inline.css: padanan mode gelap untuk warna yang ditulis langsung di style={{...}}.
//   node scripts/generate-dark-inline.mjs          tulis ulang berkasnya
//   node scripts/generate-dark-inline.mjs --check  gagal bila berkasnya ketinggalan dari kode
//
// Browser menyimpan style buatan React sebagai rgb(r, g, b), sedangkan HTML dari server masih memuat
// hex aslinya, jadi setiap warna dicocokkan dalam kedua bentuk itu.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(root, 'src/app/dark-inline.css');

const SURFACE = '#0f172a';
const KEEP = ':not(:where([data-keep-color], [data-keep-color] *, [data-paper], [data-paper] *, .rc-print-area, .rc-print-area *))';
// Batas rona (derajat) → warna 500 untuk latar dan warna 400 untuk teks.
const FAMILIES = [
  [12, 'red', '#ef4444', '#f87171'], [32, 'orange', '#f97316', '#fb923c'], [49, 'amber', '#f59e0b', '#fbbf24'],
  [70, 'yellow', '#eab308', '#facc15'], [146, 'green', '#22c55e', '#4ade80'], [165, 'emerald', '#10b981', '#34d399'],
  [180, 'teal', '#14b8a6', '#2dd4bf'], [192, 'cyan', '#06b6d4', '#22d3ee'], [206, 'sky', '#0ea5e9', '#38bdf8'],
  [225, 'blue', '#3b82f6', '#60a5fa'], [247, 'indigo', '#6366f1', '#a5b4fc'], [264, 'violet', '#8b5cf6', '#a78bfa'],
  [280, 'purple', '#a855f7', '#c084fc'], [310, 'fuchsia', '#d946ef', '#e879f9'], [340, 'pink', '#ec4899', '#f472b6'],
  [357, 'rose', '#f43f5e', '#fb7185'], [361, 'red', '#ef4444', '#f87171'],
];

const toRgb = (hex) => {
  let h = hex.slice(1).toLowerCase();
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const toHex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const lum = (c) => {
  const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const shape = (c) => {
  const max = Math.max(...c); const min = Math.min(...c); const d = max - min;
  let h = 0;
  if (d) h = max === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : max === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
  return { hue: h * 60, light: (max + min) / 510, chroma: d };
};
const family = (hue) => FAMILIES.find(([limit]) => hue < limit);

const colors = new Map();
// Garis tepi sebagaimana ditulis di kode: sisi → himpunan "1px solid|#hex".
const gradients = new Set();
const lines = { border: new Set(), 'border-top': new Set(), 'border-right': new Set(), 'border-bottom': new Set(), 'border-left': new Set() };
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_commerce')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.tsx?$/.test(entry.name)) {
      const code = fs.readFileSync(full, 'utf8');
      for (const [, side, , width, kind, hex] of code.matchAll(/(?:border(Top|Right|Bottom|Left)?:[^,;{}\n]*?)?(['"`])(\d[\d.]*px) (solid|dashed|dotted) (#[0-9a-fA-F]{3,6})\b/g)) {
        lines[side ? `border-${side.toLowerCase()}` : 'border'].add(`${width} ${kind}|${toHex(toRgb(hex))}`);
      }
      for (const [whole] of code.matchAll(/linear-gradient\([^()]*\)/g)) gradients.add(whole);
      for (const [hex] of code.matchAll(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z])/g)) {
        const rgb = toRgb(hex);
        colors.set(toHex(rgb), rgb);
      }
    }
  }
};
walk(path.join(root, 'src'));

/** Semua bentuk penulisan `prop: warna` yang mungkin muncul di atribut style. */
const forms = (props, rgb) => {
  const full = toHex(rgb);
  const short = /^#(.)\1(.)\2(.)\3$/.test(full) ? '#' + full[1] + full[3] + full[5] : null;
  const list = [];
  for (const prop of props) {
    const at = (value, tail = '') => prop === 'color'
      ? [`[style^="color:${value}${tail}" i]`, `[style*=";${value[0] === ' ' ? ' ' : ''}color:${value}${tail}" i]`]
      : [`[style*="${prop}:${value}${tail}" i]`];
    list.push(...at(` rgb(${rgb.join(', ')})`), ...at(full));
    if (full === '#ffffff' && prop !== 'color') list.push(...at(' white'), ...at('white'));
    if (short) list.push(...at(short, ';'), `[style${prop === 'color' ? '$=";' : '*="'}${prop}:${short}"${prop === 'color' ? '' : ''} i]`);
  }
  return list;
};

const groups = { background: new Map(), text: new Map(), border: new Map() };
const add = (kind, value, rgb) => groups[kind].set(value, [...(groups[kind].get(value) ?? []), rgb]);

for (const rgb of [...colors.values()].sort((a, b) => lum(b) - lum(a))) {
  const { hue, light, chroma } = shape(rgb);
  const neutral = chroma <= 8 || (chroma <= 24 && hue > 205 && hue < 218 && light < 0.95);
  if (light >= 0.76) {
    if (neutral) {
      add('background', light >= 0.965 ? SURFACE : light >= 0.92 ? '#1e293b' : '#334155', rgb);
      add('border', light >= 0.88 ? '#1e293b' : '#334155', rgb);
    } else {
      const [, , base] = family(hue);
      add('background', `color-mix(in srgb, ${base} ${light >= 0.955 ? 13 : light >= 0.88 ? 20 : 32}%, ${SURFACE})`, rgb);
      add('border', `color-mix(in srgb, ${base} 38%, ${SURFACE})`, rgb);
    }
  }
  if (contrast(rgb, toRgb(SURFACE)) < 5) {
    const grey = chroma <= 12 || (chroma <= 48 && hue > 195 && hue < 235);
    add('text', !grey ? family(hue)[3] : light < 0.29 ? '#ffffff' : light < 0.4 ? '#e2e8f0' : '#cbd5e1', rgb);
  }
}

const rule = (selectors, body, keep = KEEP) => `  [data-theme="dark"] :is(\n    ${selectors.join(',\n    ')}\n  )${keep} { ${body} }\n`;
const SIDES = ['top', 'right', 'bottom', 'left'];
let css = `/* Dibuat oleh scripts/generate-dark-inline.mjs. Jangan diubah dengan tangan.
   Padanan mode gelap untuk warna yang ditulis langsung di style={{...}}. Mode terang tidak terpengaruh.
   Dilewati: isi [data-paper] / .rc-print-area (kertas cetak) dan [data-keep-color]. */
@media screen {\n`;

css += '  /* Latar terang → permukaan gelap */\n';
for (const [value, list] of groups.background) {
  css += rule(list.flatMap((c) => forms(['background', 'background-color'], c)), `background-color: ${value} !important;`, `:not(.dark-keep-bg)${KEEP}`);
}
css += '  /* Gradien yang seluruhnya pucat */\n';
const seen = new Set();
for (const gradient of [...gradients].sort()) {
  const stops = [...gradient.matchAll(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map(([hex]) => toRgb(hex));
  if (stops.length < 2 || stops.some((c) => shape(c).light < 0.85)) continue;
  const tint = stops.find((c) => shape(c).chroma > 8);
  const base = tint ? family(shape(tint).hue)[2] : '#64748b';
  const start = gradient.slice(0, gradient.indexOf('#'));
  const key = `${start}${toHex(stops[0])}`;
  if (seen.has(key)) continue;
  seen.add(key);
  // Browser menghapus "180deg" karena itu arah bawaannya.
  css += rule([`[style*="${start.replace(/180deg, |to bottom, /, '')}rgb(${stops[0].join(', ')})"]`, `[style*="${start}${gradient.match(/#[0-9a-fA-F]+/)[0]}" i]`],
    `background-image: none !important; background-color: color-mix(in srgb, ${base} 16%, ${SURFACE}) !important;`);
}
css += '  /* Teks gelap → terang, ronanya tetap */\n';
for (const [value, list] of groups.text) css += rule(list.flatMap((c) => forms(['color'], c)), `color: ${value} !important;`);
css += '  /* Ikon SVG memakai atribut stroke, bukan style */\n';
for (const [value, list] of groups.text) css += rule(list.map((c) => `svg[stroke="${toHex(c)}" i]`), `stroke: ${value};`);
css += '  /* Garis tepi terang. Browser hanya menulis "border: ..." bila keempat sisinya sama. */\n';
for (const [value, list] of groups.border) {
  const rgbOf = (c) => `rgb(${c.join(', ')})`;
  const written = (prop) => list.flatMap((c) => [...new Set([...lines[prop], ...(prop === 'border' ? ['1px solid', '2px solid', '1px dashed', '2px dashed'].map((w) => `${w}|${toHex(c)}`) : [])])]
    .filter((line) => line.endsWith(toHex(c)))
    .map((line) => `[style*="${prop}: ${line.split('|')[0]} ${rgbOf(c)}"]`));
  css += rule([...written('border'), ...list.map((c) => `[style*="border-color: ${rgbOf(c)};"]`)], `border-color: ${value} !important;`);
  css += rule(list.map((c) => `[style*="border-color: ${rgbOf(c)} ${rgbOf(c)} ${rgbOf(c)} "]`), `border-top-color: ${value} !important; border-right-color: ${value} !important; border-bottom-color: ${value} !important;`);
  for (const side of SIDES) {
    const selectors = written(`border-${side}`);
    if (selectors.length) css += rule(selectors, `border-${side}-color: ${value} !important;`);
  }
}
css += '}\n';

if (process.argv.includes('--check')) {
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== css) {
    console.error('dark-inline.css ketinggalan. Jalankan: node scripts/generate-dark-inline.mjs');
    process.exit(1);
  }
} else {
  fs.writeFileSync(target, css);
  console.log(`${path.relative(root, target)}: ${colors.size} warna dibaca, ${(css.length / 1024).toFixed(0)} KB`);
}

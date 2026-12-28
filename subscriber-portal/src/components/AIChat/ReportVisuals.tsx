import React from 'react';
import { BarChart3, Maximize2 } from 'lucide-react';

type Point = { label: string; value: number | null; color?: string };
export type ReportChart = { title: string; type: 'bar' | 'line'; unit: string; points: Point[] };
type Metric = { label: string; value: number | null; unit?: string };
type ReportTable = { title: string; headers: string[]; rows: (string | number | null)[][] };
export type VisualReportData = {
  title: string;
  source: string;
  kpis: Metric[];
  charts: ReportChart[];
  tables: ReportTable[];
  note?: string;
  empty_message?: string;
};

const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const currencyFormat = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 2 });
const isValue = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function displayValue(value: unknown, unit = ''): string {
  if (!isValue(value)) return '—';
  if (unit === 'Rp') return currencyFormat.format(value);
  if (unit === '%') return numberFormat.format(value) + '%';
  return numberFormat.format(value) + (unit ? ' ' + unit : '');
}

const surface: React.CSSProperties = {
  border: '1px solid #334155', borderRadius: 9, background: '#0f192b',
  padding: 12, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10,
};

const titleStyle: React.CSSProperties = { color: '#e2e8f0', fontWeight: 700, fontSize: 12 };
const mutedStyle: React.CSSProperties = { color: '#a1b1c7', fontSize: 10.5, lineHeight: 1.5 };

function pointColor(point: Point) {
  return /^#[0-9a-f]{6}$/i.test(point.color || '') ? point.color : '#60a5fa';
}

function BarChart({ chart }: { chart: ReportChart }) {
  const values = chart.points.filter(p => isValue(p.value));
  const min = Math.min(0, ...values.map(p => p.value as number));
  const max = Math.max(0, ...values.map(p => p.value as number));
  const span = max - min || 1;
  const zero = (-min / span) * 100;
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
    {chart.points.map((p, i) => {
      const valid = isValue(p.value);
      const n = valid ? p.value as number : 0;
      const position = ((Math.min(0, n) - min) / span) * 100;
      return <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <span style={{ color: '#cbd5e1', fontSize: 11, overflowWrap: 'anywhere' }}>{p.label}</span>
          <strong style={{ fontSize: 11, flexShrink: 0, color: '#f1f5f9', fontVariantNumeric: 'tabular-nums' }}>{displayValue(p.value, chart.unit)}</strong>
        </div>
        <div style={{ height: 8, background: '#26354a', borderRadius: 4, position: 'relative', overflow: 'hidden' }} aria-hidden="true">
          {valid && <div style={{ position: 'absolute', left: position + '%', width: (Math.abs(n) / span * 100) + '%', height: '100%', background: pointColor(p), borderRadius: 3 }} />}
          {min < 0 && max > 0 && <span style={{ position: 'absolute', top: 0, bottom: 0, left: zero + '%', borderLeft: '1px solid #94a3b8' }} />}
        </div>
      </div>;
    })}
  </div>;
}

function TrendChart({ chart }: { chart: ReportChart }) {
  const data = chart.points;
  const values = data.filter(p => isValue(p.value)).map(p => p.value as number);
  const width = 340, height = 166, left = 58, right = 12, top = 12, bottom = 36;
  // Use a zero-based scale unless negative values are present; percentages retain their natural maximum.
  const min = Math.min(0, ...values);
  const max = Math.max(chart.unit === '%' ? 100 : 0, ...values, min + 1);
  const times = data.map(p => /^\d{4}-\d{2}-\d{2}$/.test(p.label) ? Date.parse(p.label) : NaN);
  const dated = times.every(Number.isFinite) && times[times.length - 1] > times[0];
  const x = (i: number) => left + (width - left - right) * (data.length === 1 ? 0.5 : dated ? (times[i] - times[0]) / (times[times.length - 1] - times[0]) : i / (data.length - 1));
  const y = (n: number) => top + (height - top - bottom) * (max - n) / (max - min);
  const ticks = [0, 0.5, 1].map(r => min + (max - min) * r);
  const idx = [...new Set([0, Math.floor((data.length - 1) / 2), data.length - 1])];
  const dateLabel = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8) + '/' + s.slice(5, 7) : s;
  const axisValue = (n: number) => new Intl.NumberFormat('id-ID', { notation: chart.unit === 'Rp' || Math.abs(n) >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n) + (chart.unit === '%' ? '%' : '');
  let path = '';
  let penDown = false;
  data.forEach((p, i) => {
    if (!isValue(p.value)) { penDown = false; return; }
    path += (penDown ? ' L' : ' M') + x(i) + ' ' + y(p.value);
    penDown = true;
  });
  return <svg width="100%" viewBox={'0 0 ' + width + ' ' + height} role="img" aria-label={chart.title + ' - grafik tren'}>
    {ticks.map((n, i) => <g key={i}>
      <line x1={left} x2={width - right} y1={y(n)} y2={y(n)} stroke="#334155" strokeDasharray="3 3" />
      <text x={left - 6} y={y(n) + 3} fontSize={10} fill="#a1b1c7" textAnchor="end">{axisValue(n)}</text>
    </g>)}
    <path d={path} fill="none" stroke="#60a5fa" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    {data.map((p, i) => isValue(p.value) && <circle key={i} cx={x(i)} cy={y(p.value)} r={data.length > 60 ? 1.8 : 3} fill="#93c5fd">
      <title>{p.label + ": " + displayValue(p.value, chart.unit)}</title>
    </circle>)}
    {idx.map((i, index) => <text key={i} x={x(i)} y={height - 12} fontSize={10} fill="#a1b1c7" textAnchor={index === 0 ? 'start' : index === idx.length - 1 ? 'end' : 'middle'}>{dateLabel(data[i].label)}</text>)}
  </svg>;
}

export function NumericChart({ chart }: { chart: ReportChart }) {
  if (!chart.points.length || !chart.points.some(p => isValue(p.value))) {
    return <div style={surface}><div style={titleStyle}>{chart.title}</div><div style={mutedStyle}>Data grafik belum tersedia.</div></div>;
  }
  return <section style={surface} aria-label={chart.title}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <div style={titleStyle}>{chart.title}</div>
      {chart.unit && <span style={mutedStyle}>{chart.unit}</span>}
    </div>
    {chart.type === 'line' ? <TrendChart chart={chart} /> : <BarChart chart={chart} />}
  </section>;
}

export function VisualReport({ report, onExpand, onOpenTable }: {
  report: VisualReportData;
  onExpand?: () => void;
  onOpenTable?: (title: string, headers: string[], rows: string[][]) => void;
}) {
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null);
  return <section style={{ ...surface, background: '#0b1424' }} aria-label={report.title}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', color: '#e2e8f0', fontSize: 13, fontWeight: 700 }}>
          <BarChart3 size={15} color="#60a5fa" />{report.title}
        </div>
        <div style={{ ...mutedStyle, marginTop: 4 }}>{report.source}</div>
      </div>
      {onExpand && <button type="button" onClick={onExpand} title="Perbesar laporan" aria-label="Perbesar laporan" style={{ border: '1px solid #334155', borderRadius: 5, color: '#93c5fd', padding: 5, display: 'flex', flexShrink: 0 }}><Maximize2 size={14} /></button>}
    </div>
    {!!report.kpis.length && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(118px,1fr))', gap: 6 }}>
      {report.kpis.map((m, i) => <div key={i} style={{ background: '#172438', border: '1px solid #334155', borderRadius: 6, padding: '9px 10px', minWidth: 0 }}>
        <div style={mutedStyle}>{m.label}</div>
        <div style={{ color: '#f8fafc', fontSize: 17, fontWeight: 750, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }}>{displayValue(m.value, m.unit)}</div>
      </div>)}
    </div>}
    {report.empty_message && <div style={{ padding: 10, color: '#cbd5e1', fontSize: 12, lineHeight: 1.5, background: '#172438', borderRadius: 6 }}>{report.empty_message}</div>}
    {report.charts.map((chart, i) => <NumericChart key={i} chart={chart} />)}
    {report.tables.map((table, i) => {
      const displayRows = table.rows.map(row => row.map(cell => isValue(cell) ? numberFormat.format(cell) : cell == null ? '—' : String(cell)));
      const copy = async () => {
        // Keep actual missing values empty in exported TSV; don't make them zero.
        const tsv = [table.headers, ...table.rows].map(row => row.map(cell => cell == null ? '' : String(cell).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
        try {
          await navigator.clipboard.writeText(tsv);
          setCopiedIndex(i);
        } catch {
          setCopiedIndex(null);
        }
      };
      return <div key={i} style={{ border: '1px solid #334155', borderRadius: 7, overflow: 'hidden', minWidth: 0 }}>
        <div style={{ padding: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={titleStyle}>{table.title}</div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <button type="button" onClick={copy} style={{ color: '#93c5fd', fontSize: 10.5 }}>{copiedIndex === i ? 'Tersalin' : 'Salin'}</button>
            {onOpenTable && <button type="button" title="Perbesar tabel" aria-label={'Perbesar tabel ' + table.title} onClick={() => onOpenTable(table.title, table.headers, displayRows)} style={{ color: '#93c5fd', display: 'flex' }}><Maximize2 size={12} /></button>}
          </div>
        </div>
        {table.rows.length ? <div style={{ maxHeight: 240, overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, color: '#e2e8f0' }}>
            <thead style={{ position: 'sticky', top: 0, background: '#1e293b' }}><tr>{table.headers.map((h, j) => <th key={j} style={{ padding: '7px 9px', whiteSpace: 'nowrap', color: '#bfdbfe', textAlign: j === 0 ? 'left' : 'right', fontWeight: 600 }}>{h}</th>)}</tr></thead>
            <tbody>{displayRows.map((row, r) => <tr key={r} style={{ borderTop: '1px solid #26354a' }}>{row.map((v, c) => <td key={c} style={{ padding: '7px 9px', textAlign: isValue(table.rows[r][c]) ? 'right' : 'left', whiteSpace: isValue(table.rows[r][c]) ? 'nowrap' : 'normal', fontVariantNumeric: 'tabular-nums' }}>{v}</td>)}</tr>)}</tbody>
          </table>
        </div> : <div style={{ ...mutedStyle, padding: 10 }}>Tidak ada data.</div>}
      </div>;
    })}
    {report.note && <div style={mutedStyle}>{report.note}</div>}
  </section>;
}

// A conservative fallback for a report written as a Markdown table. Never
// interpret identifiers, ranges, mixed units or missing values as numbers.
function parseNumberCell(text: string): { value: number; unit: string } | null {
  const match = text.trim().match(/^(Rp|IDR)?\s*(-?(?:\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?))\s*(%|unit|kamar|reservasi|tiket|orang|malam|hari|kg|gram|liter|pax)?$/i);
  if (!match || (match[1] && match[3])) return null;
  let n = match[2];
  if (/^-?\d{1,3},\d{3}$/.test(n)) return null;
  if (/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(n)) n = n.replace(/\./g, '').replace(',', '.');
  else n = n.replace(',', '.');
  const value = Number(n);
  return Number.isFinite(value) ? { value, unit: match[1] ? 'Rp' : (match[3] || '').toLowerCase() } : null;
}

function headerUnit(header: string): string {
  if (/%|persen|okupansi|occupancy/i.test(header)) return '%';
  if (/\b(?:Rp|IDR|pendapatan|tarif|biaya|harga|revenue|adr|revpar)\b/i.test(header)) return 'Rp';
  return header.match(/\b(kamar|reservasi|tiket|orang|malam|hari|kg|gram|liter|pax|unit)\b/i)?.[1].toLowerCase() || '';
}

export function chartsFromTable(headers: string[], rows: string[][]): ReportChart[] {
  const usable = rows.filter(r => r.length === headers.length && !/^(?:total|subtotal|grand total|jumlah|rata-rata)(?:\s|$)/i.test(r[0].trim()));
  if (usable.length < 2 || usable.length > 31 || new Set(usable.map(r => r[0])).size !== usable.length) return [];
  const labels = usable.map(row => row[0].trim());
  if (labels.some(l => !l || l.length > 100)) return [];
  const dates = labels.every(l => /^\d{4}-\d{2}-\d{2}$/.test(l));
  const order = dates ? [...usable].sort((a, b) => a[0].localeCompare(b[0])) : usable;
  const charts: ReportChart[] = [];
  for (let col = 1; col < headers.length; col++) {
    const header = headers[col];
    if (/\b(?:id|nomor|kode|no\.?|tanggal|tahun|bulan|jam|telepon|referensi)\b/i.test(header)) continue;
    const unit = headerUnit(header);
    const isMetric = Boolean(unit) || /\b(?:jumlah|total|nilai|volume|count|saldo|stok|kuantitas)\b/i.test(header);
    const parsed = order.map(r => parseNumberCell(r[col]));
    if (!isMetric || parsed.some(p => p === null)) continue;
    const nonempty = [...new Set(parsed.map(p => p!.unit === 'unit' && ['kamar', 'reservasi', 'tiket', 'orang', 'unit'].includes(unit) ? unit : p!.unit).filter(Boolean))];
    if (nonempty.length > 1 || (unit && nonempty.length && nonempty[0] !== unit)) continue;
    const actualUnit = nonempty[0] || unit;
    if (!unit && nonempty.length && parsed.some(p => !p!.unit)) continue;
    if (actualUnit === '%' && parsed.some(p => p!.value < 0 || p!.value > 100)) continue;
    charts.push({ title: header, type: dates ? 'line' : 'bar', unit: actualUnit, points: order.map((r, i) => ({ label: r[0], value: parsed[i]!.value })) });
    if (charts.length === 2) break;
  }
  return charts;
}

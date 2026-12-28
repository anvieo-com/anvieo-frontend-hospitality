/**
 * Bagian yang sama di semua dokumen cetak hotel: kop berlogo, gaya tabel, dan format angka.
 * Voucher dan folio memakai ini supaya tampilannya seragam; jangan menulis kop sendiri.
 */
import React from 'react';
import { hotelContactLine, hotelTitle, type HotelIdentity } from '@/lib/hotelIdentity';

export const money = (v?: number | string | null) => v === undefined || v === null ? '—' : Number(v).toLocaleString('id-ID', {minimumFractionDigits:0, maximumFractionDigits:2});
export const date = (v?: string) => v ? v.slice(0,10).split('-').reverse().join('/') : '—';
/** Pilihan yang belum diisi di layar tidak ikut tercetak */
export const filled = (v: unknown) => { const t=String(v ?? '').trim(); return ['','-','—','select','select year','--n/a--'].includes(t.toLowerCase()) ? '' : t; };
const emptyValue = (v: React.ReactNode) => v === undefined || v === null || typeof v === 'string' && !filled(v) ? '—' : v;

export function Field({label,value}: {label:string;value:React.ReactNode}) {
  return <div className="hr-field"><span>{label}</span><b>{emptyValue(value)}</b></div>;
}

/** Judul kolom angka rata kanan, sejajar dengan angkanya */
export const HeadCells = ({titles}: {titles:string[]}) => <tr>{titles.map(t=><th key={t} className={/^(Date|Ref|Particular|Currency)/.test(t)?undefined:'hr-money'}>{t}</th>)}</tr>;

export const Letterhead = ({hotel}: {hotel:HotelIdentity}) => <header className="hr-letterhead">
  {hotel.logo_base64&&<img src={hotel.logo_base64} alt="Logo hotel"/>}
  <h2>{hotelTitle(hotel)}</h2><div>{hotel.address}</div><div>{hotelContactLine(hotel)}</div>
</header>;

export const DocumentStyle = () => <style>{`
  .hr-report{font:11px/1.45 Arial,sans-serif;color:#151b23;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
  .hr-report h1{font-size:22px;margin:7px 0 1px;letter-spacing:.2px;color:#142132;text-align:center}
  .hr-letterhead{text-align:center;padding-bottom:12px;border-bottom:2px solid #1b2837;margin-bottom:12px}
  .hr-letterhead img{max-height:54px;max-width:105px;object-fit:contain;margin:0 auto 4px}
  .hr-letterhead h2{margin:0;font-size:18px;letter-spacing:.15px;color:#142132}
  .hr-subtitle{text-align:center;font-size:11px;color:#526171;margin:0 0 14px}
  .hr-meta{display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:10px;color:#475569}
  .hr-guest-grid{display:grid;grid-template-columns:1fr 1fr;border:1px solid #aab4bf;margin:0 0 15px}
  .hr-field{display:flex;align-items:flex-start;gap:8px;justify-content:space-between;padding:5px 8px;border-bottom:1px solid #d4dbe2;min-width:0}
  .hr-guest-grid .hr-field:nth-child(odd){border-right:1px solid #d4dbe2}
  .hr-field span{color:#435164;font-size:10px;flex:0 0 43%}.hr-field b{text-align:right;font-weight:600}
  .hr-table{width:100%;border-collapse:collapse;table-layout:auto;margin:0 0 12px;font-size:10px}
  .hr-table th{padding:6px 5px;text-align:left;border-top:1.5px solid #1b2837;border-bottom:1px solid #aab4bf;background:#edf1f5;color:#243347;font-weight:700}
  .hr-table td{padding:5px;border-bottom:1px solid #dbe2e9;vertical-align:top}
  .hr-table tfoot td{border-top:1.5px solid #1b2837;border-bottom:1.5px solid #1b2837;font-weight:700}
  .hr-money{text-align:right;white-space:nowrap}.hr-table th.hr-money{text-align:right}
  .hr-section{font-size:11px;font-weight:700;padding:7px 9px;background:#e8edf3;border-left:3px solid #29445e;margin:13px 0 6px}
  .hr-total-box{margin:12px 0 16px auto;width:min(100%,295px);border:1px solid #aab4bf}
  .hr-total-box .hr-field:last-child{background:#e8edf3;border-top:1.5px solid #1b2837;font-size:14px}
  .hr-total-box .hr-field:last-child b{font-size:15px}
  .hr-empty{border:1px dashed #acb8c3;padding:14px;color:#526171;text-align:center}
  .hr-note{font-size:10px;color:#526171;margin:12px 0}
  .hr-signatures{display:grid;grid-template-columns:1fr 1fr;gap:44px;margin:42px 0 16px;break-inside:avoid}
  .hr-signatures div{text-align:center;border-top:1px solid #536374;padding-top:5px}
  .hr-signatures span,.hr-signatures b{display:block}
  .hr-reg-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .hr-reg-grid>div{border:1px solid #b6c1cb}.hr-reg-grid .hr-section{margin:0;border-left:0}
  .hr-foot{border-top:1px solid #aab4bf;margin-top:16px;padding-top:8px;display:flex;justify-content:space-between;gap:10px;font-size:10px;color:#526171}
  @media print{.hr-letterhead,.hr-guest-grid,.hr-total-box,.hr-signatures{break-inside:avoid}.hr-table thead{display:table-header-group}.hr-table tr{break-inside:avoid}}
`}</style>;

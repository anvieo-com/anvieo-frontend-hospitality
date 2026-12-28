'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { hotelContactLine, hotelTitle, type HotelIdentity } from '@/lib/hotelIdentity';
import LoadingOverlay from '@/components/LoadingOverlay';

export type StayDocumentMode = 'master_summary' | 'master_details' | 'folio_summary' | 'folio_details' |
  'foreign_currency' | 'reg_card' | 'settlement_details' | 'extra_charge_details' | 'commission_form';

type Folio = { id: string; folio_no: string; guest_name: string; room_number: string | null; total_charges: number; total_payments: number; balance: number; status: string };
type Tx = { id: string; folio_id: string; transaction_date: string; transaction_type: string; category: string; description: string; total_amount: number; reference_no?: string; created_by_name?: string };
type PrintData = {
  hotel: HotelIdentity; business_date: string;
  reservation: { reservation_no: string; guest_name: string; guest_phone?: string; guest_email?: string; room_number?: string; room_type_name?: string; check_in_date: string; check_out_date: string; total_nights: number; num_adults: number; num_children: number; status: string; booking_source: string; nightly_rate: number; grand_total: number; special_requests?: string; voucher_no?: string; show_rate_on_reg_card?: boolean; commission_plan?: string; commission_value?: number; group_booking_no?: string };
  folios: Folio[]; transactions: Tx[];
};

const TITLES: Record<StayDocumentMode, string> = {
  master_summary: 'Master Folio — Summary', master_details: 'Master Folio — Details',
  folio_summary: 'Guest Folio — Summary', folio_details: 'Guest Folio — Details',
  foreign_currency: 'Foreign Currency Statement', reg_card: 'Guest Registration Card',
  settlement_details: 'Settlement Details', extra_charge_details: 'Extra Charge Details', commission_form: 'Commission Form',
};
const rp = (v: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 2 }).format(Number(v));
const sum = (rows: Folio[], key: 'total_charges' | 'total_payments' | 'balance') => rows.reduce((n, f) => n + Number(f[key]), 0);
const date = (v?: string) => v ? v.slice(0, 10).split('-').reverse().join('/') : '—';

export default function StayDocumentPreview({ reservationId, mode, currencies, onClose }: {
  reservationId: string; mode: StayDocumentMode; currencies: { code: string; name: string; rate: number }[];
  onClose: () => void;
}) {
  const [data, setData] = useState<PrintData | null>(null);
  const [error, setError] = useState('');
  const master = mode.startsWith('master_');
  useEffect(() => {
    let active = true;
    setData(null); setError('');
    api.get<PrintData>(`/hotel/reservations/${reservationId}/print-data?master=${master}`)
      .then(r => { if (active) setData(r); })
      .catch(e => { if (active) setError(apiErrorMessage(e, 'Dokumen gagal dimuat.')); });
    return () => { active = false; };
  }, [reservationId, master, mode]);
  useEffect(() => {
    document.body.classList.add('stay-document-open');
    return () => document.body.classList.remove('stay-document-open');
  }, []);

  const r = data?.reservation;
  const folios = data?.folios || [];
  const tx = data?.transactions || [];
  const charges = sum(folios, 'total_charges'), paid = sum(folios, 'total_payments'), balance = sum(folios, 'balance');
  const isSettlement = (t: Tx) => ['payment', 'refund'].includes(t.transaction_type) || (t.transaction_type === 'transfer' && Number(t.total_amount) < 0);
  const rows = mode === 'settlement_details' ? tx.filter(isSettlement) :
    mode === 'extra_charge_details' ? tx.filter(t => !isSettlement(t) && !['room', 'room_charge'].includes(t.category)) : tx;
  const curr = currencies.filter(c => c.code !== 'IDR' && c.rate > 0);
  const value = (label: string, v: React.ReactNode) => <div><small>{label}</small><strong>{v ?? '—'}</strong></div>;
  const empty = (message: string) => <p className="stay-doc-empty">{message}</p>;
  const summary = () => <div className="stay-doc-summary">
    {value('Tagihan tercatat', rp(charges))}{value('Pembayaran tercatat', rp(paid))}{value('Saldo folio', rp(balance))}
  </div>;
  const transactionTable = () => rows.length ? <table>
    <thead><tr><th>Tanggal</th><th>Folio / Ref.</th><th>Uraian</th><th>Jenis</th><th className="money">Nilai</th></tr></thead>
    <tbody>{rows.map(t => <tr key={t.id}>
      <td>{date(t.transaction_date)}</td><td>{folios.find(f => f.id === t.folio_id)?.folio_no || '—'}<small>{t.reference_no || ''}</small></td>
      <td>{t.description}<small>{t.created_by_name || ''}</small></td><td>{t.transaction_type}</td><td className="money">{rp(t.total_amount)}</td>
    </tr>)}</tbody>
  </table> : empty('Belum ada transaksi tersimpan untuk laporan ini.');
  if (typeof document === 'undefined') return null;

  return createPortal(<div className="stay-print-root">
    <style>{`
      .stay-print-root{position:fixed;inset:0;z-index:12000;background:#0f172acc;display:flex;justify-content:center;align-items:stretch;padding:16px}
      .stay-doc-shell{width:min(920px,100%);display:flex;flex-direction:column;min-height:0;background:var(--surface);border-radius:10px;overflow:hidden}
      .stay-doc-toolbar{padding:12px 18px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);gap:12px}
      .stay-doc-scroll{overflow:auto;flex:1;background:#e2e8f0;padding:22px}
      .stay-doc-paper{max-width:794px;margin:auto;background:#fff;color:#111827;padding:32px;font:12px/1.5 Arial,sans-serif;box-sizing:border-box}
      .stay-doc-header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2px solid #111827;padding-bottom:14px;margin-bottom:16px}
      .stay-doc-header img{max-width:90px;max-height:65px;object-fit:contain}
      .stay-doc-header h2,.stay-doc-header h3{margin:0;color:#111827}
      .stay-doc-header p{margin:3px 0;color:#475569}
      .stay-doc-grid,.stay-doc-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:12px;border:1px solid #cbd5e1;margin:12px 0}
      .stay-doc-paper small{display:block;color:#64748b;font-size:10px;overflow-wrap:anywhere}
      .stay-doc-paper strong{display:block;overflow-wrap:anywhere}
      .stay-doc-paper table{width:100%;border-collapse:collapse;margin:12px 0;font-size:11px;table-layout:auto}
      .stay-doc-paper th,.stay-doc-paper td{padding:8px 6px;border-bottom:1px solid #cbd5e1;text-align:left;vertical-align:top;overflow-wrap:anywhere}
      .stay-doc-paper th{background:#f1f5f9;color:#334155;font-weight:700}
      .stay-doc-paper .money{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
      .stay-doc-empty{padding:16px;border:1px dashed #cbd5e1;color:#475569;text-align:center}
      .stay-doc-note{font-size:11px;color:#64748b;margin:12px 0}
      .stay-doc-sign{display:flex;justify-content:space-around;margin-top:50px;gap:32px;break-inside:avoid}
      .stay-doc-sign span{min-width:145px;border-top:1px solid #475569;padding-top:5px;text-align:center}
      @media print{
        @page{size:A4 portrait;margin:12mm}
        body.stay-document-open > :not(.stay-print-root){display:none!important}
        body.stay-document-open{overflow:visible!important;background:white!important}
        .stay-print-root,.stay-doc-shell,.stay-doc-scroll{display:block!important;position:static!important;inset:auto!important;width:auto!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;background:white!important;padding:0!important;border:none!important;border-radius:0!important}
        .stay-doc-toolbar{display:none!important}
        .stay-doc-paper{max-width:none;margin:0;padding:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}
        .stay-doc-paper thead{display:table-header-group}
        .stay-doc-paper tr,.stay-doc-summary,.stay-doc-header{break-inside:avoid}
      }
    `}</style>
    <div className="stay-doc-shell" role="dialog" aria-modal="true" aria-label={TITLES[mode]}>
      <div className="stay-doc-toolbar"><strong>{TITLES[mode]}</strong>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn erp-btn-primary" disabled={!data || !!error} onClick={() => window.print()}><Printer size={14}/> Cetak / PDF</button>
          <button className="erp-btn" onClick={onClose} title="Tutup pratinjau"><X size={16}/> Tutup</button>
        </div>
      </div>
      <div className="stay-doc-scroll">
        {!data && !error && <LoadingOverlay loading text="Memuat dokumen tersimpan..." />}
        {error && <div className="erp-card" style={{ padding: 20, color: 'var(--danger)' }}>{error}</div>}
        {data && r && <article className="stay-doc-paper" data-keep-color>
          <header className="stay-doc-header">
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              {data.hotel.logo_base64 && <img src={data.hotel.logo_base64} alt="Logo hotel" />}
              <div><h2 style={{ fontSize: 19 }}>{hotelTitle(data.hotel)}</h2><p>{data.hotel.address}</p><p>{hotelContactLine(data.hotel)}</p></div>
            </div>
            <div style={{ textAlign: 'right' }}><h3 style={{ fontSize: 15 }}>{TITLES[mode]}</h3><p>Tanggal bisnis: {date(data.business_date)}</p><p>Dicetak: {new Date().toLocaleString('id-ID')}</p></div>
          </header>
          <div className="stay-doc-grid">
            {value('Reservasi', r.reservation_no)}{value('Nama tamu', r.guest_name)}{value('Status', r.status.replace(/_/g, ' '))}
            {value('Kamar / tipe', [r.room_number, r.room_type_name].filter(Boolean).join(' / ') || '—')}
            {value('Check-in', date(r.check_in_date))}{value('Check-out', date(r.check_out_date))}
            {value('Sumber booking', r.booking_source)}{value('Malam', r.total_nights)}{value('Tamu', `${r.num_adults} dewasa / ${r.num_children} anak`)}
            {master && r.group_booking_no && value('Group booking', r.group_booking_no)}
          </div>
          {mode === 'reg_card' ? <>
            <div className="stay-doc-grid">{value('Telepon', r.guest_phone || '—')}{value('Email', r.guest_email || '—')}{value('Voucher', r.voucher_no || '—')}
              {r.show_rate_on_reg_card !== false && value('Tarif malam', rp(r.nightly_rate))}{r.show_rate_on_reg_card !== false && value('Estimasi total reservasi', rp(r.grand_total))}
              {value('Folio', folios.map(f => f.folio_no).join(', ') || '—')}
            </div>
            {r.special_requests && <p><b>Catatan reservasi:</b> {r.special_requests}</p>}
            <div className="stay-doc-sign"><span>Tanda tangan tamu</span><span>Petugas Front Office</span></div>
          </> : mode === 'commission_form' ? <>
            <div className="stay-doc-grid">{value('Sumber bisnis', r.booking_source)}{value('Skema komisi', r.commission_plan || '—')}{value('Nilai komisi tersimpan', r.commission_value ?? '—')}</div>
            {empty('Pembukuan komisi aktual belum tersedia. Nilai di atas adalah konfigurasi reservasi, bukan utang komisi yang sudah diposting.')}
          </> : !folios.length ? empty('Folio belum tersedia untuk reservasi ini.') : <>
            {summary()}
            {(mode === 'master_summary' || mode === 'folio_summary') ? <table><thead><tr><th>Folio</th><th>Tamu / kamar</th><th className="money">Tagihan</th><th className="money">Pembayaran</th><th className="money">Saldo</th></tr></thead>
              <tbody>{folios.map(f => <tr key={f.id}><td>{f.folio_no}<small>{f.status}</small></td><td>{f.guest_name}<small>{f.room_number || '—'}</small></td><td className="money">{rp(f.total_charges)}</td><td className="money">{rp(f.total_payments)}</td><td className="money">{rp(f.balance)}</td></tr>)}</tbody></table>
              : mode === 'foreign_currency' ? curr.length ? <table><thead><tr><th>Mata uang</th><th className="money">Kurs ke IDR</th><th className="money">Saldo ekuivalen</th></tr></thead><tbody>{curr.map(c => <tr key={c.code}><td>{c.code} — {c.name}</td><td className="money">{rp(c.rate)}</td><td className="money">{(balance / c.rate).toLocaleString('id-ID', { maximumFractionDigits: 2, minimumFractionDigits: 2 })} {c.code}</td></tr>)}</tbody></table> : empty('Belum ada kurs asing aktif di konfigurasi hotel.') : transactionTable()}
            <p className="stay-doc-note">Saldo dan transaksi yang telah diposting ke folio. Estimasi biaya malam mendatang tidak dimasukkan sebagai transaksi aktual.</p>
          </>}
        </article>}
      </div>
    </div>
  </div>, document.body);
}

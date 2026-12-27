'use client';

import { useState } from 'react';
import { ErpField, FeedbackBanner, SimpleModal, btnPrimaryCls, btnSecondaryCls, inputCls, selectCls } from '../components/SpaPrimitives';
import { formatIdr, InHouseHotelFolio, SpaCashShift } from '../components/spaTypes';
import { methodLabel, money } from './posTypes';

export interface Payment {
  folio: string | null;
  lines: { method: string; amount: number; gateway_ref?: string }[];
  partial: boolean;
  tips: Record<string, number>;
  total: number;
  tendered: number;
}

export function PayDialog({ due, hasGoods, hasTreatment, people, folios, folio: initialFolio, folioLocked, methods, deposit, shift, busy, error, onOpenShift, onPay, onClose }: {
  due: number;
  hasGoods: boolean;
  hasTreatment: boolean;
  /** Satu baris tip per treatment. */
  people: { id: string; label: string }[];
  folios: InHouseHotelFolio[];
  folio: string;
  /** Tamu order sudah tetap, jadi kamarnya tidak bisa diganti di sini. */
  folioLocked: boolean;
  methods: string[];
  deposit: number;
  shift: SpaCashShift | null;
  busy: boolean;
  error: string;
  onOpenShift: (openingCash: number) => Promise<void>;
  onPay: (payment: Payment) => void;
  onClose: () => void;
}) {
  const canFolio = hasTreatment && (!folioLocked || !!initialFolio);
  const others = methods.filter(m => m !== 'CASH');
  const choices = [...methods, ...(methods.includes('CASH') && others.length ? ['SPLIT'] : []), ...(canFolio ? ['ROOM_FOLIO'] : [])];
  const [method, setMethod] = useState(initialFolio && canFolio ? 'ROOM_FOLIO' : choices[0] || '');
  const [second, setSecond] = useState(others[0] || '');
  const [tips, setTips] = useState<Record<string, string>>({});
  const [partial, setPartial] = useState(false);
  const [amount, setAmount] = useState(deposit > 0 ? String(deposit) : '');
  const [received, setReceived] = useState('');
  const [cashPart, setCashPart] = useState('');
  const [reference, setReference] = useState('');
  const [folio, setFolio] = useState(initialFolio);
  const [opening, setOpening] = useState('');

  const tipTotal = people.reduce((n, p) => n + (Number(tips[p.id]) || 0), 0);
  const total = money(due + tipTotal);
  const canPartial = hasTreatment && !hasGoods && !tipTotal && method !== 'ROOM_FOLIO';
  const isPartial = partial && canPartial;
  const pay = isPartial ? money(Number(amount) || 0) : total;
  const cash = method === 'CASH' ? pay : method === 'SPLIT' ? money(Number(cashPart) || 0) : 0;
  const other = method === 'ROOM_FOLIO' ? 0 : money(pay - cash);
  const tender = method === 'CASH' ? Number(received) || cash : cash;
  const quick = [...new Set([cash, ...[50000, 100000, 500000].map(n => Math.ceil(cash / n) * n)])].filter(n => n >= cash);
  const needsShift = method !== 'ROOM_FOLIO' && !shift;
  const problem = pay <= 0 ? 'Jumlah pembayaran belum diisi.'
    : isPartial && pay >= total ? 'Uang muka harus lebih kecil dari total.'
    : method === 'SPLIT' && (cash <= 0 || other <= 0) ? 'Isi bagian tunai yang lebih kecil dari total.'
    : method === 'CASH' && tender < cash ? 'Uang yang diterima kurang.'
    : method === 'ROOM_FOLIO' && !folio ? 'Pilih kamar tamu.' : '';

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || problem || needsShift) return;
    const lines: Payment['lines'] = [];
    if (cash) lines.push({ method: 'CASH', amount: cash });
    if (other) lines.push({ method: method === 'SPLIT' ? second : method, amount: other, gateway_ref: reference.trim() });
    onPay({
      folio: method === 'ROOM_FOLIO' ? folio : null, lines, partial: isPartial, total, tendered: cash ? tender : 0,
      tips: Object.fromEntries(people.map(p => [p.id, Number(tips[p.id]) || 0])),
    });
  }

  return <SimpleModal open width={620} title="Pembayaran" onClose={() => { if (!busy) onClose(); }}>
    <form className="pos-dialog" onSubmit={submit}>
      <FeedbackBanner error={error}/>
      <div className="pos-due"><span>{isPartial ? 'Uang muka diterima' : 'Total dibayar'}</span><b>{formatIdr(pay)}</b>
        {isPartial && <small>Total {formatIdr(total)}, sisa {formatIdr(Math.max(0, total - pay))}</small>}</div>
      <div className="pos-tabs">{choices.map(m => <button type="button" key={m} aria-pressed={method === m} disabled={busy} onClick={() => setMethod(m)}>{m === 'SPLIT' ? 'Gabungan' : methodLabel(m)}</button>)}</div>

      {needsShift ? <div className="pos-shift">
        <strong>Shift kasir Anda belum dibuka</strong>
        <ErpField label="Uang awal di laci (Rp)"><input type="number" min="0" className={inputCls} placeholder="0" value={opening} onChange={e => setOpening(e.target.value)}/></ErpField>
        <button type="button" className={btnPrimaryCls} disabled={busy} onClick={() => onOpenShift(Number(opening) || 0)}>Buka shift</button>
      </div> : <>
        {method === 'CASH' && <ErpField label="Uang diterima (Rp)">
          <input type="number" min="0" className={inputCls} placeholder={String(cash)} value={received} onChange={e => setReceived(e.target.value)}/>
          <div className="pos-quick">{quick.map(n => <button type="button" className="slot-chip" key={n} onClick={() => setReceived(String(n))}>{n === cash ? 'Uang pas' : formatIdr(n)}</button>)}</div>
        </ErpField>}
        {method === 'CASH' && tender > cash && <div className="pos-total"><strong>Kembalian</strong><b>{formatIdr(tender - cash)}</b></div>}
        {method === 'SPLIT' && <div className="erp-form-row">
          <ErpField label="Bagian tunai (Rp)"><input type="number" min="1" required className={inputCls} value={cashPart} onChange={e => setCashPart(e.target.value)}/></ErpField>
          <ErpField label="Sisanya lewat"><select className={selectCls} value={second} onChange={e => setSecond(e.target.value)}>{others.map(m => <option key={m} value={m}>{methodLabel(m)}</option>)}</select></ErpField>
        </div>}
        {method !== 'ROOM_FOLIO' && other > 0 && <ErpField label={'Nomor referensi · ' + formatIdr(other)} hint="Pastikan dananya sudah masuk di aplikasi merchant atau bank sebelum mencatat.">
          <input required pattern=".*\S.*" className={inputCls} value={reference} onChange={e => setReference(e.target.value)}/></ErpField>}
      </>}
      {method === 'ROOM_FOLIO' && <ErpField label="Kamar" hint="Tagihannya masuk ke folio dan dibayar tamu saat check-out.">
        <select required className={selectCls} disabled={folioLocked} value={folio} onChange={e => setFolio(e.target.value)}>
          <option value="">Pilih kamar</option>
          {folios.map(f => <option key={f.folio_id} value={f.folio_id}>{f.room_number} · {f.guest_name}</option>)}
        </select></ErpField>}

      {people.length > 0 && !isPartial && <div className="pos-tips"><strong>Tip terapis (opsional)</strong>
        {people.map(p => <label key={p.id}><span>{p.label}</span><input type="number" min="0" className={inputCls} placeholder="0" value={tips[p.id] || ''} onChange={e => setTips({ ...tips, [p.id]: e.target.value })}/></label>)}</div>}
      {hasTreatment && method !== 'ROOM_FOLIO' && <div className="pos-tips">
        <label className="pos-check"><input type="checkbox" checked={isPartial} disabled={!canPartial} onChange={e => setPartial(e.target.checked)}/> Terima uang muka saja</label>
        {!canPartial && <small>Uang muka tidak tersedia bila order memuat produk atau tip, karena keduanya harus lunas.</small>}
        {isPartial && <ErpField label="Jumlah uang muka (Rp)"><input type="number" min="1" required className={inputCls} value={amount} onChange={e => setAmount(e.target.value)}/></ErpField>}
      </div>}

      <div className="pos-sheet-foot">
        <span>{!needsShift && problem}</span>
        <button type="button" className={btnSecondaryCls} disabled={busy} onClick={onClose}>Kembali</button>
        <button className={btnPrimaryCls} disabled={busy || !!problem || needsShift}>{busy ? 'Memproses…' : method === 'ROOM_FOLIO' ? 'Tagih ke kamar' : 'Terima ' + formatIdr(pay)}</button>
      </div>
    </form>
  </SimpleModal>;
}

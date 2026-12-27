'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarClock, Clock3, Flower2, Minus, Package, Pencil, Plus, Printer, Receipt as ReceiptIcon, Search, ShoppingBag, Trash2, UserRound, X } from 'lucide-react';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { api, apiErrorMessage } from '@/lib/api';
import { useHotelIdentity } from '@/lib/hotelIdentity';
import { journalNotice } from '@/lib/journalNotice';
import { EmptyState, ErpField, FeedbackBanner, SimpleModal, TherapistAvatar, btnPrimaryCls, btnSecondaryCls, selectCls, inputCls } from '../components/SpaPrimitives';
import { formatIdr, InHouseHotelFolio, SpaCashShift, SpaCategory, SpaCustomer, SpaOutlet, SpaService, SpaTherapist } from '../components/spaTypes';
import { localTime } from '../components/outletTime';
import { soon } from '../components/SlotPicker';
import { balance, CartTreatment, Catalog, Guest, methodLabel, money, OpenBooking, Product, Receipt } from './posTypes';
import { GuestDialog } from './GuestDialog';
import { Payment, PayDialog } from './PayDialog';
import { printReceipt } from './receipt';
import { TreatmentSheet } from './TreatmentSheet';

type Tab = 'treatment' | 'product' | 'bill';
const NOT_AT_COUNTER = ['ROOM_FOLIO', 'PACKAGE', 'WALLET', 'VOUCHER'];
const endOf = (t: CartTreatment) => new Date(Date.parse(t.choice.start) + (t.choice.duration + t.service.buffer_minutes) * 60000).toISOString();

export function Counter({ outlet, version }: { outlet: SpaOutlet; version: number }) {
  const { canCreate } = usePerm('/spa-wellness/cashier');
  const hotel = useHotelIdentity();
  const [data, setData] = useState<Catalog | null>(null);
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<Tab>('treatment');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<CartTreatment[]>([]);
  const [goods, setGoods] = useState<Record<string, number>>({});
  const [seller, setSeller] = useState('');
  const [guest, setGuest] = useState<Guest | null>(null);
  const [booking, setBooking] = useState<OpenBooking | null>(null);
  const [quote, setQuote] = useState<{ body: string; result: Receipt | null; problem: string } | null>(null);
  const [sheet, setSheet] = useState<{ item: CartTreatment; editing: boolean } | null>(null);
  const [dialog, setDialog] = useState<'guest' | 'pay' | null>(null);
  const [done, setDone] = useState<{ receipt: Receipt; tendered: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [payError, setPayError] = useState('');
  const request = useRef({ key: '', body: '' });
  const target = useRef<string | null>(null);

  const clearCart = useCallback(() => {
    setItems([]); setGoods({}); setSeller(''); setGuest(null); setBooking(null); setQuote(null);
    request.current = { key: '', body: '' };
  }, []);

  useEffect(() => {
    let active = true;
    const q = '?outlet_id=' + outlet.id;
    if (target.current === null) target.current = new URLSearchParams(window.location.search).get('booking') || '';
    const wanted = target.current;
    Promise.all([
      api.get<Product[]>('/spa-wellness/retail-products' + q),
      api.get<SpaService[]>('/spa-wellness/services'),
      api.get<SpaCategory[]>('/spa-wellness/categories'),
      api.get<SpaTherapist[]>('/spa-wellness/therapists' + q),
      api.get<SpaCustomer[]>('/spa-wellness/customers' + q),
      api.get<OpenBooking[]>('/spa-wellness/bookings' + q + '&outstanding=true&limit=300'),
      api.get<SpaCashShift[]>('/spa-wellness/cash-shifts' + q + '&status=OPEN'),
      api.get<InHouseHotelFolio[]>('/spa-wellness/front-desk/in-house'),
      api.get<{ enabled_payment_methods: string[] }>('/spa-wellness/outlets/' + outlet.id + '/settings'),
      wanted ? api.get<OpenBooking[]>('/spa-wellness/bookings' + q + '&outstanding=true&booking_id=' + encodeURIComponent(wanted)) : [],
    ]).then(([products, services, categories, therapists, customers, bookings, shifts, folios, setting, focused]) => {
      if (!active) return;
      setData({
        products, services, categories, therapists, customers, shifts, folios,
        bookings: bookings.filter(b => balance(b) > 0),
        methods: setting.enabled_payment_methods.filter(m => !NOT_AT_COUNTER.includes(m)),
      });
      if (wanted) {
        target.current = '';
        window.history.replaceState(null, '', window.location.pathname);
        if (focused[0] && balance(focused[0]) > 0) { setTab('bill'); setBooking(focused[0]); }
        else setError('Booking tidak memiliki sisa tagihan di outlet ini.');
      }
    }).catch(e => { if (active) setError(apiErrorMessage(e, 'Katalog kasir tidak dapat dimuat.')); });
    return () => { active = false; };
  }, [outlet.id, reload, version]);

  const chosen = (data?.products || []).filter(p => goods[p.id] > 0);
  const retail = money(chosen.reduce((n, p) => n + p.price * goods[p.id], 0));
  const retailItems = chosen.map(p => ({ inventory_item_id: p.id, qty: goods[p.id] }));
  const orderOf = (list: CartTreatment[]) => ({
    outlet_id: outlet.id,
    customer_id: guest?.kind === 'customer' ? guest.id : null,
    hotel_folio_id: guest?.kind === 'hotel' ? guest.id : null,
    new_customer: guest?.kind === 'new' ? { full_name: guest.name, phone: guest.detail } : null,
    treatments: list.map(t => ({
      service_id: t.service.id, therapist_id: t.choice.therapist, companion_therapist_id: t.choice.companion || null,
      room_id: t.choice.room, bed_number: t.choice.bed, duration_minutes: t.choice.duration,
      scheduled_start: t.choice.start, promo_code: t.promo || null, notes: t.notes.trim() || null,
    })),
    retail_items: retailItems,
    retail_seller_therapist_id: retailItems.length && seller ? seller : null,
  });
  // Harga, promo, pajak, dan bentrok jadwal dihitung server setiap isi order berubah.
  const quoteBody = items.length ? JSON.stringify(orderOf(items)) : '';
  useEffect(() => {
    if (!quoteBody) return;
    let active = true;
    const timer = setTimeout(() => {
      api.post<Receipt>('/spa-wellness/pos/orders/preview', JSON.parse(quoteBody))
        .then(result => { if (active) setQuote({ body: quoteBody, result, problem: '' }); })
        .catch(e => { if (active) setQuote({ body: quoteBody, result: null, problem: apiErrorMessage(e, 'Total belum dapat dihitung.') }); });
    }, 200);
    return () => { active = false; clearTimeout(timer); };
  }, [quoteBody]);

  const priced = !!quote && quote.body === quoteBody;
  const problem = items.length && priced ? quote.problem : '';
  const preview = items.length ? quote?.result || null : null;
  const waiting = items.length > 0 && !priced;
  const due = booking ? money(balance(booking) + retail) : items.length ? preview?.total || 0 : retail;
  const empty = !booking && !items.length && !chosen.length;
  const myShift = data?.shifts.find(s => s.is_mine) || null;
  const clock = (iso: string) => localTime(iso, outlet.timezone).slice(11).replace(':', '.');
  const dayOf = (iso: string) => new Date(localTime(iso, outlet.timezone).slice(0, 10) + 'T12:00Z').toLocaleDateString('id-ID', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
  const sum = (key: 'price' | 'discount' | 'service_charge' | 'tax') => (preview?.treatments || []).reduce((n, t) => n + t[key], 0);
  const matches = (...parts: (string | null | undefined)[]) => parts.join(' ').toLowerCase().includes(search.trim().toLowerCase());
  const bookingName = (b: OpenBooking) => b.customer_name || data?.customers.find(c => c.id === b.customer_id)?.full_name || b.booking_number;
  const serviceName = (b: OpenBooking) => b.service_name || data?.services.find(s => s.id === b.service_id)?.name || '';

  function change(p: Product, diff: number) {
    setGoods(old => ({ ...old, [p.id]: Math.min(p.stock, Math.max(0, (old[p.id] || 0) + diff)) }));
  }
  function addTreatment(service: SpaService) {
    const last = [...items].sort((a, b) => Date.parse(endOf(a)) - Date.parse(endOf(b))).pop();
    setSheet({ editing: false, item: {
      key: crypto.randomUUID(), service, promo: '', notes: '', names: { therapist: '', companion: '', room: '', avatar: null },
      choice: { duration: service.duration_minutes, start: last ? endOf(last) : soon(), therapist: last?.choice.therapist || '', companion: '', room: '', bed: 1 },
    } });
  }
  async function keepTreatment(item: CartTreatment) {
    const list = items.some(t => t.key === item.key) ? items.map(t => t.key === item.key ? item : t) : [...items, item];
    await api.post('/spa-wellness/pos/orders/preview', orderOf(list));
    setItems(list);
    setSheet(null);
  }
  function pickBill(b: OpenBooking) {
    if (items.length) { setError('Selesaikan atau kosongkan order treatment baru dulu sebelum membuka tagihan booking.'); return; }
    setGuest(null);
    setSeller(b.therapist_id || '');
    setBooking(b);
  }

  async function openShift(openingCash: number) {
    setBusy(true); setPayError('');
    try {
      await api.post('/spa-wellness/cash-shifts/open', { outlet_id: outlet.id, opening_cash: openingCash });
      const shifts = await api.get<SpaCashShift[]>('/spa-wellness/cash-shifts?outlet_id=' + outlet.id + '&status=OPEN');
      setData(d => d && { ...d, shifts });
    } catch (e) { setPayError(apiErrorMessage(e, 'Shift tidak dapat dibuka.')); }
    finally { setBusy(false); }
  }

  /** Isi yang sama memakai nomor yang sama, supaya kirim ulang karena jaringan putus tidak menagih dua kali. */
  const keyFor = (body: object) => {
    const text = JSON.stringify(body);
    if (text !== request.current.body) request.current = { body: text, key: crypto.randomUUID() };
    return request.current.key;
  };
  function finish(receipt: Receipt, tendered: number) {
    clearCart();
    setDialog(null);
    setDone({ receipt, tendered });
    setReload(v => v + 1);
  }

  async function submitOrder(payment: Payment | null) {
    setBusy(true); setPayError(''); setError('');
    try {
      const base = orderOf(items);
      const order = {
        ...base,
        treatments: base.treatments.map((t, i) => ({ ...t, tip_amount: payment?.tips[items[i].key] || 0 })),
        settlement: !payment ? 'LATER' : payment.folio ? 'FOLIO' : 'PAY',
        lines: payment?.lines || [], allow_partial: !!payment?.partial, expected_total: payment ? payment.total : due,
      };
      finish(await api.post<Receipt>('/spa-wellness/pos/orders', { ...order, idempotency_key: keyFor(order) }), payment?.tendered || 0);
    } catch (e) {
      const message = apiErrorMessage(e, 'Order gagal disimpan.');
      if (payment) setPayError(message); else setError(message);
    } finally { setBusy(false); }
  }

  async function settleBooking(b: OpenBooking, payment: Payment) {
    setBusy(true); setPayError('');
    try {
      const extras = { retail_items: retailItems, retail_seller_therapist_id: retailItems.length && seller ? seller : null, tip_amount: payment.tips[b.id] || 0 };
      let id: string;
      if (payment.folio) {
        id = (await api.post<{ payment_id: string }>('/spa-wellness/bookings/' + b.id + '/post-to-room', { ...extras, hotel_folio_id: payment.folio, expected_total: payment.total })).payment_id;
      } else {
        const order = {
          ...extras, outlet_id: outlet.id, booking_id: b.id, payment_purpose: 'SETTLEMENT', lines: payment.lines,
          expected_retail_total: retail, allow_partial: payment.partial, cash_shift_id: myShift?.id,
        };
        id = (await api.post<{ payment_id: string }>('/spa-wellness/payments', { ...order, idempotency_key: keyFor(order) })).payment_id;
      }
      try { finish(await api.get<Receipt>('/spa-wellness/pos/receipts/' + id), payment.tendered); }
      catch {
        // Uangnya sudah tercatat; jangan biarkan kasir menagih ulang hanya karena struknya gagal dimuat.
        clearCart(); setDialog(null); setReload(v => v + 1);
        setError('Pembayaran sudah tersimpan, tetapi struknya tidak dapat dimuat. Cetak ulang dari Riwayat.');
      }
    } catch (e) { setPayError(apiErrorMessage(e, 'Pembayaran gagal diproses.')); }
    finally { setBusy(false); }
  }

  const tabs: [Tab, string, number][] = [['treatment', 'Treatment', data?.services.length || 0], ['product', 'Produk', data?.products.length || 0], ['bill', 'Tagihan booking', data?.bookings.length || 0]];
  const services = (data?.services || []).filter(s => (!category || s.category_id === category) && matches(s.name, s.code));
  const products = (data?.products || []).filter(p => matches(p.name, p.sku));
  const bills = (data?.bookings || []).filter(b => matches(b.booking_number, bookingName(b), serviceName(b), b.hotel_room_number));
  const receipt = done?.receipt;

  return <>
    <LoadingOverlay loading={!data && !error}/>
    <FeedbackBanner error={error} onClear={() => setError('')}/>
    <div className="spa-pos">
      <section className="erp-card pos-left">
        <div className="pos-bar">
          <div className="pos-tabs">{tabs.map(([id, label, count]) => <button key={id} aria-pressed={tab === id} onClick={() => { setTab(id); setSearch(''); }}>{label} <small>{count}</small></button>)}</div>
          <label className="pos-search"><Search size={15}/><input aria-label="Cari di katalog" className={inputCls} placeholder={tab === 'bill' ? 'Nama, kamar, nomor booking' : tab === 'product' ? 'Cari produk atau SKU' : 'Cari treatment'} value={search} onChange={e => setSearch(e.target.value)}/></label>
        </div>
        {tab === 'treatment' && (data?.categories.length || 0) > 1 && <div className="pos-cats">
          <button className="slot-chip" aria-pressed={!category} onClick={() => setCategory('')}>Semua</button>
          {data?.categories.map(c => <button key={c.id} className="slot-chip" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.name}</button>)}
        </div>}
        <div className="pos-catalog">
          {tab === 'treatment' && services.map(s => <button key={s.id} className="pos-item" disabled={!canCreate || !!booking} onClick={() => addTreatment(s)}>
            <span className="pos-icon"><Flower2 size={20}/></span>
            <strong>{s.name}</strong>
            <small><Clock3 size={12}/> {s.duration_minutes} menit{s.is_pair_service ? ' · 2 terapis' : ''}{s.is_couple_service ? ' · couple' : ''}</small>
            <b>{formatIdr(s.base_price)}</b>
          </button>)}
          {tab === 'product' && products.map(p => <button key={p.id} className="pos-item" disabled={(goods[p.id] || 0) + 1 > p.stock} onClick={() => change(p, 1)}>
            <span className="pos-icon goods"><Package size={20}/>{goods[p.id] > 0 && <i>{goods[p.id]}</i>}</span>
            <strong>{p.name}</strong><small>{p.stock > 0 ? `Stok ${p.stock} ${p.unit}` : 'Stok habis'}</small><b>{formatIdr(p.price)}</b>
          </button>)}
          {tab === 'bill' && bills.map(b => <button key={b.id} className="pos-item" aria-pressed={booking?.id === b.id} onClick={() => pickBill(b)}>
            <strong>{bookingName(b)}</strong>
            <small>{serviceName(b)}</small>
            <small><CalendarClock size={12}/> {b.scheduled_start && dayOf(b.scheduled_start) + ' ' + clock(b.scheduled_start)}{b.hotel_room_number && ' · Kamar ' + b.hotel_room_number}</small>
            <b>{formatIdr(balance(b))}</b>
          </button>)}
          <div className="pos-empty">{data && <EmptyState message={search || category ? 'Tidak ada yang cocok.' : tab === 'bill' ? 'Tidak ada booking yang belum lunas.' : tab === 'product' ? 'Belum ada produk jual di outlet ini. Tambahkan di menu Inventory Spa.' : 'Belum ada treatment. Tambahkan di menu Layanan & Resep.'}/>}</div>
        </div>
        {tab === 'treatment' && booking && <p className="pos-note">Tagihan {bookingName(booking)} sedang dibuka. Lepaskan dulu untuk membuat order treatment baru.</p>}
      </section>

      <section className="erp-card pos-order">
        <header><strong><ShoppingBag size={16}/> Order</strong>{!empty && <button className="slot-chip" disabled={busy} onClick={clearCart}><Trash2 size={13}/> Kosongkan</button>}</header>
        {!booking && <button className="pos-guest" onClick={() => setDialog('guest')}>
          <UserRound size={18}/><span><strong>{guest ? guest.name : 'Pilih tamu'}</strong><small>{guest ? guest.detail : 'Pelanggan, tamu hotel, atau pelanggan baru'}</small></span>
          {guest && <i role="button" aria-label="Hapus tamu" onClick={e => { e.stopPropagation(); setGuest(null); }}><X size={15}/></i>}
        </button>}
        <div className="pos-lines">
          {empty && <EmptyState message="Pilih treatment atau produk di sebelah kiri."/>}
          {booking && <div className="pos-line"><div><strong>{serviceName(booking)}</strong>
            <small>{bookingName(booking)}{booking.hotel_room_number && ' · Kamar ' + booking.hotel_room_number} · {booking.booking_number}</small>
            <small>{booking.scheduled_start && dayOf(booking.scheduled_start) + ' ' + clock(booking.scheduled_start)}{booking.therapist_name && ' · ' + booking.therapist_name}</small>
            {balance(booking) < booking.snapshot_total_payable && <small>Sudah dibayar {formatIdr(booking.snapshot_total_payable - balance(booking))}</small>}</div>
            <div className="pos-side"><b>{formatIdr(balance(booking))}</b><button className="erp-btn-icon" title="Lepas tagihan" onClick={() => setBooking(null)}><X size={14}/></button></div></div>}
          {[...items].sort((a, b) => Date.parse(a.choice.start) - Date.parse(b.choice.start)).map(t => {
            const row = preview?.treatments.find(x => Date.parse(x.scheduled_start) === Date.parse(t.choice.start));
            return <div className="pos-line" key={t.key}>
              <TherapistAvatar name={t.names.therapist} avatarUrl={t.names.avatar} size={38}/>
              <div><strong>{t.service.name}</strong>
                <small>{dayOf(t.choice.start)} · {clock(t.choice.start)}–{clock(new Date(Date.parse(t.choice.start) + t.choice.duration * 60000).toISOString())} · {t.choice.duration} menit</small>
                <small>{t.names.therapist}{t.names.companion && ' & ' + t.names.companion} · {t.names.room}</small>
                {t.promo && <small>Promo {t.promo}{row?.discount ? ' −' + formatIdr(row.discount) : ''}</small>}</div>
              <div className="pos-side"><b>{row ? formatIdr(row.price) : '…'}</b><span>
                <button className="erp-btn-icon" title="Ubah treatment" onClick={() => setSheet({ item: t, editing: true })}><Pencil size={14}/></button>
                <button className="erp-btn-icon" title="Hapus treatment" onClick={() => setItems(list => list.filter(x => x.key !== t.key))}><Trash2 size={14}/></button></span></div>
            </div>;
          })}
          {chosen.map(p => <div className="pos-line" key={p.id}>
            <div><strong>{p.name}</strong><small>{formatIdr(p.price)} / {p.unit}</small></div>
            <div className="pos-side"><b>{formatIdr(p.price * goods[p.id])}</b><span>
              <button className="erp-btn-icon" aria-label={'Kurangi ' + p.name} onClick={() => change(p, -1)}><Minus size={14}/></button>
              <strong>{goods[p.id]}</strong>
              <button className="erp-btn-icon" aria-label={'Tambah ' + p.name} disabled={goods[p.id] + 1 > p.stock} onClick={() => change(p, 1)}><Plus size={14}/></button></span></div>
          </div>)}
        </div>
        {!empty && <footer>
          {chosen.length > 0 && <ErpField label="Penjual produk (untuk komisi)"><select className={selectCls} value={seller} onChange={e => setSeller(e.target.value)}>
            <option value="">Tanpa penjual</option>{data?.therapists.filter(t => t.status === 'ACTIVE').map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select></ErpField>}
          {items.length > 0 && <div className="pos-sums">
            <span>Treatment<i>{formatIdr(sum('price'))}</i></span>
            {sum('discount') > 0 && <span>Diskon promo<i>−{formatIdr(sum('discount'))}</i></span>}
            {sum('service_charge') > 0 && <span>Service<i>{formatIdr(sum('service_charge'))}</i></span>}
            {sum('tax') > 0 && <span>Pajak<i>{formatIdr(sum('tax'))}</i></span>}
            {retail > 0 && <span>Produk<i>{formatIdr(retail)}</i></span>}
          </div>}
          {problem && <p className="slot-warn">{problem}</p>}
          <div className="pos-total"><strong>Total</strong><b>{waiting && !preview ? 'Menghitung…' : formatIdr(due)}</b></div>
          {items.length > 0 && !guest && <p className="pos-note">Pilih tamu dulu untuk menyimpan order treatment.</p>}
          <button className={btnPrimaryCls + ' pos-pay'} disabled={busy || waiting || !!problem || due <= 0 || (items.length > 0 && !guest)} onClick={() => { setPayError(''); setDialog('pay'); }}>Bayar {formatIdr(due)}</button>
          {items.length > 0 && <button className={btnSecondaryCls} disabled={busy || waiting || !!problem || !guest || chosen.length > 0}
            title={chosen.length ? 'Produk harus dibayar sekarang' : undefined} onClick={() => submitOrder(null)}>{due <= 0 && preview ? 'Simpan, gratis dengan promo' : 'Simpan booking, bayar nanti'}</button>}
        </footer>}
      </section>
    </div>

    {sheet && <TreatmentSheet outlet={outlet} item={sheet.item} editing={sheet.editing} onClose={() => setSheet(null)} onSave={keepTreatment}
      held={items.filter(t => t.key !== sheet.item.key).map(t => ({ from: t.choice.start, to: endOf(t) }))}/>}
    {dialog === 'guest' && data && <GuestDialog customers={data.customers} folios={data.folios} onClose={() => setDialog(null)} onPick={g => { setGuest(g); setDialog(null); }}/>}
    {dialog === 'pay' && data && <PayDialog due={due} hasGoods={chosen.length > 0} hasTreatment={!!booking || items.length > 0} methods={data.methods}
      people={booking ? (booking.therapist_id ? [{ id: booking.id, label: booking.therapist_name || 'Terapis' }] : []) : items.map(t => ({ id: t.key, label: t.names.therapist + ' · ' + t.service.name }))}
      folios={data.folios} folio={booking ? booking.hotel_folio_id || '' : guest?.kind === 'hotel' ? guest.id : ''} folioLocked={!booking}
      deposit={booking ? 0 : items.reduce((n, t) => n + (t.service.deposit_required ? t.service.deposit_amount : 0), 0)}
      shift={myShift} busy={busy} error={payError} onOpenShift={openShift} onClose={() => setDialog(null)}
      onPay={payment => booking ? settleBooking(booking, payment) : submitOrder(payment)}/>}
    {receipt && done && <SimpleModal open title={receipt.paid > 0 ? receipt.remaining > 0 ? 'Uang muka diterima' : 'Pembayaran selesai' : 'Booking tersimpan'} onClose={() => setDone(null)}>
      <div className="pos-dialog">
        <div className="pos-due"><span>{receipt.paid > 0 ? receipt.methods.map(m => methodLabel(m.method)).join(' + ') : 'Belum dibayar'}</span><b>{formatIdr(receipt.paid || receipt.total)}</b>
          <small>{receipt.payments.map(p => p.invoice_number || p.payment_number).join(', ')}{receipt.remaining > 0 && receipt.paid > 0 && ' · sisa ' + formatIdr(receipt.remaining)}</small></div>
        {done.tendered > (receipt.methods.find(m => m.method === 'CASH')?.amount || 0) && <div className="pos-total"><strong>Kembalian</strong><b>{formatIdr(done.tendered - (receipt.methods.find(m => m.method === 'CASH')?.amount || 0))}</b></div>}
        {receipt.treatments.map(t => <div className="pos-line" key={t.id}><div><strong>{t.service_name}</strong><small>{dayOf(t.scheduled_start)} {clock(t.scheduled_start)} · {[t.therapist_name, t.room_name].filter(Boolean).join(' · ')}</small></div><small>{t.booking_number}</small></div>)}
        {receipt.journal_pending && <p className="slot-warn">{journalNotice(receipt)}</p>}
        <div className="pos-sheet-foot">
          {receipt.paid > 0 && <button className={btnSecondaryCls} onClick={() => printReceipt(receipt, outlet, hotel, done.tendered)}><Printer size={14}/> Cetak struk</button>}
          <button className={btnPrimaryCls} onClick={() => setDone(null)}><ReceiptIcon size={14}/> Order baru</button>
        </div>
      </div>
    </SimpleModal>}
  </>;
}

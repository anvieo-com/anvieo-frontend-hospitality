'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Building2, CreditCard, Plus, Receipt, Save } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { journalNotice } from '@/lib/journalNotice';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SectionCard,
  SimpleModal,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { InHouseHotelFolio, SpaBooking, SpaCashShift, extractErrorMessage, formatDateTime, formatIdr, shortId } from '../components/spaTypes';

interface PaymentRow { id: string; payment_number: string; payment_purpose: string; status: string; net_service_amount: number; retail_amount: number; tax_amount: number; service_charge_amount: number; tip_amount: number; total_paid: number; }
interface InvoiceRow { id: string; invoice_number: string; invoice_date?: string | null; invoice_type: string; grand_total: number; wa_receipt_sent: boolean; }

export default function SpaCashierPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [bookings, setBookings] = useState<SpaBooking[]>([]);
  const [shifts, setShifts] = useState<SpaCashShift[]>([]);
  const [inHouseFolios, setInHouseFolios] = useState<InHouseHotelFolio[]>([]);
  const [loading, setLoading] = useState(false);
  const [openPay, setOpenPay] = useState(false);
  const [payMode, setPayMode] = useState<'direct' | 'folio'>('direct');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState({ booking_id: '', cash_shift_id: '', hotel_folio_id: '', payment_purpose: 'SETTLEMENT', cash_amount: '0', qris_amount: '0', tip_amount: '0', allow_partial: true });

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [p, inv, bk, sh, fd] = await Promise.all([
        api.get<PaymentRow[]>(`/spa-wellness/payments?outlet_id=${selectedOutletId}`),
        api.get<InvoiceRow[]>(`/spa-wellness/invoices?outlet_id=${selectedOutletId}`),
        api.get<SpaBooking[]>(`/spa-wellness/bookings?outlet_id=${selectedOutletId}`),
        api.get<SpaCashShift[]>(`/spa-wellness/cash-shifts?outlet_id=${selectedOutletId}&status=OPEN`),
        api.get<InHouseHotelFolio[]>(`/spa-wellness/front-desk/in-house`).catch(() => []),
      ]);
      setPayments(p || []);
      setInvoices(inv || []);
      setBookings(bk || []);
      setShifts(sh || []);
      setInHouseFolios(fd || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (payMode === 'folio') {
      try {
        const res = await api.post<{ folio_no: string; room_number: string; invoice_number?: string; charge_total: number }>(
          `/spa-wellness/bookings/${form.booking_id}/post-to-room`,
          { hotel_folio_id: form.hotel_folio_id || null, tip_amount: Number(form.tip_amount || 0), notes: 'Tagihan kasir Spa & Wellnes' }
        );
        setOpenPay(false);
        setSuccess(`Tagihan ${formatIdr(res.charge_total)} diposting ke Folio Kamar ${res.room_number} (${res.folio_no}) — Invoice ${res.invoice_number || '-'}.`);
        await loadData();
      } catch (err) { setError(extractErrorMessage(err)); }
      return;
    }

    const lines = [];
    if (Number(form.cash_amount) > 0) lines.push({ method: 'CASH', amount: Number(form.cash_amount) });
    if (Number(form.qris_amount) > 0) lines.push({ method: 'QRIS', amount: Number(form.qris_amount), gateway_ref: `QRIS-${Date.now()}`, webhook_verified: true });
    if (lines.length === 0) { setError('Masukkan nominal CASH atau QRIS minimal > 0.'); return; }
    try {
      const res = await api.post<{ payment_number: string; invoice_number?: string; journal_pending: string | null }>('/spa-wellness/payments', {
        outlet_id: selectedOutletId,
        booking_id: form.booking_id || null,
        cash_shift_id: form.cash_shift_id || null,
        payment_purpose: form.payment_purpose,
        tip_amount: Number(form.tip_amount || 0),
        lines,
        allow_partial: form.allow_partial,
      });
      setOpenPay(false);
      setSuccess(`Pembayaran ${res.payment_number} berhasil (Invoice: ${res.invoice_number || '-'}).${journalNotice(res)}`);
      await loadData();
    } catch (err) { setError(extractErrorMessage(err)); }
  };

  return (
    <SpaShell
      title="Kasir Split Payment, Invoice & Folio Hotel"
      subtitle="Waterfall K11 · Tunai / QRIS Outlet · Charge to Room Folio Front Desk"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={<button type="button" onClick={() => setOpenPay(true)} className={btnPrimaryCls}><Plus size={14} /> Terima / Tagih Folio</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <div className="erp-two-col-grid">
        <SectionCard title={`Riwayat Pembayaran (${payments.length})`} icon={<CreditCard size={14} />} flushTable>
          {payments.length === 0 ? <EmptyState message="Belum ada transaksi pembayaran." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>No. Bayar</th><th>Rincian</th><th style={{ textAlign: 'right' }}>Total</th><th style={{ textAlign: 'center' }}>Status</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{p.payment_number}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{p.payment_purpose}</div>
                    </td>
                    <td style={{ fontSize: 11.5 }}>
                      Net {formatIdr(p.net_service_amount)} · Tax {formatIdr(p.tax_amount + p.service_charge_amount)} · Tip {formatIdr(p.tip_amount)}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatIdr(p.total_paid)}</td>
                    <td style={{ textAlign: 'center' }}><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        <SectionCard title={`Invoice & Struk WA (${invoices.length})`} icon={<Receipt size={14} />} flushTable>
          {invoices.length === 0 ? <EmptyState message="Belum ada invoice diterbitkan." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Invoice & Tanggal</th><th style={{ textAlign: 'right' }}>Grand Total</th><th style={{ textAlign: 'center' }}>Struk WA</th></tr></thead>
              <tbody>
                {invoices.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{i.invoice_number}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{i.invoice_type} · {i.invoice_date || '-'}</div>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatIdr(i.grand_total)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${i.wa_receipt_sent ? 'chip-success' : 'chip-info'}`}>
                        {i.wa_receipt_sent ? 'Terkirim' : 'Siap WA'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>

      <SimpleModal open={openPay} title="Proses Pembayaran atau Tagih ke Folio Kamar" onClose={() => setOpenPay(false)} variant="drawer">
        <form onSubmit={handlePay} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Metode Penyelesaian">
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => setPayMode('direct')} className={payMode === 'direct' ? btnPrimaryCls : btnSecondaryCls} style={{ flex: 1 }}>
                <CreditCard size={14} /> Tunai / QRIS Kasir
              </button>
              <button type="button" onClick={() => setPayMode('folio')} className={payMode === 'folio' ? btnPrimaryCls : btnSecondaryCls} style={{ flex: 1 }} disabled={inHouseFolios.length === 0}>
                <Building2 size={14} /> Folio Kamar Hotel ({inHouseFolios.length})
              </button>
            </div>
          </ErpField>

          <ErpField label="Booking Belum Lunas *">
            <select
              required
              value={form.booking_id}
              onChange={(e) => {
                const bk = bookings.find((b) => b.id === e.target.value);
                setForm({ ...form, booking_id: e.target.value, hotel_folio_id: bk?.hotel_folio_id || form.hotel_folio_id });
              }}
              className={selectCls}
            >
              <option value="">-- Pilih Booking --</option>
              {bookings.filter((b) => b.payment_status !== 'PAID').map((b) => (
                <option key={b.id} value={b.id}>
                  {b.booking_number} {b.hotel_room_number ? `(Kamar ${b.hotel_room_number})` : ''} — {formatIdr(b.snapshot_total_payable)} ({b.payment_status})
                </option>
              ))}
            </select>
          </ErpField>

          {payMode === 'folio' ? (
            <>
              <ErpField label="Pilih Folio Kamar Hotel In-House *">
                <select required value={form.hotel_folio_id} onChange={(e) => setForm({ ...form, hotel_folio_id: e.target.value })} className={selectCls}>
                  <option value="">-- Pilih Kamar Hotel --</option>
                  {inHouseFolios.map((f, idx) => (
                    <option key={`spa-cashier-folio-${f.folio_id || f.room_number}-${idx}`} value={f.folio_id}>Kamar {f.room_number} — {f.guest_name} ({f.folio_no})</option>
                  ))}
                </select>
              </ErpField>
              <ErpField label="Tip Terapis 100% (Rp)"><input type="number" min="0" value={form.tip_amount} onChange={(e) => setForm({ ...form, tip_amount: e.target.value })} className={inputCls} /></ErpField>
            </>
          ) : (
            <>
              <ErpField label="Shift Kasir Aktif" hint="Wajib dipilih jika menerima uang tunai.">
                <select value={form.cash_shift_id} onChange={(e) => setForm({ ...form, cash_shift_id: e.target.value })} className={selectCls}>
                  <option value="">-- Pilih Shift Kasir --</option>
                  {shifts.map((s) => <option key={s.id} value={s.id}>Shift {shortId(s.id)} ({formatDateTime(s.opened_at)})</option>)}
                </select>
              </ErpField>
              <div className="erp-form-row">
                <ErpField label="Tunai (Rp)"><input type="number" min="0" value={form.cash_amount} onChange={(e) => setForm({ ...form, cash_amount: e.target.value })} className={inputCls} /></ErpField>
                <ErpField label="QRIS Outlet (Rp)"><input type="number" min="0" value={form.qris_amount} onChange={(e) => setForm({ ...form, qris_amount: e.target.value })} className={inputCls} /></ErpField>
                <ErpField label="Tip Terapis 100% (Rp)"><input type="number" min="0" value={form.tip_amount} onChange={(e) => setForm({ ...form, tip_amount: e.target.value })} className={inputCls} /></ErpField>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                <input type="checkbox" checked={form.allow_partial} onChange={(e) => setForm({ ...form, allow_partial: e.target.checked })} />
                <span>Izinkan pembayaran DP / Parsial (Alokasi waterfall K11)</span>
              </label>
            </>
          )}

          <div className="erp-drawer-footer" style={{ margin: '12px -24px -24px', padding: '16px 24px' }}>
            <button type="button" onClick={() => setOpenPay(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> {payMode === 'folio' ? 'Post ke Folio Kamar' : 'Proses Pembayaran'}</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, Save, Star } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { usePerm } from '@/components/PermissionGate';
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
  btnSmPrimaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { SpaBooking, extractErrorMessage, formatDateTime, shortId } from '../components/spaTypes';

type BookingRow = SpaBooking & { customer_name?: string | null; service_name?: string | null };
interface ReviewRow { id: string; booking_id: string; rating: number; comment?: string | null; follow_up_ticket_status?: string | null; follow_up_due_at?: string | null; }

export default function SpaReviewsPage() {
  const { canCreate, canUpdate } = usePerm('/spa-wellness/reviews');
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [closeTarget, setCloseTarget] = useState<ReviewRow | null>(null);
  const [form, setForm] = useState({ booking_id: '', rating: 5, comment: '' });
  const [cForm, setCForm] = useState({ root_cause: '', corrective_action: '' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [r, b] = await Promise.all([
        api.get<ReviewRow[]>(`/spa-wellness/reviews?outlet_id=${selectedOutletId}`),
        api.get<BookingRow[]>(`/spa-wellness/bookings?outlet_id=${selectedOutletId}&limit=300`),
      ]);
      setReviews(r || []);
      setBookings(b || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <SpaShell
      title="Ulasan pelanggan"
      subtitle="Nilai 3 ke bawah menjadi keluhan, batas tindak lanjut 24 jam"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={canCreate && <button type="button" onClick={() => setOpenAdd(true)} className={btnPrimaryCls}><Plus size={14} /> Tambah ulasan</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard title={`Ulasan dan keluhan (${reviews.length})`} icon={<Star size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {reviews.length} ulasan</span>}>
        {reviews.length === 0 ? <EmptyState message="Belum ada review customer." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 140 }}>Rating & Booking</th>
                <th>Komentar & Tenggat Follow-up</th>
                <th style={{ width: 120, textAlign: 'center' }}>Status Tiket</th>
                <th style={{ width: 140, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: r.rating <= 3 ? 'var(--danger)' : 'var(--warning)' }}>★ {r.rating}/5</div>
                    <div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--brand)' }}>{bookings.find((b) => b.id === r.booking_id)?.booking_number || 'BK-' + shortId(r.booking_id)}</div>
                  </td>
                  <td>
                    <div>{r.comment || '-'}</div>
                    {r.follow_up_due_at && <div style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 600 }}>Deadline: {formatDateTime(r.follow_up_due_at)}</div>}
                  </td>
                  <td style={{ textAlign: 'center' }}>{r.follow_up_ticket_status && r.follow_up_ticket_status !== 'NONE' ? <StatusBadge status={r.follow_up_ticket_status} /> : '-'}</td>
                  <td style={{ textAlign: 'right' }}>
                    {r.follow_up_ticket_status === 'OPEN' && (canCreate || canUpdate) && (
                      <button type="button" onClick={() => setCloseTarget(r)} className={btnSmPrimaryCls}><CheckCircle2 size={12} /> Tutup Tiket</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openAdd} title="Catat ulasan pelanggan" onClose={() => setOpenAdd(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try { await api.post('/spa-wellness/reviews', form); setOpenAdd(false); setSuccess('Review dicatat.'); await loadData(); } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Booking *">
            <select required value={form.booking_id} onChange={(e) => setForm({ ...form, booking_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Booking --</option>
              {bookings.filter((b) => ['COMPLETED', 'ABORTED'].includes(b.service_status)).map((b) => <option key={b.id} value={b.id}>{b.customer_name} · {b.service_name} · {b.booking_number}</option>)}
            </select>
          </ErpField>
          <ErpField label="Rating">
            <select value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })} className={selectCls}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Bintang</option>)}
            </select>
          </ErpField>
          <ErpField label="Komentar"><input placeholder="Masukan customer" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setOpenAdd(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Review</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={Boolean(closeTarget)} title="Tutup Tiket Keluhan" onClose={() => setCloseTarget(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (!closeTarget) return;
          try { await api.post(`/spa-wellness/reviews/${closeTarget.id}/close-ticket`, cForm); setCloseTarget(null); setSuccess('Tiket keluhan ditutup.'); await loadData(); } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Akar Masalah (Root Cause) *"><input required value={cForm.root_cause} onChange={(e) => setCForm({ ...cForm, root_cause: e.target.value })} className={inputCls} /></ErpField>
          <ErpField label="Tindakan Korektif & Preventif *"><input required value={cForm.corrective_action} onChange={(e) => setCForm({ ...cForm, corrective_action: e.target.value })} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setCloseTarget(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Tutup Tiket</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

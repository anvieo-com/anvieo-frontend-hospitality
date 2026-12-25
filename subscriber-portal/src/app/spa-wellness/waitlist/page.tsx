'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ListChecks, Plus, Save } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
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
import { SpaCustomer, SpaService, SpaTherapist, extractErrorMessage, formatDateTime, shortId } from '../components/spaTypes';

interface WaitlistRow {
  id: string;
  customer_id: string;
  service_id: string;
  preferred_therapist_id?: string | null;
  wanted_start?: string | null;
  wanted_end?: string | null;
  status: string;
  claim_before?: string | null;
}

export default function SpaWaitlistPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [rows, setRows] = useState<WaitlistRow[]>([]);
  const [customers, setCustomers] = useState<SpaCustomer[]>([]);
  const [services, setServices] = useState<SpaService[]>([]);
  const [therapists, setTherapists] = useState<SpaTherapist[]>([]);
  const [loading, setLoading] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    customer_id: '',
    service_id: '',
    desired_date: new Date().toISOString().slice(0, 10),
    desired_time_start: '13:00',
    desired_time_end: '15:00',
    preferred_therapist_id: '',
  });

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [w, c, s, t] = await Promise.all([
        api.get<WaitlistRow[]>(`/spa-wellness/waitlist?outlet_id=${selectedOutletId}`),
        api.get<SpaCustomer[]>(`/spa-wellness/customers?outlet_id=${selectedOutletId}`),
        api.get<SpaService[]>(`/spa-wellness/services`),
        api.get<SpaTherapist[]>(`/spa-wellness/therapists?outlet_id=${selectedOutletId}`),
      ]);
      setRows(w || []);
      setCustomers(c || []);
      setServices(s || []);
      setTherapists(t || []);
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [selectedOutletId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/spa-wellness/waitlist', {
        outlet_id: selectedOutletId,
        customer_id: form.customer_id,
        service_id: form.service_id,
        desired_date: form.desired_date,
        desired_time_start: `${form.desired_time_start}:00`,
        desired_time_end: `${form.desired_time_end}:00`,
        preferred_therapist_id: form.preferred_therapist_id || null,
      });
      setOpenAdd(false);
      setSuccess('Customer berhasil dimasukkan ke antrean Waitlist FIFO.');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleClaim = async (w: WaitlistRow) => {
    setError(null);
    try {
      const startIso = w.wanted_start || new Date(Date.now() + 3 * 3600 * 1000).toISOString();
      await api.post(`/spa-wellness/waitlist/${w.id}/claim`, {
        scheduled_start: startIso,
        therapist_id: w.preferred_therapist_id || null,
      });
      setSuccess('Slot waitlist berhasil diklaim menjadi booking.');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <SpaShell
      title="Antrean Waitlist FIFO"
      subtitle="Maks 3 antrean aktif per layanan/hari · Jendela klaim 30 menit saat slot terbuka"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={
        <button type="button" onClick={() => setOpenAdd(true)} className={btnPrimaryCls}>
          <Plus size={14} /> Tambah Waitlist Baru
        </button>
      }
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard
        title={`Daftar Antrean Waitlist (${rows.length})`}
        icon={<ListChecks size={14} />}
        flushTable
        footer={<span style={{ fontSize: 11 }}>Total: {rows.length} antrean</span>}
      >
        {rows.length === 0 ? (
          <EmptyState message="Tidak ada antrean waitlist pada outlet ini." />
        ) : (
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ minWidth: 200 }}>Customer & Layanan</th>
                <th style={{ minWidth: 180 }}>Jendela Waktu</th>
                <th style={{ width: 150, textAlign: 'center' }}>Status & Klaim</th>
                <th style={{ width: 150, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((w) => {
                const cust = customers.find((c) => c.id === w.customer_id);
                const svc = services.find((s) => s.id === w.service_id);
                return (
                  <tr key={w.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{cust?.full_name || shortId(w.customer_id)}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{svc?.name || shortId(w.service_id)}</div>
                    </td>
                    <td>{formatDateTime(w.wanted_start)} – {formatDateTime(w.wanted_end)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <StatusBadge status={w.status} />
                      {w.claim_before && (
                        <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 4 }}>
                          s/d {formatDateTime(w.claim_before)}
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {['WAITING', 'OFFERED'].includes(w.status) && (
                        <button type="button" onClick={() => handleClaim(w)} className={btnSmPrimaryCls}>
                          <ListChecks size={12} /> Klaim ke Booking
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openAdd} title="Tambah Antrean Waitlist" onClose={() => setOpenAdd(false)}>
        <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Customer *">
            <select required value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Customer --</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name} ({c.phone})</option>)}
            </select>
          </ErpField>
          <ErpField label="Layanan *">
            <select required value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Layanan --</option>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Tanggal">
              <input type="date" value={form.desired_date} onChange={(e) => setForm({ ...form, desired_date: e.target.value })} className={inputCls} />
            </ErpField>
            <ErpField label="Jam Mulai">
              <input type="time" value={form.desired_time_start} onChange={(e) => setForm({ ...form, desired_time_start: e.target.value })} className={inputCls} />
            </ErpField>
            <ErpField label="Jam Selesai">
              <input type="time" value={form.desired_time_end} onChange={(e) => setForm({ ...form, desired_time_end: e.target.value })} className={inputCls} />
            </ErpField>
          </div>
          <ErpField label="Terapis Pilihan">
            <select value={form.preferred_therapist_id} onChange={(e) => setForm({ ...form, preferred_therapist_id: e.target.value })} className={selectCls}>
              <option value="">Bebas</option>
              {therapists.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
          </ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setOpenAdd(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Waitlist Baru</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

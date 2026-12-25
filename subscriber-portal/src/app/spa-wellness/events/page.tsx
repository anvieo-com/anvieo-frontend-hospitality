'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Gift, Plus, Save } from 'lucide-react';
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
  btnSmSecondaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { SpaCustomer, extractErrorMessage, formatDateTime, formatIdr } from '../components/spaTypes';

interface EventRow { id: string; code: string; name: string; start_at: string; quota: number; registered_count: number; event_price: number; commission_scheme: string; status: string; }

export default function SpaEventsPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [customers, setCustomers] = useState<SpaCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [regTarget, setRegTarget] = useState<EventRow | null>(null);
  const [regCustId, setRegCustId] = useState('');
  const [form, setForm] = useState({ code: '', name: '', quota: 15, event_price: '150000', commission_scheme: 'normal' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [ev, cu] = await Promise.all([
        api.get<EventRow[]>(`/spa-wellness/events?outlet_id=${selectedOutletId}`),
        api.get<SpaCustomer[]>(`/spa-wellness/customers?outlet_id=${selectedOutletId}`),
      ]);
      setEvents(ev || []);
      setCustomers(cu || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <SpaShell
      title="Event & Layanan Grup"
      subtitle="Kuota peserta · Rencana bahan stok · Skema komisi normal atau fixed minimum (K12)"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={<button type="button" onClick={() => setOpenAdd(true)} className={btnPrimaryCls}><Plus size={14} /> Tambah Event Baru</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard title={`Daftar Event (${events.length})`} icon={<Gift size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {events.length} event</span>}>
        {events.length === 0 ? <EmptyState message="Belum ada event terdaftar." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th>Event & Waktu</th>
                <th style={{ width: 110, textAlign: 'center' }}>Kuota</th>
                <th style={{ width: 150, textAlign: 'right' }}>Harga & Komisi</th>
                <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                <th style={{ width: 150, textAlign: 'right' }}>Peserta</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}><span style={{ fontFamily: 'monospace', color: 'var(--brand)' }}>{ev.code}</span> — {ev.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{formatDateTime(ev.start_at)}</div>
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 600 }}>{ev.registered_count}/{ev.quota}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: 'var(--brand)' }}>{formatIdr(ev.event_price)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{ev.commission_scheme}</div>
                  </td>
                  <td style={{ textAlign: 'center' }}><StatusBadge status={ev.status} /></td>
                  <td style={{ textAlign: 'right' }}>
                    <button type="button" onClick={() => setRegTarget(ev)} className={btnSmSecondaryCls}><Gift size={12} /> Daftar Peserta</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openAdd} title="Tambah Event Baru" onClose={() => setOpenAdd(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            const now = Date.now();
            await api.post('/spa-wellness/events', {
              outlet_id: selectedOutletId,
              code: form.code,
              name: form.name,
              quota: form.quota,
              event_price: Number(form.event_price),
              commission_scheme: form.commission_scheme,
              start_at: new Date(now + 24 * 3600 * 1000).toISOString(),
              end_at: new Date(now + 28 * 3600 * 1000).toISOString(),
            });
            setOpenAdd(false); setSuccess('Event dibuat.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-form-row">
            <ErpField label="Kode Event *"><input required placeholder="EVT-01" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Nama Event *"><input required placeholder="Wellness Workshop" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-form-row">
            <ErpField label="Kuota"><input type="number" value={form.quota} onChange={(e) => setForm({ ...form, quota: Number(e.target.value) })} className={inputCls} /></ErpField>
            <ErpField label="Harga (Rp)"><input type="number" value={form.event_price} onChange={(e) => setForm({ ...form, event_price: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <ErpField label="Skema Komisi (K12)">
            <select value={form.commission_scheme} onChange={(e) => setForm({ ...form, commission_scheme: e.target.value })} className={selectCls}>
              <option value="normal">Normal per Sesi</option><option value="fixed_min">Tarif Tetap Minimum</option>
            </select>
          </ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setOpenAdd(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Event Baru</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={Boolean(regTarget)} title={`Daftarkan Peserta: ${regTarget?.name || ''}`} onClose={() => setRegTarget(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (!regTarget) return;
          try {
            await api.post(`/spa-wellness/events/${regTarget.id}/register/${regCustId}`, {});
            setRegTarget(null); setSuccess('Peserta terdaftar.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Customer *">
            <select required value={regCustId} onChange={(e) => setRegCustId(e.target.value)} className={selectCls}>
              <option value="">-- Pilih Customer --</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name} ({c.phone})</option>)}
            </select>
          </ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setRegTarget(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Daftarkan Peserta</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

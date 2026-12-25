'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CalendarOff, Check, Plus, Save, X } from 'lucide-react';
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
  btnSmDangerCls,
  btnSmPrimaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { SpaTherapist, extractErrorMessage, shortId } from '../components/spaTypes';

interface LeaveRow { id: string; therapist_id: string; request_type: string; start_date: string; end_date: string; reason: string; status: string; affected_booking_ids: string[]; }

export default function SpaLeavesPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [therapists, setTherapists] = useState<SpaTherapist[]>([]);
  const [loading, setLoading] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({ therapist_id: '', request_type: 'CUTI', start_date: new Date().toISOString().slice(0, 10), end_date: new Date().toISOString().slice(0, 10), reason: '' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [lv, th] = await Promise.all([
        api.get<LeaveRow[]>(`/spa-wellness/leaves?outlet_id=${selectedOutletId}`),
        api.get<SpaTherapist[]>(`/spa-wellness/therapists?outlet_id=${selectedOutletId}`),
      ]);
      setLeaves(lv || []);
      setTherapists(th || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const reviewLeave = async (id: string, approve: boolean) => {
    setError(null);
    try {
      const res = await api.post<{ affected_booking_ids: string[] }>(`/spa-wellness/leaves/${id}/review`, {
        approve,
        rejection_reason: approve ? null : 'Kebutuhan operasional outlet',
      });
      setSuccess(approve ? `Cuti disetujui. Booking terdampak REPLAN: ${res.affected_booking_ids?.length || 0}` : 'Pengajuan ditolak.');
      await loadData();
    } catch (e) { setError(extractErrorMessage(e)); }
  };

  return (
    <SpaShell
      title="Cuti, Izin & Tukar Shift"
      subtitle="Approval cuti menandai roster OFF & booking bentrok otomatis berstatus NEEDS REPLAN"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={<button type="button" onClick={() => setOpenAdd(true)} className={btnPrimaryCls}><Plus size={14} /> Ajukan Cuti / Tukar</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard title={`Daftar Pengajuan (${leaves.length})`} icon={<CalendarOff size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {leaves.length} pengajuan</span>}>
        {leaves.length === 0 ? <EmptyState message="Belum ada pengajuan cuti atau tukar shift." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ minWidth: 180 }}>Terapis & Jenis</th>
                <th style={{ width: 170 }}>Periode</th>
                <th style={{ minWidth: 200 }}>Alasan & Dampak Replan</th>
                <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                <th style={{ width: 180, textAlign: 'right' }}>Keputusan Manager</th>
              </tr>
            </thead>
            <tbody>
              {leaves.map((l) => {
                const th = therapists.find((t) => t.id === l.therapist_id);
                return (
                  <tr key={l.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{th?.full_name || shortId(l.therapist_id)}</div>
                      <div style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600 }}>{l.request_type}</div>
                    </td>
                    <td>{l.start_date} s/d {l.end_date}</td>
                    <td>
                      <div>{l.reason}</div>
                      {l.affected_booking_ids?.length > 0 && (
                        <span className="chip chip-warning" style={{ marginTop: 4 }}>{l.affected_booking_ids.length} booking REPLAN</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}><StatusBadge status={l.status} /></td>
                    <td style={{ textAlign: 'right' }}>
                      {l.status === 'PENDING' && (
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button type="button" onClick={() => reviewLeave(l.id, true)} className={btnSmPrimaryCls}><Check size={12} /> Setujui</button>
                          <button type="button" onClick={() => reviewLeave(l.id, false)} className={btnSmDangerCls}><X size={12} /> Tolak</button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openAdd} title="Ajukan Cuti / Tukar Shift" onClose={() => setOpenAdd(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/leaves', { ...form, outlet_id: selectedOutletId });
            setOpenAdd(false); setSuccess('Pengajuan dibuat.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Terapis *">
            <select required value={form.therapist_id} onChange={(e) => setForm({ ...form, therapist_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Terapis --</option>
              {therapists.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
          </ErpField>
          <ErpField label="Jenis Pengajuan">
            <select value={form.request_type} onChange={(e) => setForm({ ...form, request_type: e.target.value })} className={selectCls}>
              <option value="CUTI">CUTI</option><option value="IZIN">IZIN</option><option value="SAKIT">SAKIT</option><option value="TUKAR_SHIFT">TUKAR_SHIFT</option>
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Mulai Tanggal"><input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Sampai Tanggal"><input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <ErpField label="Alasan *"><input required placeholder="Alasan pengajuan" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setOpenAdd(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Kirim Pengajuan</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

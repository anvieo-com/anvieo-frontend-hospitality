'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Calculator, CalendarClock, Plus, Save } from 'lucide-react';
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
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { SpaTherapist, extractErrorMessage, formatDateTime, shortId } from '../components/spaTypes';

interface ShiftTpl { id: string; code: string; name: string; start_time: string; end_time: string; break_minutes: number; }
interface Roster { id: string; therapist_id: string; shift_date: string; start_at: string; end_at: string; availability_status: string; }

export default function SpaShiftsPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [templates, setTemplates] = useState<ShiftTpl[]>([]);
  const [rosters, setRosters] = useState<Roster[]>([]);
  const [therapists, setTherapists] = useState<SpaTherapist[]>([]);
  const [capacity, setCapacity] = useState<number | null>(null);
  const [calc, setCalc] = useState({ shift_minutes: 480, break_minutes: 60, service_duration_minutes: 60, buffer_minutes: 15 });
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<'tpl' | 'roster' | null>(null);
  const [tplForm, setTplForm] = useState({ code: '', name: '', start_time: '09:00', end_time: '17:00', break_minutes: 60 });
  const [rForm, setRForm] = useState({ therapist_id: '', shift_date: new Date().toISOString().slice(0, 10), start_time: '09:00', end_time: '17:00', availability_status: 'AVAILABLE' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [tpl, ros, th, cap] = await Promise.all([
        api.get<ShiftTpl[]>(`/spa-wellness/shift-templates?outlet_id=${selectedOutletId}`),
        api.get<Roster[]>(`/spa-wellness/shift-rosters?outlet_id=${selectedOutletId}`),
        api.get<SpaTherapist[]>(`/spa-wellness/therapists?outlet_id=${selectedOutletId}`),
        api.get<{ max_bookings: number }>(`/spa-wellness/shift-capacity?shift_minutes=${calc.shift_minutes}&break_minutes=${calc.break_minutes}&service_duration_minutes=${calc.service_duration_minutes}&buffer_minutes=${calc.buffer_minutes}`),
      ]);
      setTemplates(tpl || []);
      setRosters(ros || []);
      setTherapists(th || []);
      setCapacity(cap?.max_bookings ?? null);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId, calc]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <SpaShell
      title="Shift & Kalkulator Kapasitas"
      subtitle="Template shift outlet · Penjadwalan roster · Simulasi N_maks"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setModal('tpl')} className={btnSecondaryCls}><Plus size={14} /> Tambah Template</button>
          <button type="button" onClick={() => setModal('roster')} className={btnPrimaryCls}><Plus size={14} /> Tambah Roster Baru</button>
        </div>
      }
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard
        title="Kalkulator Kapasitas Shift (N_maks)"
        subtitle="Simulasi kapasitas booking maksimal per shift tanpa overwork"
        icon={<Calculator size={14} />}
        action={<span className="chip chip-info">Maks: {capacity ?? '-'} Sesi / Shift</span>}
      >
        <div className="erp-form-row">
          <ErpField label="Durasi Shift (menit)"><input type="number" value={calc.shift_minutes} onChange={(e) => setCalc({ ...calc, shift_minutes: Number(e.target.value) })} className={inputCls} /></ErpField>
          <ErpField label="Istirahat (menit)"><input type="number" value={calc.break_minutes} onChange={(e) => setCalc({ ...calc, break_minutes: Number(e.target.value) })} className={inputCls} /></ErpField>
          <ErpField label="Durasi Treatment (menit)"><input type="number" value={calc.service_duration_minutes} onChange={(e) => setCalc({ ...calc, service_duration_minutes: Number(e.target.value) })} className={inputCls} /></ErpField>
          <ErpField label="Buffer Bersih-Bersih (menit)"><input type="number" value={calc.buffer_minutes} onChange={(e) => setCalc({ ...calc, buffer_minutes: Number(e.target.value) })} className={inputCls} /></ErpField>
        </div>
      </SectionCard>

      <div className="erp-two-col-grid" style={{ marginTop: 16 }}>
        <SectionCard title="Template Shift Outlet" icon={<CalendarClock size={14} />} flushTable>
          {templates.length === 0 ? <EmptyState message="Belum ada template shift." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Template</th><th style={{ width: 140 }}>Jam Kerja</th><th style={{ width: 90, textAlign: 'right' }}>Break</th></tr></thead>
              <tbody>
                {templates.map((t) => (
                  <tr key={t.id}>
                    <td><span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{t.code}</span> — {t.name}</td>
                    <td>{t.start_time} – {t.end_time}</td>
                    <td style={{ textAlign: 'right' }}>{t.break_minutes}m</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        <SectionCard title="Roster Shift Terapis" icon={<CalendarClock size={14} />} flushTable>
          {rosters.length === 0 ? <EmptyState message="Belum ada roster shift." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Terapis & Tanggal</th><th>Jam Shift</th><th style={{ width: 110, textAlign: 'center' }}>Status</th></tr></thead>
              <tbody>
                {rosters.map((r) => {
                  const th = therapists.find((x) => x.id === r.therapist_id);
                  return (
                    <tr key={r.id}>
                      <td><div style={{ fontWeight: 600 }}>{th?.full_name || shortId(r.therapist_id)}</div><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{r.shift_date}</div></td>
                      <td style={{ fontSize: 11.5 }}>{formatDateTime(r.start_at)} – {formatDateTime(r.end_at)}</td>
                      <td style={{ textAlign: 'center' }}><StatusBadge status={r.availability_status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>

      <SimpleModal open={modal === 'tpl'} title="Tambah Template Shift" onClose={() => setModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/shift-templates', { outlet_id: selectedOutletId, code: tplForm.code, name: tplForm.name, start_time: `${tplForm.start_time}:00`, end_time: `${tplForm.end_time}:00`, break_minutes: tplForm.break_minutes });
            setModal(null); setSuccess('Template shift disimpan.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-form-row">
            <ErpField label="Kode *"><input required placeholder="PAGI" value={tplForm.code} onChange={(e) => setTplForm({ ...tplForm, code: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Nama Shift *"><input required placeholder="Shift Pagi" value={tplForm.name} onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-form-row">
            <ErpField label="Jam Mulai"><input type="time" value={tplForm.start_time} onChange={(e) => setTplForm({ ...tplForm, start_time: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Jam Selesai"><input type="time" value={tplForm.end_time} onChange={(e) => setTplForm({ ...tplForm, end_time: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Template</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'roster'} title="Tambah Roster Shift" onClose={() => setModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/shift-rosters', { outlet_id: selectedOutletId, therapist_id: rForm.therapist_id, shift_date: rForm.shift_date, start_at: new Date(`${rForm.shift_date}T${rForm.start_time}:00`).toISOString(), end_at: new Date(`${rForm.shift_date}T${rForm.end_time}:00`).toISOString(), availability_status: rForm.availability_status });
            setModal(null); setSuccess('Roster shift disimpan.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Terapis *">
            <select required value={rForm.therapist_id} onChange={(e) => setRForm({ ...rForm, therapist_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Terapis --</option>
              {therapists.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Tanggal Shift"><input type="date" value={rForm.shift_date} onChange={(e) => setRForm({ ...rForm, shift_date: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Jam Mulai"><input type="time" value={rForm.start_time} onChange={(e) => setRForm({ ...rForm, start_time: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Jam Selesai"><input type="time" value={rForm.end_time} onChange={(e) => setRForm({ ...rForm, end_time: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Roster Baru</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

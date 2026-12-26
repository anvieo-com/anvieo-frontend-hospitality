'use client';

import { useState } from 'react';
import { DownloadCloud, Loader2 } from 'lucide-react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import SubmissionPage from '@/components/payroll/SubmissionPage';
import { type Notify, Pill, rupiah, tanggal } from '@/components/payroll/shared';

const JENIS_HARI: Record<string, string> = { WORKDAY: 'Hari kerja', OFFDAY: 'Hari libur mingguan', HOLIDAY: 'Hari libur nasional' };

const kosong = { employee_id: '', work_date: '', start_time: '', end_time: '', day_type: '', notes: '' };

function monthRange() {
  const now = new Date();
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { start: iso(new Date(now.getFullYear(), now.getMonth(), 1)), end: iso(new Date(now.getFullYear(), now.getMonth() + 1, 0)) };
}

function ImportHrm({ reload, notify }: { reload: () => void; notify: Notify }) {
  const [range, setRange] = useState(monthRange);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const res = await apiRequest('/payroll/overtime/import-hrm', {
        method: 'POST', body: JSON.stringify({ start_date: range.start, end_date: range.end }),
      });
      const summary = res.imported ? `${res.imported} lembur ditarik dari HRM, menunggu persetujuan.` : 'Tidak ada lembur HRM baru yang disetujui di rentang ini.';
      notify([summary, ...res.warnings].join(' '), res.warnings.length ? 'error' : 'success');
      reload();
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal menarik lembur dari HRM'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      <input type="date" className="erp-input" aria-label="Lembur HRM dari" value={range.start} onChange={e => setRange({ ...range, start: e.target.value })} style={{ width: 140 }} />
      <input type="date" className="erp-input" aria-label="Lembur HRM sampai" value={range.end} onChange={e => setRange({ ...range, end: e.target.value })} style={{ width: 140 }} />
      <button className="erp-btn" onClick={run} disabled={busy || !range.start || !range.end} title="Tarik lembur yang sudah disetujui di HRM">
        {busy ? <Loader2 size={14} className="erp-spin" /> : <DownloadCloud size={14} />} Tarik dari HRM
      </button>
    </div>
  );
}

export default function LemburPage() {
  return (
    <SubmissionPage
      title="Lembur" noun="lembur" menu="/payroll/variabel/lembur" endpoint="/payroll/overtime"
      subtitle="Lembur yang disetujui otomatis ikut payroll run berikutnya"
      emptyForm={kosong}
      toForm={row => ({
        employee_id: row.employee_id, work_date: row.work_date, start_time: row.start_time.slice(0, 5),
        end_time: row.end_time.slice(0, 5), day_type: row.day_type, notes: row.notes || '',
      })}
      toPayload={form => ({ ...form, day_type: form.day_type || null, notes: form.notes || null })}
      validate={form => (form.work_date && form.start_time && form.end_time ? null : 'Tanggal, jam mulai, dan jam selesai wajib diisi')}
      tools={({ reload, notify, canCreate }) => canCreate && <ImportHrm reload={reload} notify={notify} />}
      columns={[
        { label: 'Waktu', render: r => <>{tanggal(r.work_date)}<div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{r.start_time.slice(0, 5)}–{r.end_time.slice(0, 5)}</div></> },
        { label: 'Jenis hari', render: r => <>{JENIS_HARI[r.day_type] || r.day_type}{r.hrm_overtime_id && <> <Pill tone="grey">HRM</Pill></>}</> },
        { label: 'Lama', align: 'right', render: r => `${r.hours} jam` },
        { label: 'Uang lembur', align: 'right', render: r => <><strong>{rupiah(r.amount)}</strong><div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{rupiah(r.hourly_wage)}/jam</div></> },
      ]}
      fields={(form, set) => (
        <>
          <div className="erp-field">
            <label className="erp-label">Tanggal <span style={{ color: '#ef4444' }}>*</span></label>
            <input className="erp-input" type="date" value={form.work_date} onChange={e => set({ work_date: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">Jam mulai <span style={{ color: '#ef4444' }}>*</span></label>
              <input className="erp-input" type="time" value={form.start_time} onChange={e => set({ start_time: e.target.value })} />
            </div>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">Jam selesai <span style={{ color: '#ef4444' }}>*</span></label>
              <input className="erp-input" type="time" value={form.end_time} onChange={e => set({ end_time: e.target.value })} />
            </div>
          </div>
          <div className="erp-field">
            <label className="erp-label">Jenis hari</label>
            <select className="erp-select" value={form.day_type} onChange={e => set({ day_type: e.target.value })}>
              <option value="">Otomatis dari kalender libur</option>
              {Object.entries(JENIS_HARI).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <span className="erp-field-desc">Nominal dihitung dari 1/173 upah sebulan dan tabel Tarif Lembur saat disimpan.</span>
          </div>
          <div className="erp-field">
            <label className="erp-label">Keterangan</label>
            <textarea className="erp-input" rows={2} value={form.notes} onChange={e => set({ notes: e.target.value })} />
          </div>
        </>
      )}
    />
  );
}

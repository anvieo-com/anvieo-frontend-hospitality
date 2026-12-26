'use client';

import SubmissionPage from '@/components/payroll/SubmissionPage';
import { rupiah, tanggal } from '@/components/payroll/shared';

const total = (form: { old_salary: string; new_salary: string; months: string }) =>
  Math.max(Number(form.new_salary) - Number(form.old_salary), 0) * Number(form.months || 0);

export default function RapelPage() {
  return (
    <SubmissionPage
      title="Rapel Gaji" noun="rapel" menu="/payroll/variabel/rapel" endpoint="/payroll/rapel"
      subtitle="Kekurangan gaji bulan lalu; yang disetujui ikut payroll run berikutnya"
      emptyForm={{ employee_id: '', old_salary: '', new_salary: '', effective_date: '', months: '1', notes: '' }}
      toForm={row => ({
        employee_id: row.employee_id, old_salary: String(row.old_salary), new_salary: String(row.new_salary),
        effective_date: row.effective_date, months: String(row.months), notes: row.notes || '',
      })}
      toPayload={form => ({
        ...form, old_salary: Number(form.old_salary), new_salary: Number(form.new_salary), months: Number(form.months), notes: form.notes || null,
      })}
      validate={form => (!form.effective_date ? 'Tanggal berlaku wajib diisi' : total(form) > 0 ? null : 'Gaji baru harus lebih besar dari gaji lama, minimal satu bulan')}
      columns={[
        { label: 'Berlaku sejak', render: r => tanggal(r.effective_date) },
        { label: 'Gaji lama', align: 'right', render: r => rupiah(r.old_salary) },
        { label: 'Gaji baru', align: 'right', render: r => rupiah(r.new_salary) },
        { label: 'Bulan', align: 'right', render: r => r.months },
        { label: 'Total rapel', align: 'right', render: r => <strong>{rupiah(r.amount)}</strong> },
      ]}
      fields={(form, set) => (
        <>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">Gaji lama <span style={{ color: '#ef4444' }}>*</span></label>
              <input className="erp-input" type="number" min={0} value={form.old_salary} onChange={e => set({ old_salary: e.target.value })} />
            </div>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">Gaji baru <span style={{ color: '#ef4444' }}>*</span></label>
              <input className="erp-input" type="number" min={0} value={form.new_salary} onChange={e => set({ new_salary: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">Berlaku sejak <span style={{ color: '#ef4444' }}>*</span></label>
              <input className="erp-input" type="date" value={form.effective_date} onChange={e => set({ effective_date: e.target.value })} />
            </div>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">Jumlah bulan kurang bayar</label>
              <input className="erp-input" type="number" min={1} max={60} value={form.months} onChange={e => set({ months: e.target.value })} />
            </div>
          </div>
          <div style={{ fontSize: 13 }}>Total rapel: <strong>{rupiah(total(form))}</strong></div>
          <div className="erp-field">
            <label className="erp-label">Keterangan</label>
            <textarea className="erp-input" rows={2} value={form.notes} onChange={e => set({ notes: e.target.value })} />
          </div>
        </>
      )}
    />
  );
}

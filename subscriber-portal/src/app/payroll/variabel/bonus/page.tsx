'use client';

import SubmissionPage from '@/components/payroll/SubmissionPage';
import { rupiah, tanggal } from '@/components/payroll/shared';

const JENIS: Record<string, string> = { kinerja: 'Kinerja', project: 'Proyek', holiday: 'Hari raya', referral: 'Referral', lainnya: 'Lainnya' };

export default function BonusPage() {
  return (
    <SubmissionPage
      title="Bonus" noun="bonus" menu="/payroll/variabel/bonus" endpoint="/payroll/bonuses"
      subtitle="Bonus yang disetujui otomatis ikut payroll run berikutnya"
      emptyForm={{ employee_id: '', bonus_type: 'kinerja', amount: '', bonus_date: '', notes: '' }}
      toForm={row => ({ employee_id: row.employee_id, bonus_type: row.bonus_type, amount: String(row.amount), bonus_date: row.bonus_date, notes: row.notes || '' })}
      toPayload={form => ({ ...form, amount: Number(form.amount), notes: form.notes || null })}
      validate={form => (Number(form.amount) > 0 && form.bonus_date ? null : 'Nominal dan tanggal wajib diisi')}
      columns={[
        { label: 'Jenis', render: r => JENIS[r.bonus_type] || r.bonus_type },
        { label: 'Tanggal', render: r => tanggal(r.bonus_date) },
        { label: 'Keterangan', render: r => r.notes || '-' },
        { label: 'Nominal', align: 'right', render: r => <strong>{rupiah(r.amount)}</strong> },
      ]}
      fields={(form, set) => (
        <>
          <div className="erp-field">
            <label className="erp-label">Jenis bonus</label>
            <select className="erp-select" value={form.bonus_type} onChange={e => set({ bonus_type: e.target.value })}>
              {Object.entries(JENIS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">Nominal <span style={{ color: '#ef4444' }}>*</span></label>
              <input className="erp-input" type="number" min={0} value={form.amount} onChange={e => set({ amount: e.target.value })} />
            </div>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">Tanggal <span style={{ color: '#ef4444' }}>*</span></label>
              <input className="erp-input" type="date" value={form.bonus_date} onChange={e => set({ bonus_date: e.target.value })} />
            </div>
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

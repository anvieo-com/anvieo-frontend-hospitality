'use client';

import ConfigRows from '@/components/payroll/ConfigRows';
import { tanggal } from '@/components/payroll/shared';

const AGAMA: Record<string, string> = {
  ISLAM: 'Islam (Idulfitri)', KRISTEN: 'Kristen (Natal)', KATOLIK: 'Katolik (Natal)', HINDU: 'Hindu (Nyepi)', BUDDHA: 'Buddha (Waisak)', KONGHUCU: 'Konghucu (Imlek)',
};
const DASAR: Record<string, string> = { BASIC_SALARY: 'Gaji pokok', BASIC_PLUS_FIXED: 'Gaji pokok + tunjangan tetap' };

export default function KonfigurasiTHRPage() {
  return (
    <ConfigRows
      title="Konfigurasi Kebijakan THR" menu="/payroll/thr/konfigurasi" endpoint="/payroll/thr-config"
      subtitle="Satu aturan per tahun dan hari raya. Aturan tanpa agama berlaku bagi karyawan yang agamanya tidak punya aturan sendiri."
      empty="Belum ada aturan THR"
      emptyForm={{ year: String(new Date().getFullYear()), religion_code: '', base_type: 'BASIC_PLUS_FIXED', min_service_months: '12', proportional_for_less: true, payment_date: '', notes: '' }}
      toForm={r => ({
        year: String(r.year), religion_code: r.religion_code || '', base_type: r.base_type, min_service_months: String(r.min_service_months ?? 12),
        proportional_for_less: !!r.proportional_for_less, payment_date: r.payment_date, notes: r.notes || '',
      })}
      toPayload={f => ({ ...f, year: Number(f.year), religion_code: f.religion_code || null, min_service_months: Number(f.min_service_months), notes: f.notes || null })}
      validate={f => (Number(f.year) > 2000 && f.payment_date && Number(f.min_service_months) > 0 ? null : 'Tahun, masa kerja penuh, dan tanggal pembayaran wajib diisi')}
      columns={[
        { label: 'Tahun', render: r => r.year },
        { label: 'Berlaku untuk', render: r => (r.religion_code ? AGAMA[r.religion_code] || r.religion_code : 'Semua agama lain') },
        { label: 'Dasar THR', render: r => DASAR[r.base_type] || r.base_type },
        { label: 'THR penuh setelah', align: 'right', render: r => `${r.min_service_months} bulan` },
        { label: 'Kurang dari itu', render: r => (r.proportional_for_less ? 'Proporsional' : 'Tidak dapat THR') },
        { label: 'Tanggal bayar', render: r => tanggal(r.payment_date) },
      ]}
      fields={(f, set) => (
        <>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">Tahun</label>
              <input className="erp-input" type="number" value={f.year} onChange={e => set({ year: e.target.value })} />
            </div>
            <div className="erp-field" style={{ flex: 2 }}>
              <label className="erp-label">Berlaku untuk</label>
              <select className="erp-select" value={f.religion_code} onChange={e => set({ religion_code: e.target.value })}>
                <option value="">Semua agama lain</option>
                {Object.entries(AGAMA).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>
          <div className="erp-field">
            <label className="erp-label">Dasar THR</label>
            <select className="erp-select" value={f.base_type} onChange={e => set({ base_type: e.target.value })}>
              {Object.entries(DASAR).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">THR penuh setelah (bulan)</label>
              <input className="erp-input" type="number" min={1} value={f.min_service_months} onChange={e => set({ min_service_months: e.target.value })} />
            </div>
            <div className="erp-field" style={{ flex: 1 }}>
              <label className="erp-label">Tanggal bayar</label>
              <input className="erp-input" type="date" value={f.payment_date} onChange={e => set({ payment_date: e.target.value })} />
            </div>
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
            <input type="checkbox" checked={f.proportional_for_less} onChange={e => set({ proportional_for_less: e.target.checked })} /> Masa kerja kurang dari itu dihitung proporsional
          </label>
          <div className="erp-field">
            <label className="erp-label">Catatan</label>
            <textarea className="erp-input" rows={2} value={f.notes} onChange={e => set({ notes: e.target.value })} />
          </div>
        </>
      )}
    />
  );
}

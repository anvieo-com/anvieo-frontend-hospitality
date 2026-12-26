'use client';

import ConfigRows from '@/components/payroll/ConfigRows';
import { ALASAN, alasan } from '@/components/payroll/reasons';

export default function KonfigurasiPesangonPage() {
  return (
    <ConfigRows
      title="Konfigurasi Kebijakan Pesangon" menu="/payroll/pesangon/konfigurasi" endpoint="/payroll/severance-config"
      subtitle="Pengali per alasan berhenti. Jumlah bulan upah mengikuti tabel PP 35/2021."
      empty="Belum ada aturan pesangon"
      emptyForm={{ reason_code: '', pesangon_multiplier: '1', upmk_multiplier: '1', uph_multiplier: '1' }}
      toForm={r => ({
        reason_code: r.reason_code, pesangon_multiplier: String(r.pesangon_multiplier), upmk_multiplier: String(r.upmk_multiplier), uph_multiplier: String(r.uph_multiplier),
      })}
      toPayload={f => ({
        reason_code: f.reason_code.trim().toUpperCase().replace(/\s+/g, '_'),
        pesangon_multiplier: Number(f.pesangon_multiplier), upmk_multiplier: Number(f.upmk_multiplier), uph_multiplier: Number(f.uph_multiplier),
      })}
      validate={f => (!f.reason_code.trim() ? 'Alasan wajib diisi'
        : [f.pesangon_multiplier, f.upmk_multiplier, f.uph_multiplier].some(v => v === '' || Number(v) < 0) ? 'Pengali tidak boleh kosong atau negatif' : null)}
      columns={[
        { label: 'Alasan', render: r => <strong>{alasan(r.reason_code)}</strong> },
        { label: 'Uang pesangon', align: 'right', render: r => `${r.pesangon_multiplier} x` },
        { label: 'Penghargaan masa kerja', align: 'right', render: r => `${r.upmk_multiplier} x` },
        { label: 'Penggantian hak', align: 'right', render: r => `${r.uph_multiplier} x` },
      ]}
      fields={(f, set) => (
        <>
          <div className="erp-field">
            <label className="erp-label">Alasan berhenti</label>
            <input className="erp-input" list="alasan-berhenti" value={f.reason_code} onChange={e => set({ reason_code: e.target.value })} placeholder="Mis. PENSIUN" />
            <datalist id="alasan-berhenti">{Object.entries(ALASAN).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</datalist>
          </div>
          {([['pesangon_multiplier', 'Pengali uang pesangon'], ['upmk_multiplier', 'Pengali penghargaan masa kerja'], ['uph_multiplier', 'Pengali penggantian hak']] as const).map(([key, label]) => (
            <div className="erp-field" key={key}>
              <label className="erp-label">{label}</label>
              <input className="erp-input" type="number" min={0} step={0.25} value={f[key]} onChange={e => set({ [key]: e.target.value })} />
            </div>
          ))}
        </>
      )}
    />
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, type CorporateTax, type CorporateTaxInputs } from '@/lib/accountingApi';
import { apiErrorMessage } from '@/lib/api';
import { fmtCurrency } from '@/lib/styles';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { todayJakarta, useFinanceAction } from '../../useFinanceAction';

type Side = 'positive_corrections' | 'negative_corrections';
const sides: [Side, string, string][] = [
  ['positive_corrections', 'Koreksi fiskal positif', 'Beban yang tidak boleh dikurangkan, misalnya sumbangan atau sanksi pajak.'],
  ['negative_corrections', 'Koreksi fiskal negatif', 'Penghasilan yang sudah kena pajak final, misalnya bunga deposito.'],
];

export default function CorporateTaxPage() {
  const perms = usePerm('/finance/taxes/annual');
  const canChange = perms.canCreate || perms.canUpdate;
  const thisYear = Number(todayJakarta().slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const [sheet, setSheet] = useState<CorporateTax | null>(null);
  const [inputs, setInputs] = useState<CorporateTaxInputs | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const { busy, error, notice, run } = useFinanceAction();

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const result = await api.getCorporateTax(year);
      setSheet(result);
      setInputs(result.inputs);
    } catch (err) {
      setSheet(null);
      setInputs(null);
      setLoadError(apiErrorMessage(err, 'Kertas kerja pajak gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { void load(); }, [load]);

  const posted = sheet?.status === 'posted';
  const editable = canChange && !posted && !busy;
  const changed = Boolean(sheet && inputs && JSON.stringify(sheet.inputs) !== JSON.stringify(inputs));

  function setCorrection(side: Side, index: number, change: Partial<{ label: string; amount: string }>) {
    if (inputs) setInputs({ ...inputs, [side]: inputs[side].map((row, i) => (i === index ? { ...row, ...change } : row)) });
  }

  async function save() {
    if (!inputs) return;
    if (await run(async () => { await api.saveCorporateTax(year, inputs); return 'Kertas kerja tersimpan dan dihitung ulang.'; }, 'Kertas kerja gagal disimpan.')) await load();
  }

  async function decide(action: 'post' | 'cancel') {
    const done = await run(async () => {
      await api.decideCorporateTax(year, action);
      return action === 'post' ? 'Beban PPh badan terjurnal.' : 'Jurnal PPh badan dibalik. Kertas kerja bisa diubah lagi.';
    }, action === 'post' ? 'PPh badan gagal dijurnal.' : 'Jurnal PPh badan gagal dibatalkan.');
    if (done) await load();
  }

  const rows: [string, number, boolean?][] = sheet ? [
    ['Peredaran usaha', sheet.turnover],
    ['Laba sebelum pajak menurut pembukuan', sheet.commercial_income_before_tax],
    ['Koreksi fiskal positif', sheet.positive_total],
    ['Koreksi fiskal negatif', -sheet.negative_total],
    ['Laba (rugi) fiskal', sheet.fiscal_income, true],
    ['Kompensasi rugi tahun lalu', -sheet.loss_used],
    ['Penghasilan kena pajak', sheet.taxable_income, true],
    ...(sheet.article_31e_applies ? [
      [`Bagian dengan tarif ${sheet.rate / 2}% (Pasal 31E)`, sheet.discounted_base],
      [`Bagian dengan tarif ${sheet.rate}%`, sheet.regular_base],
    ] as [string, number][] : []),
    ['PPh badan terutang', sheet.tax, true],
    ['Kredit pajak yang dipotong pihak lain', -sheet.credit_withheld],
    ['Kredit angsuran PPh 25', -sheet.credit_installments],
    [sheet.tax_due < 0 ? 'PPh lebih bayar' : 'PPh 29 yang harus dilunasi', Math.abs(sheet.tax_due), true],
    ['Angsuran PPh 25 per bulan tahun depan', sheet.installment_next_year],
  ] : [];

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat kertas kerja pajak…" />
      <header className="erp-topbar">
        <div>
          <h1 className="erp-topbar-title">PPh Badan Tahunan</h1>
          <p className="erp-topbar-sub">Kertas kerja untuk mengisi SPT Tahunan. Pelaporannya tetap lewat Coretax DJP.</p>
        </div>
        {canChange && sheet && inputs?.regime === 'general' && <div className="flex flex-wrap gap-2">
          {posted
            ? <button type="button" className="erp-btn" disabled={busy} onClick={() => { if (window.confirm('Balik jurnal PPh badan tahun ini?')) void decide('cancel'); }}>Batalkan jurnal</button>
            : <button type="button" className="erp-btn erp-btn-primary" disabled={busy || changed} title={changed ? 'Simpan perubahan lebih dulu' : undefined} onClick={() => void decide('post')}>Jurnal PPh badan</button>}
        </div>}
      </header>
      <div className="erp-scroll flex flex-col gap-4">
        <div className="erp-form-row"><label className="erp-field"><span className="erp-label">Tahun pajak</span>
          <select className="erp-select" value={year} onChange={e => setYear(Number(e.target.value))}>{Array.from({ length: 6 }, (_, i) => thisYear - i).map(value => <option key={value}>{value}</option>)}</select></label></div>
        {(loadError || error) && <p role="alert">{loadError || error}</p>}
        {notice && <p role="status">{notice}</p>}

        {sheet && inputs && <div className="grid items-start gap-4 lg:grid-cols-2">
          <section className="erp-card grid gap-4 p-4!" aria-labelledby="tax-inputs">
            <h2 id="tax-inputs" className="font-semibold">Dasar perhitungan</h2>
            <label className="erp-field"><span className="erp-label">Cara pengenaan pajak</span>
              <select className="erp-select" disabled={!editable} value={inputs.regime} onChange={e => setInputs({ ...inputs, regime: e.target.value as CorporateTaxInputs['regime'] })}>
                <option value="general">Tarif umum PPh badan</option><option value="final">PPh final UMKM atas omzet</option></select></label>
            {inputs.regime === 'final' ? <p className="erp-hint">Pajaknya sudah final setiap bulan. Hitung dan setor lewat menu PPh & Pajak Daerah.</p> : <>
              <label className="erp-label flex items-center gap-2"><input type="checkbox" disabled={!editable} checked={inputs.use_article_31e} onChange={e => setInputs({ ...inputs, use_article_31e: e.target.checked })} /> Pakai pengurangan tarif Pasal 31E bila omzet tidak lebih dari Rp 50 miliar</label>
              {sides.map(([side, title, hint]) => <fieldset key={side} className="grid gap-2">
                <legend className="erp-label">{title}</legend>
                <p className="erp-hint">{hint}</p>
                {inputs[side].map((row, index) => <div key={index} className="flex flex-wrap items-end gap-2">
                  <input className="erp-input" style={{ flex: '2 1 160px' }} aria-label="Keterangan koreksi" placeholder="Keterangan" maxLength={150} disabled={!editable} value={row.label} onChange={e => setCorrection(side, index, { label: e.target.value })} />
                  <input type="number" min="0" step="any" className="erp-input" style={{ flex: '1 1 120px' }} aria-label="Nilai koreksi" placeholder="Nilai (Rp)" disabled={!editable} value={row.amount} onChange={e => setCorrection(side, index, { amount: e.target.value })} />
                  <button type="button" className="erp-btn" disabled={!editable} onClick={() => setInputs({ ...inputs, [side]: inputs[side].filter((_, i) => i !== index) })}>Hapus</button>
                </div>)}
                <button type="button" className="erp-btn justify-self-start" disabled={!editable} onClick={() => setInputs({ ...inputs, [side]: [...inputs[side], { label: '', amount: '' }] })}>Tambah koreksi</button>
              </fieldset>)}
              <label className="erp-field"><span className="erp-label">Sisa rugi fiskal lima tahun terakhir (Rp)</span><input type="number" min="0" step="any" className="erp-input" disabled={!editable} value={inputs.loss_carryforward} onChange={e => setInputs({ ...inputs, loss_carryforward: e.target.value })} /></label>
            </>}
            {canChange && !posted && <button type="button" className="erp-btn erp-btn-primary justify-self-start" disabled={busy || !changed} onClick={() => void save()}>{busy ? 'Menyimpan…' : 'Simpan dan hitung'}</button>}
          </section>

          <section className="erp-card" aria-labelledby="tax-result">
            <div className="flex items-center justify-between gap-2 p-4!">
              <h2 id="tax-result" className="font-semibold">Perhitungan {sheet.start_date} s/d {sheet.end_date}</h2>
              <span className={`chip ${posted ? 'chip-success' : 'chip-warning'}`}>{posted ? 'Terjurnal' : 'Draf'}</span>
            </div>
            <table className="erp-table"><tbody>{rows.map(([label, value, strong]) => <tr key={label} className={strong ? 'font-semibold' : undefined}>
              <td>{label}</td><td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(value)}</td>
            </tr>)}</tbody></table>
          </section>
        </div>}
      </div>
    </div>
  );
}

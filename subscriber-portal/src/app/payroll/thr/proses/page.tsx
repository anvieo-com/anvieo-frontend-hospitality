'use client';

import { useCallback, useEffect, useState } from 'react';
import { Calculator, CheckCircle, Loader2, Save, Wallet, XCircle } from 'lucide-react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { DataTable, employeeColumn, PageShell, rupiah, SearchBox, StatusBadge, useNotice } from '@/components/payroll/shared';

const thisYear = new Date().getFullYear();

export default function ProsesTHRPage() {
  const { canCreate, canUpdate } = usePerm('/payroll/thr/proses');
  const approver = usePerm('/payroll/persetujuan/payroll-run');
  const payer = usePerm('/payroll/persetujuan/disbursement');
  const [notice, notify] = useNotice();
  const [year, setYear] = useState(thisYear);
  const [rows, setRows] = useState<any[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(true);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setBusy(true);
    try {
      setRows(await apiRequest<any[]>(`/payroll/thr?year=${year}`));
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal memuat data THR'), 'error');
    } finally {
      setPreview(false);
      setBusy(false);
    }
  }, [year, notify]);
  useEffect(() => { setWarnings([]); load(); }, [load]);

  const calculate = async (previewOnly: boolean) => {
    setBusy(true);
    try {
      const res = await apiRequest('/payroll/thr/calculate', { method: 'POST', body: JSON.stringify({ year, preview_only: previewOnly }) });
      setRows(res.items);
      setWarnings(res.warnings);
      setPreview(previewOnly);
      if (!previewOnly) notify(`Perhitungan THR ${year} disimpan, menunggu persetujuan`);
      else if (!res.items.length) notify('Tidak ada karyawan yang memenuhi syarat THR', 'error');
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal menghitung THR'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const act = async (action: 'approve' | 'reject' | 'pay', question: string, done: string) => {
    if (!confirm(question)) return;
    setBusy(true);
    try {
      await apiRequest(`/payroll/thr/${action}`, { method: 'POST', body: JSON.stringify({ year }) });
      notify(done);
      await load();
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal memproses THR'), 'error');
      setBusy(false);
    }
  };

  const shown = rows.filter(r => (r.employee_name || '').toLowerCase().includes(search.toLowerCase()));
  const total = (status?: string) => rows.filter(r => !status || r.status === status).reduce((sum, r) => sum + r.thr_amount, 0);
  const has = (status: string) => !preview && rows.some(r => r.status === status);
  const mayCalculate = canCreate || canUpdate;
  const mayApprove = approver.canCreate || approver.canUpdate;

  return (
    <PageShell
      title="Proses THR" subtitle="Hitung, setujui, dan bayar Tunjangan Hari Raya karyawan" notice={notice}
      tools={<>
        <SearchBox value={search} onChange={setSearch} />
        <select className="erp-select" value={year} onChange={e => setYear(Number(e.target.value))} style={{ width: 100 }} aria-label="Tahun">
          {[-2, -1, 0, 1].map(n => <option key={n} value={thisYear + n}>{thisYear + n}</option>)}
        </select>
        {mayCalculate && <button className="erp-btn" onClick={() => calculate(true)} disabled={busy}>{busy ? <Loader2 size={14} className="erp-spin" /> : <Calculator size={14} />} Hitung</button>}
        {mayCalculate && preview && rows.length > 0 && <button className="erp-btn erp-btn-primary" onClick={() => calculate(false)} disabled={busy}><Save size={14} /> Simpan perhitungan</button>}
        {mayApprove && has('DRAFT') && (
          <button className="erp-btn erp-btn-primary" disabled={busy}
            onClick={() => act('approve', `Setujui THR ${year} sebesar ${rupiah(total('DRAFT'))}? Bebannya langsung dijurnal.`, `THR ${year} disetujui dan dijurnal`)}><CheckCircle size={14} /> Setujui</button>
        )}
        {mayApprove && has('APPROVED') && (
          <button className="erp-btn erp-btn-danger" disabled={busy}
            onClick={() => act('reject', `Batalkan persetujuan THR ${year}? Jurnalnya akan dibalik.`, 'Persetujuan dibatalkan, jurnal dibalik')}><XCircle size={14} /> Batalkan persetujuan</button>
        )}
        {(payer.canCreate || payer.canUpdate) && has('APPROVED') && (
          <button className="erp-btn erp-btn-primary" disabled={busy}
            onClick={() => act('pay', `Tandai THR ${year} sudah dibayar? Pembayarannya dijurnal hari ini.`, `Pembayaran THR ${year} dijurnal`)}><Wallet size={14} /> Bayar</button>
        )}
      </>}
      footer={<><span>{shown.length} karyawan{preview ? ' · pratinjau, belum disimpan' : ''}</span><strong>Total THR {year}: {rupiah(total())}</strong></>}
    >
      {warnings.length > 0 && (
        <div style={{ background: '#fef3c7', color: '#92400e', borderRadius: 8, padding: '10px 14px', marginBottom: 12, fontSize: 12 }}>
          {warnings.map(w => <div key={w}>{w}</div>)}
        </div>
      )}
      <div className="erp-card">
        <DataTable
          loading={busy && !rows.length} rows={shown} empty={`Belum ada perhitungan THR ${year}. Klik "Hitung" untuk memulai.`}
          columns={[
            employeeColumn,
            { label: 'Masa kerja', align: 'right', render: r => `${r.work_months} bulan` },
            { label: 'Dasar THR', align: 'right', render: r => rupiah(r.base_salary) },
            { label: 'Proporsi', align: 'right', render: r => `${Math.round(r.proportion * 100)}%` },
            { label: 'THR', align: 'right', render: r => <strong>{rupiah(r.thr_amount)}</strong> },
            { label: 'PPh 21', align: 'right', render: r => rupiah(r.tax_amount) },
            { label: 'Diterima', align: 'right', render: r => rupiah(r.net_amount) },
            { label: 'Status', align: 'center', render: r => <StatusBadge row={r} /> },
          ]}
        />
      </div>
    </PageShell>
  );
}

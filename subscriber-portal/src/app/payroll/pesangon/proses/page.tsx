'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calculator, CheckCircle, Loader2 } from 'lucide-react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import { usePerm } from '@/components/PermissionGate';
import { alasan } from '@/components/payroll/reasons';
import { PageShell, rupiah, StatusBadge, useNotice } from '@/components/payroll/shared';

const kosong = { employee_id: '', effective_date: '', reason: '', rights_amount: '' };

export default function ProsesPesangonPage() {
  const { canCreate, canUpdate } = usePerm('/payroll/pesangon/proses');
  const approver = usePerm('/payroll/persetujuan/payroll-run');
  const { employees } = useEmployees();
  const [notice, notify] = useNotice();
  const [reasons, setReasons] = useState<any[]>([]);
  const [form, setForm] = useState(kosong);
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<any[]>('/payroll/severance-config').then(setReasons)
      .catch(e => notify(apiErrorMessage(e, 'Gagal memuat konfigurasi pesangon'), 'error'));
  }, [notify]);

  const change = (changes: Partial<typeof kosong>) => { setForm({ ...form, ...changes }); setResult(null); };

  const calculate = async () => {
    if (!form.employee_id || !form.effective_date || !form.reason) { notify('Karyawan, tanggal berhenti, dan alasan wajib diisi', 'error'); return; }
    setBusy(true);
    try {
      setResult(await apiRequest('/payroll/severance/calculate', {
        method: 'POST', body: JSON.stringify({ ...form, rights_amount: Number(form.rights_amount) || 0 }),
      }));
      notify('Perhitungan disimpan sebagai draf');
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal menghitung pesangon'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const approve = async () => {
    if (!confirm(`Setujui pesangon ${result.employee_name} sebesar ${rupiah(result.total_amount)}? Bebannya langsung dijurnal.`)) return;
    setBusy(true);
    try {
      setResult({ ...result, ...(await apiRequest(`/payroll/severance/${result.id}/approve`, { method: 'POST' })) });
      notify('Pesangon disetujui dan dijurnal. Pembayarannya ada di halaman Detail Pesangon.');
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal menyetujui pesangon'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const line = (label: string, value: React.ReactNode, strong = false) => (
    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13, fontWeight: strong ? 700 : 400, borderBottom: '1px solid var(--border)' }}>
      <span>{label}</span><span>{value}</span>
    </div>
  );

  return (
    <PageShell title="Proses Pesangon" subtitle="Hitung pesangon sesuai PP 35/2021 dan pajak final PP 68/2009" notice={notice}
      tools={<Link className="erp-btn" href="/payroll/pesangon/detail">Lihat semua pesangon</Link>}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        <div className="erp-card" style={{ padding: 20, display: 'grid', gap: 14, alignContent: 'start' }}>
          <div className="erp-field">
            <label className="erp-label">Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
            <EmployeeSelect employees={employees} value={form.employee_id} onChange={employee_id => change({ employee_id })} />
          </div>
          <div className="erp-field">
            <label className="erp-label">Tanggal berhenti <span style={{ color: '#ef4444' }}>*</span></label>
            <input className="erp-input" type="date" value={form.effective_date} onChange={e => change({ effective_date: e.target.value })} />
          </div>
          <div className="erp-field">
            <label className="erp-label">Alasan <span style={{ color: '#ef4444' }}>*</span></label>
            <select className="erp-select" value={form.reason} onChange={e => change({ reason: e.target.value })}>
              <option value="">-- Pilih alasan --</option>
              {reasons.map(r => <option key={r.id} value={r.reason_code}>{alasan(r.reason_code)}</option>)}
            </select>
            {!reasons.length && <span className="erp-field-desc">Belum ada alasan. Tambahkan di Konfigurasi Kebijakan Pesangon.</span>}
          </div>
          <div className="erp-field">
            <label className="erp-label">Uang penggantian hak</label>
            <input className="erp-input" type="number" min={0} value={form.rights_amount} onChange={e => change({ rights_amount: e.target.value })} placeholder="0" />
            <span className="erp-field-desc">Cuti yang belum diambil, ongkos pulang, dan hak lain menurut perjanjian kerja.</span>
          </div>
          {(canCreate || canUpdate) && (
            <button className="erp-btn erp-btn-primary" onClick={calculate} disabled={busy}>
              {busy ? <Loader2 size={14} className="erp-spin" /> : <Calculator size={14} />} Hitung
            </button>
          )}
        </div>

        {result && (
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}><strong>{result.employee_name}</strong><StatusBadge row={result} /></div>
            {line('Masa kerja', result.work_period)}
            {line('Gaji pokok', rupiah(result.basic_salary))}
            {line('Tunjangan tetap', rupiah(result.fixed_allowance))}
            {line('Dasar perhitungan', rupiah(result.base_salary))}
            {result.details.map((d: any) => line(d.label, rupiah(d.amount)))}
            {line('Total', rupiah(result.total_amount), true)}
            {line('PPh 21 final', `- ${rupiah(result.tax_amount)}`)}
            {line('Diterima karyawan', rupiah(result.net_amount), true)}
            {(approver.canCreate || approver.canUpdate) && result.status === 'DRAFT' && result.total_amount > 0 && (
              <button className="erp-btn erp-btn-primary" style={{ width: '100%', marginTop: 16, justifyContent: 'center' }} onClick={approve} disabled={busy}><CheckCircle size={14} /> Setujui</button>
            )}
          </div>
        )}
      </div>
    </PageShell>
  );
}

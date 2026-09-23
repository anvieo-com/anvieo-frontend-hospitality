'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Calculator, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function ProsesPesangonPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canCreate, canApprove } = usePerm('/payroll/pesangon/proses');

  const [form, setForm] = useState({
    employee_id: '',
    effective_date: '',
    reason: 'RESIGN',
  });

  const reasonOptions = [
    { value: 'RESIGN', label: 'Resign' },
    { value: 'TERMINATION', label: 'PHK' },
    { value: 'RETIREMENT', label: 'Pensiun' },
    { value: 'DEATH', label: 'Meninggal' },
    { value: 'MUTATION', label: 'Mutasi' },
  ];

  const formatCurrency = (val: number) => new Intl.NumberFormat('id-ID').format(val || 0);

  useEffect(() => {
    apiRequest('/payroll/employee-salary').then(d => {
      setEmployees(Array.isArray(d) ? d : d?.items || []);
    }).catch(() => {});
  }, []);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleCalculate = async () => {
    if (!form.employee_id) { setToast({ message: 'Pilih karyawan terlebih dahulu!', type: 'error' }); return; }
    if (!form.effective_date) { setToast({ message: 'Tanggal efektif wajib diisi!', type: 'error' }); return; }
    setCalculating(true);
    try {
      const res = await apiRequest('/payroll/severance/calculate', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setPreview(res);
      setToast({ message: 'Perhitungan pesangon berhasil!', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menghitung pesangon', type: 'error' });
    } finally {
      setCalculating(false);
    }
  };

  const handleApprove = async () => {
    if (!preview?.id) return;
    setApproving(true);
    try {
      await apiRequest(`/payroll/severance/${preview.id}/approve`, { method: 'POST' });
      setToast({ message: 'Pesangon berhasil di-approve dan diposting!', type: 'success' });
      setPreview(null);
      setForm({ employee_id: '', effective_date: '', reason: 'RESIGN' });
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal approve pesangon', type: 'error' });
    } finally {
      setApproving(false);
    }
  };

  const selectedEmployee = employees.find((e: any) => String(e.id) === String(form.employee_id) || e.employee_id === form.employee_id);

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><Calculator size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Proses Pesangon</div>
          <div className="erp-topbar-sub">Hitung dan proses pesangon karyawan</div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: preview ? '1fr 1fr' : '1fr', gap: 20, paddingTop: 20 }}>
          <div className="erp-card">
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Input Pesangon</div>
            <div className="erp-field">
              <label className="erp-label">Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
              <select className="erp-input" value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })}>
                <option value="">-- Pilih Karyawan --</option>
                {employees.map((emp: any) => (
                  <option key={emp.id} value={emp.employee_id || emp.id}>
                    {emp.employee_name || emp.name || emp.employee_id}
                  </option>
                ))}
              </select>
            </div>
            <div className="erp-field" style={{ marginTop: 12 }}>
              <label className="erp-label">Tanggal Efektif <span style={{ color: '#ef4444' }}>*</span></label>
              <input className="erp-input" type="date" value={form.effective_date} onChange={e => setForm({ ...form, effective_date: e.target.value })} />
            </div>
            <div className="erp-field" style={{ marginTop: 12 }}>
              <label className="erp-label">Alasan</label>
              <select className="erp-input" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })}>
                {reasonOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {selectedEmployee && (
              <div style={{ marginTop: 16, padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 8 }}>INFO KARYAWAN</div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>Nama</span><strong>{selectedEmployee.employee_name || selectedEmployee.name || '—'}</strong>
                </div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>Gaji Pokok</span><strong style={{ fontFamily: 'monospace' }}>{formatCurrency(selectedEmployee.basic_salary)}</strong>
                </div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
                  <span>Tanggal Masuk</span><strong>{selectedEmployee.join_date || selectedEmployee.effective_date || '—'}</strong>
                </div>
              </div>
            )}

            <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
              {canCreate && (
                <button className="erp-btn erp-btn-primary" onClick={handleCalculate} disabled={calculating} style={{ flex: 1 }}>
                  {calculating ? <Loader2 size={14} className="erp-spin" /> : <Calculator size={14} />}
                  {calculating ? 'Menghitung...' : 'Proses'}
                </button>
              )}
            </div>
          </div>

          {preview && (
            <div className="erp-card">
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Preview Perhitungan</div>

              <div style={{ padding: 16, background: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0', marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: '#166534', marginBottom: 8, fontWeight: 600 }}>RINCIAN PESANGON</div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Masa Kerja</span><strong>{preview.work_period || preview.masa_kerja || '—'}</strong>
                </div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Gaji Pokok</span><strong style={{ fontFamily: 'monospace' }}>{formatCurrency(preview.basic_salary)}</strong>
                </div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Tunjangan Tetap</span><strong style={{ fontFamily: 'monospace' }}>{formatCurrency(preview.fixed_allowance)}</strong>
                </div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Dasar Pesangon</span><strong style={{ fontFamily: 'monospace' }}>{formatCurrency(preview.base_salary)}</strong>
                </div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Formula</span><strong>{preview.formula_label || preview.formula || '—'}</strong>
                </div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Jumlah Bulan</span><strong>{preview.total_months || 0} bulan</strong>
                </div>
                <div style={{ borderTop: '2px solid #16a34a', paddingTop: 8, marginTop: 8 }}>
                  <div style={{ fontSize: 14, display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#16a34a' }}>
                    <span>TOTAL PESANGON</span>
                    <span style={{ fontFamily: 'monospace' }}>Rp {formatCurrency(preview.total_severance || preview.total)}</span>
                  </div>
                </div>
              </div>

              {preview.details && Array.isArray(preview.details) && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Detail Komponen:</div>
                  {preview.details.map((d: any, i: number) => (
                    <div key={i} style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                      <span>{d.label || d.component}</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{formatCurrency(d.amount)}</span>
                    </div>
                  ))}
                </div>
              )}

              {canApprove && (
                <button className="erp-btn erp-btn-primary" onClick={handleApprove} disabled={approving} style={{ width: '100%' }}>
                  {approving ? <Loader2 size={14} className="erp-spin" /> : null}
                  {approving ? 'Memproses...' : 'Approve & Post'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0 }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>Pesangon dihitung berdasarkan PP 35/2021</span>
      </div>

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px',
          background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
          borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b',
        }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

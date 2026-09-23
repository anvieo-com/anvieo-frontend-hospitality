'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, Play, CheckCircle, FileText, Users } from 'lucide-react';

export default function GeneratePayslipsPage() {
  const [periodes, setPeriodes] = useState<any[]>([]);
  const [selectedPeriode, setSelectedPeriode] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [departments, setDepartments] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchPeriodes = useCallback(async () => {
    try {
      const data = await apiRequest('/payroll/run').catch(() => []);
      const items = Array.isArray(data) ? data : data?.items || [];
      setPeriodes(items);
      const depts = [...new Set(items.map((i: any) => i.department).filter(Boolean))];
      setDepartments(depts as string[]);
    } catch {}
  }, []);

  useEffect(() => { fetchPeriodes(); }, [fetchPeriodes]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleGenerate = async () => {
    if (!selectedPeriode) { setToast({ message: 'Pilih periode terlebih dahulu', type: 'error' }); return; }
    setGenerating(true);
    setProgress(0);
    setResult(null);

    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + Math.random() * 15, 90));
    }, 500);

    try {
      const payload: any = { periode: selectedPeriode };
      if (employeeFilter === 'filtered' && departmentFilter) {
        payload.department = departmentFilter;
      }
      const res = await apiRequest('/payroll/payslips/generate', { method: 'POST', body: JSON.stringify(payload) });
      clearInterval(progressInterval);
      setProgress(100);
      setResult(res);
      setToast({ message: `${res?.count || res?.total || 'Berhasil'} payslip berhasil di-generate!`, type: 'success' });
    } catch (err: any) {
      clearInterval(progressInterval);
      setProgress(0);
      setToast({ message: err.message || 'Gagal generate payslip', type: 'error' });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Generate Payslips</div>
          <div className="erp-topbar-sub">Buat slip gaji dari data payroll run</div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          <div className="erp-card">
            <div className="erp-card-header">
              <FileText size={16} style={{ color: '#3b82f6' }} />
              <span style={{ fontWeight: 600, fontSize: 14 }}>Parameter Generate</span>
            </div>
            <div style={{ padding: '16px 20px' }}>
              <div className="erp-field">
                <label className="erp-label">Periode <span style={{ color: '#ef4444' }}>*</span></label>
                <select className="erp-select" value={selectedPeriode} onChange={e => setSelectedPeriode(e.target.value)} style={{ width: '100%' }}>
                  <option value="">-- Pilih Periode --</option>
                  {periodes.map((p: any) => (
                    <option key={p.id || p.periode} value={p.periode}>{p.periode} — {p.status}</option>
                  ))}
                </select>
              </div>

              <div className="erp-field">
                <label className="erp-label">Karyawan</label>
                <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input type="radio" name="emp" value="all" checked={employeeFilter === 'all'} onChange={e => setEmployeeFilter(e.target.value)} />
                    <Users size={14} /> Semua Karyawan
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input type="radio" name="emp" value="filtered" checked={employeeFilter === 'filtered'} onChange={e => setEmployeeFilter(e.target.value)} />
                    Filter Departemen
                  </label>
                </div>
              </div>

              {employeeFilter === 'filtered' && (
                <div className="erp-field">
                  <label className="erp-label">Departemen</label>
                  <select className="erp-select" value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)} style={{ width: '100%' }}>
                    <option value="">-- Pilih Departemen --</option>
                    {departments.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              )}

              {generating && (
                <div style={{ margin: '16px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                    <span style={{ color: '#475569' }}>Generating payslips...</span>
                    <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{Math.round(progress)}%</span>
                  </div>
                  <div style={{ height: 8, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${progress}%`, background: 'linear-gradient(90deg, #3b82f6, #22c55e)', borderRadius: 4, transition: 'width 0.3s ease' }} />
                  </div>
                </div>
              )}

              {result && (
                <div style={{ margin: '16px 0', padding: 16, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <CheckCircle size={20} color="#16a34a" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#166534' }}>Generate Berhasil</div>
                    <div style={{ fontSize: 12, color: '#475569' }}>{result.count || result.total || 0} payslip berhasil dibuat untuk periode {selectedPeriode}</div>
                  </div>
                </div>
              )}

              <div style={{ marginTop: 20 }}>
                <button className="erp-btn erp-btn-primary" onClick={handleGenerate} disabled={generating || !selectedPeriode} style={{ width: '100%', justifyContent: 'center' }}>
                  {generating ? <><Loader2 size={14} className="erp-spin" /> Generating...</> : <><Play size={14} /> Generate Payslips</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, FlaskConical, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

interface SimResult {
  employee_id: string;
  employee_name: string;
  before: { gross: number; pph21: number; bpjs: number; net: number };
  after: { gross: number; pph21: number; bpjs: number; net: number };
}

export default function SimulasiGajiPage() {
  const { canCreate } = usePerm('/payroll/gaji-karyawan/simulasi');
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [scenario, setScenario] = useState({ salary_increase_pct: 0, bonus: 0, new_allowance: 0 });
  const [effectiveDate, setEffectiveDate] = useState('');
  const [results, setResults] = useState<SimResult[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<any[]>('/payroll/employee-salary?approval_status=approved');
      setEmployees([...new Map(data.map(d => [d.employee_id, d])).values()]);
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat data karyawan'), type: 'error' });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const toggleEmployee = (id: string) => {
    setSelectedEmployees(prev => prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (selectAll) { setSelectedEmployees([]); setSelectAll(false); }
    else { setSelectedEmployees(employees.map((e: any) => e.employee_id || e.id)); setSelectAll(true); }
  };

  const handleSimulate = async () => {
    if (!selectAll && selectedEmployees.length === 0) { setToast({ message: 'Pilih minimal satu karyawan', type: 'error' }); return; }
    setSimulating(true);
    setResults([]);
    try {
      const payload = {
        employee_ids: selectAll ? employees.map((e: any) => e.employee_id || e.id) : selectedEmployees,
        salary_increase_pct: scenario.salary_increase_pct,
        bonus: scenario.bonus,
        new_allowance: scenario.new_allowance,
      };
      const data = await apiRequest('/payroll/employee-salary/simulate', { method: 'POST', body: JSON.stringify(payload) });
      setResults(Array.isArray(data) ? data : data?.items || []);
      if ((Array.isArray(data) ? data : data?.items || []).length === 0) {
        setToast({ message: 'Tidak ada hasil simulasi', type: 'error' });
      }
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menjalankan simulasi'), type: 'error' });
    } finally { setSimulating(false); }
  };

  const handleApply = async () => {
    if (results.length === 0) return;
    if (!effectiveDate) { setToast({ message: 'Tanggal berlaku wajib diisi', type: 'error' }); return; }
    if (!confirm(`Ajukan skema simulasi untuk ${results.length} karyawan? Perubahan baru berlaku setelah disetujui.`)) return;
    setApplying(true);
    try {
      await apiRequest('/payroll/employee-salary/simulate/apply', { method: 'POST', body: JSON.stringify({ employee_ids: results.map(r => r.employee_id), ...scenario, effective_date: effectiveDate }) });
      setToast({ message: 'Perubahan diajukan, menunggu persetujuan', type: 'success' });
      setResults([]);
      fetchEmployees();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menerapkan skema'), type: 'error' });
    } finally { setApplying(false); }
  };

  const totalBefore = results.reduce((s, r) => s + r.before.net, 0);
  const totalAfter = results.reduce((s, r) => s + r.after.net, 0);

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Simulasi Gaji</div>
          <div className="erp-topbar-sub">Simulasikan perubahan gaji dan lihat dampaknya</div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20 }}>
          <div>
            <div className="erp-card" style={{ marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Pilih Karyawan</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={selectAll} onChange={toggleSelectAll} />
                  <strong>Semua Karyawan</strong>
                </label>
                <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 'auto' }}>{selectAll ? employees.length : selectedEmployees.length} dipilih</span>
              </div>
              {!selectAll && (
                <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 4 }}>
                  {loading ? (
                    <div style={{ padding: 16, textAlign: 'center' }}><Loader2 size={18} className="erp-spin" /></div>
                  ) : employees.length === 0 ? (
                    <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: '#94a3b8' }}>Tidak ada data</div>
                  ) : (
                    employees.map((emp: any) => (
                      <label key={emp.employee_id || emp.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 8px', fontSize: 12, cursor: 'pointer', borderRadius: 4, background: selectedEmployees.includes(emp.employee_id || emp.id) ? '#eff6ff' : 'transparent' }}>
                        <input type="checkbox" checked={selectedEmployees.includes(emp.employee_id || emp.id)} onChange={() => toggleEmployee(emp.employee_id || emp.id)} />
                        {emp.employee_name || emp.employee_id || emp.id}
                      </label>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="erp-card">
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Skenario Simulasi</div>
              <div className="erp-field">
                <label className="erp-label">Kenaikan Gaji (%)</label>
                <input className="erp-input" type="number" value={scenario.salary_increase_pct} onChange={e => setScenario({ ...scenario, salary_increase_pct: parseFloat(e.target.value) || 0 })} placeholder="0" step="0.5" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Bonus (Rp)</label>
                <input className="erp-input" type="number" value={scenario.bonus} onChange={e => setScenario({ ...scenario, bonus: parseFloat(e.target.value) || 0 })} placeholder="0" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Tunjangan Baru (Rp)</label>
                <input className="erp-input" type="number" value={scenario.new_allowance} onChange={e => setScenario({ ...scenario, new_allowance: parseFloat(e.target.value) || 0 })} placeholder="0" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Berlaku mulai</label>
                <input className="erp-input" type="date" value={effectiveDate} onChange={e => setEffectiveDate(e.target.value)} />
              </div>
              <button className="erp-btn erp-btn-primary" style={{ width: '100%', marginTop: 8 }} onClick={handleSimulate} disabled={simulating}>
                {simulating ? <Loader2 size={14} className="erp-spin" /> : <FlaskConical size={14} />}
                {simulating ? 'Mensimulasikan...' : 'Jalankan Simulasi'}
              </button>
            </div>
          </div>

          <div>
            {results.length === 0 ? (
              <div className="erp-card" style={{ textAlign: 'center', padding: 60 }}>
                <FlaskConical size={48} style={{ color: '#94a3b8', marginBottom: 12 }} />
                <p style={{ fontWeight: 600, fontSize: 14, margin: '0 0 4px' }}>Belum Ada Hasil Simulasi</p>
                <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Pilih karyawan dan skenario, lalu jalankan simulasi.</p>
              </div>
            ) : (
              <>
                <div className="erp-card" style={{ marginBottom: 16, padding: 16 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Perbandingan Total Net Pay</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 16, alignItems: 'center' }}>
                    <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8, textAlign: 'center' }}>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>SEBELUM</div>
                      <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'monospace' }}>Rp {fmt(totalBefore)}</div>
                    </div>
                    <div style={{ fontSize: 24, color: '#94a3b8' }}>→</div>
                    <div style={{ padding: 16, background: '#f0fdf4', borderRadius: 8, textAlign: 'center' }}>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>SESUDAH</div>
                      <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'monospace', color: '#16a34a' }}>Rp {fmt(totalAfter)}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'center', marginTop: 8, fontSize: 13, fontWeight: 600, color: totalAfter - totalBefore >= 0 ? '#16a34a' : '#dc2626' }}>
                    Selisih: {totalAfter - totalBefore >= 0 ? '+' : ''}Rp {fmt(totalAfter - totalBefore)}
                  </div>
                </div>

                <div className="erp-card">
                  <table className="erp-table erp-table-compact">
                    <thead>
                      <tr>
                        <th rowSpan={2} style={{ verticalAlign: 'bottom' }}>Karyawan</th>
                        <th colSpan={4} style={{ textAlign: 'center', background: '#f8fafc' }}>SEBELUM</th>
                        <th colSpan={4} style={{ textAlign: 'center', background: '#f0fdf4' }}>SESUDAH</th>
                      </tr>
                      <tr>
                        <th style={{ textAlign: 'right', fontSize: 11 }}>Bruto</th>
                        <th style={{ textAlign: 'right', fontSize: 11 }}>PPh21</th>
                        <th style={{ textAlign: 'right', fontSize: 11 }}>BPJS</th>
                        <th style={{ textAlign: 'right', fontSize: 11 }}>Net</th>
                        <th style={{ textAlign: 'right', fontSize: 11 }}>Bruto</th>
                        <th style={{ textAlign: 'right', fontSize: 11 }}>PPh21</th>
                        <th style={{ textAlign: 'right', fontSize: 11 }}>BPJS</th>
                        <th style={{ textAlign: 'right', fontSize: 11 }}>Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((r, idx) => (
                        <tr key={r.employee_id || idx}>
                          <td style={{ fontWeight: 600, fontSize: 12 }}>{r.employee_name || r.employee_id}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(r.before.gross)}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(r.before.pph21)}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(r.before.bpjs)}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{fmt(r.before.net)}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(r.after.gross)}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(r.after.pph21)}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(r.after.bpjs)}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700, color: r.after.net >= r.before.net ? '#16a34a' : '#dc2626' }}>{fmt(r.after.net)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {canCreate && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                    <button className="erp-btn erp-btn-primary" onClick={handleApply} disabled={applying}>
                      {applying ? <Loader2 size={14} className="erp-spin" /> : <FlaskConical size={14} />}
                      {applying ? 'Menerapkan...' : 'Apply Skema'}
                    </button>
                  </div>
                )}
              </>
            )}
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

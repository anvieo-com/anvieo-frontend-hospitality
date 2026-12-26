'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, FileEdit, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function KoreksiPayrollPage() {
  const { canUpdate, canApprove } = usePerm('/payroll/proses/koreksi');
  const [runs, setRuns] = useState<any[]>([]);
  const [entries, setEntries] = useState<any[]>([]);
  const [selectedRun, setSelectedRun] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [form, setForm] = useState({ component: '', new_value: '', reason: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchRuns = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/run').catch(() => []);
      // Setelah disetujui, gaji sudah dijurnal: koreksi hanya untuk run yang masih direview.
      setRuns((Array.isArray(data) ? data : data?.items || []).filter((r: any) => r.status === 'calculated' || r.status === 'reviewed'));
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat data'), type: 'error' });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchRuns(); }, [fetchRuns]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  useEffect(() => {
    if (!selectedRun) { setEntries([]); return; }
    const run = runs.find((r: any) => String(r.id) === selectedRun);
    if (run?.details) { setEntries(run.details); }
    else {
      apiRequest(`/payroll/run/${selectedRun}/details`).then(d => {
        setEntries(Array.isArray(d) ? d : d?.items || []);
      }).catch(() => setEntries([]));
    }
  }, [selectedRun, runs]);

  const openKoreksi = (entry: any) => {
    setSelectedEntry(entry);
    setForm({ component: '', new_value: '', reason: '' });
    setShowModal(true);
  };

  const previewImpact = () => {
    if (!selectedEntry || !form.component || form.new_value === '') return null;
    const oldValue = selectedEntry[form.component] || 0;
    const diff = Number(form.new_value) - oldValue;
    const currentNet = selectedEntry.net_salary || selectedEntry.net_pay || 0;
    return { oldValue, diff, newNet: form.component === 'gross_salary' ? currentNet + diff : currentNet - diff };
  };

  const impact = previewImpact();

  const handleSubmit = async () => {
    if (!selectedEntry) return;
    if (!form.component) { setToast({ message: 'Pilih komponen yang dikoreksi', type: 'error' }); return; }
    if (form.new_value === '' || Number(form.new_value) < 0) { setToast({ message: 'Masukkan nilai baru', type: 'error' }); return; }
    if (!form.reason.trim()) { setToast({ message: 'Alasan koreksi wajib diisi', type: 'error' }); return; }
    setSaving(true);
    try {
      await apiRequest(`/payroll/detail/${selectedEntry.id}`, { method: 'PUT', body: JSON.stringify({ component: form.component, new_value: Number(form.new_value), reason: form.reason }) });
      setToast({ message: 'Koreksi tersimpan dan total payroll diperbarui', type: 'success' });
      setShowModal(false);
      if (selectedRun) {
        const det = await apiRequest(`/payroll/run/${selectedRun}/details`).catch(() => []);
        setEntries(Array.isArray(det) ? det : det?.items || []);
      }
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal mengajukan koreksi'), type: 'error' });
    } finally { setSaving(false); }
  };

  const components = [
    { key: 'gross_salary', label: 'Gaji Bruto' },
    { key: 'pph21', label: 'PPh 21' },
    { key: 'bpjs_employee', label: 'BPJS Karyawan' },
    { key: 'loan_deduction', label: 'Potongan Pinjaman' },
    { key: 'absence_deduction', label: 'Potongan Absensi' },
  ];

  const filtered = entries.filter((e: any) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (e.employee_name || e.name || '').toLowerCase().includes(s) || (e.employee_id || '').toLowerCase().includes(s);
  });

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Koreksi Payroll</div>
          <div className="erp-topbar-sub">Koreksi gaji yang sudah dihitung, sebelum disetujui</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={selectedRun} onChange={e => setSelectedRun(e.target.value)} style={{ width: 220 }}>
            <option value="">-- Pilih Run Payroll --</option>
            {runs.map((r: any) => <option key={r.id} value={r.id}>{r.periode || `Run #${r.id}`} ({r.status})</option>)}
          </select>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : !selectedRun ? (
            <div className="erp-empty"><FileEdit size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Pilih Run Payroll</p><p style={{ fontSize: 12, margin: 0 }}>Pilih run payroll di atas untuk melihat data koreksi.</p></div>
          ) : filtered.length === 0 ? (
            <div className="erp-empty"><FileEdit size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Tidak ditemukan entri payroll untuk dikoreksi.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama Karyawan</th>
                  <th style={{ textAlign: 'right' }}>Bruto</th>
                  <th style={{ textAlign: 'right' }}>PPh21</th>
                  <th style={{ textAlign: 'right' }}>BPJS</th>
                  <th style={{ textAlign: 'right' }}>Potongan</th>
                  <th style={{ textAlign: 'right' }}>Net Pay</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  {canUpdate && <th style={{ width: 80, textAlign: 'right' }}>Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry: any, idx: number) => (
                  <tr key={entry.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{entry.employee_name || entry.name || '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(entry.gross_salary || entry.total_gross)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(entry.pph21)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(entry.total_bpjs || entry.bpjs_employee)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt((entry.loan_deduction || 0) + (entry.absence_deduction || 0) + (entry.other_deduction || 0))}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmt(entry.net_salary || entry.net_pay)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: entry.is_manually_adjusted ? '#dbeafe' : '#f1f5f9', color: entry.is_manually_adjusted ? '#1d4ed8' : '#475569' }}>
                        {entry.is_manually_adjusted ? 'Dikoreksi' : 'Normal'}
                      </span>
                    </td>
                    {canUpdate && (
                      <td style={{ textAlign: 'right' }}>
                        <button className="erp-btn-icon" onClick={() => openKoreksi(entry)} title="Koreksi"><Edit2 size={13} color="#3b82f6" /></button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0 }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} entri payroll</span>
      </div>

      {showModal && selectedEntry && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Koreksi Payroll - {selectedEntry.employee_name || selectedEntry.name}</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Komponen <span style={{ color: '#ef4444' }}>*</span></label>
                <select className="erp-select" value={form.component} onChange={e => setForm({ ...form, component: e.target.value })}>
                  <option value="">-- Pilih Komponen --</option>
                  {components.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
                </select>
              </div>
              {form.component && (
                <div style={{ padding: '8px 12px', background: '#f8fafc', borderRadius: 8, fontSize: 12, marginBottom: 12 }}>
                  Nilai saat ini: <strong style={{ fontFamily: 'monospace' }}>{fmt(selectedEntry[form.component] || 0)}</strong>
                </div>
              )}
              <div className="erp-field">
                <label className="erp-label">Nilai Baru <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="number" min={0} value={form.new_value} onChange={e => setForm({ ...form, new_value: e.target.value })} placeholder="0" />
              </div>
              {impact && (
                <div style={{ padding: 12, background: impact.diff >= 0 ? '#f0fdf4' : '#fef2f2', border: `1px solid ${impact.diff >= 0 ? '#bbf7d0' : '#fecaca'}`, borderRadius: 8, marginBottom: 12, fontSize: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>Preview Dampak:</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Nilai Lama:</span><span style={{ fontFamily: 'monospace' }}>{fmt(impact.oldValue)}</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Selisih:</span><span style={{ fontFamily: 'monospace', color: impact.diff >= 0 ? '#16a34a' : '#dc2626', fontWeight: 600 }}>{impact.diff >= 0 ? '+' : ''}{fmt(impact.diff)}</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, borderTop: '1px solid var(--border)', paddingTop: 4, marginTop: 4 }}><span>Net Pay Baru:</span><span style={{ fontFamily: 'monospace' }}>{fmt(impact.newNet)}</span></div>
                </div>
              )}
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Alasan Koreksi <span style={{ color: '#ef4444' }}>*</span></label>
                <textarea className="erp-input" rows={3} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Jelaskan alasan koreksi..." style={{ resize: 'vertical' }} />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? <Loader2 size={14} className="erp-spin" /> : <Edit2 size={14} />} {saving ? 'Menyimpan...' : 'Simpan Koreksi'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

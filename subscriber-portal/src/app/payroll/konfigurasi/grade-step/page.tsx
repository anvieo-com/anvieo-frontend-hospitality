'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, GitBranch, X, ChevronDown, ChevronRight } from 'lucide-react';

export default function GradeStepPage() {
  const [grades, setGrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ code: '', name: '', min_salary: 0, max_salary: 0, midpoint: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [selectedGrade, setSelectedGrade] = useState<any | null>(null);
  const [steps, setSteps] = useState<any[]>([]);
  const [stepsLoading, setStepsLoading] = useState(false);
  const [showStepDrawer, setShowStepDrawer] = useState(false);
  const [editStepId, setEditStepId] = useState<number | null>(null);
  const [stepForm, setStepForm] = useState({ step_number: 1, step_name: '', basic_salary: 0 });
  const [savingStep, setSavingStep] = useState(false);

  const gradeEndpoint = '/payroll/salary-grade';
  const stepEndpoint = '/payroll/salary-grade-step';

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(val || 0);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(gradeEndpoint).catch(() => []);
      setGrades(data || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSteps = useCallback(async (gradeId: number) => {
    setStepsLoading(true);
    try {
      const data = await apiRequest(`${stepEndpoint}?salary_grade_id=${gradeId}`).catch(() => []);
      setSteps(data || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data step', type: 'error' });
    } finally {
      setStepsLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSelectGrade = (grade: any) => {
    if (selectedGrade?.id === grade.id) {
      setSelectedGrade(null);
      setSteps([]);
    } else {
      setSelectedGrade(grade);
      fetchSteps(grade.id);
    }
  };

  const openAdd = () => {
    setEditId(null);
    setForm({ code: '', name: '', min_salary: 0, max_salary: 0, midpoint: 0 });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      code: item.code || '',
      name: item.name || '',
      min_salary: item.min_salary || 0,
      max_salary: item.max_salary || 0,
      midpoint: item.midpoint || 0,
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.code.trim()) { setToast({ message: 'Kode wajib diisi!', type: 'error' }); return; }
    if (!form.name.trim()) { setToast({ message: 'Nama wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      await apiRequest(gradeEndpoint, { method: 'POST', body: JSON.stringify({ id: editId, ...form }) });
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan data', type: 'error' });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Yakin ingin menghapus grade ini?')) return;
    try {
      await apiRequest(`${gradeEndpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      if (selectedGrade?.id === id) { setSelectedGrade(null); setSteps([]); }
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menghapus data', type: 'error' });
    }
  };

  const openAddStep = () => {
    if (!selectedGrade) return;
    setEditStepId(null);
    setStepForm({ step_number: (steps.length || 0) + 1, step_name: '', basic_salary: 0 });
    setShowStepDrawer(true);
  };

  const openEditStep = (item: any) => {
    setEditStepId(item.id);
    setStepForm({
      step_number: item.step_number || 1,
      step_name: item.step_name || '',
      basic_salary: item.basic_salary || 0,
    });
    setShowStepDrawer(true);
  };

  const handleSaveStep = async () => {
    if (!selectedGrade) return;
    if (!stepForm.step_name.trim()) { setToast({ message: 'Nama step wajib diisi!', type: 'error' }); return; }
    setSavingStep(true);
    try {
      await apiRequest(stepEndpoint, { method: 'POST', body: JSON.stringify({ id: editStepId, salary_grade_id: selectedGrade.id, ...stepForm }) });
      setToast({ message: 'Step berhasil disimpan!', type: 'success' });
      setShowStepDrawer(false);
      fetchSteps(selectedGrade.id);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan step', type: 'error' });
    } finally { setSavingStep(false); }
  };

  const handleDeleteStep = async (id: number) => {
    if (!confirm('Yakin ingin menghapus step ini?')) return;
    try {
      await apiRequest(`${stepEndpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Step berhasil dihapus!', type: 'success' });
      if (selectedGrade) fetchSteps(selectedGrade.id);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menghapus step', type: 'error' });
    }
  };

  const filtered = grades.filter((item: any) =>
    !search ||
    (item.code || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Grade &amp; Step Gaji</div>
          <div className="erp-topbar-sub">Kelola grade dan step gaji karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari grade..."
              style={{ paddingLeft: 32, width: 220 }} />
          </div>
          <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah Grade</button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><GitBranch size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Grade Gaji</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah Grade&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Kode</th>
                  <th>Nama</th>
                  <th style={{ textAlign: 'right' }}>Gaji Min</th>
                  <th style={{ textAlign: 'right' }}>Gaji Max</th>
                  <th style={{ textAlign: 'right' }}>Midpoint</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.id} style={{ cursor: 'pointer', background: selectedGrade?.id === item.id ? '#eff6ff' : undefined }} onClick={() => handleSelectGrade(item)}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {selectedGrade?.id === item.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        {idx + 1}
                      </div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.code || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{item.name || '—'}</td>
                    <td style={{ textAlign: 'right' }}>{formatCurrency(item.min_salary)}</td>
                    <td style={{ textAlign: 'right' }}>{formatCurrency(item.max_salary)}</td>
                    <td style={{ textAlign: 'right' }}>{formatCurrency(item.midpoint)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        display: 'inline-block', padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600,
                        background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626',
                      }}>{item.is_active ? 'Aktif' : 'Nonaktif'}</span>
                    </td>
                    <td style={{ textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>
                        <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {selectedGrade && (
          <div className="erp-card" style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <span style={{ fontWeight: 700, fontSize: 14 }}>Step untuk: {selectedGrade.name}</span>
                <span style={{ fontSize: 12, color: '#94a3b8', marginLeft: 8 }}>({selectedGrade.code})</span>
              </div>
              <button className="erp-btn erp-btn-primary" onClick={openAddStep} style={{ fontSize: 12, padding: '6px 12px' }}><Plus size={12} /> Tambah Step</button>
            </div>
            {stepsLoading ? (
              <div className="erp-empty"><Loader2 size={20} className="erp-spin" /><p style={{ margin: '8px 0 0', fontSize: 12 }}>Memuat step...</p></div>
            ) : steps.length === 0 ? (
              <div className="erp-empty" style={{ padding: 24 }}><p style={{ fontSize: 12, margin: 0, color: '#94a3b8' }}>Belum ada step. Klik &quot;Tambah Step&quot; untuk menambahkan.</p></div>
            ) : (
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    <th style={{ width: 50 }}>No</th>
                    <th>Step Number</th>
                    <th>Step Name</th>
                    <th style={{ textAlign: 'right' }}>Basic Salary</th>
                    <th style={{ width: 80, textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {steps.map((step: any, idx: number) => (
                    <tr key={step.id}>
                      <td>{idx + 1}</td>
                      <td>{step.step_number ?? '—'}</td>
                      <td style={{ fontWeight: 600 }}>{step.step_name || '—'}</td>
                      <td style={{ textAlign: 'right' }}>{formatCurrency(step.basic_salary)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                          <button className="erp-btn-icon" onClick={() => openEditStep(step)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>
                          <button className="erp-btn-icon" onClick={() => handleDeleteStep(step.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} grade terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Grade Gaji</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="Contoh: GRD-01" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Staff" />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">Gaji Min</label>
                  <input className="erp-input" type="number" value={form.min_salary} onChange={e => setForm({ ...form, min_salary: parseFloat(e.target.value) || 0 })} placeholder="0" />
                </div>
                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">Gaji Max</label>
                  <input className="erp-input" type="number" value={form.max_salary} onChange={e => setForm({ ...form, max_salary: parseFloat(e.target.value) || 0 })} placeholder="0" />
                </div>
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Midpoint</label>
                <input className="erp-input" type="number" value={form.midpoint} onChange={e => setForm({ ...form, midpoint: parseFloat(e.target.value) || 0 })} placeholder="0" />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowDrawer(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {showStepDrawer && (
        <div className="erp-overlay" onClick={() => setShowStepDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editStepId ? 'Edit' : 'Tambah'} Step</span>
              <button className="erp-btn-icon" onClick={() => setShowStepDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Step Number</label>
                <input className="erp-input" type="number" value={stepForm.step_number} onChange={e => setStepForm({ ...stepForm, step_number: parseInt(e.target.value) || 1 })} placeholder="1" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Step Name <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={stepForm.step_name} onChange={e => setStepForm({ ...stepForm, step_name: e.target.value })} placeholder="Contoh: Step 1" />
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Basic Salary</label>
                <input className="erp-input" type="number" value={stepForm.basic_salary} onChange={e => setStepForm({ ...stepForm, basic_salary: parseFloat(e.target.value) || 0 })} placeholder="0" />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowStepDrawer(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSaveStep} disabled={savingStep}>{savingStep ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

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

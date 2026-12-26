'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, Target, Users, Calendar } from 'lucide-react';

const fmt = (n: number | string | null | undefined) => n != null ? new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n)) : '-';

export default function TargetKPIPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/pengembangan/target-kpi');
  const { employees, nameOf } = useEmployees();
  const [items, setItems] = useState<any[]>([]);
  const [periods, setPeriods] = useState<any[]>([]);
  const [definitions, setDefinitions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterPeriod, setFilterPeriod] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showEvalModal, setShowEvalModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [evalItem, setEvalItem] = useState<any>(null);
  const [form, setForm] = useState({ employee_id: '', kpi_definition_id: '', period_id: '', target_value: '', weight: '', notes: '' });
  const [bulkForm, setBulkForm] = useState({ kpi_definition_id: '', period_id: '', target_value: '', weight: '', employee_ids: [] as string[], notes: '' });
  const [evalForm, setEvalForm] = useState({ actual_value: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchDropdowns = useCallback(async () => {
    try {
      const [pRes, dRes] = await Promise.all([
        api.get('/hcm/pengembangan/target-kpi/periods?limit=100'),
        api.get('/hcm/pengembangan/kpi-karyawan?limit=100'),
      ]);
      setPeriods(pRes.data || []);
      setDefinitions(dRes.data || []);
    } catch { }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterPeriod) params.set('period_id', filterPeriod);
      if (filterStatus) params.set('status', filterStatus);
      const res = await api.get(`/hcm/pengembangan/target-kpi?${params}`);
      setItems(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch { } finally { setLoading(false); }
  }, [page, filterPeriod, filterStatus]);

  useEffect(() => { fetchDropdowns(); }, [fetchDropdowns]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const openAdd = () => {
    setEditId(null);
    setForm({ employee_id: '', kpi_definition_id: '', period_id: '', target_value: '', weight: '', notes: '' });
    setShowModal(true);
  };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      employee_id: item.employee_id || '', kpi_definition_id: item.kpi_definition_id || '',
      period_id: item.period_id || '', target_value: String(item.target_value || ''),
      weight: String(item.weight || ''), notes: item.notes || '',
    });
    setShowModal(true);
  };
  const openEval = (item: any) => {
    setEvalItem(item);
    setEvalForm({ actual_value: '', notes: '' });
    setShowEvalModal(true);
  };

  const handleSave = async () => {
    if (!form.employee_id || !form.kpi_definition_id || !form.period_id || !form.target_value) { notify('Field wajib harus diisi', false); return; }
    setSaving(true);
    try {
      const payload = { ...form, target_value: parseFloat(form.target_value), weight: form.weight ? parseFloat(form.weight) : 0 };
      if (editId) { await api.put(`/hcm/pengembangan/target-kpi/${editId}`, payload); }
      else { await api.post('/hcm/pengembangan/target-kpi', payload); }
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleBulk = async () => {
    if (!bulkForm.kpi_definition_id || !bulkForm.period_id || !bulkForm.target_value || !bulkForm.employee_ids.length) { notify('Field wajib harus diisi', false); return; }
    setSaving(true);
    try {
      const payload = {
        kpi_definition_id: bulkForm.kpi_definition_id,
        period_id: bulkForm.period_id,
        target_value: parseFloat(bulkForm.target_value),
        weight: bulkForm.weight ? parseFloat(bulkForm.weight) : 0,
        employee_ids: bulkForm.employee_ids,
        notes: bulkForm.notes || undefined,
      };
      const res = await api.post('/hcm/pengembangan/target-kpi/bulk', payload);
      notify(`Berhasil assign ${res.created_count} karyawan${res.errors?.length ? `, ${res.errors.length} gagal` : ''}`);
      setShowBulkModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal bulk assign', false); } finally { setSaving(false); }
  };

  const handleEvaluate = async () => {
    if (!evalForm.actual_value) { notify('Actual value wajib diisi', false); return; }
    setSaving(true);
    try {
      const res = await api.post(`/hcm/pengembangan/target-kpi/${evalItem.id}/evaluate`, { actual_value: parseFloat(evalForm.actual_value), notes: evalForm.notes });
      notify(`Evaluasi berhasil: ${res.achievement_pct}% achievement, score ${res.score}`);
      setShowEvalModal(false); fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal evaluasi', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus target KPI ini?')) return;
    try { await api.delete(`/hcm/pengembangan/target-kpi/${id}`); notify('Berhasil dihapus'); fetchData(); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const statusColor: Record<string, { bg: string; color: string }> = {
    active: { bg: '#dbeafe', color: '#2563eb' },
    completed: { bg: '#dcfce7', color: '#16a34a' },
    cancelled: { bg: '#fee2e2', color: '#dc2626' },
    draft: { bg: '#f3f4f6', color: '#6b7280' },
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Target KPI</div>
          <div className="erp-topbar-sub">Kelola target dan evaluasi KPI karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={filterPeriod} onChange={e => { setFilterPeriod(e.target.value); setPage(1); }} style={{ width: 160 }}>
            <option value="">Semua Periode</option>
            {periods.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="erp-select" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} style={{ width: 120 }}>
            <option value="">Semua Status</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
          {canCreate && <button className="erp-btn" onClick={() => { setBulkForm({ kpi_definition_id: '', period_id: '', target_value: '', weight: '', employee_ids: [] as string[], notes: '' }); setShowBulkModal(true); }}><Users size={14} /> Bulk Assign</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table erp-table-compact">
            <thead>
              <tr>
                <th style={{ width: 40 }}>No</th>
                <th>Karyawan</th>
                <th>KPI</th>
                <th style={{ width: 100 }}>Target</th>
                <th style={{ width: 80 }}>Bobot</th>
                <th style={{ width: 100 }}>Actual</th>
                <th style={{ width: 80 }}>Achieve%</th>
                <th style={{ width: 60 }}>Score</th>
                <th style={{ textAlign: 'center', width: 90 }}>Status</th>
                <th style={{ width: 120, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={10} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <Target size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p>
                </td></tr>
              ) : items.map((item: any, idx: number) => {
                const sc = statusColor[item.status] || statusColor.draft;
                const evalData = item.evaluations?.[0];
                return (
                  <tr key={item.id}>
                    <td>{(page - 1) * 20 + idx + 1}</td>
                    <td style={{ fontSize: 12 }}>{nameOf(item.employee_id)}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{item.kpi_definition?.name || '-'}</td>
                    <td style={{ fontSize: 12 }}>{fmt(item.target_value)} {item.kpi_definition?.unit || ''}</td>
                    <td style={{ fontSize: 12 }}>{fmt(item.weight)}%</td>
                    <td style={{ fontSize: 12 }}>{evalData ? fmt(evalData.actual_value) : '-'}</td>
                    <td style={{ fontSize: 12, fontWeight: 600, color: evalData?.achievement_pct >= 100 ? '#16a34a' : evalData?.achievement_pct >= 80 ? '#2563eb' : '#dc2626' }}>{evalData ? `${fmt(evalData.achievement_pct)}%` : '-'}</td>
                    <td style={{ fontSize: 12, fontWeight: 700 }}>{evalData?.score || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: sc.bg, color: sc.color }}>{item.status}</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        {canUpdate && item.status === 'active' && <button className="erp-btn-icon" onClick={() => openEval(item)} title="Evaluasi"><Target size={13} color="#16a34a" /></button>}
                        {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                        {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-faint)' }}>
            <span>{total} data</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="erp-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Prev</button>
              <span style={{ padding: '4px 8px' }}>Hal {page}/{totalPages}</span>
              <button className="erp-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Next</button>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 550 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Target KPI</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-field">
                <label className="erp-label">Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
                <EmployeeSelect employees={employees} value={form.employee_id} onChange={id => setForm({ ...form, employee_id: id })} />
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">KPI Definition <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-select" value={form.kpi_definition_id} onChange={e => setForm({ ...form, kpi_definition_id: e.target.value })}>
                    <option value="">-- Pilih KPI --</option>
                    {definitions.map((d: any) => <option key={d.id} value={d.id}>{d.code} - {d.name}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Periode <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-select" value={form.period_id} onChange={e => setForm({ ...form, period_id: e.target.value })}>
                    <option value="">-- Pilih Periode --</option>
                    {periods.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Target Value <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" type="number" value={form.target_value} onChange={e => setForm({ ...form, target_value: e.target.value })} placeholder="100" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Bobot (%)</label>
                  <input className="erp-input" type="number" value={form.weight} onChange={e => setForm({ ...form, weight: e.target.value })} placeholder="20" />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Catatan</label>
                <textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan..." />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {showBulkModal && (
        <div className="erp-overlay" onClick={() => setShowBulkModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 550 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Bulk Assign KPI</span>
              <button className="erp-btn-icon" onClick={() => setShowBulkModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">KPI Definition <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-select" value={bulkForm.kpi_definition_id} onChange={e => setBulkForm({ ...bulkForm, kpi_definition_id: e.target.value })}>
                    <option value="">-- Pilih KPI --</option>
                    {definitions.map((d: any) => <option key={d.id} value={d.id}>{d.code} - {d.name}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Periode <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-select" value={bulkForm.period_id} onChange={e => setBulkForm({ ...bulkForm, period_id: e.target.value })}>
                    <option value="">-- Pilih Periode --</option>
                    {periods.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Target Value <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" type="number" value={bulkForm.target_value} onChange={e => setBulkForm({ ...bulkForm, target_value: e.target.value })} placeholder="100" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Bobot (%)</label>
                  <input className="erp-input" type="number" value={bulkForm.weight} onChange={e => setBulkForm({ ...bulkForm, weight: e.target.value })} placeholder="20" />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Karyawan ({bulkForm.employee_ids.length} dipilih) <span style={{ color: '#ef4444' }}>*</span></label>
                <select className="erp-select" multiple size={6} style={{ height: 'auto' }} value={bulkForm.employee_ids} onChange={e => setBulkForm({ ...bulkForm, employee_ids: Array.from(e.target.selectedOptions, o => o.value) })}>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.emp_number})</option>)}
                </select>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Catatan</label>
                <input className="erp-input" value={bulkForm.notes} onChange={e => setBulkForm({ ...bulkForm, notes: e.target.value })} placeholder="Catatan..." />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowBulkModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleBulk} disabled={saving}>{saving ? 'Memproses...' : 'Bulk Assign'}</button>
            </div>
          </div>
        </div>
      )}

      {showEvalModal && evalItem && (
        <div className="erp-overlay" onClick={() => setShowEvalModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Evaluasi KPI</span>
              <button className="erp-btn-icon" onClick={() => setShowEvalModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div style={{ padding: '8px 12px', background: 'var(--bg-muted)', borderRadius: 8, marginBottom: 12, fontSize: 12 }}>
                <strong>{evalItem.kpi_definition?.name}</strong> — Target: {fmt(evalItem.target_value)} {evalItem.kpi_definition?.unit || ''}
              </div>
              <div className="erp-field">
                <label className="erp-label">Actual Value <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="number" value={evalForm.actual_value} onChange={e => setEvalForm({ ...evalForm, actual_value: e.target.value })} placeholder="Masukkan nilai aktual" />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Catatan</label>
                <textarea className="erp-textarea" rows={2} value={evalForm.notes} onChange={e => setEvalForm({ ...evalForm, notes: e.target.value })} placeholder="Catatan evaluasi..." />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowEvalModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleEvaluate} disabled={saving}>{saving ? 'Memproses...' : 'Evaluasi'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

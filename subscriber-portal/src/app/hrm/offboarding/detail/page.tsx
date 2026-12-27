'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, FileText, X, RefreshCw, ClipboardList } from 'lucide-react';
import ReactDOM from 'react-dom';
import Select from '@/components/ThemedSelect';
import { usePerm } from '@/components/PermissionGate';

export default function TerminationDetailPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/offboarding/detail');
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ employee_id: '', termination_date: '', reason: '', type: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [empLoading, setEmpLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/hrm/offboarding/detail').catch(() => []);
      setItems(Array.isArray(data) ? data : []);
    } catch { setItems([]); } finally { setLoading(false); }
  }, []);

  const searchEmployees = async (query: string) => {
    if (query.length < 3) { setEmployees([]); return; }
    setEmpLoading(true);
    try {
      const data = await apiRequest(`/hrm/karyawan/personal-data?search=${encodeURIComponent(query)}&limit=20`);
      setEmployees(data.items || data || []);
    } catch { setEmployees([]); } finally { setEmpLoading(false); }
  };

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const empMap = Object.fromEntries(employees.map((e: any) => [e.id, e]));

  const openAdd = () => { setEditId(null); setForm({ employee_id: '', termination_date: '', reason: '', type: '', notes: '' }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ employee_id: item.employee_id || '', termination_date: item.termination_date || '', reason: item.reason || '', type: item.type || '', notes: item.notes || '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.employee_id || !form.termination_date) { setToast({ message: 'Karyawan dan tanggal wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload = { employee_id: form.employee_id, termination_date: form.termination_date, reason: form.reason || null, type: form.type || null, notes: form.notes || null };
      if (editId) {
        await apiRequest(`/hrm/offboarding/detail/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest('/hrm/offboarding/detail', { method: 'POST', body: JSON.stringify(payload) });
      }
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowModal(false);
      fetchData();
    } catch (err: any) { setToast({ message: err.message || 'Gagal menyimpan', type: 'error' }); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus data ini?')) return;
    try {
      await apiRequest(`/hrm/offboarding/detail/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) { setToast({ message: err.message || 'Gagal menghapus', type: 'error' }); }
  };

  const filtered = items.filter(i => {
    const emp = empMap[i.employee_id];
    const matchSearch = !search || emp?.name?.toLowerCase().includes(search.toLowerCase()) || i.reason?.toLowerCase().includes(search.toLowerCase());
    const matchType = !typeFilter || i.type === typeFilter;
    return matchSearch && matchType;
  });

  const formatDate = (d?: string) => d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

  const typeColors: Record<string, { bg: string; color: string; label: string }> = {
    voluntary: { bg: '#dbeafe', color: '#1e40af', label: 'Sukarela' },
    involuntary: { bg: '#fee2e2', color: '#991b1b', label: 'Perusahaan' },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 48px)', overflow: 'hidden', background: 'white' }}>
      <div style={{ background: 'white', padding: '10px 28px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>Detail Terminasi</h1>
          <p style={{ color: '#64748b', margin: '2px 0 0', fontSize: 11 }}>Catatan detail terminasi karyawan</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={fetchData} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 700, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}><RefreshCw size={12} />Refresh</button>
          {canCreate && (
            <button onClick={openAdd} style={{ background: '#2563eb', border: 'none', borderRadius: 8, padding: '7px 14px', fontSize: 11, fontWeight: 700, color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}><Plus size={13} />Tambah</button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div style={{ width: 240, background: '#f8fafc', borderRight: '1px solid #e2e8f0', padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flexShrink: 0, overflowY: 'auto' }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 5 }}><FileText size={12} />Filter</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Cari</span>
            <div style={{ display: 'flex', alignItems: 'center', background: 'white', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: 6, gap: 6 }}>
              <Search size={14} style={{ color: '#64748b' }} />
              <input type="text" placeholder="Nama karyawan..." value={search} onChange={e => setSearch(e.target.value)} style={{ background: 'transparent', border: 'none', fontSize: 12, outline: 'none', width: '100%', color: '#1e293b' }} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Tipe</span>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, background: 'white', color: '#1e293b', outline: 'none', cursor: 'pointer' }}>
              <option value="">Semua Tipe</option>
              <option value="voluntary">Sukarela</option>
              <option value="involuntary">Perusahaan</option>
            </select>
          </div>
          <button onClick={() => { setSearch(''); setTypeFilter(''); }} style={{ marginTop: 8, background: 'white', border: '1px solid #cbd5e1', padding: 7, borderRadius: 6, fontWeight: 600, fontSize: 11, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}><RefreshCw size={11} />Reset Filter</button>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f8fafc' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', position: 'relative' }}>
            {loading ? (
                <LoadingOverlay loading text="Memuat data..." />
              ) : filtered.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <ClipboardList size={40} /><h3 style={{ color: '#1e293b', fontSize: 14, fontWeight: 800, margin: '10px 0 4px' }}>Belum Ada Data</h3><p style={{ fontSize: 12 }}>Belum ada detail terminasi.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {filtered.map(item => {
                  const emp = empMap[item.employee_id];
                  const tc = typeColors[item.type] || { bg: '#f1f5f9', color: '#475569', label: item.type || '-' };
                  return (
                    <div key={item.id} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'visible', display: 'flex', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                      <div style={{ width: 4, background: item.type === 'involuntary' ? '#ef4444' : '#3b82f6', borderRadius: '12px 0 0 12px', flexShrink: 0 }} />
                      <div style={{ flex: 1, padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <ClipboardList size={16} style={{ color: '#2563eb' }} />
                            <span style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{emp?.name || item.employee_name || '-'}</span>
                            <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: tc.bg, color: tc.color }}>{tc.label}</span>
                          </div>
                          <span style={{ fontSize: 11, color: '#64748b' }}>{formatDate(item.termination_date)}</span>
                        </div>
                        {item.reason && <div style={{ fontSize: 12, color: '#475569' }}>Alasan: {item.reason}</div>}
                        {item.notes && <div style={{ fontSize: 12, color: '#64748b' }}>Catatan: {item.notes}</div>}
                        <div style={{ display: 'flex', gap: 6, borderTop: '1px solid #f1f5f9', paddingTop: 8 }}>
                          {canUpdate && (
                            <button onClick={() => openEdit(item)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}><Edit2 size={10} />Edit</button>
                          )}
                          {canDelete && (
                            <button onClick={() => handleDelete(item.id)} style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#991b1b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}><Trash2 size={10} />Hapus</button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {showModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={() => setShowModal(false)}>
          <div style={{ background: 'white', borderRadius: 16, width: 480, maxHeight: '80vh', overflow: 'auto', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{editId ? 'Edit Detail Terminasi' : 'Tambah Detail Terminasi'}</h3>
              <button onClick={() => setShowModal(false)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, width: 28, height: 28, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#64748b' }}>×</button>
            </div>
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Karyawan *</label>
                <Select
                  options={employees.map((e: any) => ({ value: e.id, label: `${e.emp_number} - ${e.name}` }))}
                  value={employees.map((e: any) => ({ value: e.id, label: `${e.emp_number} - ${e.name}` })).find(o => o.value === form.employee_id) || null}
                  onChange={(opt: any) => setForm({ ...form, employee_id: opt?.value || '' })}
                  onInputChange={(val) => searchEmployees(val)}
                  isLoading={empLoading}
                  isSearchable
                  placeholder="Ketik minimal 3 karakter untuk cari..."
                  noOptionsMessage={({ inputValue }) => inputValue.length < 3 ? 'Ketik minimal 3 karakter...' : 'Tidak ditemukan'}
                  menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                  menuPosition="fixed"
                  styles={{ control: (base) => ({ ...base, borderColor: 'var(--border-strong)', boxShadow: 'none', fontSize: 12, minHeight: '36px' }), menuPortal: (base) => ({ ...base, zIndex: 99999 }) }}
                />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Tanggal Terminasi *</label>
                  <input type="date" value={form.termination_date} onChange={e => setForm({ ...form, termination_date: e.target.value })} style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none' }} />
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Tipe</label>
                  <Select
                    options={[{ value: 'voluntary', label: 'Sukarela' }, { value: 'involuntary', label: 'Perusahaan' }]}
                    value={[{ value: 'voluntary', label: 'Sukarela' }, { value: 'involuntary', label: 'Perusahaan' }].find(o => o.value === form.type) || null}
                    onChange={(opt: any) => setForm({ ...form, type: opt?.value || '' })}
                    isClearable
                    placeholder="Pilih tipe..."
                    menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                    menuPosition="fixed"
                    styles={{ control: (base) => ({ ...base, borderColor: 'var(--border-strong)', boxShadow: 'none', fontSize: 12, minHeight: '36px' }), menuPortal: (base) => ({ ...base, zIndex: 99999 }) }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Alasan</label>
                <textarea value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} rows={3} placeholder="Alasan terminasi..." style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none', resize: 'none' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Catatan</label>
                <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Catatan tambahan..." style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none', resize: 'none' }} />
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={() => setShowModal(false)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: '#475569', cursor: 'pointer' }}>Batal</button>
              <button onClick={handleSave} disabled={saving} style={{ background: '#2563eb', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: 'white', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: 5 }}>
                {saving ? <><Loader2 size={12} className="erp-spin" />Menyimpan...</> : 'Simpan'}
              </button>
            </div>
          </div>
        </div>, document.body
      )}

      {toast && <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999 }}><div style={{ padding: '14px 20px', borderRadius: 8, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontSize: 14, fontWeight: 500, minWidth: 300, background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', color: toast.type === 'success' ? '#166534' : '#991b1b', borderLeft: `4px solid ${toast.type === 'success' ? '#10b981' : '#ef4444'}` }}>{toast.message}</div></div>}
    </div>
  );
}

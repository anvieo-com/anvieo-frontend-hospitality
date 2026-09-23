'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Plus, Edit2, Trash2, Search, X, CheckCircle, AlertCircle, Layers } from 'lucide-react';

export default function SubCompetencyCodePage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hcm/job-kompetensi/sub-competency-code');
  const [activeTab, setActiveTab] = useState<'code' | 'data'>('code');

  // Tab A: Sub Competency Code
  const [codeItems, setCodeItems] = useState<any[]>([]);
  const [codeLoading, setCodeLoading] = useState(true);
  const [codeSearch, setCodeSearch] = useState('');
  const [codePage, setCodePage] = useState(1);
  const [codeTotal, setCodeTotal] = useState(0);
  const [codeTotalPages, setCodeTotalPages] = useState(1);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [codeEditId, setCodeEditId] = useState<string | null>(null);
  const [codeForm, setCodeForm] = useState({ code: '', name: '', description: '', competency_code_id: '', is_active: true });

  // Tab B: Sub Competency Data
  const [dataItems, setDataItems] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataSearch, setDataSearch] = useState('');
  const [dataPage, setDataPage] = useState(1);
  const [dataTotal, setDataTotal] = useState(0);
  const [dataTotalPages, setDataTotalPages] = useState(1);
  const [showDataModal, setShowDataModal] = useState(false);
  const [dataEditId, setDataEditId] = useState<string | null>(null);
  const [dataForm, setDataForm] = useState({ code: '', name: '', description: '', sub_competency_code_id: '', proficiency_levels: '', is_active: true });

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [parentCodeOptions, setParentCodeOptions] = useState<any[]>([]);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchParentCodes = useCallback(async () => {
    try {
      const res = await api.get('/hcm/job-kompetensi/sub-competency-code?limit=100');
      setParentCodeOptions(res.data || []);
    } catch { }
  }, []);

  const fetchCodeData = useCallback(async () => {
    setCodeLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(codePage));
      params.set('limit', '20');
      if (codeSearch) params.set('search', codeSearch);
      const res = await api.get(`/hcm/job-kompetensi/sub-competency-code?${params}`);
      setCodeItems(res.data || []);
      setCodeTotal(res.total || 0);
      setCodeTotalPages(res.total_pages || 1);
    } catch { } finally { setCodeLoading(false); }
  }, [codePage, codeSearch]);

  const fetchSubData = useCallback(async () => {
    setDataLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(dataPage));
      params.set('limit', '20');
      if (dataSearch) params.set('search', dataSearch);
      const res = await api.get(`/hcm/job-kompetensi/sub-competency-data?${params}`);
      setDataItems(res.data || []);
      setDataTotal(res.total || 0);
      setDataTotalPages(res.total_pages || 1);
    } catch { } finally { setDataLoading(false); }
  }, [dataPage, dataSearch]);

  useEffect(() => { fetchParentCodes(); }, [fetchParentCodes]);
  useEffect(() => { fetchCodeData(); }, [fetchCodeData]);
  useEffect(() => { fetchSubData(); }, [fetchSubData]);

  // Code CRUD
  const openAddCode = () => {
    setCodeEditId(null);
    setCodeForm({ code: '', name: '', description: '', competency_code_id: '', is_active: true });
    setShowCodeModal(true);
  };
  const openEditCode = (item: any) => {
    setCodeEditId(item.id);
    setCodeForm({ code: item.code || '', name: item.name || '', description: item.description || '', competency_code_id: item.competency_code_id || '', is_active: item.is_active ?? true });
    setShowCodeModal(true);
  };
  const handleSaveCode = async () => {
    if (!codeForm.code.trim() || !codeForm.name.trim()) { notify('Kode dan Nama wajib diisi', false); return; }
    setSaving(true);
    try {
      if (codeEditId) await api.put(`/hcm/job-kompetensi/sub-competency-code/${codeEditId}`, codeForm);
      else await api.post('/hcm/job-kompetensi/sub-competency-code', codeForm);
      notify(codeEditId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowCodeModal(false);
      fetchCodeData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };
  const handleDeleteCode = async (id: string, name: string) => {
    if (!confirm(`Hapus "${name}"?`)) return;
    try { await api.delete(`/hcm/job-kompetensi/sub-competency-code/${id}`); notify('Berhasil dihapus'); fetchCodeData(); } catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  // Data CRUD
  const openAddData = () => {
    setDataEditId(null);
    setDataForm({ code: '', name: '', description: '', sub_competency_code_id: '', proficiency_levels: '', is_active: true });
    setShowDataModal(true);
  };
  const openEditData = (item: any) => {
    setDataEditId(item.id);
    setDataForm({ code: item.code || '', name: item.name || '', description: item.description || '', sub_competency_code_id: item.sub_competency_code_id || '', proficiency_levels: item.proficiency_levels ? JSON.stringify(item.proficiency_levels) : '', is_active: item.is_active ?? true });
    setShowDataModal(true);
  };
  const handleSaveData = async () => {
    if (!dataForm.code.trim() || !dataForm.name.trim()) { notify('Kode dan Nama wajib diisi', false); return; }
    setSaving(true);
    try {
      let levels = null;
      if (dataForm.proficiency_levels.trim()) {
        try { levels = JSON.parse(dataForm.proficiency_levels); } catch { notify('Format proficiency levels tidak valid (JSON)', false); setSaving(false); return; }
      }
      const payload = { ...dataForm, proficiency_levels: levels };
      if (dataEditId) await api.put(`/hcm/job-kompetensi/sub-competency-data/${dataEditId}`, payload);
      else await api.post('/hcm/job-kompetensi/sub-competency-data', payload);
      notify(dataEditId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
      setShowDataModal(false);
      fetchSubData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };
  const handleDeleteData = async (id: string, name: string) => {
    if (!confirm(`Hapus "${name}"?`)) return;
    try { await api.delete(`/hcm/job-kompetensi/sub-competency-data/${id}`); notify('Berhasil dihapus'); fetchSubData(); } catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const getParentCodeName = (id: string) => parentCodeOptions.find((c: any) => c.id === id)?.name || '-';

  const tabBtn = (tab: 'code' | 'data', label: string) => (
    <button
      className="erp-btn"
      onClick={() => setActiveTab(tab)}
      style={{
        fontSize: 12, padding: '6px 16px',
        background: activeTab === tab ? '#2563eb' : 'transparent',
        color: activeTab === tab ? '#fff' : 'var(--text-main)',
        border: activeTab === tab ? '1px solid #2563eb' : '1px solid var(--border)',
        fontWeight: activeTab === tab ? 700 : 500,
      }}
    >{label}</button>
  );

  return (
    <div className="erp-page">
      <LoadingOverlay loading={activeTab === 'code' ? codeLoading : dataLoading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Sub Kompetensi</div>
          <div className="erp-topbar-sub">Kelola kode dan data sub kompetensi</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {tabBtn('code', 'Sub Competency Code')}
          {tabBtn('data', 'Sub Competency Data')}
        </div>
      </div>

      <div className="erp-scroll">
        {activeTab === 'code' && (
          <>
            <div style={{ display: 'flex', gap: 10, marginBottom: 12, alignItems: 'center' }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
                <input className="erp-input" style={{ paddingLeft: 30 }} placeholder="Cari sub competency code..." value={codeSearch} onChange={e => { setCodeSearch(e.target.value); setCodePage(1); }} />
              </div>
              {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAddCode}><Plus size={14} /> Tambah</button>}
            </div>
            <div className="erp-card">
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    <th style={{ width: 50 }}>No</th>
                    <th style={{ width: 120 }}>Kode</th>
                    <th>Nama</th>
                    <th>Deskripsi</th>
                    <th style={{ textAlign: 'center', width: 80 }}>Status</th>
                    <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {codeItems.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Layers size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p></td></tr>
                  ) : codeItems.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{(codePage - 1) * 20 + idx + 1}</td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</td>
                      <td style={{ fontWeight: 600 }}>{item.name}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-sub)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.description || '-'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                          {canUpdate && <button className="erp-btn-icon" onClick={() => openEditCode(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                          {canDelete && <button className="erp-btn-icon" onClick={() => handleDeleteCode(item.id, item.name)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-faint)' }}>
                <span>{codeTotal} data</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="erp-btn" disabled={codePage <= 1} onClick={() => setCodePage(p => p - 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Prev</button>
                  <span style={{ padding: '4px 8px' }}>Hal {codePage}/{codeTotalPages}</span>
                  <button className="erp-btn" disabled={codePage >= codeTotalPages} onClick={() => setCodePage(p => p + 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Next</button>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'data' && (
          <>
            <div style={{ display: 'flex', gap: 10, marginBottom: 12, alignItems: 'center' }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
                <input className="erp-input" style={{ paddingLeft: 30 }} placeholder="Cari sub competency data..." value={dataSearch} onChange={e => { setDataSearch(e.target.value); setDataPage(1); }} />
              </div>
              {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAddData}><Plus size={14} /> Tambah</button>}
            </div>
            <div className="erp-card">
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    <th style={{ width: 50 }}>No</th>
                    <th style={{ width: 120 }}>Kode</th>
                    <th>Nama</th>
                    <th>Sub Competency Code</th>
                    <th style={{ textAlign: 'center', width: 80 }}>Level</th>
                    <th style={{ textAlign: 'center', width: 80 }}>Status</th>
                    <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {dataItems.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Layers size={32} style={{ opacity: 0.2, marginBottom: 8 }} /><p>Belum ada data</p></td></tr>
                  ) : dataItems.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{(dataPage - 1) * 20 + idx + 1}</td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.code}</td>
                      <td style={{ fontWeight: 600 }}>{item.name}</td>
                      <td style={{ fontSize: 12 }}>{getParentCodeName(item.sub_competency_code_id)}</td>
                      <td style={{ textAlign: 'center', fontSize: 12 }}>
                        {item.proficiency_levels ? (Array.isArray(item.proficiency_levels) ? item.proficiency_levels.length : '✓') : '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                          {canUpdate && <button className="erp-btn-icon" onClick={() => openEditData(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                          {canDelete && <button className="erp-btn-icon" onClick={() => handleDeleteData(item.id, item.name)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-faint)' }}>
                <span>{dataTotal} data</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="erp-btn" disabled={dataPage <= 1} onClick={() => setDataPage(p => p - 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Prev</button>
                  <span style={{ padding: '4px 8px' }}>Hal {dataPage}/{dataTotalPages}</span>
                  <button className="erp-btn" disabled={dataPage >= dataTotalPages} onClick={() => setDataPage(p => p + 1)} style={{ fontSize: 11, padding: '4px 10px' }}>Next</button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Code Modal */}
      {showCodeModal && (
        <div className="erp-overlay" onClick={() => setShowCodeModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{codeEditId ? 'Edit' : 'Tambah'} Sub Competency Code</span>
              <button className="erp-btn-icon" onClick={() => setShowCodeModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={codeForm.code} onChange={e => setCodeForm({ ...codeForm, code: e.target.value })} placeholder="SC-001" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={codeForm.name} onChange={e => setCodeForm({ ...codeForm, name: e.target.value })} placeholder="Nama sub kompetensi" />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={3} value={codeForm.description} onChange={e => setCodeForm({ ...codeForm, description: e.target.value })} placeholder="Deskripsi..." />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={codeForm.is_active} onChange={e => setCodeForm({ ...codeForm, is_active: e.target.checked })} />
                  Aktif
                </label>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowCodeModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSaveCode} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Data Modal */}
      {showDataModal && (
        <div className="erp-overlay" onClick={() => setShowDataModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{dataEditId ? 'Edit' : 'Tambah'} Sub Competency Data</span>
              <button className="erp-btn-icon" onClick={() => setShowDataModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-field">
                <label className="erp-label">Sub Competency Code</label>
                <select className="erp-select" value={dataForm.sub_competency_code_id} onChange={e => setDataForm({ ...dataForm, sub_competency_code_id: e.target.value })}>
                  <option value="">-- Pilih --</option>
                  {parentCodeOptions.map((c: any) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                </select>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={dataForm.code} onChange={e => setDataForm({ ...dataForm, code: e.target.value })} placeholder="SD-001" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={dataForm.name} onChange={e => setDataForm({ ...dataForm, name: e.target.value })} placeholder="Nama" />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={2} value={dataForm.description} onChange={e => setDataForm({ ...dataForm, description: e.target.value })} placeholder="Deskripsi..." />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Proficiency Levels (JSON)</label>
                <textarea className="erp-textarea" rows={3} value={dataForm.proficiency_levels} onChange={e => setDataForm({ ...dataForm, proficiency_levels: e.target.value })} placeholder='[{"level":1,"label":"Beginner"}]' style={{ fontFamily: 'monospace', fontSize: 12 }} />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={dataForm.is_active} onChange={e => setDataForm({ ...dataForm, is_active: e.target.checked })} />
                  Aktif
                </label>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowDataModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSaveData} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

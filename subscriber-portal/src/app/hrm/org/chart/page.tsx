'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Loader2, Save, X, Edit, Trash2, Users } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import dynamic from 'next/dynamic';
import Select from 'react-select';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from "@/components/LoadingOverlay";
import styles from './org-chart.module.css';
import { usePerm } from '@/components/PermissionGate';

const OrgChartCanvas = dynamic(() => import('./OrgChartCanvas'), {
  ssr: false,
  loading: () => <div className="erp-empty"><Loader2 className="erp-spin" size={24} /></div>
});

type TabType = 'canvas' | 'positions' | 'departments';

const TAB_CONFIG: Record<TabType, { label: string; color: string }> = {
  canvas:      { label: 'Bagan Organisasi (Canvas)', color: '#6366f1' },
  positions:   { label: 'Daftar Jabatan', color: '#f59e0b' },
  departments: { label: 'Daftar Departemen', color: '#10b981' },
};

export default function OrgChartPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/org/chart');
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState<{ nodes: any[]; edges: any[] }>({ nodes: [], edges: [] });
  
  const [departments, setDepartments] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);

  const [activeTab, setActiveTab] = useState<TabType>('canvas');
  
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'department' | 'position' | 'assign'>('department');
  const [formData, setFormData] = useState<any>({});
  
  const { showToast } = useToast();

  const fetchChartData = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/hrm/org/chart-data');
      if (res) {
        setChartData(res);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllData = async () => {
    try {
      setLoading(true);
      try {
        await apiRequest('/hrm/org/migrate-positions', { method: 'GET' });
      } catch (e) {
        // ignore errors from migration
      }

      const [deptRes, posRes, empRes] = await Promise.all([
        apiRequest('/hrm/org/departments'),
        apiRequest('/hrm/org/positions'),
        apiRequest('/hrm/employees?limit=1000')
      ]);
      if (deptRes) setDepartments(deptRes);
      if (posRes) setPositions(posRes);
      if (empRes && empRes.items) setEmployees(empRes.items);
      await fetchChartData();
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const handleNodeClick = (node: any) => {
    setFormData({
      id: node.id,
      title: node.data.label,
      employee_ids: node.data.employee_ids || []
    });
    setModalType('assign');
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      let endpoint = '';
      let method = formData.id && modalType !== 'assign' ? 'PUT' : 'POST';
      let payload = { ...formData };
      
      if (modalType === 'department') {
        endpoint = `/hrm/org/departments${formData.id ? `/${formData.id}` : ''}`;
      } else if (modalType === 'position') {
        endpoint = `/hrm/org/positions${formData.id ? `/${formData.id}` : ''}`;
      } else if (modalType === 'assign') {
        endpoint = `/hrm/org/positions/${formData.id}`;
        method = 'PUT';
        payload = { employee_ids: formData.employee_ids };
      }

      await apiRequest(endpoint, { method, body: JSON.stringify(payload) });
      showToast('Berhasil disimpan', 'success');
      setModalOpen(false);
      setFormData({});
      fetchAllData();
    } catch (error: any) {
      showToast(error.message || 'Gagal menyimpan', 'error');
    }
  };

  const handleDelete = async (type: 'department' | 'position', id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus data ini?')) return;
    try {
      await apiRequest(`/hrm/org/${type}s/${id}`, { method: 'DELETE' });
      showToast('Berhasil dihapus', 'success');
      fetchAllData();
    } catch (error: any) {
      showToast(error.message || 'Gagal menghapus', 'error');
    }
  };

  const handleSaveLayout = async (currentNodes: any[]) => {
    try {
      const layoutData = currentNodes.map(n => ({
        id: n.id,
        pos_x: n.position.x,
        pos_y: n.position.y
      }));
      await apiRequest('/hrm/org/positions/layout', {
        method: 'PUT',
        body: JSON.stringify(layoutData)
      });
      showToast('Layout berhasil disimpan', 'success');
      fetchAllData();
    } catch (error: any) {
      showToast(error.message || 'Gagal menyimpan layout', 'error');
    }
  };

  const employeeDeptMap: Record<string, string> = {};
  positions.forEach((pos: any) => {
    const dept = departments.find((d: any) => d.id === pos.department_id);
    if (dept) {
      (pos.employee_ids || []).forEach((eid: string) => {
        employeeDeptMap[eid] = dept.name;
      });
    }
  });

  const employeeOptions = employees.map((e: any) => ({
    value: e.id,
    label: `${e.emp_number} - ${e.name}`,
    emp_number: e.emp_number,
    name: e.name,
    department: employeeDeptMap[e.id] || ''
  }));
  const departmentOptions = departments.map(d => ({ value: d.id, label: d.name }));
  const positionOptions = positions.filter(p => p.id !== formData.id).map(p => ({ value: p.id, label: p.title }));

  return (
<div className={styles.container}>
        
        {/* Tabs */}
        <div className={styles.toolbar} style={{ paddingBottom: 0 }}>
          <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e2e8f0', width: '100%' }}>
            {(Object.keys(TAB_CONFIG) as TabType[]).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '8px 14px',
                  fontSize: 12,
                  fontWeight: 600,
                  border: 'none',
                  background: 'none',
                  borderBottom: activeTab === tab ? `2px solid ${TAB_CONFIG[tab].color}` : '2px solid transparent',
                  color: activeTab === tab ? TAB_CONFIG[tab].color : '#64748b',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s',
                  marginBottom: -1,
                }}
              >
                {TAB_CONFIG[tab].label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className={`${styles.gridContent} relative`}>
          <LoadingOverlay loading={loading} text="Memuat data..." />
          {activeTab === 'canvas' ? (
            <div className={styles.tableWrapper} style={{ height: 'calc(100vh - 250px)' }}>
               <OrgChartCanvas initialNodes={chartData.nodes} initialEdges={chartData.edges} onNodeClick={handleNodeClick} onSaveLayout={handleSaveLayout} />
            </div>
          ) : activeTab === 'positions' ? (
            <div className={styles.tableWrapper}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px', borderBottom: '1px solid #f1f5f9' }}>
                {canCreate && (
                  <button 
                    onClick={() => { setModalType('position'); setFormData({}); setModalOpen(true); }} 
                    className={styles.btnPrimary} 
                    style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                  >
                    <Plus size={15} /> Jabatan
                  </button>
                )}
              </div>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nama Jabatan</th>
                    <th>Departemen</th>
                    <th>Atasan</th>
                    <th>Karyawan (Penyokong)</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map(pos => (
                    <tr key={pos.id}>
                      <td style={{ fontWeight: 500, color: '#0f172a' }}>{pos.title}</td>
                      <td>{departments.find(d => d.id === pos.department_id)?.name || '-'}</td>
                      <td>{positions.find(p => p.id === pos.parent_id)?.title || '-'}</td>
                      <td>
                        {pos.employee_name ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Users size={14} color="#94a3b8"/>
                            <span style={{ fontSize: 13, fontWeight: 500 }}>{pos.employee_name}</span>
                          </div>
                        ) : <span style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: 13 }}>Kosong</span>}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                          {canUpdate && (
                            <button 
                              onClick={() => { setFormData(pos); setModalType('position'); setModalOpen(true); }} 
                              className={styles.btnSecondary}
                              style={{ padding: '6px' }}
                            >
                              <Edit size={14}/>
                            </button>
                          )}
                          {canDelete && (
                            <button 
                              onClick={() => handleDelete('position', pos.id)} 
                              className={styles.btnSecondary}
                              style={{ padding: '6px', color: '#ef4444', borderColor: '#fee2e2' }}
                            >
                              <Trash2 size={14}/>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {positions.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: '32px 0', color: '#94a3b8' }}>Belum ada data jabatan</td></tr>}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px', borderBottom: '1px solid #f1f5f9' }}>
                {canCreate && (
                  <button 
                    onClick={() => { setModalType('department'); setFormData({}); setModalOpen(true); }} 
                    className={styles.btnPrimary} 
                    style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                  >
                    <Plus size={15} /> Departemen
                  </button>
                )}
              </div>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nama Departemen</th>
                    <th>Deskripsi</th>
                    <th>Induk Departemen</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map(dept => (
                    <tr key={dept.id}>
                      <td style={{ fontWeight: 500, color: '#0f172a' }}>{dept.name}</td>
                      <td style={{ color: '#64748b' }}>{dept.description || '-'}</td>
                      <td>{departments.find(d => d.id === dept.parent_id)?.name || '-'}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                          {canUpdate && (
                            <button 
                              onClick={() => { setFormData(dept); setModalType('department'); setModalOpen(true); }} 
                              className={styles.btnSecondary}
                              style={{ padding: '6px' }}
                            >
                              <Edit size={14}/>
                            </button>
                          )}
                          {canDelete && (
                            <button 
                              onClick={() => handleDelete('department', dept.id)} 
                              className={styles.btnSecondary}
                              style={{ padding: '6px', color: '#ef4444', borderColor: '#fee2e2' }}
                            >
                              <Trash2 size={14}/>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {departments.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', padding: '32px 0', color: '#94a3b8' }}>Belum ada data departemen</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* MODAL */}
        {modalOpen && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 16, backgroundColor: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(4px)'
          }}>
            <div style={{
              backgroundColor: 'white', borderRadius: 12, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              width: '100%', maxWidth: 500, display: 'flex', flexDirection: 'column', maxHeight: '90vh', overflow: 'hidden'
            }}>
              <div style={{
                padding: '16px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                backgroundColor: '#f8fafc'
              }}>
                <h3 style={{ fontWeight: 600, color: '#0f172a', margin: 0, fontSize: 16 }}>
                  {modalType === 'department' ? (formData.id ? 'Edit Departemen' : 'Tambah Departemen') :
                   modalType === 'position' ? (formData.id ? 'Edit Jabatan' : 'Tambah Jabatan') :
                   `Tetapkan Karyawan - ${formData.title}`}
                </h3>
                <button onClick={() => setModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 4 }}>
                  <X size={20}/>
                </button>
              </div>
              
              <div style={{ padding: 24, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                {modalType === 'department' && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Nama Departemen</label>
                      <input type="text" className="erp-input" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Cth: IT Development" />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Deskripsi</label>
                      <textarea className="erp-input" style={{ minHeight: 100 }} value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Deskripsi opsional..." />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Induk Departemen</label>
                      <Select
                        options={[{ value: '', label: '- Tidak ada (Root) -' }, ...departmentOptions.filter(d => d.value !== formData.id)]}
                        value={departmentOptions.find(d => d.value === formData.parent_id) || { value: '', label: '- Tidak ada (Root) -' }}
                        onChange={(opt: any) => setFormData({...formData, parent_id: opt?.value || null})}
                        isSearchable
                        menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                        menuPosition="fixed"
                        placeholder="Cari departemen..."
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderColor: '#cbd5e1',
                            '&:hover': { borderColor: '#94a3b8' },
                            boxShadow: 'none',
                            fontSize: 13,
                            minHeight: '36px'
                          }),
                          menuPortal: (base) => ({ ...base, zIndex: 99999 })
                        }}
                      />
                    </div>
                  </>
                )}
                
                {modalType === 'position' && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Nama Jabatan</label>
                      <input type="text" className="erp-input" value={formData.title || ''} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="Cth: Frontend Engineer" />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Departemen</label>
                      <Select
                        options={[{ value: '', label: '- Pilih Departemen -' }, ...departmentOptions]}
                        value={departmentOptions.find(d => d.value === formData.department_id) || null}
                        onChange={(opt: any) => setFormData({...formData, department_id: opt?.value || null})}
                        isClearable
                        isSearchable
                        menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                        menuPosition="fixed"
                        placeholder="Cari departemen..."
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderColor: '#cbd5e1',
                            '&:hover': { borderColor: '#94a3b8' },
                            boxShadow: 'none',
                            fontSize: 13,
                            minHeight: '36px'
                          }),
                          menuPortal: (base) => ({ ...base, zIndex: 99999 })
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Atasan Langsung (Reports To)</label>
                      <Select
                        options={[{ value: '', label: '- Pucuk Pimpinan (Root) -' }, ...positionOptions]}
                        value={positionOptions.find(p => p.value === formData.parent_id) || null}
                        onChange={(opt: any) => setFormData({...formData, parent_id: opt?.value || null})}
                        isClearable
                        isSearchable
                        menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                        menuPosition="fixed"
                        placeholder="Cari jabatan..."
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderColor: '#cbd5e1',
                            '&:hover': { borderColor: '#94a3b8' },
                            boxShadow: 'none',
                            fontSize: 13,
                            minHeight: '36px'
                          }),
                          menuPortal: (base) => ({ ...base, zIndex: 99999 })
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Standar Operasional Prosedur (SOP)</label>
                      <textarea className="erp-input" style={{ minHeight: 120, resize: 'vertical' }} value={formData.sop_text || ''} onChange={e => setFormData({...formData, sop_text: e.target.value})} placeholder="Deskripsi tugas dan SOP untuk jabatan ini..." />
                    </div>
                  </>
                )}
  
                {modalType === 'assign' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>Pilih Karyawan untuk menempati "{formData.title}"</label>
                    <Select
                      isMulti
                      options={employeeOptions}
                      value={employeeOptions.filter(o => (formData.employee_ids || []).includes(o.value))}
                      onChange={(vals: any) => setFormData({...formData, employee_ids: vals ? vals.map((v: any) => v.value) : []})}
                      filterOption={(option: any, inputValue: string) => {
                        if (inputValue.length < 3) return true;
                        const search = inputValue.toLowerCase();
                        return (
                          (option.data.emp_number || '').toLowerCase().includes(search) ||
                          (option.data.name || '').toLowerCase().includes(search)
                        );
                      }}
                      formatOptionLabel={(option: any) => (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontWeight: 500, fontSize: 12 }}>{option.emp_number} - {option.name}</span>
                          {option.department && (
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>{option.department}</span>
                          )}
                        </div>
                      )}
                      isSearchable
                      menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                      menuPosition="fixed"
                      placeholder="Ketik min. 3 karakter untuk mencari..."
                      styles={{
                        control: (base) => ({
                          ...base,
                          borderColor: '#cbd5e1',
                          '&:hover': { borderColor: '#94a3b8' },
                          boxShadow: 'none',
                          fontSize: 13,
                          minHeight: '36px'
                        }),
                        menuPortal: (base) => ({ ...base, zIndex: 99999 })
                      }}
                    />
                    <p style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>Karyawan yang dipilih akan tampil di bagan organisasi pada posisi ini.</p>
                  </div>
                )}
              </div>
  
              <div style={{
                padding: '16px 24px', borderTop: '1px solid #f1f5f9', backgroundColor: '#f8fafc',
                display: 'flex', justifyContent: 'flex-end', gap: 8
              }}>
                <button onClick={() => setModalOpen(false)} className={styles.btnSecondary}>Batal</button>
                <button onClick={handleSave} className={styles.btnPrimary} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Save size={15} /> Simpan
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
);
}

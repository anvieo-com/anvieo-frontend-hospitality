'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { AlertTriangle, Edit, Loader2, Plus, RefreshCw, Save, Trash2, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import Select from '@/components/ThemedSelect';
import { useEmployees } from '@/components/EmployeeSelect';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { buildOrgTree, withDescendants, type OrgDepartment, type OrgPosition, type OrgView, type TreeNode } from './orgTree';

const OrgChartCanvas = dynamic(() => import('./OrgChartCanvas'), {
  ssr: false,
  loading: () => <div className="erp-empty"><Loader2 className="erp-spin" size={24} /></div>,
});

type Tab = 'canvas' | 'positions' | 'departments';
type Option = { value: string; label: string };
type Form =
  | { kind: 'department'; id?: string; name: string; description: string; parent_id: string }
  | { kind: 'position'; id?: string; title: string; department_id: string; parent_id: string; employee_ids: string[]; sop_text: string };

const TABS: Record<Tab, string> = { canvas: 'Bagan Organisasi', positions: 'Daftar Jabatan', departments: 'Daftar Departemen' };

const selectProps = {
  isSearchable: true,
  menuPortalTarget: typeof document !== 'undefined' ? document.body : undefined,
  menuPosition: 'fixed' as const,
  noOptionsMessage: () => 'Tidak ada data',
  styles: {
    control: (base: any) => ({ ...base, borderColor: 'var(--border-strong)', boxShadow: 'none', fontSize: 13, minHeight: 36 }),
    menuPortal: (base: any) => ({ ...base, zIndex: 99999 }),
  },
};

export default function OrgChartPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/org/chart');
  const { showToast } = useToast();
  const { employees } = useEmployees();
  const [tab, setTab] = useState<Tab>('canvas');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState('');
  const [departments, setDepartments] = useState<OrgDepartment[]>([]);
  const [positions, setPositions] = useState<OrgPosition[]>([]);
  const [view, setView] = useState<OrgView>('department');
  const [departmentId, setDepartmentId] = useState('');
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [hotelName, setHotelName] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [departmentRows, positionRows] = await Promise.all([api.get('/hrm/org/departments'), api.get('/hrm/org/positions')]);
      setDepartments(departmentRows || []);
      setPositions(positionRows || []);
      setFailed('');
    } catch (error) {
      setFailed(apiErrorMessage(error, 'Struktur organisasi gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Tautan dari Daftar Jabatan di HCM membuka tabnya langsung.
    const wanted = new URLSearchParams(window.location.search).get('tab');
    if (wanted && wanted in TABS) setTab(wanted as Tab);
    api.get('/workspace/config').then((config) => setHotelName(config?.tenant?.name || '')).catch(() => {});
    fetchData();
  }, [fetchData]);

  const departmentName = useCallback((id?: string | null) => departments.find((d) => d.id === id)?.name || '', [departments]);
  const tree = useMemo(
    () => buildOrgTree(departments, positions, view, departmentId, hotelName || 'Struktur Organisasi'),
    [departments, positions, view, departmentId, hotelName],
  );
  const withoutBoss = positions.filter((p) => !p.parent_id).length;

  const openDepartment = useCallback((d?: OrgDepartment) => setForm({
    kind: 'department', id: d?.id, name: d?.name || '', description: d?.description || '', parent_id: d?.parent_id || '',
  }), []);
  const openPosition = useCallback((p?: OrgPosition) => setForm({
    kind: 'position', id: p?.id, title: p?.title || '', department_id: p?.department_id || '', parent_id: p?.parent_id || '',
    employee_ids: p?.employee_ids || [], sop_text: p?.sop_text || '',
  }), []);

  // Departemen di bagan membuka bagan departemen itu; jabatan membuka datanya.
  const canOpen = useCallback((item: TreeNode) => (
    item.kind === 'department' ? !!item.recordId && item.recordId !== departmentId : item.kind === 'position' && canUpdate
  ), [departmentId, canUpdate]);
  const openCard = useCallback((item: TreeNode) => {
    if (item.kind === 'department') setDepartmentId(item.recordId || '');
    else openPosition(positions.find((p) => p.id === item.recordId));
  }, [positions, openPosition]);

  const save = async () => {
    if (!form) return;
    setSaving(true);
    const { kind, id, ...values } = form;
    const payload = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value === '' ? null : value]));
    try {
      const url = `/hrm/org/${kind}s${id ? `/${id}` : ''}`;
      await (id ? api.put(url, payload) : api.post(url, payload));
      showToast('Berhasil disimpan', 'success');
      setForm(null);
      fetchData();
    } catch (error) {
      showToast(apiErrorMessage(error, 'Gagal menyimpan'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (kind: Form['kind'], id: string, name: string) => {
    if (!confirm(`Hapus ${kind === 'department' ? 'departemen' : 'jabatan'} "${name}"?`)) return;
    try {
      await api.delete(`/hrm/org/${kind}s/${id}`);
      showToast('Berhasil dihapus', 'success');
      if (id === departmentId) setDepartmentId('');
      fetchData();
    } catch (error) {
      showToast(apiErrorMessage(error, 'Gagal menghapus'), 'error');
    }
  };

  const picker = (value: string, options: Option[], onChange: (id: string) => void, placeholder: string) => (
    <Select {...selectProps} isClearable options={options} value={options.find((o) => o.value === value) || null}
      onChange={(option) => onChange((option as Option | null)?.value || '')} placeholder={placeholder} />
  );
  // Diri sendiri dan bawahannya tidak bisa menjadi atasan.
  const parentOptions = (): Option[] => {
    if (!form) return [];
    const rows = form.kind === 'department' ? departments : positions;
    const blocked = form.id ? withDescendants(rows, form.id) : new Set<string>();
    return form.kind === 'department'
      ? departments.filter((d) => !blocked.has(d.id)).map((d) => ({ value: d.id, label: d.name }))
      : positions.filter((p) => !blocked.has(p.id))
        .map((p) => ({ value: p.id, label: [p.title, departmentName(p.department_id)].filter(Boolean).join(' · ') }));
  };
  const departmentOptions = departments.map((d) => ({ value: d.id, label: d.name }));
  // Karyawan nonaktif yang masih menempati jabatan ini tetap terlihat di isiannya.
  const holders = form?.kind === 'position' ? positions.find((p) => p.id === form.id)?.employees || [] : [];
  const employeeOptions = [...employees, ...holders.filter((h) => !employees.some((e) => e.id === h.id))]
    .map((e) => ({ value: e.id, label: [e.emp_number, e.name].filter(Boolean).join(' - ') }));

  const actions = (kind: Form['kind'], id: string, name: string, edit: () => void) => (
    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
      <div style={{ display: 'inline-flex', gap: 6 }}>
        {canUpdate && <button className="erp-btn-icon" title={`Ubah ${name}`} onClick={edit}><Edit size={14} /></button>}
        {canDelete && <button className="erp-btn-icon erp-btn-icon-danger" title={`Hapus ${name}`} onClick={() => remove(kind, id, name)}><Trash2 size={14} /></button>}
      </div>
    </td>
  );

  return (
    <div className="erp-page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '8px 16px', background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <div role="tablist" style={{ display: 'flex', gap: 4, marginRight: 'auto' }}>
          {(Object.keys(TABS) as Tab[]).map((key) => (
            <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} style={{
              padding: '8px 14px', fontSize: 12.5, fontWeight: 600, border: 'none', background: 'none', cursor: 'pointer',
              color: tab === key ? 'var(--brand)' : 'var(--text-sub)', borderBottom: `2px solid ${tab === key ? 'var(--brand)' : 'transparent'}`,
            }}>{TABS[key]}</button>
          ))}
        </div>
        {tab === 'canvas' && (
          <>
            <select className="erp-select" style={{ width: 190 }} aria-label="Susunan bagan" value={view} onChange={(e) => setView(e.target.value as OrgView)}>
              <option value="department">Per departemen</option>
              <option value="reporting">Garis atasan jabatan</option>
            </select>
            <select className="erp-select" style={{ width: 200 }} aria-label="Departemen" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">Semua departemen</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </>
        )}
        {tab === 'positions' && canCreate && <button className="erp-btn erp-btn-primary" onClick={() => openPosition()}><Plus size={14} /> Jabatan</button>}
        {tab === 'departments' && canCreate && <button className="erp-btn erp-btn-primary" onClick={() => openDepartment()}><Plus size={14} /> Departemen</button>}
        <button className="erp-btn-icon" title="Muat ulang" onClick={fetchData}><RefreshCw size={14} /></button>
      </div>

      {tab === 'canvas' && !loading && view === 'reporting' && withoutBoss > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', fontSize: 12, color: 'var(--text-sub)', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
          <AlertTriangle size={14} />
          <span>{withoutBoss} dari {positions.length} jabatan belum punya atasan, jadi masih berdiri sendiri. Klik jabatannya untuk mengisi atasan langsung.</span>
        </div>
      )}

      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', position: 'relative', background: 'var(--surface)' }}>
        <LoadingOverlay loading={loading} text="Memuat data..." />
        {failed ? (
          <div className="erp-empty"><AlertTriangle size={28} /><span>{failed}</span></div>
        ) : tab === 'canvas' ? (
          departments.length + positions.length > 0
            ? <OrgChartCanvas tree={tree} view={view} canOpen={canOpen} onOpen={openCard} />
            : !loading && <div className="erp-empty">Belum ada departemen atau jabatan.</div>
        ) : tab === 'positions' ? (
          <table className="erp-table">
            <thead><tr><th>Nama Jabatan</th><th>Departemen</th><th>Atasan Langsung</th><th>Karyawan</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
            <tbody>
              {positions.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.title}</td>
                  <td>{departmentName(p.department_id) || '-'}</td>
                  <td>{positions.find((boss) => boss.id === p.parent_id)?.title || '-'}</td>
                  <td>{p.employees.map((e) => e.name).join(', ') || <em style={{ color: 'var(--text-faint)' }}>Belum terisi</em>}</td>
                  {actions('position', p.id, p.title, () => openPosition(p))}
                </tr>
              ))}
              {!positions.length && !loading && <tr><td colSpan={5} style={{ textAlign: 'center' }}>Belum ada data jabatan</td></tr>}
            </tbody>
          </table>
        ) : (
          <table className="erp-table">
            <thead><tr><th>Nama Departemen</th><th>Deskripsi</th><th>Induk Departemen</th><th>Jabatan</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontWeight: 600 }}>{d.name}</td>
                  <td>{d.description || '-'}</td>
                  <td>{departmentName(d.parent_id) || '-'}</td>
                  <td>{positions.filter((p) => p.department_id === d.id).length}</td>
                  {actions('department', d.id, d.name, () => openDepartment(d))}
                </tr>
              ))}
              {!departments.length && !loading && <tr><td colSpan={5} style={{ textAlign: 'center' }}>Belum ada data departemen</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      {form && (
        <div className="erp-modal-overlay" onClick={() => !saving && setForm(null)}>
          <div className="erp-modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{form.id ? 'Ubah' : 'Tambah'} {form.kind === 'department' ? 'Departemen' : 'Jabatan'}</span>
              <button className="erp-modal-close" onClick={() => setForm(null)}><X size={18} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {form.kind === 'department' ? (
                <>
                  <div className="erp-field">
                    <label className="erp-label">Nama Departemen</label>
                    <input className="erp-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Front Office" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Induk Departemen</label>
                    {picker(form.parent_id, parentOptions(), (id) => setForm({ ...form, parent_id: id }), 'Tidak ada (departemen utama)')}
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Deskripsi</label>
                    <textarea className="erp-input erp-textarea" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  </div>
                </>
              ) : (
                <>
                  <div className="erp-field">
                    <label className="erp-label">Nama Jabatan</label>
                    <input className="erp-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Contoh: Front Desk Agent" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Departemen</label>
                    {picker(form.department_id, departmentOptions, (id) => setForm({ ...form, department_id: id }), 'Pilih departemen...')}
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Atasan Langsung</label>
                    {picker(form.parent_id, parentOptions(), (id) => setForm({ ...form, parent_id: id }), 'Tidak ada (pucuk pimpinan)')}
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Karyawan</label>
                    <Select {...selectProps} isMulti options={employeeOptions}
                      value={employeeOptions.filter((o) => form.employee_ids.includes(o.value))}
                      onChange={(options) => setForm({ ...form, employee_ids: (options as readonly Option[]).map((o) => o.value) })}
                      placeholder="Cari NIP atau nama..." />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Standar Operasional Prosedur (SOP)</label>
                    <textarea className="erp-input erp-textarea" rows={4} value={form.sop_text} onChange={(e) => setForm({ ...form, sop_text: e.target.value })} />
                  </div>
                </>
              )}
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn erp-btn-secondary" onClick={() => setForm(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={save} disabled={saving}><Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

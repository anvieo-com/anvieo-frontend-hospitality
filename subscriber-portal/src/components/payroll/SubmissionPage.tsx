'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { CheckCircle, Edit2, Loader2, Plus, Trash2, X, XCircle } from 'lucide-react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import { type Column, DataTable, employeeColumn, type Notify, PageShell, ReasonModal, rupiah, SearchBox, StatusBadge, statusLabel, useNotice } from './shared';

interface Props<F extends { employee_id: string }> {
  title: string;
  subtitle: string;
  noun: string;
  menu: string;
  endpoint: string;
  columns: Column[];
  emptyForm: F;
  toForm: (row: any) => F;
  toPayload: (form: F) => Record<string, unknown>;
  validate: (form: F) => string | null;
  fields: (form: F, set: (changes: Partial<F>) => void) => ReactNode;
  tools?: (ctx: { reload: () => void; notify: Notify; canCreate: boolean }) => ReactNode;
}

/** Lembur, bonus, dan rapel: ajukan, setujui atau tolak, lalu ikut payroll run berikutnya. */
export default function SubmissionPage<F extends { employee_id: string }>(p: Props<F>) {
  const { canCreate, canUpdate, canDelete } = usePerm(p.menu);
  const approver = usePerm('/payroll/persetujuan/payroll-run');
  const canApprove = approver.canCreate || approver.canUpdate;
  const { employees } = useEmployees();
  const [notice, notify] = useNotice();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<{ id: number | null; form: F } | null>(null);
  const [rejecting, setRejecting] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const { endpoint } = p;

  const load = useCallback(async () => {
    try {
      setRows(await apiRequest<any[]>(endpoint));
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal memuat data'), 'error');
    } finally {
      setLoading(false);
    }
  }, [endpoint, notify]);
  useEffect(() => { load(); }, [load]);

  const send = async (path: string, method: string, done: string, body?: unknown) => {
    setBusy(true);
    try {
      await apiRequest(`${endpoint}${path}`, { method, body: body === undefined ? undefined : JSON.stringify(body) });
      notify(done);
      setEditing(null);
      setRejecting(null);
      load();
    } catch (e) {
      notify(apiErrorMessage(e, `Gagal memproses ${p.noun}`), 'error');
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!editing) return;
    const problem = editing.form.employee_id ? p.validate(editing.form) : 'Karyawan wajib dipilih';
    if (problem) { notify(problem, 'error'); return; }
    send(editing.id ? `/${editing.id}` : '', editing.id ? 'PUT' : 'POST', 'Data disimpan, menunggu persetujuan', p.toPayload(editing.form));
  };

  const shown = rows.filter(r =>
    (!status || r.status === status) && (r.employee_name || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <PageShell
      title={p.title} subtitle={p.subtitle} notice={notice}
      tools={<>
        <SearchBox value={search} onChange={setSearch} />
        <select className="erp-select" value={status} onChange={e => setStatus(e.target.value)} style={{ width: 150 }} aria-label="Saring status">
          <option value="">Semua status</option>
          {['PENDING', 'APPROVED', 'REJECTED', 'PAID'].map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
        {p.tools?.({ reload: load, notify, canCreate })}
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={() => setEditing({ id: null, form: p.emptyForm })}><Plus size={14} /> Tambah</button>}
      </>}
      footer={<><span>{shown.length} data {p.noun}</span><strong>Total: {rupiah(shown.filter(r => r.status !== 'REJECTED').reduce((s, r) => s + r.amount, 0))}</strong></>}
    >
      <div className="erp-card">
        <DataTable
          loading={loading} rows={shown} empty={`Belum ada data ${p.noun}`}
          columns={[employeeColumn, ...p.columns, { label: 'Status', align: 'center', render: row => <StatusBadge row={row} /> }]}
          actions={row => {
            const open = row.status === 'PENDING' || row.status === 'REJECTED';
            return (
              <>
                {canApprove && row.status === 'PENDING' && (
                  <button className="erp-btn-icon" title="Setujui" disabled={busy} onClick={() => send(`/${row.id}/approve`, 'POST', `${p.title} disetujui`)}><CheckCircle size={15} color="#16a34a" /></button>
                )}
                {canApprove && !row.payroll_run_id && (row.status === 'PENDING' || row.status === 'APPROVED') && (
                  <button className="erp-btn-icon" title="Tolak" disabled={busy} onClick={() => setRejecting(row)}><XCircle size={15} color="#dc2626" /></button>
                )}
                {canUpdate && open && <button className="erp-btn-icon" title="Ubah" onClick={() => setEditing({ id: row.id, form: p.toForm(row) })}><Edit2 size={13} color="#3b82f6" /></button>}
                {canDelete && open && (
                  <button className="erp-btn-icon" title="Hapus" onClick={() => { if (confirm(`Hapus data ${p.noun} ${row.employee_name}?`)) send(`/${row.id}`, 'DELETE', 'Data dihapus'); }}><Trash2 size={13} color="#ef4444" /></button>
                )}
              </>
            );
          }}
        />
      </div>

      {editing && (
        <div className="erp-overlay" onClick={() => setEditing(null)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editing.id ? 'Ubah' : 'Tambah'} {p.title}</span>
              <button className="erp-btn-icon" onClick={() => setEditing(null)} title="Tutup"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "grid", gap: 14 }}>
              <div className="erp-field">
                <label className="erp-label">Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
                <EmployeeSelect employees={employees} value={editing.form.employee_id} onChange={id => setEditing({ ...editing, form: { ...editing.form, employee_id: id } })} />
              </div>
              {p.fields(editing.form, changes => setEditing(now => now && { ...now, form: { ...now.form, ...changes } }))}
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setEditing(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={save} disabled={busy}>{busy && <Loader2 size={14} className="erp-spin" />} Simpan</button>
            </div>
          </div>
        </div>
      )}
      {rejecting && (
        <ReasonModal title={`Tolak ${p.noun} ${rejecting.employee_name}`} busy={busy} onClose={() => setRejecting(null)}
          onSubmit={reason => send(`/${rejecting.id}/reject?reason=${encodeURIComponent(reason)}`, 'POST', `${p.title} ditolak`)} />
      )}
    </PageShell>
  );
}

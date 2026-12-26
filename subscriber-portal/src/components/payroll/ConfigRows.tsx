'use client';

import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { type Column, DataTable, PageShell, useNotice } from './shared';

interface Props<F> {
  title: string;
  subtitle: string;
  menu: string;
  endpoint: string;
  empty: string;
  columns: Column[];
  emptyForm: F;
  toForm: (row: any) => F;
  toPayload: (form: F) => Record<string, unknown>;
  validate: (form: F) => string | null;
  fields: (form: F, set: (changes: Partial<F>) => void) => ReactNode;
}

/** Tabel aturan (satu baris per aturan) dengan tambah, ubah, dan hapus. */
export default function ConfigRows<F>(p: Props<F>) {
  const { canCreate, canUpdate, canDelete } = usePerm(p.menu);
  const [notice, notify] = useNotice();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<{ id: number | null; form: F } | null>(null);
  const [busy, setBusy] = useState(false);
  const { endpoint } = p;

  const load = useCallback(async () => {
    try {
      setRows(await apiRequest<any[]>(endpoint));
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal memuat konfigurasi'), 'error');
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
      load();
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal menyimpan konfigurasi'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!editing) return;
    const problem = p.validate(editing.form);
    if (problem) { notify(problem, 'error'); return; }
    send(editing.id ? `/${editing.id}` : '', editing.id ? 'PUT' : 'POST', 'Konfigurasi disimpan', p.toPayload(editing.form));
  };

  return (
    <PageShell title={p.title} subtitle={p.subtitle} notice={notice} footer={<span>{rows.length} aturan</span>}
      tools={canCreate && <button className="erp-btn erp-btn-primary" onClick={() => setEditing({ id: null, form: p.emptyForm })}><Plus size={14} /> Tambah</button>}>
      <div className="erp-card">
        <DataTable loading={loading} rows={rows} empty={p.empty} columns={p.columns} actions={row => (
          <>
            {canUpdate && <button className="erp-btn-icon" title="Ubah" onClick={() => setEditing({ id: row.id, form: p.toForm(row) })}><Edit2 size={13} color="#3b82f6" /></button>}
            {canDelete && <button className="erp-btn-icon" title="Hapus" disabled={busy} onClick={() => { if (confirm('Hapus aturan ini?')) send(`/${row.id}`, 'DELETE', 'Aturan dihapus'); }}><Trash2 size={13} color="#ef4444" /></button>}
          </>
        )} />
      </div>
      {editing && (
        <div className="erp-overlay" onClick={() => setEditing(null)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editing.id ? 'Ubah' : 'Tambah'} aturan</span>
              <button className="erp-btn-icon" onClick={() => setEditing(null)} title="Tutup"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: 'grid', gap: 14 }}>
              {p.fields(editing.form, changes => setEditing(now => now && { ...now, form: { ...now.form, ...changes } }))}
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setEditing(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={save} disabled={busy}>Simpan</button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}

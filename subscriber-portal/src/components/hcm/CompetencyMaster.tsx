'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

type Row = { id: string; code: string; name: string; description?: string; is_active?: boolean; items?: Weight[] } & Record<string, unknown>;
type Weight = { id: string; weight_percentage: number } & Record<string, unknown>;
type Choice = { field: string; label: string; source: string };
type Props = { slug: string; title: string; parent: Choice; extra?: Choice; item?: Choice };
type Form = { code: string; name: string; description: string; is_active: boolean } & Record<string, string | boolean>;
const emptyForm: Form = { code: '', name: '', description: '', is_active: true };
const base = '/hcm/job-kompetensi';

export default function CompetencyMaster({ slug, title, parent, extra, item }: Props) {
  const path = `${base}/${slug}`;
  const { canCreate, canUpdate, canDelete } = usePerm(path);
  const [rows, setRows] = useState<Row[]>([]);
  const [options, setOptions] = useState<Record<string, Row[]>>({});
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [record, setRecord] = useState<Row | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [detail, setDetail] = useState<Row | null>(null);
  const [selection, setSelection] = useState('');
  const [weight, setWeight] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20', search });
      const result = await api.get(`${path}?${params}`);
      setRows(result.data);
      setPages(result.total_pages);
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal memuat data kompetensi.'));
    } finally {
      setLoading(false);
    }
  }, [path, page, search]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const fields = [parent, extra, item].filter((value): value is Choice => Boolean(value));
    Promise.all(fields.map(async field => {
      const result = await api.get(`${base}/${field.source}?limit=100`);
      return [field.field, result.data as Row[]] as const;
    })).then(values => setOptions(Object.fromEntries(values)))
      .catch(e => setError(apiErrorMessage(e, 'Gagal memuat pilihan kompetensi.')));
  }, [parent, extra, item]);

  const open = (row: Row | null) => {
    setError('');
    setRecord(row);
    setForm(row ? {
      code: row.code, name: row.name, description: row.description || '', is_active: row.is_active ?? true,
      [parent.field]: String(row[parent.field] || ''),
      ...(extra ? { [extra.field]: String(row[extra.field] || '') } : {}),
    } : emptyForm);
  };
  const openDetail = async (id: string) => {
    const result = await api.get(`${path}/${id}`);
    setDetail(result.data);
  };
  const perform = async (task: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try { await task(); }
    catch (e) { setError(apiErrorMessage(e, 'Gagal memperbarui data kompetensi.')); }
    finally { setBusy(false); }
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    const body = { ...form, code: form.code.trim(), name: form.name.trim(),
      [parent.field]: form[parent.field] || null, ...(extra ? { [extra.field]: form[extra.field] || null } : {}) };
    if (!body.code || !body.name) return;
    void perform(async () => {
      if (record) await api.put(`${path}/${record.id}`, body);
      else await api.post(path, body);
      setForm(null);
      await load();
    });
  };
  const addWeight = (event: FormEvent) => {
    event.preventDefault();
    if (!detail || !item || !selection) return;
    void perform(async () => {
      await api.post(`${path}/${detail.id}/items`, { [item.field]: selection, weight_percentage: weight });
      await openDetail(detail.id);
      setSelection('');
      setWeight(0);
    });
  };
  const chooser = (field: Choice) => <label className="erp-field" key={field.field}>
    <span className="erp-label">{field.label}</span>
    <select className="erp-select" value={String(form?.[field.field] || '')}
      onChange={event => setForm(value => value && { ...value, [field.field]: event.target.value })}>
      <option value="">Pilih {field.label}</option>
      {(options[field.field] ?? []).map(row => <option key={row.id} value={row.id}>{row.code} · {row.name}</option>)}
    </select>
  </label>;

  return <div className="erp-page">
    <LoadingOverlay loading={loading} />
    <div className="erp-topbar">
      <div className="erp-topbar-title">{title}</div>
      {canCreate && <button className="erp-btn erp-btn-primary" onClick={() => open(null)}>Tambah</button>}
    </div>
    <div className="erp-scroll">
      {error && <p role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
      <div className="erp-form-row">
        <input className="erp-input" aria-label="Cari kompetensi" placeholder="Cari kode atau nama" value={search}
          onChange={event => { setSearch(event.target.value); setPage(1); }} />
      </div>
      <div className="erp-card">
        <table className="erp-table">
          <thead><tr><th>Kode</th><th>Nama</th><th>{parent.label}</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {rows.length === 0 && !loading && <tr><td colSpan={5}>Belum ada data.</td></tr>}
            {rows.map(row => <tr key={row.id}>
              <td>{row.code}</td><td>{row.name}</td>
              <td>{options[parent.field]?.find(option => option.id === row[parent.field])?.name || '—'}</td>
              <td>{row.is_active === false ? 'Nonaktif' : 'Aktif'}</td>
              <td>
                {item && <button className="erp-btn" disabled={busy} onClick={() => void perform(() => openDetail(row.id))}>Bobot</button>}
                {canUpdate && <button className="erp-btn" onClick={() => open(row)}>Ubah</button>}
                {canDelete && <button className="erp-btn" disabled={busy} onClick={() => {
                  if (confirm(`Hapus ${row.name}?`)) void perform(async () => { await api.delete(`${path}/${row.id}`); await load(); });
                }}>Hapus</button>}
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <div className="erp-form-row">
        <button className="erp-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
        <span>{page} / {pages}</span>
        <button className="erp-btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>Berikutnya</button>
      </div>
    </div>
    {form && <div className="erp-drawer-overlay">
      <form className="erp-drawer" onSubmit={save}>
        <div className="erp-drawer-header"><strong>{record ? 'Ubah' : 'Tambah'} {title}</strong></div>
        <div className="erp-drawer-body">
          {error && <p role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
          <label className="erp-field"><span className="erp-label">Kode</span>
            <input className="erp-input" required value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></label>
          <label className="erp-field"><span className="erp-label">Nama</span>
            <input className="erp-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          {chooser(parent)}{extra && chooser(extra)}
          <label className="erp-field"><span className="erp-label">Keterangan</span>
            <textarea className="erp-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
          <label><input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Aktif</label>
        </div>
        <div className="erp-drawer-footer">
          <button className="erp-btn" type="button" onClick={() => setForm(null)}>Batal</button>
          <button className="erp-btn erp-btn-primary" disabled={busy}>Simpan</button>
        </div>
      </form>
    </div>}
    {detail && item && <div className="erp-drawer-overlay">
      <div className="erp-drawer">
        <div className="erp-drawer-header"><strong>{detail.name}</strong></div>
        <div className="erp-drawer-body">
          {error && <p role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
          <ul>
            {(detail.items ?? []).map(row => <li key={row.id}>
              {options[item.field]?.find(option => option.id === row[item.field])?.name || 'Kompetensi'} · {row.weight_percentage}%
              {canDelete && <button className="erp-btn" disabled={busy} onClick={() => void perform(async () => {
                await api.delete(`${path}/items/${row.id}`); await openDetail(detail.id);
              })}>Hapus</button>}
            </li>)}
          </ul>
          {canUpdate && <form className="erp-form-row" onSubmit={addWeight}>
            <select className="erp-select" aria-label={item.label} required value={selection} onChange={e => setSelection(e.target.value)}>
              <option value="">Pilih {item.label}</option>
              {(options[item.field] ?? []).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select>
            <input className="erp-input" aria-label="Bobot persen" type="number" min={0} max={100} step="0.01" value={weight} onChange={e => setWeight(Number(e.target.value))} />
            <button className="erp-btn erp-btn-primary" disabled={busy}>Tambah bobot</button>
          </form>}
        </div>
        <div className="erp-drawer-footer"><button className="erp-btn" onClick={() => setDetail(null)}>Tutup</button></div>
      </div>
    </div>}
  </div>;
}

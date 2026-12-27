'use client';

import { useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Save, Search, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import {
  EmptyState, ErpField, FeedbackBanner, SectionCard, SimpleModal,
  btnDangerCls, btnPrimaryCls, btnSecondaryCls, btnSmPrimaryCls, inputCls, selectCls,
} from './SpaPrimitives';
import { instant, localTime } from './outletTime';

export type FormValue = string | boolean | string[];
export type Form = Record<string, FormValue>;
export interface Option { value: string; label: string }
export interface Field {
  name: string;
  label: string;
  /** Bawaannya teks. `tags` = daftar dipisah koma, `multi` = pilihan ganda dari `options`. */
  type?: 'text' | 'tel' | 'email' | 'number' | 'percent' | 'select' | 'textarea' | 'checkbox' | 'date' | 'time' | 'datetime' | 'multi' | 'tags';
  options?: Option[];
  required?: boolean;
  min?: number;
  step?: number;
  hint?: string;
  placeholder?: string;
  /** Tidak bisa diganti lagi setelah dibuat. */
  fixed?: boolean;
  only?: 'new' | 'edit';
  when?: (form: Form) => boolean;
  wide?: boolean;
  render?: (form: Form, patch: (next: Form) => void) => React.ReactNode;
  /** Untuk nilai yang bukan teks, angka, atau daftar; dipakai bersama `render`. */
  format?: (value: unknown) => string;
  parse?: (value: string) => unknown;
}
export interface Column<T> { label: string; render: (row: T) => React.ReactNode; align?: 'left' | 'center' | 'right'; width?: number }
export interface CrudRow { id: string; is_active?: boolean }

const NUMERIC = ['number', 'percent'];

function toForm(field: Field, value: unknown, zone: string): FormValue {
  if (field.format) return field.format(value);
  if (field.type === 'checkbox') return Boolean(value);
  if (field.type === 'multi') return ((value as unknown[]) || []).map(String);
  if (value == null) return '';
  if (field.type === 'tags') return (value as string[]).join(', ');
  if (field.type === 'datetime') return localTime(String(value), zone);
  if (field.type === 'time') return String(value).slice(0, 5);
  if (NUMERIC.includes(field.type || '')) return String(Number(value)); // "100000.00" dari server
  return String(value);
}

function toValue(field: Field, value: FormValue | undefined, zone: string): unknown {
  if (field.parse) return field.parse(String(value ?? ''));
  if (field.type === 'checkbox') return Boolean(value);
  if (field.type === 'multi') return value || [];
  const text = String(value ?? '').trim();
  if (field.type === 'tags') return text.split(',').map(v => v.trim()).filter(Boolean);
  if (!text) return null;
  if (NUMERIC.includes(field.type || '')) return Number(text);
  if (field.type === 'datetime') return instant(text, zone);
  if (field.type === 'time') return text + ':00';
  return text;
}

function FieldInput({ field, form, patch, disabled }: { field: Field; form: Form; patch: (next: Form) => void; disabled: boolean }) {
  const value = form[field.name] ?? '';
  const set = (next: FormValue) => patch({ [field.name]: next });
  const common = { required: field.required, disabled, 'aria-label': field.label, placeholder: field.placeholder };
  if (field.render) return <>{field.render(form, patch)}</>;
  if (field.type === 'select') {
    return <select {...common} className={selectCls} value={String(value)} onChange={e => set(e.target.value)}>
      <option value="" disabled={field.required}>{field.placeholder || (field.required ? 'Pilih' : 'Tidak ditentukan')}</option>
      {field.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>;
  }
  if (field.type === 'textarea') return <textarea {...common} rows={3} className="erp-textarea" value={String(value)} onChange={e => set(e.target.value)}/>;
  if (field.type === 'multi') {
    const picked = (value || []) as string[];
    return <div role="group" aria-label={field.label} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {field.options?.map(o => {
        const on = picked.includes(o.value);
        return <button key={o.value} type="button" aria-pressed={on} disabled={disabled} className={on ? btnSmPrimaryCls : 'erp-btn erp-btn-secondary erp-btn-sm'}
          onClick={() => set(on ? picked.filter(v => v !== o.value) : [...picked, o.value])}>{o.label}</button>;
      })}
      {!field.options?.length && <span className="erp-hint">Belum ada pilihan.</span>}
    </div>;
  }
  const kind = NUMERIC.includes(field.type || '') ? 'number' : field.type === 'datetime' ? 'datetime-local' : field.type === 'tags' ? 'text' : field.type || 'text';
  return <input {...common} className={inputCls} type={kind} value={String(value)} onChange={e => set(e.target.value)}
    {...(kind === 'number' && { min: field.min ?? 0, step: field.step ?? 'any', max: field.type === 'percent' ? 100 : undefined })}/>;
}

/** Isian dari daftar `fields`, dipakai CrudPanel dan formulir lain yang bentuknya sama. */
export function FieldGrid({ fields, form, patch, editing = false }: { fields: Field[]; form: Form; patch: (next: Form) => void; editing?: boolean }) {
  return <div className="erp-form-row">
    {visibleFields(fields, form, editing).map(field => <div key={field.name} style={field.wide || field.type === 'multi' ? { gridColumn: '1 / -1' } : undefined}>
      {field.type === 'checkbox'
        ? <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, minHeight: 36 }}>
          <input type="checkbox" checked={Boolean(form[field.name])} disabled={editing && field.fixed} onChange={e => patch({ [field.name]: e.target.checked })}/>
          <span>{field.label}{field.hint && <span className="erp-hint">{field.hint}</span>}</span>
        </label>
        : <ErpField label={field.label + (field.required ? ' *' : '')} hint={field.hint}>
          <FieldInput field={field} form={form} patch={patch} disabled={Boolean(editing && field.fixed)}/>
        </ErpField>}
    </div>)}
  </div>;
}

export function visibleFields(fields: Field[], form: Form, editing: boolean) {
  return fields.filter(f => (!f.only || f.only === (editing ? 'edit' : 'new')) && (!f.when || f.when(form)));
}

/** Nilai siap kirim. Dengan `before`, hanya isian yang berubah. */
export function formValues(fields: Field[], form: Form, zone: string, before?: Form): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of visibleFields(fields, form, Boolean(before))) {
    if (before && (field.fixed || JSON.stringify(before[field.name] ?? '') === JSON.stringify(form[field.name] ?? ''))) continue;
    const value = toValue(field, form[field.name], zone);
    if (before || value !== null) out[field.name] = value;
  }
  return out;
}

export function rowForm(fields: Field[], row: Record<string, unknown>, zone: string): Form {
  return Object.fromEntries(fields.map(f => [f.name, toForm(f, row[f.name], zone)]));
}

export function CrudPanel<T extends CrudRow>({
  resource, menu, noun, title, subtitle, icon, columns, fields, defaults = {}, fixed = {}, query = {}, zone = 'Asia/Jakarta',
  search, prepare, update, canEdit = () => true, canRemove = () => true, removeLabel = 'Hapus', removeNote, rowActions, tools, filter, version = 0, onChanged, width = 720,
}: {
  /** Bagian alamat setelah /spa-wellness/, mis. "promos". */
  resource: string;
  menu: string;
  noun: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  columns: Column<T>[];
  fields: Field[];
  defaults?: Form;
  /** Nilai yang selalu ikut saat membuat, mis. outlet_id. */
  fixed?: Record<string, unknown>;
  query?: Record<string, string>;
  zone?: string;
  search?: (row: T) => string;
  prepare?: (values: Record<string, unknown>, form: Form) => Record<string, unknown>;
  update?: (id: string, values: Record<string, unknown>) => Promise<unknown>;
  canEdit?: (row: T) => boolean;
  canRemove?: (row: T) => boolean;
  removeLabel?: string;
  removeNote?: string;
  rowActions?: (row: T, reload: () => void) => React.ReactNode;
  tools?: React.ReactNode;
  filter?: (row: T) => boolean;
  /** Naikkan untuk memuat ulang dari luar. */
  version?: number;
  onChanged?: () => void;
  width?: number;
}) {
  const { canCreate, canUpdate, canDelete } = usePerm(menu);
  const [rows, setRows] = useState<T[] | null>(null);
  const [round, setRound] = useState(0);
  const [term, setTerm] = useState('');
  const [hidden, setHidden] = useState(false);
  const [target, setTarget] = useState<T | 'new' | null>(null);
  const [form, setForm] = useState<Form>({});
  const [before, setBefore] = useState<Form>({});
  const [removing, setRemoving] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState('');
  const url = '/spa-wellness/' + resource;
  const address = url + '?' + new URLSearchParams({ ...query, include_inactive: 'true' });

  useEffect(() => {
    let active = true;
    api.get<T[]>(address)
      .then(list => { if (active) { setRows(list || []); setError(''); } })
      .catch(e => { if (active) { setRows([]); setError(apiErrorMessage(e, 'Data tidak dapat dimuat.')); } });
    return () => { active = false; };
  }, [address, round, version]);

  const reload = () => { setRound(n => n + 1); onChanged?.(); };
  const inactive = rows?.filter(r => r.is_active === false).length || 0;
  const shown = (rows || []).filter(r => (hidden || r.is_active !== false) && (!filter || filter(r))
    && (!search || !term.trim() || search(r).toLowerCase().includes(term.trim().toLowerCase())));
  const patch = (next: Form) => setForm(f => ({ ...f, ...next }));

  function openNew() {
    setForm({ ...rowForm(fields, {}, zone), ...defaults });
    setBefore({}); setFormError(''); setTarget('new');
  }

  async function openEdit(row: T) {
    setBusy(true);
    try {
      const values = rowForm(fields, await api.get<Record<string, unknown>>(url + '/' + row.id), zone);
      setForm(values); setBefore(values); setFormError(''); setTarget(row);
    } catch (e) {
      setError(apiErrorMessage(e, noun + ' tidak dapat dibuka.'));
    }
    setBusy(false);
  }

  async function run(action: () => Promise<unknown>, message: string, fail: (text: string) => void) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      setTarget(null); setRemoving(null); setError(''); setDone(message);
      reload();
    } catch (e) {
      fail(apiErrorMessage(e, noun + ' tidak dapat disimpan.'));
    }
    setBusy(false);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!target) return;
    const adding = target === 'new';
    let values: Record<string, unknown>;
    try {
      values = formValues(fields, form, zone, adding ? undefined : before);
      if (prepare) values = prepare(values, form);
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Periksa kembali isiannya.'));
      return;
    }
    if (!adding && Object.keys(values).length === 0) { setTarget(null); return; }
    run(() => adding ? api.post(url, { ...fixed, ...values }) : update ? update(target.id, values) : api.patch(url + '/' + target.id, values),
      noun + (adding ? ' ditambahkan.' : ' diperbarui.'), setFormError);
  }

  const showActions = canUpdate || canDelete || rowActions;
  return <>
    <LoadingOverlay loading={!rows || (busy && !target && !removing)}/>
    <FeedbackBanner error={error} success={done} onClear={() => { setError(''); setDone(''); }}/>
    <SectionCard title={title + (rows ? ' (' + shown.length + ')' : '')} subtitle={subtitle} icon={icon} flushTable action={<>
      {tools}
      {search && <div style={{ position: 'relative' }}>
        <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }}/>
        <input className={inputCls} style={{ paddingLeft: 30, width: 200 }} placeholder="Cari…" aria-label={'Cari ' + noun.toLowerCase()} value={term} onChange={e => setTerm(e.target.value)}/>
      </div>}
      {inactive > 0 && <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
        <input type="checkbox" checked={hidden} onChange={e => setHidden(e.target.checked)}/> Tampilkan nonaktif ({inactive})
      </label>}
      {canCreate && <button type="button" className={btnPrimaryCls} onClick={openNew}><Plus size={14}/> {noun}</button>}
    </>}>
      {rows && shown.length === 0 && <EmptyState message={term ? 'Tidak ada yang cocok dengan pencarian.' : noun + ' belum ada.'}/>}
      {shown.length > 0 && <table className="erp-table">
        <thead><tr>
          {columns.map(c => <th key={c.label} style={{ textAlign: c.align || 'left', width: c.width }}>{c.label}</th>)}
          {showActions && <th style={{ textAlign: 'right' }}>Aksi</th>}
        </tr></thead>
        <tbody>{shown.map(row => <tr key={row.id} style={row.is_active === false ? { opacity: 0.6 } : undefined}>
          {columns.map((c, i) => <td key={c.label} style={{ textAlign: c.align || 'left' }}>
            {c.render(row)}
            {i === 0 && row.is_active === false && <span className="chip chip-warning" style={{ marginTop: 4 }}>Nonaktif</span>}
          </td>)}
          {showActions && <td><div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center' }}>
            {row.is_active !== false && rowActions?.(row, reload)}
            {canUpdate && canEdit(row) && <button type="button" className="erp-btn-icon" title={'Ubah ' + noun.toLowerCase()} aria-label={'Ubah ' + noun.toLowerCase()} onClick={() => openEdit(row)}><Pencil size={14}/></button>}
            {canUpdate && row.is_active !== undefined && <button type="button" className="erp-btn-icon" title={row.is_active ? 'Nonaktifkan' : 'Aktifkan lagi'} aria-label={row.is_active ? 'Nonaktifkan' : 'Aktifkan lagi'}
              onClick={() => run(() => api.patch(url + '/' + row.id, { is_active: !row.is_active }), noun + (row.is_active ? ' dinonaktifkan.' : ' diaktifkan lagi.'), setError)}>
              {row.is_active ? <EyeOff size={14}/> : <Eye size={14}/>}
            </button>}
            {canDelete && canRemove(row) && <button type="button" className="erp-btn-icon erp-btn-icon-danger" title={removeLabel} aria-label={removeLabel + ' ' + noun.toLowerCase()}
              onClick={() => { setFormError(''); setRemoving(row); }}><Trash2 size={14}/></button>}
          </div></td>}
        </tr>)}</tbody>
      </table>}
    </SectionCard>

    <SimpleModal open={target !== null} width={width} title={(target === 'new' ? 'Tambah ' : 'Ubah ') + noun.toLowerCase()} onClose={() => setTarget(null)}>
      <form onSubmit={save} style={{ display: 'grid', gap: 14 }}>
        <FeedbackBanner error={formError} onClear={() => setFormError('')}/>
        <FieldGrid fields={fields} form={form} patch={patch} editing={target !== 'new'}/>
        <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
          <button type="button" className={btnSecondaryCls} onClick={() => setTarget(null)}>Batal</button>
          <button type="submit" disabled={busy} className={btnPrimaryCls}><Save size={14}/> {busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </form>
    </SimpleModal>

    <SimpleModal open={removing !== null} width={460} title={removeLabel + ' ' + noun.toLowerCase() + '?'} onClose={() => setRemoving(null)}>
      <div style={{ display: 'grid', gap: 14 }}>
        <FeedbackBanner error={formError} onClear={() => setFormError('')}/>
        {removing && <div style={{ fontWeight: 600 }}>{columns[0].render(removing)}</div>}
        <p style={{ fontSize: 12.5, color: 'var(--text-sub)' }}>{removeNote || 'Yang sudah dipakai transaksi tidak bisa dihapus, hanya dinonaktifkan. Penghapusan tidak bisa dibatalkan.'}</p>
        <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
          <button type="button" className={btnSecondaryCls} onClick={() => setRemoving(null)}>Kembali</button>
          <button type="button" disabled={busy} className={btnDangerCls} onClick={() => removing && run(() => api.delete(url + '/' + removing.id), noun + (removeLabel === 'Hapus' ? ' dihapus.' : ' dibatalkan.'), setFormError)}>
            <Trash2 size={14}/> {removeLabel}</button>
        </div>
      </div>
    </SimpleModal>
  </>;
}

/** Baris tab sederhana untuk halaman yang memuat beberapa daftar. */
export function Tabs({ tabs, value, onChange }: { tabs: Option[]; value: string; onChange: (value: string) => void }) {
  return <div role="tablist" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
    {tabs.map(t => <button key={t.value} type="button" role="tab" aria-selected={t.value === value}
      className={t.value === value ? btnPrimaryCls : btnSecondaryCls} onClick={() => onChange(t.value)}>{t.label}</button>)}
  </div>;
}

export const Sub = ({ children }: { children: React.ReactNode }) => <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>{children}</div>;
export const Code = ({ children }: { children: React.ReactNode }) => <span style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--brand)' }}>{children}</span>;

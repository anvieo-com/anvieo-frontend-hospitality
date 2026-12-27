'use client';

import { FormEvent, useEffect, useId, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { Activity, Area, Form, TalentRow, activityStates, areas, methods } from './config';
import ReferenceSelect from './ReferenceSelect';

type Appraisal = { id: string; appraisal_date?: string | null; overall_score?: number | string | null; overall_grade?: string | null };
type Props = {
  area: Area; endpoint: string; row: TalentRow | null; editable: boolean; period: string;
  onClose: () => void; onSaved: () => void;
};
const freshActivity = (due_date = ''): Activity => ({
  title: '', method: 'training', due_date, success_metric: '', status: 'pending', result: '',
});
const dateLabel = (value?: string | null) => value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(value)) : 'Tanpa tanggal';

export default function TalentEditor({ area, endpoint, row, editable, period, onClose, onSaved }: Props) {
  const uid = useId();
  const config = areas[area];
  const [form, setForm] = useState<Form>(() => {
    const fields = Object.fromEntries(config.fields.map(field => [field.name, field.kind === 'checkbox'
      ? Boolean(row?.[field.name])
      : String(row?.[field.name] ?? (field.name === 'period' ? period : config.defaults?.[field.name] ?? ''))]));
    return fields;
  });
  const [names, setNames] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.fields.map(field => [field.name, String(row?.[field.name.replace(/_id$/, '_name')] ?? '')])),
  );
  const [activityRows, setActivityRows] = useState(() => (row?.activities || [freshActivity()]).map((value, key) => ({ value, key })));
  const [nextKey, setNextKey] = useState(activityRows.length);
  const [appraisals, setAppraisals] = useState<Appraisal[]>([]);
  const [appraisalError, setAppraisalError] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const reviewLocked = area === 'nine-box' && row?.status === 'final';
  const planClosed = area === 'development-plan' && (row?.status === 'completed' || row?.status === 'cancelled');
  const readOnly = !editable || reviewLocked || planClosed;
  const employeeId = String(form.employee_id || '');

  useEffect(() => {
    if (area !== 'nine-box' || !employeeId) return;
    let ignore = false;
    api.get<{ appraisals: Appraisal[] }>(`${endpoint}/options?employee_id=${encodeURIComponent(employeeId)}`)
      .then(data => { if (!ignore) { setAppraisals(data.appraisals); setAppraisalError(''); } })
      .catch(e => { if (!ignore) setAppraisalError(apiErrorMessage(e, 'Gagal memuat appraisal.')); });
    return () => { ignore = true; };
  }, [area, employeeId, endpoint]);

  const fieldChange = (name: string, value: string | boolean) => setForm(current => ({
    ...current, [name]: value, ...(name === 'employee_id' && area === 'nine-box' && value !== current.employee_id ? { appraisal_id: '' } : {}),
  }));
  const updateActivity = (key: number, change: Partial<Activity>) => setActivityRows(items => items.map(item =>
    item.key === key ? { ...item, value: { ...item.value, ...change } } : item,
  ));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (readOnly || busy) return;
    setBusy(true);
    setError('');
    const payload: Record<string, unknown> = Object.fromEntries(config.fields.map(field => {
      const value = form[field.name];
      if (field.kind === 'checkbox') return [field.name, Boolean(value)];
      if (value === '') return [field.name, null];
      return [field.name, field.kind === 'number' || ['potential', 'performance'].includes(field.name) ? Number(value) : value];
    }));
    if (area === 'development-plan') payload.activities = activityRows.map(item => ({ ...item.value, result: item.value.result || null }));
    try {
      if (row) await api.put(`${endpoint}/${row.id}`, { ...payload, revision: row.revision });
      else await api.post(endpoint, payload);
      onSaved();
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal menyimpan data talenta.'));
    } finally {
      setBusy(false);
    }
  };

  return <div className="erp-drawer-overlay" onClick={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <form className="erp-drawer erp-drawer-half" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby={uid}>
      <div className="erp-drawer-header">
        <h2 id={uid} className="erp-drawer-title">{readOnly ? 'Detail' : row ? 'Ubah' : 'Tambah'} {config.singular}</h2>
        <button type="button" aria-label="Tutup" className="erp-btn-icon" onClick={onClose} disabled={busy}><X size={18}/></button>
      </div>
      <div className="erp-drawer-body">
        {error && <p className="erp-card" role="alert" style={{ padding: 12, color: 'var(--danger)' }}>{error}</p>}
        {reviewLocked && <p>Review final pada {dateLabel(String(row?.finalized_at || '').slice(0, 10))}.</p>}
        <fieldset disabled={busy || readOnly} style={{ display: 'grid', gap: 12, border: 0, padding: 0 }}>
          {config.fields.map(field => {
            const name = field.name;
            const value = String(form[name] || '');
            const immutable = !!row && area === 'nine-box' && ['period', 'employee_id'].includes(name);
            if (field.kind === 'employee' || field.kind === 'position') {
              return <ReferenceSelect key={name} endpoint={endpoint} kind={field.kind} label={field.label} value={value}
                selectedName={names[name]} required={field.required} readOnly={readOnly || immutable} onChange={(id, label) => {
                  fieldChange(name, id);
                  setNames(current => ({ ...current, [name]: label }));
                }} />;
            }
            if (field.kind === 'checkbox') {
              return <label key={name} className="erp-field" style={{ flexDirection: 'row', alignItems: 'center' }}>
                <input type="checkbox" checked={Boolean(form[name])} onChange={e => fieldChange(name, e.target.checked)} /> {field.label}
              </label>;
            }
            return <label key={name} className="erp-field">
              <span className="erp-label">{field.label}</span>
              {field.kind === 'select' ? <select className="erp-select" aria-label={field.label} required={field.required} value={value} onChange={e => fieldChange(name, e.target.value)}>
                <option value="">Pilih</option>
                {field.choices?.map(item => <option value={item.value} key={item.value}>{item.label}</option>)}
              </select> : field.kind === 'appraisal' ? <select className="erp-select" aria-label={field.label} value={value} onChange={e => fieldChange(name, e.target.value)}>
                <option value="">Tanpa tautan appraisal</option>
                {value && !appraisals.some(item => item.id === value) && <option value={value}>Appraisal tersimpan</option>}
                {appraisals.map(item => <option value={item.id} key={item.id}>{dateLabel(item.appraisal_date)} · Skor {item.overall_score ?? '—'} · {item.overall_grade ?? '—'}</option>)}
              </select> : field.kind === 'textarea' ? <textarea className="erp-input" aria-label={field.label} rows={3} value={value} required={field.required} maxLength={field.max}
                onChange={e => fieldChange(name, e.target.value)} /> : <input className="erp-input" aria-label={field.label} type={field.kind} value={value}
                  required={field.required} readOnly={immutable} min={field.min} max={field.kind === 'number' ? field.max : undefined}
                  maxLength={field.kind === 'text' ? field.max : undefined} pattern={field.pattern} onChange={e => fieldChange(name, e.target.value)} />}
              {field.hint && <small>{field.hint}</small>}
              {field.kind === 'appraisal' && appraisalError && <small role="alert">{appraisalError}</small>}
            </label>;
          })}
          {area === 'development-plan' && <section style={{ display: 'grid', gap: 12 }}>
            <div className="erp-form-row" style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <h3>Aktivitas pengembangan</h3>
              {!readOnly && <button type="button" className="erp-btn" disabled={activityRows.length >= 40} onClick={() => {
                setActivityRows(items => [...items, { key: nextKey, value: freshActivity(String(form.target_date || '')) }]);
                setNextKey(key => key + 1);
              }}><Plus size={14} /> Tambah aktivitas</button>}
            </div>
            {activityRows.map(({ key, value }, index) => <div key={key} className="erp-card" style={{ padding: 14, display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Aktivitas {index + 1}</strong>
                {!readOnly && activityRows.length > 1 && <button type="button" className="erp-btn-icon" aria-label={`Hapus aktivitas ${index + 1}`}
                  onClick={() => setActivityRows(items => items.filter(item => item.key !== key))}><Trash2 size={15} /></button>}
              </div>
              <label className="erp-field"><span className="erp-label">Nama aktivitas</span>
                <input className="erp-input" aria-label={`Nama aktivitas ${index + 1}`} required maxLength={160} value={value.title} onChange={e => updateActivity(key, { title: e.target.value })} /></label>
              <div className="erp-form-row" style={{ flexWrap: 'wrap' }}>
                <label className="erp-field"><span className="erp-label">Metode</span>
                  <select className="erp-select" value={value.method} onChange={e => updateActivity(key, { method: e.target.value as Activity['method'] })}>
                    {methods.map(item => <option value={item.value} key={item.value}>{item.label}</option>)}
                  </select></label>
                <label className="erp-field"><span className="erp-label">Tenggat</span>
                  <input className="erp-input" aria-label={`Tenggat aktivitas ${index + 1}`} type="date" required value={value.due_date} min={String(form.start_date || '')} max={String(form.target_date || '')}
                    onChange={e => updateActivity(key, { due_date: e.target.value })} /></label>
                <label className="erp-field"><span className="erp-label">Status aktivitas</span>
                  <select className="erp-select" value={value.status} onChange={e => updateActivity(key, { status: e.target.value as Activity['status'] })}>
                    {activityStates.map(item => <option value={item.value} key={item.value}>{item.label}</option>)}
                  </select></label>
              </div>
              <label className="erp-field"><span className="erp-label">Ukuran keberhasilan</span>
                <textarea className="erp-input" aria-label={`Ukuran keberhasilan aktivitas ${index + 1}`} required rows={2} maxLength={3000} value={value.success_metric}
                  onChange={e => updateActivity(key, { success_metric: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Bukti atau hasil</span>
                <textarea className="erp-input" aria-label={`Hasil aktivitas ${index + 1}`} rows={2} required={value.status === 'completed'} maxLength={3000} value={value.result || ''}
                  onChange={e => updateActivity(key, { result: e.target.value })} /></label>
            </div>)}
          </section>}
        </fieldset>
      </div>
      <div className="erp-drawer-footer">
        <button className="erp-btn" type="button" disabled={busy} onClick={onClose}>{readOnly ? 'Tutup' : 'Batal'}</button>
        {!readOnly && <button className="erp-btn erp-btn-primary" disabled={busy}><Check size={16} /> {busy ? 'Menyimpan…' : 'Simpan'}</button>}
      </div>
    </form>
  </div>;
}

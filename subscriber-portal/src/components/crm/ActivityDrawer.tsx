'use client';

/**
 * Shared Activity create/edit drawer for CRM pages.
 *
 * Usage:
 *   <ActivityDrawer open onClose onSaved activity={editingActivity|null} />
 */

import React, { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';

export const ACTIVITY_TYPES: Record<string, { label: string; color: string }> = {
  call: { label: 'Telepon', color: '#2563eb' },
  meeting: { label: 'Meeting', color: '#7c3aed' },
  email: { label: 'Email', color: '#0891b2' },
  task: { label: 'Tugas', color: '#059669' },
  note: { label: 'Catatan', color: '#d97706' },
  demo: { label: 'Demo', color: '#db2777' },
  follow_up: { label: 'Follow Up', color: '#65a30d' },
};

export const PRIORITIES: Record<string, { label: string; bg: string; color: string }> = {
  low: { label: 'Rendah', bg: '#f1f5f9', color: '#475569' },
  normal: { label: 'Normal', bg: '#dbeafe', color: '#1d4ed8' },
  high: { label: 'Tinggi', bg: '#fef3c7', color: '#b45309' },
  urgent: { label: 'Urgent', bg: '#fee2e2', color: '#dc2626' },
};

const LINK_TYPES = [
  { value: 'contact', label: 'Contact', endpoint: '/crm/contacts' },
  { value: 'company', label: 'Company', endpoint: '/crm/companies' },
  { value: 'opportunity', label: 'Opportunity', endpoint: '/crm/opportunities' },
  { value: 'lead', label: 'Lead', endpoint: '/crm/leads' },
] as const;

export interface ActivityFormValues {
  type: string;
  subject: string;
  description: string;
  contact_id: string;
  company_id: string;
  opportunity_id: string;
  lead_id: string;
  due_date: string;       // yyyy-mm-dd
  due_time: string;       // HH:mm
  duration_minutes: string;
  priority: string;
  assigned_to: string;
  location: string;
  call_direction: string;
}

export const emptyActivityForm: ActivityFormValues = {
  type: 'task',
  subject: '',
  description: '',
  contact_id: '',
  company_id: '',
  opportunity_id: '',
  lead_id: '',
  due_date: '',
  due_time: '',
  duration_minutes: '',
  priority: 'normal',
  assigned_to: '',
  location: '',
  call_direction: '',
};

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function activityToForm(a: any): ActivityFormValues {
  const due = a.due_date ? new Date(a.due_date) : null;
  return {
    type: a.type || 'task',
    subject: a.subject || '',
    description: a.description || '',
    contact_id: a.contact_id || '',
    company_id: a.company_id || '',
    opportunity_id: a.opportunity_id || '',
    lead_id: a.lead_id || '',
    due_date: due ? toLocalDateStr(due) : '',
    due_time: due ? `${String(due.getHours()).padStart(2, '0')}:${String(due.getMinutes()).padStart(2, '0')}` : '',
    duration_minutes: a.duration_minutes ? String(a.duration_minutes) : '',
    priority: a.priority || 'normal',
    assigned_to: a.assigned_to || '',
    location: a.location || '',
    call_direction: a.call_direction || '',
  };
}

export function formToPayload(f: ActivityFormValues): Record<string, any> {
  const payload: Record<string, any> = {
    type: f.type,
    subject: f.subject,
    description: f.description || null,
    priority: f.priority,
    due_date: f.due_date
      ? new Date(`${f.due_date}T${f.due_time || '09:00'}:00`).toISOString()
      : null,
    duration_minutes: f.duration_minutes ? Number(f.duration_minutes) : null,
    assigned_to: f.assigned_to || null,
    contact_id: f.contact_id || null,
    company_id: f.company_id || null,
    opportunity_id: f.opportunity_id || null,
    lead_id: f.lead_id || null,
  };
  if (f.type === 'meeting' && f.location) payload.location = f.location;
  if (f.type === 'call' && f.call_direction) payload.call_direction = f.call_direction;
  return payload;
}

export default function ActivityDrawer({
  open,
  activity = null,
  defaultDue = '',
  onClose,
  onSaved,
}: {
  open: boolean;
  activity?: any | null;
  defaultDue?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { canCreate, canUpdate } = useCrmPerm('activities');
  const isEdit = !!activity;
  const allowed = isEdit ? canUpdate : canCreate;

  const [form, setForm] = useState<ActivityFormValues>(emptyActivityForm);
  const [saving, setSaving] = useState(false);
  const [reps, setReps] = useState<any[]>([]);

  // link-to search select
  const [linkType, setLinkType] = useState<string>('contact');
  const [linkSearch, setLinkSearch] = useState('');
  const [linkResults, setLinkResults] = useState<any[]>([]);
  const [linkPicked, setLinkPicked] = useState<{ id: string; name: string } | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const set = (patch: Partial<ActivityFormValues>) => setForm(f => ({ ...f, ...patch }));

  useEffect(() => {
    if (!open) return;
    if (activity) {
      const v = activityToForm(activity);
      setForm(v);
      const lt = LINK_TYPES.find(t => !!(v as any)[`${t.value}_id`]);
      if (lt) {
        setLinkType(lt.value);
        setLinkPicked({ id: (v as any)[`${lt.value}_id`], name: activity.related_name || '(terhubung)' });
      }
    } else {
      setForm({ ...emptyActivityForm, due_date: defaultDue || '' });
      setLinkType('contact');
      setLinkPicked(null);
    }
    setLinkSearch('');
    setLinkResults([]);
  }, [open, activity, defaultDue]);

  useEffect(() => {
    if (!open) return;
    api.get('/crm/masters/sales-reps').then(r => setReps(r.data || [])).catch(() => setReps([]));
  }, [open]);

  // debounced search for the selected link type
  useEffect(() => {
    if (!open || linkPicked) { setLinkResults([]); return; }
    const conf = LINK_TYPES.find(t => t.value === linkType);
    if (!conf) return;
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(async () => {
      try {
        const p = new URLSearchParams();
        p.set('limit', '10');
        if (linkSearch) p.set('search', linkSearch);
        const res = await api.get(`${conf.endpoint}?${p}`);
        setLinkResults(res.data || []);
      } catch { setLinkResults([]); }
    }, 300);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [open, linkType, linkSearch, linkPicked]);

  const pickLink = (row: any) => {
    const nameMap: Record<string, (r: any) => string> = {
      contact: r => [r.first_name, r.last_name].filter(Boolean).join(' ') || r.email || r.id,
      company: r => r.name,
      opportunity: r => r.name,
      lead: r => r.name,
    };
    setLinkPicked({ id: row.id, name: (nameMap[linkType] || (r => r.id))(row) });
    setForm(f => ({
      ...f,
      contact_id: linkType === 'contact' ? row.id : '',
      company_id: linkType === 'company' ? row.id : '',
      opportunity_id: linkType === 'opportunity' ? row.id : '',
      lead_id: linkType === 'lead' ? row.id : '',
    }));
    setLinkResults([]);
    setLinkSearch('');
  };

  const clearLink = () => {
    setLinkPicked(null);
    setForm(f => ({
      ...f, contact_id: '', company_id: '', opportunity_id: '', lead_id: '',
    }));
  };

  const handleSave = async () => {
    if (!form.subject.trim()) return;
    setSaving(true);
    try {
      const payload = formToPayload(form);
      if (isEdit) await api.put(`/crm/activities/${activity.id}`, payload);
      else await api.post('/crm/activities', payload);
      onSaved();
      onClose();
    } catch { /* handled by caller via onSaved flow */ }
    finally { setSaving(false); }
  };

  if (!open || !allowed) return null;

  return (
    <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="erp-drawer" style={{ width: 560, maxWidth: '95vw' }}>
        <div className="erp-drawer-header">
          <span className="erp-drawer-title">{isEdit ? 'Edit Aktivitas' : 'Aktivitas Baru'}</span>
          <button className="erp-btn-icon" onClick={onClose}>×</button>
        </div>
        <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* type selector */}
          <div className="erp-field">
            <label className="erp-label">Tipe Aktivitas</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {Object.entries(ACTIVITY_TYPES).map(([key, t]) => (
                <button key={key} type="button" onClick={() => set({ type: key })}
                  style={{
                    padding: '6px 12px', borderRadius: 16, fontSize: 11.5, fontWeight: 700,
                    border: `1.5px solid ${form.type === key ? t.color : 'var(--erp-border, #e2e8f0)'}`,
                    background: form.type === key ? t.color : 'transparent',
                    color: form.type === key ? '#fff' : 'inherit',
                    cursor: 'pointer',
                  }}
                  className={form.type === key ? 'dark-keep-bg' : ''}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="erp-field">
            <label className="erp-label">Subjek *</label>
            <input className="erp-input" value={form.subject}
              onChange={e => set({ subject: e.target.value })}
              placeholder="cth: Follow up penawaran PT Maju" />
          </div>

          <div className="erp-field">
            <label className="erp-label">Deskripsi</label>
            <textarea className="erp-textarea" rows={3} value={form.description}
              onChange={e => set({ description: e.target.value })} />
          </div>

          {/* link to */}
          <div className="erp-field">
            <label className="erp-label">Terkait Dengan</label>
            {linkPicked ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="chip chip-info" style={{ padding: '4px 10px', fontSize: 11.5, fontWeight: 700 }}>
                  {LINK_TYPES.find(t => t.value === linkType)?.label}: {linkPicked.name}
                </span>
                <button type="button" className="erp-btn erp-btn-icon" onClick={clearLink} title="Lepas tautan">×</button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  {LINK_TYPES.map(t => (
                    <button key={t.value} type="button" onClick={() => { setLinkType(t.value); setLinkPicked(null); }}
                      style={{
                        padding: '4px 10px', borderRadius: 12, fontSize: 11, fontWeight: 700, cursor: 'pointer',
                        border: `1px solid ${linkType === t.value ? '#2563eb' : 'var(--erp-border, #e2e8f0)'}`,
                        background: linkType === t.value ? '#dbeafe' : 'transparent',
                        color: linkType === t.value ? '#1d4ed8' : 'inherit',
                      }} className={linkType === t.value ? 'dark-keep-bg' : ''}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <input className="erp-input" placeholder={`Cari ${LINK_TYPES.find(t => t.value === linkType)?.label}...`}
                  value={linkSearch} onChange={e => setLinkSearch(e.target.value)} />
                {linkResults.length > 0 && (
                  <div style={{ marginTop: 6, border: '1px solid var(--erp-border, #e2e8f0)', borderRadius: 8, maxHeight: 180, overflowY: 'auto' }}>
                    {linkResults.map(r => {
                      const nameMap: Record<string, (x: any) => string> = {
                        contact: x => [x.first_name, x.last_name].filter(Boolean).join(' ') || x.email,
                        company: x => x.name,
                        opportunity: x => x.name,
                        lead: x => x.name,
                      };
                      return (
                        <div key={r.id} onClick={() => pickLink(r)}
                          style={{ padding: '8px 12px', fontSize: 12.5, cursor: 'pointer', borderBottom: '1px solid var(--erp-border, #e2e8f0)' }}>
                          {(nameMap[linkType] || (x => x.id))(r)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Tanggal Jatuh Tempo</label>
              <input className="erp-input" type="date" value={form.due_date}
                onChange={e => set({ due_date: e.target.value })} />
            </div>
            <div className="erp-field">
              <label className="erp-label">Waktu</label>
              <input className="erp-input" type="time" value={form.due_time}
                onChange={e => set({ due_time: e.target.value })} />
            </div>
            <div className="erp-field">
              <label className="erp-label">Durasi (menit)</label>
              <input className="erp-input" type="number" min={0} value={form.duration_minutes}
                onChange={e => set({ duration_minutes: e.target.value })} />
            </div>
          </div>

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Prioritas</label>
              <select className="erp-select" value={form.priority} onChange={e => set({ priority: e.target.value })}>
                {Object.entries(PRIORITIES).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
              </select>
            </div>
            <div className="erp-field">
              <label className="erp-label">Ditugaskan Kepada</label>
              <select className="erp-select" value={form.assigned_to} onChange={e => set({ assigned_to: e.target.value })}>
                <option value="">Saya sendiri</option>
                {reps.map(r => <option key={r.id} value={r.id}>{r.name || r.full_name}</option>)}
              </select>
            </div>
          </div>

          {form.type === 'meeting' && (
            <div className="erp-field">
              <label className="erp-label">Lokasi Meeting</label>
              <input className="erp-input" value={form.location}
                onChange={e => set({ location: e.target.value })}
                placeholder="cth: Ruang Rapat 2 / Zoom / Kantor klien" />
            </div>
          )}

          {form.type === 'call' && (
            <div className="erp-field">
              <label className="erp-label">Arah Panggilan</label>
              <select className="erp-select" value={form.call_direction} onChange={e => set({ call_direction: e.target.value })}>
                <option value="">Pilih arah</option>
                <option value="outbound">Outbound (keluar)</option>
                <option value="inbound">Inbound (masuk)</option>
              </select>
            </div>
          )}
        </div>

        <div className="erp-drawer-footer">
          <button className="erp-btn" onClick={onClose}>Batal</button>
          <button className="erp-btn erp-btn-primary" disabled={saving || !form.subject.trim()} onClick={handleSave}>
            {saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan'}
          </button>
        </div>
      </div>
    </div>
  );
}

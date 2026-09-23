'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  ArrowLeft, Pencil, Phone, Mail, CalendarClock, Repeat, UserCheck,
  Plus, Activity as ActivityIcon, StickyNote, History, LayoutGrid,
} from 'lucide-react';

interface Lead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  job_title: string | null;
  source_id: string | null;
  source_name?: string | null;
  industry_id?: string | null;
  industry_name?: string | null;
  territory_id?: string | null;
  territory_name?: string | null;
  status: string;
  score: number;
  assigned_to: string | null;
  assigned_to_name?: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface LeadActivity {
  id: string;
  type: string;
  subject: string;
  description: string | null;
  status: string;
  due_date: string | null;
  created_at: string;
  created_by_name?: string | null;
}

interface TimelineEntry {
  type: string;
  date: string | null;
  title: string;
  description?: string | null;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  new: { bg: '#dbeafe', color: '#1d4ed8', label: 'Baru' },
  contacted: { bg: '#fef3c7', color: '#b45309', label: 'Dihubungi' },
  qualified: { bg: '#d1fae5', color: '#059669', label: 'Qualified' },
  unqualified: { bg: '#fee2e2', color: '#dc2626', label: 'Unqualified' },
  converted: { bg: '#ede9fe', color: '#7c3aed', label: 'Terconversi' },
};

const ACTIVITY_TYPES = [
  { value: 'call', label: 'Telepon' },
  { value: 'email', label: 'Email' },
  { value: 'meeting', label: 'Rapat' },
  { value: 'demo', label: 'Demo' },
  { value: 'note', label: 'Catatan' },
  { value: 'task', label: 'Tugas' },
  { value: 'follow_up', label: 'Follow Up' },
];

const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

function ScoreGauge({ score, size = 92 }: { score: number; size?: number }) {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const color = s >= 70 ? '#059669' : s >= 40 ? '#d97706' : '#dc2626';
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div style={{ position: 'relative', width: size, height: size }} data-keep-color>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${(s / 100) * c} ${c}`}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: size / 4.2, fontWeight: 800, color }}>{s}</span>
        <span style={{ fontSize: 9, fontWeight: 600, color: '#94a3b8' }}>SKOR</span>
      </div>
    </div>
  );
}

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can } = useCrmPerm('leads');
  const canUpdate = can('update');
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<LeadActivity[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'activities' | 'notes' | 'timeline'>('overview');

  const [showConvertModal, setShowConvertModal] = useState(false);
  const [converting, setConverting] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Lead>>({});
  const [savingEdit, setSavingEdit] = useState(false);

  // add activity
  const [showAddActivity, setShowAddActivity] = useState(false);
  const [actForm, setActForm] = useState({ type: 'call', subject: '', description: '', due_date: '' });
  const [savingActivity, setSavingActivity] = useState(false);

  const fetchAll = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get(`/crm/leads/${id}`);
      const l: Lead = res.data || res;
      setLead(l);
      setEditForm({ name: l.name, email: l.email || '', phone: l.phone || '', company_name: l.company_name || '', job_title: l.job_title || '', notes: l.notes || '' });
      const [acts, tms, nts] = await Promise.all([
        api.get(`/crm/activities?lead_id=${id}`).catch(() => ({ data: [] })),
        api.get(`/crm/leads/${id}/timeline`).catch(() => ({ data: [] })),
        api.get(`/crm/leads/${id}/notes`).catch(() => ({ data: [] })),
      ]);
      setActivities(acts.data || []);
      setTimeline(tms.data || []);
      setNotes(nts.data || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat detail lead', false); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const convert = () => {
    if (!lead) return;
    setShowConvertModal(true);
  };

  const handleConfirmConvert = async () => {
    if (!lead) return;
    setConverting(true);
    try {
      const res = await api.post(`/crm/leads/${id}/convert`, {});
      notify('Lead berhasil dikonversi');
      setShowConvertModal(false);
      if (res.data?.contact_id) router.push(`/crm/contacts/${res.data.contact_id}`);
      else fetchAll();
    } catch (e: any) { notify(e?.message || 'Gagal mengonversi lead', false); }
    finally { setConverting(false); }
  };

  const changeStatus = async (status: string) => {
    if (!lead) return;
    try {
      await api.put(`/crm/leads/${id}`, { status });
      setLead({ ...lead, status });
      notify('Status diperbarui');
    } catch (e: any) { notify(e?.message || 'Gagal mengubah status', false); }
  };

  const quickActivity = async (type: string) => {
    const labels: Record<string, string> = { call: 'Telepon', email: 'Email', meeting: 'Rapat' };
    const subject = `${labels[type] || type} — ${lead?.name || ''}`;
    try {
      await api.post('/crm/activities', { lead_id: id, type, subject, status: 'completed', completed_at: new Date().toISOString() });
      notify(`Aktivitas "${labels[type]}" tercatat`);
      fetchAll();
    } catch (e: any) { notify(e?.message || 'Gagal mencatat aktivitas', false); }
  };

  const saveEdit = async () => {
    setSavingEdit(true);
    try {
      await api.put(`/crm/leads/${id}`, editForm);
      notify('Data lead diperbarui');
      setShowEdit(false);
      fetchAll();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan perubahan', false); }
    finally { setSavingEdit(false); }
  };

  const addActivity = async () => {
    if (!actForm.subject.trim()) return notify('Subjek aktivitas wajib diisi', false);
    setSavingActivity(true);
    try {
      await api.post('/crm/activities', {
        lead_id: id,
        type: actForm.type,
        subject: actForm.subject.trim(),
        description: actForm.description.trim() || null,
        due_date: actForm.due_date || null,
        status: 'planned',
      });
      notify('Aktivitas ditambahkan');
      setShowAddActivity(false);
      setActForm({ type: 'call', subject: '', description: '', due_date: '' });
      fetchAll();
    } catch (e: any) { notify(e?.message || 'Gagal menambah aktivitas', false); }
    finally { setSavingActivity(false); }
  };

  if (loading && !lead) {
    return <div className="erp-page"><div className="erp-scroll"><LoadingOverlay loading /></div></div>;
  }
  if (!lead) {
    return (
      <div className="erp-page"><div className="erp-scroll">
        <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626', fontWeight: 700 }}>Lead tidak ditemukan.</div>
      </div></div>
    );
  }

  const badge = STATUS_BADGES[lead.status] || { bg: '#f1f5f9', color: '#475569', label: lead.status };
  const canConvert = lead.status === 'qualified' && can('update');

  const TABS = [
    { key: 'overview', label: 'Overview', icon: LayoutGrid },
    { key: 'activities', label: `Aktivitas (${activities.length})`, icon: ActivityIcon },
    { key: 'notes', label: `Catatan (${notes.length})`, icon: StickyNote },
    { key: 'timeline', label: 'Timeline', icon: History },
  ] as const;

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/leads')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">{lead.name}</div>
            <div className="erp-topbar-sub">{lead.company_name || 'Tanpa perusahaan'} · Dibuat {fmtDate(lead.created_at)}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canUpdate && <button className="erp-btn" onClick={() => setShowEdit(true)}><Pencil size={14} /> Edit</button>}
          {canConvert && (
            <button className="erp-btn erp-btn-primary" onClick={convert} disabled={converting}>
              <Repeat size={14} /> {converting ? 'Mengonversi...' : 'Konversi'}
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll" style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        {/* Main column */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Header card */}
          <div className="erp-card" style={{ padding: 20, marginBottom: 16, display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
            <ScoreGauge score={lead.score} />
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span style={{ fontSize: 18, fontWeight: 800 }}>{lead.name}</span>
                <span style={{ padding: '2px 10px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: badge.bg, color: badge.color }}>
                  {badge.label}
                </span>
              </div>
              {canUpdate && (
                <div className="erp-field" style={{ maxWidth: 220 }}>
                  <label className="erp-label">Ubah Status</label>
                  <select className="erp-select" value={lead.status} onChange={e => changeStatus(e.target.value)}>
                    {Object.entries(STATUS_BADGES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 0, borderBottom: '1px solid var(--erp-border, #e2e8f0)' }}>
            {TABS.map(t => (
              <button key={t.key}
                onClick={() => setTab(t.key)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 14px',
                  fontSize: 12.5, fontWeight: 700, cursor: 'pointer', border: 'none', background: 'none',
                  color: tab === t.key ? 'var(--erp-brand, #2563eb)' : '#64748b',
                  borderBottom: tab === t.key ? '2px solid var(--erp-brand, #2563eb)' : '2px solid transparent',
                }}>
                <t.icon size={14} /> {t.label}
              </button>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20, borderTopLeftRadius: 0 }}>
            {tab === 'overview' && (
              <div className="erp-form-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                {[
                  ['Email', lead.email || '-'],
                  ['Telepon', lead.phone || '-'],
                  ['Perusahaan', lead.company_name || '-'],
                  ['Jabatan', lead.job_title || '-'],
                  ['Sumber', lead.source_name || '-'],
                  ['Industri', lead.industry_name || '-'],
                  ['Territori', lead.territory_name || '-'],
                  ['Ditugaskan Kepada', lead.assigned_to_name || 'Belum ditugaskan'],
                  ['Dibuat', fmtDate(lead.created_at)],
                  ['Diperbarui', fmtDate(lead.updated_at)],
                ].map(([label, value]) => (
                  <div key={label} className="erp-field">
                    <label className="erp-label">{label}</label>
                    <div style={{ fontSize: 13, fontWeight: 600, padding: '8px 0' }}>{value}</div>
                  </div>
                ))}
                {lead.notes && (
                  <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
                    <label className="erp-label">Catatan</label>
                    <div style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{lead.notes}</div>
                  </div>
                )}
              </div>
            )}

            {tab === 'activities' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
                  {canUpdate && (
                    <button className="erp-btn erp-btn-primary" onClick={() => setShowAddActivity(true)}>
                      <Plus size={14} /> Tambah Aktivitas
                    </button>
                  )}
                </div>
                {activities.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Belum ada aktivitas</div>
                ) : (
                  <div style={{ position: 'relative', paddingLeft: 20 }}>
                    <div style={{ position: 'absolute', left: 5, top: 4, bottom: 4, width: 2, background: 'var(--erp-border, #e2e8f0)' }} />
                    {activities.map(a => (
                      <div key={a.id} style={{ position: 'relative', paddingBottom: 16 }}>
                        <div style={{ position: 'absolute', left: -19, top: 4, width: 10, height: 10, borderRadius: 5, background: 'var(--erp-brand, #2563eb)' }} className="dark-keep-bg" />
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{a.subject}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 2 }}>
                          {a.type} · {fmtDate(a.due_date || a.created_at)} {a.created_by_name ? `· oleh ${a.created_by_name}` : ''}
                        </div>
                        {a.description && <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>{a.description}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'notes' && (
              notes.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Belum ada catatan</div>
              ) : (
                notes.map((n: any) => (
                  <div key={n.id} className="erp-card" style={{ padding: 14, marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>
                      {n.created_by_name || 'Sistem'} · {fmtDate(n.created_at)}
                    </div>
                    <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>{n.content || n.body}</div>
                  </div>
                ))
              )
            )}

            {tab === 'timeline' && (
              timeline.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Belum ada riwayat</div>
              ) : (
                <div style={{ position: 'relative', paddingLeft: 20 }}>
                  <div style={{ position: 'absolute', left: 5, top: 4, bottom: 4, width: 2, background: 'var(--erp-border, #e2e8f0)' }} />
                  {timeline.map((t, i) => (
                    <div key={i} style={{ position: 'relative', paddingBottom: 16 }}>
                      <div style={{ position: 'absolute', left: -19, top: 4, width: 10, height: 10, borderRadius: 5, background: '#94a3b8' }} className="dark-keep-bg" />
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{t.title}</div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>{t.type} · {fmtDate(t.date)}</div>
                      {t.description && <div style={{ fontSize: 12.5, marginTop: 2 }}>{t.description}</div>}
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        </div>

        {/* Sidebar — quick actions */}
        <div style={{ width: 240, flexShrink: 0 }}>
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#64748b', marginBottom: 10, textTransform: 'uppercase' }}>Aksi Cepat</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="erp-btn" onClick={() => quickActivity('call')} disabled={!canUpdate}>
                <Phone size={14} /> Catat Telepon
              </button>
              <button className="erp-btn" onClick={() => quickActivity('email')} disabled={!canUpdate}>
                <Mail size={14} /> Catat Email
              </button>
              <button className="erp-btn" onClick={() => quickActivity('meeting')} disabled={!canUpdate}>
                <CalendarClock size={14} /> Catat Rapat
              </button>
              {lead.email && (
                <a className="erp-btn" href={`mailto:${lead.email}`} style={{ textDecoration: 'none', justifyContent: 'center' }}>
                  <Mail size={14} /> Kirim Email
                </a>
              )}
              {lead.status === 'qualified' ? (
                <button className="erp-btn erp-btn-primary" onClick={convert} disabled={converting || !canUpdate}>
                  <Repeat size={14} /> Konversi Lead
                </button>
              ) : (
                <button className="erp-btn" onClick={() => changeStatus('qualified')} disabled={!canUpdate}>
                  <UserCheck size={14} /> Tandai Qualified
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit drawer */}
      {showEdit && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowEdit(false)}>
          <div className="erp-drawer" style={{ width: 560 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">Edit Lead</span>
              <button className="erp-btn-icon" onClick={() => setShowEdit(false)}>×</button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Nama</label>
                  <input className="erp-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Jabatan</label>
                  <input className="erp-input" value={editForm.job_title || ''} onChange={e => setEditForm(f => ({ ...f, job_title: e.target.value }))} />
                </div>
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Email</label>
                  <input className="erp-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Telepon</label>
                  <input className="erp-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Perusahaan</label>
                  <input className="erp-input" value={editForm.company_name || ''} onChange={e => setEditForm(f => ({ ...f, company_name: e.target.value }))} />
                </div>
              </div>
              <div className="erp-field">
                <label className="erp-label">Catatan</label>
                <textarea className="erp-textarea" rows={4} value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowEdit(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={saveEdit} disabled={savingEdit}>
                {savingEdit ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add activity modal */}
      {showAddActivity && (
        <div className="erp-overlay" onClick={e => e.target === e.currentTarget && setShowAddActivity(false)}>
          <div className="erp-modal" style={{ width: 480, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 16 }}>Tambah Aktivitas</div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Jenis</label>
                <select className="erp-select" value={actForm.type} onChange={e => setActForm(f => ({ ...f, type: e.target.value }))}>
                  {ACTIVITY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Jatuh Tempo</label>
                <input className="erp-input" type="datetime-local" value={actForm.due_date} onChange={e => setActForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="erp-field" style={{ marginBottom: 12 }}>
              <label className="erp-label">Subjek *</label>
              <input className="erp-input" value={actForm.subject} onChange={e => setActForm(f => ({ ...f, subject: e.target.value }))} />
            </div>
            <div className="erp-field" style={{ marginBottom: 16 }}>
              <label className="erp-label">Deskripsi</label>
              <textarea className="erp-textarea" rows={3} value={actForm.description} onChange={e => setActForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="erp-btn" onClick={() => setShowAddActivity(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={addActivity} disabled={savingActivity}>
                {savingActivity ? 'Menyimpan...' : 'Simpan Aktivitas'}
              </button>
            </div>
          </div>
        </div>
      )}

      <CrmConfirmModal
        isOpen={showConvertModal}
        onClose={() => setShowConvertModal(false)}
        onConfirm={handleConfirmConvert}
        title="Konversi Lead"
        message={`Konversi lead "${lead?.name}" menjadi kontak & peluang?`}
        confirmText="Konversi Sekarang"
        type="primary"
        loading={converting}
      />
    </div>
  );
}

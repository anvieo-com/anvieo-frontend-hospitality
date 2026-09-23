'use client';

/**
 * CRM Activities — Today's Agenda.
 * Timeline grouped: overdue (red) -> today (amber) -> upcoming (gray).
 * Quick actions per item: Complete, Reschedule, Add Note.
 * Stats: calls / meetings / tasks counts for today.
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import ActivityDrawer, { ACTIVITY_TYPES } from '@/components/crm/ActivityDrawer';
import {
  Plus, ChevronLeft, Phone, Users, Mail, CheckSquare, StickyNote,
  MonitorPlay, Repeat2, CircleCheck, Clock, CalendarClock,
  ArrowLeft, CalendarDays,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Activity {
  id: string;
  type: string;
  subject: string;
  description?: string | null;
  due_date: string | null;
  duration_minutes?: number | null;
  status: string;
  priority: string;
  assigned_to_name?: string | null;
  related_name?: string | null;
  call_direction?: string | null;
}

const TYPE_ICONS: Record<string, any> = {
  call: Phone, meeting: Users, email: Mail, task: CheckSquare,
  note: StickyNote, demo: MonitorPlay, follow_up: Repeat2,
};

const GROUPS = [
  { key: 'overdue', label: 'Terlambat', color: '#dc2626', bg: '#fee2e2' },
  { key: 'today', label: 'Hari Ini', color: '#b45309', bg: '#fef3c7' },
  { key: 'upcoming', label: 'Akan Datang', color: '#475569', bg: '#f1f5f9' },
] as const;

const fmtTime = (s?: string | null) =>
  s ? new Date(s).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-';
const fmtDateShort = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }) : '-';

export default function CrmActivitiesTodayPage() {
  const router = useRouter();
  const { canCreate, canUpdate } = useCrmPerm('activities');

  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [drawerOpen, setDrawerOpen] = useState(false);
  const [reschedule, setReschedule] = useState<Activity | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [noteFor, setNoteFor] = useState<Activity | null>(null);
  const [noteText, setNoteText] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // today's agenda: due today, plus planned items already overdue
      const p = new URLSearchParams();
      p.set('limit', '100');
      p.set('date_from', new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10));
      p.set('date_to', new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
      const res = await api.get(`/crm/activities?${p}`);
      const rows: Activity[] = (res.data || []).filter((a: Activity) => a.status === 'planned');
      setItems(rows);
    } catch (e: any) { notify(e?.message || 'Gagal memuat agenda', false); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const grouped = useMemo(() => {
    const now = Date.now();
    const todayStr = new Date().toDateString();
    const g: Record<string, Activity[]> = { overdue: [], today: [], upcoming: [] };
    for (const a of items) {
      if (!a.due_date) { g.today.push(a); continue; }
      const due = new Date(a.due_date);
      if (due.getTime() < now) g.overdue.push(a);
      else if (due.toDateString() === todayStr) g.today.push(a);
      else g.upcoming.push(a);
    }
    (Object.keys(g) as Array<keyof typeof g>).forEach(k =>
      g[k].sort((x, y) => new Date(x.due_date || 0).getTime() - new Date(y.due_date || 0).getTime())
    );
    return g;
  }, [items]);

  const stats = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todays = items.filter(a => a.due_date && new Date(a.due_date).toDateString() === todayStr);
    return {
      calls: todays.filter(a => a.type === 'call').length,
      meetings: todays.filter(a => a.type === 'meeting').length,
      tasks: todays.filter(a => a.type === 'task' || a.type === 'follow_up').length,
    };
  }, [items]);

  const handleComplete = async (a: Activity) => {
    try {
      await api.post(`/crm/activities/${a.id}/complete`, {});
      notify('Aktivitas diselesaikan');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyelesaikan aktivitas', false); }
  };

  const openReschedule = (a: Activity) => {
    const due = a.due_date ? new Date(a.due_date) : new Date();
    setReschedule(a);
    setNewDate(due.toISOString().slice(0, 10));
    setNewTime(`${String(due.getHours()).padStart(2, '0')}:${String(due.getMinutes()).padStart(2, '0')}`);
  };

  const handleReschedule = async () => {
    if (!reschedule || !newDate) return;
    try {
      await api.put(`/crm/activities/${reschedule.id}`, {
        due_date: new Date(`${newDate}T${newTime || '09:00'}:00`).toISOString(),
      });
      notify('Jadwal diperbarui');
      setReschedule(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menjadwalkan ulang', false); }
  };

  const handleAddNote = async () => {
    if (!noteFor || !noteText.trim()) return;
    try {
      await api.put(`/crm/activities/${noteFor.id}`, {
        description: [noteFor.description, noteText.trim()].filter(Boolean).join('\n\n— Catatan: '),
      });
      notify('Catatan ditambahkan');
      setNoteFor(null);
      setNoteText('');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menambah catatan', false); }
  };

  const statCards = [
    { label: 'Call', value: stats.calls, icon: Phone, bg: '#dbeafe', color: '#1d4ed8' },
    { label: 'Meeting', value: stats.meetings, icon: Users, bg: '#ede9fe', color: '#7c3aed' },
    { label: 'Tugas', value: stats.tasks, icon: CheckSquare, bg: '#d1fae5', color: '#059669' },
  ];

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/activities')} title="Kembali">
            <ArrowLeft size={14} />
          </button>
          <div>
            <div className="erp-topbar-title">Agenda Hari Ini</div>
            <div className="erp-topbar-sub">
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={() => router.push('/crm/activities/calendar')}>
            <CalendarDays size={14} /> Kalender
          </button>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => setDrawerOpen(true)}>
              <Plus size={14} /> Aktivitas
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 20 }}>
          {statCards.map(c => (
            <div key={c.label} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="dark-keep-bg" style={{ width: 40, height: 40, borderRadius: 10, background: c.bg, color: c.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <c.icon size={20} />
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>{c.label} Hari Ini</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{c.value}</div>
              </div>
            </div>
          ))}
        </div>

        <LoadingOverlay loading={loading} />

        {/* timeline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, position: 'relative' }}>
          {GROUPS.map(group => {
            const groupItems = grouped[group.key];
            if (groupItems.length === 0) return null;
            return (
              <div key={group.key} style={{ display: 'flex', gap: 14 }}>
                {/* timeline rail */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span className="dark-keep-bg" style={{
                    padding: '3px 10px', borderRadius: 12, fontSize: 10.5, fontWeight: 800,
                    background: group.bg, color: group.color, whiteSpace: 'nowrap',
                  }}>
                    {group.label} ({groupItems.length})
                  </span>
                  <div className="dark-keep-bg" style={{ flex: 1, width: 2, background: 'var(--erp-border, #e2e8f0)', marginTop: 6 }} />
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {groupItems.map(a => {
                    const t = ACTIVITY_TYPES[a.type] || { label: a.type, color: '#64748b' };
                    const Icon = TYPE_ICONS[a.type] || CheckSquare;
                    return (
                      <div key={a.id} className="erp-card" style={{ padding: 14, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <div className="dark-keep-bg" style={{
                          width: 36, height: 36, borderRadius: 9, background: `${t.color}1a`, color: t.color,
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        }}>
                          <Icon size={17} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 13.5, fontWeight: 700 }}>{a.subject}</span>
                            <span style={{ fontSize: 10.5, fontWeight: 700, color: t.color }}>{t.label}</span>
                            {a.priority === 'high' || a.priority === 'urgent' ? (
                              <span className="dark-keep-bg" style={{ padding: '1px 8px', borderRadius: 10, fontSize: 9.5, fontWeight: 800, background: '#fee2e2', color: '#dc2626' }}>
                                {a.priority === 'urgent' ? 'URGENT' : 'PENTING'}
                              </span>
                            ) : null}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 3, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Clock size={11} /> {fmtTime(a.due_date)} · {fmtDateShort(a.due_date)}
                            </span>
                            {a.duration_minutes ? <span>{a.duration_minutes} menit</span> : null}
                            {a.related_name ? <span>· {a.related_name}</span> : null}
                            {a.assigned_to_name ? <span>· {a.assigned_to_name}</span> : null}
                          </div>
                          {a.description && (
                            <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 5, whiteSpace: 'pre-wrap', maxHeight: 60, overflow: 'hidden' }}>
                              {a.description}
                            </div>
                          )}
                        </div>

                        {canUpdate && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
                            <button className="erp-btn" style={{ fontSize: 11, padding: '5px 10px' }} onClick={() => handleComplete(a)}>
                              <CircleCheck size={12} /> Selesai
                            </button>
                            <button className="erp-btn" style={{ fontSize: 11, padding: '5px 10px' }} onClick={() => openReschedule(a)}>
                              <CalendarClock size={12} /> Ubah Waktu
                            </button>
                            <button className="erp-btn" style={{ fontSize: 11, padding: '5px 10px' }}
                              onClick={() => { setNoteFor(a); setNoteText(''); }}>
                              <StickyNote size={12} /> Catatan
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {!loading && items.length === 0 && (
            <div className="erp-card" style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
              <CalendarClock size={32} style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 700, fontSize: 14 }}>Tidak ada agenda</div>
              <div style={{ fontSize: 12 }}>Anda tidak punya aktivitas terjadwal, terlambat, atau mendatang.</div>
            </div>
          )}
        </div>
      </div>

      {/* reschedule modal */}
      {reschedule && (
        <div className="erp-overlay" onClick={e => e.target === e.currentTarget && setReschedule(null)}>
          <div className="erp-modal" style={{ width: 380, padding: 20 }}>
            <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 14 }}>Jadwalkan Ulang</div>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>{reschedule.subject}</div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Tanggal</label>
                <input className="erp-input" type="date" value={newDate} onChange={e => setNewDate(e.target.value)} />
              </div>
              <div className="erp-field">
                <label className="erp-label">Waktu</label>
                <input className="erp-input" type="time" value={newTime} onChange={e => setNewTime(e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button className="erp-btn" onClick={() => setReschedule(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleReschedule}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {/* add note modal */}
      {noteFor && (
        <div className="erp-overlay" onClick={e => e.target === e.currentTarget && setNoteFor(null)}>
          <div className="erp-modal" style={{ width: 420, padding: 20 }}>
            <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 4 }}>Tambah Catatan</div>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>{noteFor.subject}</div>
            <textarea className="erp-textarea" rows={4} value={noteText}
              onChange={e => setNoteText(e.target.value)} placeholder="Tulis catatan..." />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button className="erp-btn" onClick={() => setNoteFor(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" disabled={!noteText.trim()} onClick={handleAddNote}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      <ActivityDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => { notify('Aktivitas dibuat'); fetchData(); }}
      />
</div>
  );
}

'use client';

/**
 * CRM Activities — all activities with List / Calendar / Board view toggle,
 * filters (type, status, assigned_to, date range) and summary cards.
 * The Calendar tab here is a compact month strip; /crm/activities/calendar
 * holds the full monthly calendar page.
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import ActivityDrawer, { ACTIVITY_TYPES, PRIORITIES } from '@/components/crm/ActivityDrawer';
import {
  Plus, Search, RefreshCw, ChevronLeft, ChevronRight, List, CalendarDays,
  Columns3, Phone, Users, Mail, CheckSquare, StickyNote, MonitorPlay,
  Repeat2, CircleCheck, CircleAlert, CalendarClock, LayoutList,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Activity {
  id: string;
  type: string;
  subject: string;
  description?: string | null;
  contact_id?: string | null;
  company_id?: string | null;
  opportunity_id?: string | null;
  lead_id?: string | null;
  related_name?: string | null;
  due_date: string | null;
  duration_minutes?: number | null;
  status: string;
  priority: string;
  assigned_to?: string | null;
  assigned_to_name?: string | null;
  call_direction?: string | null;
  completed_at?: string | null;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  planned: { bg: '#dbeafe', color: '#1d4ed8', label: 'Terjadwal' },
  completed: { bg: '#d1fae5', color: '#059669', label: 'Selesai' },
  cancelled: { bg: '#f1f5f9', color: '#64748b', label: 'Dibatalkan' },
};

const TYPE_ICONS: Record<string, any> = {
  call: Phone, meeting: Users, email: Mail, task: CheckSquare,
  note: StickyNote, demo: MonitorPlay, follow_up: Repeat2,
};

const BOARD_COLUMNS = [
  { key: 'planned', label: 'Terjadwal' },
  { key: 'completed', label: 'Selesai' },
  { key: 'cancelled', label: 'Dibatalkan' },
];

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const fmtDateTime = (s?: string | null) =>
  s ? new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';

function isOverdue(a: Activity): boolean {
  return a.status === 'planned' && !!a.due_date && new Date(a.due_date).getTime() < Date.now();
}

function TypeIcon({ type }: { type: string }) {
  const conf = ACTIVITY_TYPES[type] || { label: type, color: '#64748b' };
  const Icon = TYPE_ICONS[type] || LayoutList;
  return (
    <div className="dark-keep-bg" title={conf.label}
      style={{ width: 30, height: 30, borderRadius: 8, background: `${conf.color}1a`, color: conf.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={15} />
    </div>
  );
}

export default function CrmActivitiesPage() {
  const router = useRouter();
  const { canCreate, canUpdate } = useCrmPerm('activities');

  const [view, setView] = useState<'list' | 'calendar' | 'board'>('list');
  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
// filters
  const [search, setSearch] = useState('');
  const [fType, setFType] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fAssigned, setFAssigned] = useState('');
  const [fDateFrom, setFDateFrom] = useState('');
  const [fDateTo, setFDateTo] = useState('');
  const [reps, setReps] = useState<any[]>([]);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);

  // board drag
  const [dragId, setDragId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      p.set('page', String(page));
      p.set('limit', '50');
      if (search) p.set('search', search);
      if (fType) p.set('type', fType);
      if (fStatus) p.set('status', fStatus);
      if (fAssigned) p.set('assigned_to', fAssigned);
      if (fDateFrom) p.set('date_from', fDateFrom);
      if (fDateTo) p.set('date_to', fDateTo);
      const res = await api.get(`/crm/activities?${p}`);
      setItems(res.data || []);
      setTotal(res.total ?? (res.data || []).length);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat aktivitas', false); }
    finally { setLoading(false); }
  }, [page, search, fType, fStatus, fAssigned, fDateFrom, fDateTo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/crm/masters/sales-reps').then(r => setReps(r.data || [])).catch(() => setReps([]));
  }, []);

  const summary = useMemo(() => ({
    total,
    completed: items.filter(a => a.status === 'completed').length,
    overdue: items.filter(isOverdue).length,
    today: items.filter(a => a.due_date && new Date(a.due_date).toDateString() === new Date().toDateString() && a.status === 'planned').length,
  }), [items, total]);

  const summaryCards = [
    { label: 'Total Aktivitas', value: fmt(summary.total), icon: LayoutList, bg: '#dbeafe', color: '#1d4ed8' },
    { label: 'Selesai', value: fmt(summary.completed), icon: CircleCheck, bg: '#d1fae5', color: '#059669' },
    { label: 'Terlambat', value: fmt(summary.overdue), icon: CircleAlert, bg: '#fee2e2', color: '#dc2626' },
    { label: 'Hari Ini', value: fmt(summary.today), icon: CalendarClock, bg: '#fef3c7', color: '#b45309' },
  ];

  const handleComplete = async (a: Activity) => {
    try {
      await api.post(`/crm/activities/${a.id}/complete`, {});
      notify('Aktivitas diselesaikan');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyelesaikan aktivitas', false); }
  };

  // board: change status on drop
  const handleBoardDrop = async (status: string) => {
    if (!dragId) return;
    const a = items.find(i => i.id === dragId);
    setDragId(null);
    if (!a || a.status === status) return;
    try {
      if (status === 'completed') await api.post(`/crm/activities/${a.id}/complete`, {});
      else await api.put(`/crm/activities/${a.id}`, { status });
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal memindahkan aktivitas', false); }
  };

  const hasFilters = search || fType || fStatus || fAssigned || fDateFrom || fDateTo;

  const resetFilters = () => {
    setSearch(''); setFType(''); setFStatus(''); setFAssigned(''); setFDateFrom(''); setFDateTo(''); setPage(1);
  };

  // mini calendar strip (current month, dots per day)
  const calCells = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth();
    const first = new Date(y, m, 1);
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7; // Monday-first
    const cells: (number | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, []);

  const activitiesByDay = useMemo(() => {
    const map: Record<number, Activity[]> = {};
    for (const a of items) {
      if (!a.due_date) continue;
      const d = new Date(a.due_date);
      if (d.getFullYear() !== new Date().getFullYear() || d.getMonth() !== new Date().getMonth()) continue;
      (map[d.getDate()] ||= []).push(a);
    }
    return map;
  }, [items]);

  const renderRowActions = (a: Activity) => (
    <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
      {canUpdate && a.status === 'planned' && (
        <button className="erp-btn erp-btn-icon" title="Tandai selesai" onClick={() => handleComplete(a)}>
          <CircleCheck size={14} style={{ color: '#059669' }} />
        </button>
      )}
      {canUpdate && (
        <button className="erp-btn erp-btn-icon" title="Edit" onClick={() => { setEditing(a); setDrawerOpen(true); }}>
          ✎
        </button>
      )}
    </div>
  );

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Aktivitas</div>
          <div className="erp-topbar-sub">Kelola call, meeting, tugas & follow-up — {total} data</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {/* view toggle */}
          <div style={{ display: 'flex', gap: 2, border: '1px solid var(--erp-border, #e2e8f0)', borderRadius: 8, padding: 2 }}>
            {([
              { key: 'list', icon: List, label: 'List' },
              { key: 'calendar', icon: CalendarDays, label: 'Kalender' },
              { key: 'board', icon: Columns3, label: 'Board' },
            ] as const).map(v => (
              <button key={v.key} onClick={() => setView(v.key)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 6,
                  fontSize: 12, fontWeight: 700, cursor: 'pointer', border: 'none',
                  background: view === v.key ? 'var(--erp-brand, #2563eb)' : 'transparent',
                  color: view === v.key ? '#fff' : 'inherit',
                }}
                className={view === v.key ? 'dark-keep-bg' : ''}
              >
                <v.icon size={13} /> {v.label}
              </button>
            ))}
          </div>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => { setEditing(null); setDrawerOpen(true); }}>
              <Plus size={14} /> Aktivitas
            </button>
          )}
          <button className="erp-btn" onClick={() => router.push('/crm/activities/calendar')} title="Kalender penuh">
            <CalendarDays size={14} />
          </button>
          <button className="erp-btn" onClick={() => router.push('/crm/activities/reports')} title="Laporan aktivitas">
            <Search size={14} />
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 20 }}>
          {summaryCards.map(c => (
            <div key={c.label} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="dark-keep-bg" style={{ width: 40, height: 40, borderRadius: 10, background: c.bg, color: c.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <c.icon size={20} />
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>{c.label}</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{c.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filter bar */}
        <div className="erp-card" style={{ padding: 16, marginBottom: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
            <div className="erp-field" style={{ minWidth: 220, flex: 1 }}>
              <label className="erp-label">Cari</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="erp-input" placeholder="Subjek aktivitas..."
                  value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
                {hasFilters && (
                  <button className="erp-btn" onClick={resetFilters} title="Reset filter"><RefreshCw size={14} /></button>
                )}
              </div>
            </div>
            <div className="erp-field" style={{ minWidth: 130 }}>
              <label className="erp-label">Tipe</label>
              <select className="erp-select" value={fType} onChange={e => { setFType(e.target.value); setPage(1); }}>
                <option value="">Semua</option>
                {Object.entries(ACTIVITY_TYPES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
              </select>
            </div>
            <div className="erp-field" style={{ minWidth: 130 }}>
              <label className="erp-label">Status</label>
              <select className="erp-select" value={fStatus} onChange={e => { setFStatus(e.target.value); setPage(1); }}>
                <option value="">Semua</option>
                {Object.entries(STATUS_BADGES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
              </select>
            </div>
            <div className="erp-field" style={{ minWidth: 150 }}>
              <label className="erp-label">Ditugaskan</label>
              <select className="erp-select" value={fAssigned} onChange={e => { setFAssigned(e.target.value); setPage(1); }}>
                <option value="">Semua</option>
                {reps.map(r => <option key={r.id} value={r.id}>{r.name || r.full_name}</option>)}
              </select>
            </div>
            <div className="erp-field" style={{ width: 230 }}>
              <label className="erp-label">Rentang Tanggal</label>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input className="erp-input" type="date" value={fDateFrom} onChange={e => { setFDateFrom(e.target.value); setPage(1); }} />
                <span style={{ color: '#94a3b8' }}>–</span>
                <input className="erp-input" type="date" value={fDateTo} onChange={e => { setFDateTo(e.target.value); setPage(1); }} />
              </div>
            </div>
          </div>
        </div>

        <LoadingOverlay loading={loading} />

        {/* ── LIST VIEW ── */}
        {view === 'list' && (
          <div className="erp-card" style={{ position: 'relative', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 46 }}>Tipe</th>
                    <th>Subjek</th>
                    <th>Terkait</th>
                    <th>Jatuh Tempo</th>
                    <th>Status</th>
                    <th>Prioritas</th>
                    <th>Ditugaskan</th>
                    <th style={{ width: 100 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 && !loading ? (
                    <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Tidak ada aktivitas</td></tr>
                  ) : items.map(a => {
                    const badge = STATUS_BADGES[a.status] || { bg: '#f1f5f9', color: '#475569', label: a.status };
                    const prio = PRIORITIES[a.priority] || PRIORITIES.normal;
                    const overdue = isOverdue(a);
                    return (
                      <tr key={a.id} style={{ cursor: 'pointer' }} onClick={() => { setEditing(a); setDrawerOpen(true); }}>
                        <td><TypeIcon type={a.type} /></td>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{a.subject}</div>
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>
                            {a.duration_minutes ? `${a.duration_minutes} menit` : ''}
                            {a.call_direction ? ` · ${a.call_direction === 'inbound' ? 'Masuk' : 'Keluar'}` : ''}
                          </div>
                        </td>
                        <td style={{ fontSize: 12 }}>{a.related_name || '-'}</td>
                        <td style={{ fontSize: 12, color: overdue ? '#dc2626' : undefined, fontWeight: overdue ? 700 : 400 }}>
                          {fmtDateTime(a.due_date)}{overdue ? ' ⚠' : ''}
                        </td>
                        <td>
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: badge.bg, color: badge.color }}>
                            {badge.label}
                          </span>
                        </td>
                        <td>
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: prio.bg, color: prio.color }}>
                            {prio.label}
                          </span>
                        </td>
                        <td style={{ fontSize: 12 }}>{a.assigned_to_name || '-'}</td>
                        <td>{renderRowActions(a)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid var(--erp-border, #e2e8f0)' }}>
                <span style={{ fontSize: 12, color: '#64748b' }}>Halaman {page} dari {totalPages}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="erp-btn erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
                  <button className="erp-btn erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── CALENDAR VIEW (month strip) ── */}
        {view === 'calendar' && (
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontWeight: 800, marginBottom: 12, textTransform: 'capitalize', fontSize: 14 }}>
              {new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => (
                <div key={d} style={{ fontSize: 10.5, fontWeight: 700, color: '#94a3b8', textAlign: 'center', padding: 4 }}>{d}</div>
              ))}
              {calCells.map((d, i) => {
                if (d === null) return <div key={`e${i}`} />;
                const dayActs = activitiesByDay[d] || [];
                const isToday = d === new Date().getDate();
                const types = Array.from(new Set(dayActs.map(a => a.type)));
                return (
                  <div key={d} onClick={() => dayActs.length && router.push(`/crm/activities/calendar?day=${d}`)}
                    style={{
                      minHeight: 58, borderRadius: 8, padding: 6, cursor: dayActs.length ? 'pointer' : 'default',
                      border: `1px solid ${isToday ? '#2563eb' : 'var(--erp-border, #e2e8f0)'}`,
                      background: isToday ? 'rgba(37,99,235,0.06)' : 'transparent',
                    }}>
                    <div style={{ fontSize: 11, fontWeight: isToday ? 800 : 600, marginBottom: 4, color: isToday ? '#2563eb' : undefined }}>{d}</div>
                    <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                      {types.map(t => (
                        <span key={t} className="dark-keep-bg" style={{ width: 7, height: 7, borderRadius: 4, background: ACTIVITY_TYPES[t]?.color || '#64748b' }} />
                      ))}
                    </div>
                    {dayActs.length > 0 && <div style={{ fontSize: 9.5, color: '#94a3b8', marginTop: 3 }}>{dayActs.length} aktivitas</div>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── BOARD VIEW ── */}
        {view === 'board' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, alignItems: 'start' }}>
            {BOARD_COLUMNS.map(col => {
              const colItems = items.filter(a => a.status === col.key);
              return (
                <div key={col.key} className="erp-card" style={{ padding: 12, minHeight: 200 }}
                  onDragOver={e => e.preventDefault()}
                  onDrop={() => handleBoardDrop(col.key)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 800 }}>
                      {col.label}
                      <span style={{ marginLeft: 6, fontSize: 10.5, color: '#94a3b8' }}>{colItems.length}</span>
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {colItems.map(a => {
                      const overdue = isOverdue(a);
                      return (
                        <div key={a.id} draggable={canUpdate} onDragStart={() => setDragId(a.id)}
                          onClick={() => { setEditing(a); setDrawerOpen(true); }}
                          style={{
                            border: '1px solid var(--erp-border, #e2e8f0)', borderRadius: 10, padding: 10,
                            cursor: 'grab', background: 'var(--erp-surface, transparent)', display: 'flex', gap: 8,
                          }}>
                          <TypeIcon type={a.type} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.subject}</div>
                            <div style={{ fontSize: 10.5, color: overdue ? '#dc2626' : '#94a3b8', fontWeight: overdue ? 700 : 400 }}>
                              {fmtDateTime(a.due_date)}{overdue ? ' ⚠' : ''}
                            </div>
                          </div>
                          {a.status === 'planned' && canUpdate && (
                            <button className="erp-btn erp-btn-icon" onClick={e => { e.stopPropagation(); handleComplete(a); }} title="Selesai">
                              <CircleCheck size={14} style={{ color: '#059669' }} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                    {colItems.length === 0 && <div style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', padding: 20 }}>Kosong</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ActivityDrawer
        open={drawerOpen}
        activity={editing}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => { notify(editing ? 'Aktivitas diperbarui' : 'Aktivitas dibuat'); fetchData(); }}
      />
</div>
  );
}

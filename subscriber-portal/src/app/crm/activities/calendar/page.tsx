'use client';

/**
 * CRM Activities — full monthly calendar.
 * Activity dots colored per type; clicking a day expands its activities
 * in a side panel with quick complete/edit actions.
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import ActivityDrawer, { ACTIVITY_TYPES } from '@/components/crm/ActivityDrawer';
import {
  Plus, ChevronLeft, ChevronRight, ArrowLeft, CircleCheck, Clock, X,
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
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  planned: { bg: '#dbeafe', color: '#1d4ed8', label: 'Terjadwal' },
  completed: { bg: '#d1fae5', color: '#059669', label: 'Selesai' },
  cancelled: { bg: '#f1f5f9', color: '#64748b', label: 'Dibatalkan' },
};

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const fmtTime = (s?: string | null) =>
  s ? new Date(s).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-';

export default function CrmActivitiesCalendarPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { canCreate, canUpdate } = useCrmPerm('activities');

  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<number | null>(
    searchParams.get('day') ? Number(searchParams.get('day')) : null
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 0);
      const p = new URLSearchParams();
      p.set('limit', '200');
      p.set('date_from', start.toISOString().slice(0, 10));
      p.set('date_to', end.toISOString().slice(0, 10));
      const res = await api.get(`/crm/activities?${p}`);
      setItems(res.data || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat kalender', false); }
    finally { setLoading(false); }
  }, [year, month]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const byDay = useMemo(() => {
    const map: Record<number, Activity[]> = {};
    for (const a of items) {
      if (!a.due_date) continue;
      const d = new Date(a.due_date);
      if (d.getFullYear() === year && d.getMonth() === month) {
        (map[d.getDate()] ||= []).push(a);
      }
    }
    return map;
  }, [items, year, month]);

  // Monday-first grid cells
  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7;
    const arr: (number | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(d);
    while (arr.length % 7 !== 0) arr.push(null);
    return arr;
  }, [year, month]);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1);
    setSelectedDay(null);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1);
    setSelectedDay(null);
  };

  const handleComplete = async (a: Activity) => {
    try {
      await api.post(`/crm/activities/${a.id}/complete`, {});
      notify('Aktivitas diselesaikan');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyelesaikan aktivitas', false); }
  };

  const selectedActs = selectedDay ? (byDay[selectedDay] || []) : [];

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/activities')} title="Kembali">
            <ArrowLeft size={14} />
          </button>
          <div>
            <div className="erp-topbar-title">Kalender Aktivitas</div>
            <div className="erp-topbar-sub">{MONTH_NAMES[month]} {year}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="erp-btn erp-btn-icon" onClick={prevMonth}><ChevronLeft size={14} /></button>
          <button className="erp-btn" onClick={() => { setYear(today.getFullYear()); setMonth(today.getMonth()); setSelectedDay(today.getDate()); }}>
            Hari Ini
          </button>
          <button className="erp-btn erp-btn-icon" onClick={nextMonth}><ChevronRight size={14} /></button>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => { setEditing(null); setDrawerOpen(true); }}>
              <Plus size={14} /> Aktivitas
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: selectedDay ? '1fr 340px' : '1fr', gap: 16, alignItems: 'start' }}>
          {/* calendar grid */}
          <div className="erp-card" style={{ padding: 16, position: 'relative' }}>
            <LoadingOverlay loading={loading} />
            {/* type legend */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              {Object.entries(ACTIVITY_TYPES).map(([k, t]) => (
                <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, fontWeight: 700, color: '#64748b' }}>
                  <span className="dark-keep-bg" style={{ width: 8, height: 8, borderRadius: 4, background: t.color }} />
                  {t.label}
                </span>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => (
                <div key={d} style={{ fontSize: 10.5, fontWeight: 700, color: '#94a3b8', textAlign: 'center', padding: 4 }}>{d}</div>
              ))}
              {cells.map((d, i) => {
                if (d === null) return <div key={`e${i}`} />;
                const dayActs = byDay[d] || [];
                const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                const isSelected = selectedDay === d;
                const types = Array.from(new Set(dayActs.map(a => a.type)));
                return (
                  <div key={d} onClick={() => setSelectedDay(isSelected ? null : d)}
                    style={{
                      minHeight: 74, borderRadius: 10, padding: 8, cursor: 'pointer',
                      border: `1.5px solid ${isSelected ? '#2563eb' : isToday ? '#93c5fd' : 'var(--erp-border, #e2e8f0)'}`,
                      background: isSelected ? 'rgba(37,99,235,0.08)' : isToday ? 'rgba(37,99,235,0.04)' : 'transparent',
                    }}>
                    <div style={{ fontSize: 11.5, fontWeight: isToday || isSelected ? 800 : 600, color: isToday ? '#2563eb' : undefined, marginBottom: 5 }}>{d}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {dayActs.slice(0, 3).map(a => (
                        <div key={a.id} className="dark-keep-bg" style={{
                          fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 4,
                          background: `${ACTIVITY_TYPES[a.type]?.color || '#64748b'}22`,
                          color: ACTIVITY_TYPES[a.type]?.color || '#64748b',
                          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>
                          {fmtTime(a.due_date)} {a.subject}
                        </div>
                      ))}
                      {dayActs.length > 3 && (
                        <div style={{ fontSize: 9, color: '#94a3b8', fontWeight: 700 }}>+{dayActs.length - 3} lainnya</div>
                      )}
                      {dayActs.length === 0 && types.length === 0 && null}
                    </div>
                    {/* dots per type when > 3 items */}
                    {dayActs.length > 3 && (
                      <div style={{ display: 'flex', gap: 3, marginTop: 3 }}>
                        {types.map(t => (
                          <span key={t} className="dark-keep-bg" style={{ width: 6, height: 6, borderRadius: 3, background: ACTIVITY_TYPES[t]?.color || '#64748b' }} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* day detail panel */}
          {selectedDay && (
            <div className="erp-card" style={{ padding: 16, position: 'sticky', top: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>
                    {new Date(year, month, selectedDay).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>{selectedActs.length} aktivitas</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {canCreate && (
                    <button className="erp-btn erp-btn-icon" title="Tambah di tanggal ini"
                      onClick={() => { setEditing(null); setDrawerOpen(true); }}>
                      <Plus size={14} />
                    </button>
                  )}
                  <button className="erp-btn erp-btn-icon" onClick={() => setSelectedDay(null)}><X size={14} /></button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {selectedActs.length === 0 && (
                  <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 12, padding: 24 }}>Tidak ada aktivitas</div>
                )}
                {selectedActs
                  .sort((a, b) => new Date(a.due_date || 0).getTime() - new Date(b.due_date || 0).getTime())
                  .map(a => {
                    const t = ACTIVITY_TYPES[a.type] || { label: a.type, color: '#64748b' };
                    const badge = STATUS_BADGES[a.status] || { bg: '#f1f5f9', color: '#475569', label: a.status };
                    return (
                      <div key={a.id} style={{
                        border: '1px solid var(--erp-border, #e2e8f0)', borderRadius: 10, padding: 10,
                        borderLeft: `3px solid ${t.color}`,
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                          <Clock size={11} style={{ color: '#94a3b8' }} />
                          <span style={{ fontSize: 11, fontWeight: 800, color: t.color }}>{fmtTime(a.due_date)}</span>
                          <span style={{ fontSize: 9.5, fontWeight: 700, color: t.color }}>· {t.label}</span>
                          <span style={{ marginLeft: 'auto', padding: '1px 7px', borderRadius: 8, fontSize: 9, fontWeight: 700, background: badge.bg, color: badge.color }}>
                            {badge.label}
                          </span>
                        </div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
                          onClick={() => { setEditing(a); setDrawerOpen(true); }}>
                          {a.subject}
                        </div>
                        {a.related_name && <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>{a.related_name}</div>}
                        {a.status === 'planned' && canUpdate && (
                          <button className="erp-btn" style={{ fontSize: 10.5, padding: '4px 8px', marginTop: 6 }}
                            onClick={() => handleComplete(a)}>
                            <CircleCheck size={11} /> Selesai
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>

      <ActivityDrawer
        open={drawerOpen}
        activity={editing}
        defaultDue={selectedDay ? `${year}-${String(month + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}` : ''}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => { notify(editing ? 'Aktivitas diperbarui' : 'Aktivitas dibuat'); fetchData(); }}
      />
</div>
  );
}

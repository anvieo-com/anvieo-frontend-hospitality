'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Calendar, RefreshCw, Loader2, CheckCircle, AlertCircle, Clock,
  FileText, ChevronLeft, ChevronRight, X
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const MONTHS = [
  { value: 1, label: 'Januari' }, { value: 2, label: 'Februari' }, { value: 3, label: 'Maret' },
  { value: 4, label: 'April' }, { value: 5, label: 'Mei' }, { value: 6, label: 'Juni' },
  { value: 7, label: 'Juli' }, { value: 8, label: 'Agustus' }, { value: 9, label: 'September' },
  { value: 10, label: 'Oktober' }, { value: 11, label: 'November' }, { value: 12, label: 'Desember' },
];

const DAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

interface DeadlineItem {
  id: string;
  tax_name: string;
  tax_type: string;
  description: string;
  due_date: string;
  setor_status: 'pending' | 'done';
  lapor_status: 'pending' | 'done' | null;
  amount: number;
}

interface CalendarDay {
  date: number;
  month: number;
  year: number;
  isCurrentMonth: boolean;
  deadlines: DeadlineItem[];
}

const getDayStatus = (deadlines: DeadlineItem[]): 'overdue' | 'due-soon' | 'done' | 'none' => {
  if (deadlines.length === 0) return 'none';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const allDone = deadlines.every(d => d.setor_status === 'done' && (d.lapor_status === 'done' || d.lapor_status === null));
  if (allDone) return 'done';
  const hasOverdue = deadlines.some(d => {
    const dl = new Date(d.due_date);
    dl.setHours(0, 0, 0, 0);
    return dl < today && (d.setor_status !== 'done' || (d.lapor_status !== null && d.lapor_status !== 'done'));
  });
  if (hasOverdue) return 'overdue';
  const hasDueSoon = deadlines.some(d => {
    const dl = new Date(d.due_date);
    dl.setHours(0, 0, 0, 0);
    const diff = Math.ceil((dl.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff >= 0 && diff <= 7 && (d.setor_status !== 'done' || (d.lapor_status !== null && d.lapor_status !== 'done'));
  });
  if (hasDueSoon) return 'due-soon';
  return 'none';
};

const STATUS_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  overdue: { bg: '#fef2f2', border: '#fca5a5', text: '#dc2626' },
  'due-soon': { bg: '#fffbeb', border: '#fcd34d', text: '#d97706' },
  done: { bg: '#f0fdf4', border: '#86efac', text: '#16a34a' },
  none: { bg: 'transparent', border: 'transparent', text: '#475569' },
};

export default function TaxCalendarPage() {
  const { canRead, canUpdate } = usePerm('/finance/tax/calendar');
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [items, setItems] = useState<DeadlineItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [selectedDay, setSelectedDay] = useState<{ date: number; month: number; year: number } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/finance/tax/calendar/${month}/${year}`);
      const rawList = Array.isArray(res) ? res : (res?.data || res?.items || []);
      setItems(Array.isArray(rawList) ? rawList : []);
    } catch (e: any) { 
      setItems([]);
      notify(e?.message || 'Gagal memuat kalender pajak', false); 
    }
    finally { setLoading(false); }
  }, [month, year]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleToggleStatus = async (deadlineId: string, field: 'setor_status' | 'lapor_status', current: string) => {
    const newStatus = current === 'done' ? 'pending' : 'done';
    setSaving(true);
    try {
      await api.put(`/finance/tax/calendar/${deadlineId}/status`, { [field]: newStatus });
      setItems(prev => (Array.isArray(prev) ? prev : []).map(item => {
        if (item.id !== deadlineId) return item;
        return { ...item, [field]: newStatus };
      }));
      notify(`${field === 'setor_status' ? 'Setor' : 'Lapor'} berhasil diupdate`);
    } catch (e: any) { notify(e?.message || 'Gagal update status', false); }
    finally { setSaving(false); }
  };

  const calendarDays = useMemo((): CalendarDay[] => {
    const safeItems = Array.isArray(items) ? items : [];
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const daysInMonth = lastDay.getDate();
    let startDayOfWeek = firstDay.getDay();
    startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

    const days: CalendarDay[] = [];

    const prevMonthLastDay = new Date(year, month - 1, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      const prevMonth = month === 1 ? 12 : month - 1;
      const prevYear = month === 1 ? year - 1 : year;
      const dateStr = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ date: d, month: prevMonth, year: prevYear, isCurrentMonth: false, deadlines: safeItems.filter(it => it.due_date === dateStr) });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ date: d, month, year, isCurrentMonth: true, deadlines: safeItems.filter(it => it.due_date === dateStr) });
    }

    const remaining = 42 - days.length;
    for (let d = 1; d <= remaining; d++) {
      const nextMonth = month === 12 ? 1 : month + 1;
      const nextYear = month === 12 ? year + 1 : year;
      const dateStr = `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ date: d, month: nextMonth, year: nextYear, isCurrentMonth: false, deadlines: safeItems.filter(it => it.due_date === dateStr) });
    }

    return days;
  }, [month, year, items]);

  const selectedDayDeadlines = useMemo(() => {
    if (!selectedDay) return [];
    const safeItems = Array.isArray(items) ? items : [];
    const dateStr = `${selectedDay.year}-${String(selectedDay.month).padStart(2, '0')}-${String(selectedDay.date).padStart(2, '0')}`;
    return safeItems.filter(it => it.due_date === dateStr);
  }, [selectedDay, items]);

  const handlePrevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else { setMonth(m => m - 1); }
    setSelectedDay(null);
  };

  const handleNextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else { setMonth(m => m + 1); }
    setSelectedDay(null);
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat kalender pajak..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Kalender Pajak</div>
          <div className="erp-topbar-sub">Kalender Jatuh Tempo Pajak</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="erp-btn" onClick={handlePrevMonth} style={{ padding: '4px 8px' }}><ChevronLeft size={14} /></button>
          <select className="erp-select" style={{ width: 140 }} value={month} onChange={e => { setMonth(parseInt(e.target.value)); setSelectedDay(null); }}>
            {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <input className="erp-input" type="number" style={{ width: 90 }} value={year} onChange={e => { setYear(parseInt(e.target.value) || now.getFullYear()); setSelectedDay(null); }} />
          <button className="erp-btn" onClick={handleNextMonth} style={{ padding: '4px 8px' }}><ChevronRight size={14} /></button>
          <button className="erp-btn" onClick={fetchData} disabled={loading}><RefreshCw size={14} /></button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
                {DAY_HEADERS.map(day => (
                  <div key={day} style={{
                    padding: '10px 4px', textAlign: 'center', fontSize: 11, fontWeight: 700,
                    color: day === 'Min' ? '#dc2626' : '#475569',
                    background: '#f8fafc', borderBottom: '1px solid var(--border)',
                  }}>
                    {day}
                  </div>
                ))}

                {calendarDays.map((day, idx) => {
                  const status = getDayStatus(day.deadlines);
                  const colors = STATUS_COLORS[status];
                  const isToday = day.isCurrentMonth && day.date === today.getDate() && day.month === (today.getMonth() + 1) && day.year === today.getFullYear();
                  const isSelected = selectedDay && day.date === selectedDay.date && day.month === selectedDay.month && day.year === selectedDay.year;
                  const isSunday = idx % 7 === 6;

                  return (
                    <div
                      key={idx}
                      onClick={() => day.isCurrentMonth && setSelectedDay({ date: day.date, month: day.month, year: day.year })}
                      style={{
                        minHeight: 80, padding: '6px 8px',
                        borderRight: (idx + 1) % 7 !== 0 ? '1px solid var(--border)' : 'none',
                        borderBottom: '1px solid var(--border)',
                        background: isSelected ? '#eff6ff' : day.isCurrentMonth ? colors.bg : '#fafafa',
                        cursor: day.isCurrentMonth ? 'pointer' : 'default',
                        opacity: day.isCurrentMonth ? 1 : 0.4,
                        position: 'relative',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => { if (day.isCurrentMonth && !isSelected) (e.currentTarget as HTMLElement).style.background = '#f8fafc'; }}
                      onMouseLeave={e => { if (day.isCurrentMonth && !isSelected) (e.currentTarget as HTMLElement).style.background = isSelected ? '#eff6ff' : colors.bg; }}
                    >
                      <div style={{
                        fontSize: 12, fontWeight: isToday ? 800 : 600,
                        color: isToday ? '#2563eb' : isSunday ? '#dc2626' : day.isCurrentMonth ? '#1e293b' : '#94a3b8',
                        marginBottom: 4,
                        display: 'flex', alignItems: 'center', gap: 4,
                      }}>
                        {isToday && <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#2563eb' }} />}
                        {day.date}
                      </div>
                      {day.deadlines.slice(0, 2).map(dl => {
                        const dlColors = STATUS_COLORS[getDayStatus([dl])];
                        return (
                          <div key={dl.id} style={{
                            fontSize: 9, fontWeight: 600, padding: '1px 4px', marginBottom: 2,
                            borderRadius: 3, background: dlColors.bg, color: dlColors.text,
                            borderLeft: `2px solid ${dlColors.text}`,
                            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                          }}>
                            {dl.tax_type}
                          </div>
                        );
                      })}
                      {day.deadlines.length > 2 && (
                        <div style={{ fontSize: 9, color: '#64748b', fontWeight: 600 }}>+{day.deadlines.length - 2} lagi</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ marginTop: 12, display: 'flex', gap: 16, justifyContent: 'center', fontSize: 11, color: 'var(--text-faint)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: '#dc2626' }} />
                <span>Overdue (terlambat)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: '#d97706' }} />
                <span>Jatuh tempo minggu ini</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: '#16a34a' }} />
                <span>Selesai</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: '#e2e8f0', border: '1px solid #cbd5e1' }} />
                <span>Tidak ada deadline</span>
              </div>
            </div>
          </div>

          <div style={{ width: 340, flexShrink: 0 }}>
            <div className="erp-card" style={{ padding: 0, overflow: 'hidden', position: 'sticky', top: 0 }}>
              <div style={{
                padding: '14px 16px', borderBottom: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                background: '#f8fafc',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Calendar size={16} color="#2563eb" />
                  <span style={{ fontSize: 14, fontWeight: 700 }}>
                    {selectedDay
                      ? `${selectedDay.date} ${MONTHS.find(m => m.value === selectedDay.month)?.label} ${selectedDay.year}`
                      : 'Pilih Tanggal'}
                  </span>
                </div>
                {selectedDay && (
                  <button className="erp-btn-icon" onClick={() => setSelectedDay(null)}><X size={14} /></button>
                )}
              </div>

              <div style={{ padding: 16, maxHeight: 500, overflowY: 'auto' }}>
                {!selectedDay && (
                  <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-faint)' }}>
                    <Calendar size={32} style={{ opacity: 0.15, marginBottom: 8 }} />
                    <p style={{ fontSize: 13 }}>Klik tanggal pada kalender untuk melihat detail deadline pajak</p>
                  </div>
                )}

                {selectedDay && selectedDayDeadlines.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-faint)' }}>
                    <CheckCircle size={32} style={{ opacity: 0.15, marginBottom: 8 }} />
                    <p style={{ fontSize: 13 }}>Tidak ada deadline pajak pada tanggal ini</p>
                  </div>
                )}

                {selectedDay && selectedDayDeadlines.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {selectedDayDeadlines.map(dl => {
                      const isDone = dl.setor_status === 'done' && (dl.lapor_status === 'done' || dl.lapor_status === null);
                      const statusColor = isDone ? '#16a34a' : '#d97706';

                      return (
                        <div key={dl.id} style={{
                          border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden',
                          borderLeft: `3px solid ${statusColor}`,
                        }}>
                          <div style={{ padding: '10px 12px', background: isDone ? '#f0fdf4' : '#fffbeb' }}>
                            <div style={{ fontWeight: 700, fontSize: 13, color: statusColor, marginBottom: 2 }}>{dl.tax_name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{dl.description}</div>
                            <div style={{ fontSize: 11, color: '#475569', marginTop: 4 }}>
                              Jatuh tempo: <strong>{dl.due_date}</strong>
                            </div>
                            {dl.amount > 0 && (
                              <div style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', color: '#1e293b', marginTop: 4 }}>
                                {formatRupiah(dl.amount)}
                              </div>
                            )}
                          </div>

                          <div style={{ padding: '8px 12px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <label style={{
                              display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: canUpdate ? 'pointer' : 'default',
                              padding: '4px 0',
                            }}>
                              <input
                                type="checkbox"
                                checked={dl.setor_status === 'done'}
                                disabled={!canUpdate || saving}
                                onChange={() => handleToggleStatus(dl.id, 'setor_status', dl.setor_status)}
                                style={{ width: 16, height: 16, accentColor: '#16a34a', cursor: canUpdate ? 'pointer' : 'default' }}
                              />
                              <span style={{ fontWeight: 600 }}>Setor</span>
                              {dl.setor_status === 'done'
                                ? <CheckCircle size={14} color="#16a34a" />
                                : <AlertCircle size={14} color="#dc2626" />}
                              <span style={{ color: dl.setor_status === 'done' ? '#16a34a' : '#dc2626', fontSize: 11 }}>
                                {dl.setor_status === 'done' ? 'Sudah' : 'Belum'}
                              </span>
                            </label>

                            {dl.lapor_status !== null && (
                              <label style={{
                                display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: canUpdate ? 'pointer' : 'default',
                                padding: '4px 0',
                              }}>
                                <input
                                  type="checkbox"
                                  checked={dl.lapor_status === 'done'}
                                  disabled={!canUpdate || saving}
                                  onChange={() => handleToggleStatus(dl.id, 'lapor_status', dl.lapor_status || 'pending')}
                                  style={{ width: 16, height: 16, accentColor: '#16a34a', cursor: canUpdate ? 'pointer' : 'default' }}
                                />
                                <span style={{ fontWeight: 600 }}>Lapor</span>
                                {dl.lapor_status === 'done'
                                  ? <CheckCircle size={14} color="#16a34a" />
                                  : <AlertCircle size={14} color="#dc2626" />}
                                <span style={{ color: dl.lapor_status === 'done' ? '#16a34a' : '#dc2626', fontSize: 11 }}>
                                  {dl.lapor_status === 'done' ? 'Sudah' : 'Belum'}
                                </span>
                              </label>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

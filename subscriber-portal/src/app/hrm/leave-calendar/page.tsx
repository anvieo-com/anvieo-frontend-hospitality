'use client';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { RefreshCw, ChevronLeft, ChevronRight, Calendar, AlertCircle, Users, Sun } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import LoadingOverlay from "@/components/LoadingOverlay";

interface LeaveRequest {
  req_id: number;
  employee_name: string;
  employee_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: string;
}

const LEAVE_TYPE_COLORS: Record<string, string> = {
  Annual: '#22c55e',
  Sick: '#f97316',
  Special: '#a855f7',
  Maternity: '#ec4899',
  Paternity: '#3b82f6',
  Bereavement: '#78716c',
};

const DAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const getDaysInMonth = (year: number, month: number) => {
  const date = new Date(year, month, 1);
  const days: Date[] = [];
  while (date.getMonth() === month) {
    days.push(new Date(date));
    date.setDate(date.getDate() + 1);
  }
  return days;
};

const getFirstDayOffset = (year: number, month: number) => {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1;
};

const formatDateStr = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const isToday = (d: Date) => formatDateStr(d) === formatDateStr(new Date());

const isWeekend = (d: Date) => {
  const dow = d.getDay();
  return dow === 0 || dow === 6;
};

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.substring(0, 2).toUpperCase();
};

export default function LeaveCalendarPage() {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [hiddenTypes, setHiddenTypes] = useState<Set<string>>(new Set());
  const leftPanelRef = useRef<HTMLDivElement>(null);
  const [panelHeight, setPanelHeight] = useState(0);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/hrm/leaves');
      const data = Array.isArray(res) ? res : res?.data ?? [];
      setLeaves(data);
    } catch (err: any) {
      setError(err?.message || 'Gagal memuat data cuti');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const el = leftPanelRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setPanelHeight(entry.contentRect.height);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const approvedLeaves = useMemo(
    () => leaves.filter((l) => l.status === 'Approved' || l.status === 'APPROVED'),
    [leaves]
  );

  const leaveMap = useMemo(() => {
    const map: Record<string, LeaveRequest[]> = {};
    approvedLeaves.forEach((leave) => {
      const start = new Date(leave.start_date + 'T00:00:00');
      const end = new Date(leave.end_date + 'T00:00:00');
      const cur = new Date(start);
      while (cur <= end) {
        const key = formatDateStr(cur);
        if (!map[key]) map[key] = [];
        map[key].push(leave);
        cur.setDate(cur.getDate() + 1);
      }
    });
    return map;
  }, [approvedLeaves]);

  const todayStr = formatDateStr(new Date());
  const todayLeaves = useMemo(
    () => (leaveMap[todayStr] || []).filter((l) => !hiddenTypes.has(l.leave_type)),
    [leaveMap, todayStr, hiddenTypes]
  );

  const days = useMemo(() => getDaysInMonth(currentYear, currentMonth), [currentYear, currentMonth]);
  const offset = useMemo(() => getFirstDayOffset(currentYear, currentMonth), [currentYear, currentMonth]);

  const numRows = useMemo(() => Math.ceil((offset + days.length) / 7), [offset, days]);

  const allLeaveTypes = useMemo(() => {
    const types = new Set<string>();
    approvedLeaves.forEach((l) => types.add(l.leave_type));
    return Array.from(types);
  }, [approvedLeaves]);

  const toggleType = (type: string) => {
    setHiddenTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const goPrev = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
    setHoveredDate(null);
  };

  const goNext = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
    setHoveredDate(null);
  };

  const goToday = () => {
    setCurrentYear(new Date().getFullYear());
    setCurrentMonth(new Date().getMonth());
    setHoveredDate(null);
  };

  const emptyCells = Array.from({ length: offset }, (_, i) => i);

  const NAV_HEIGHT = 44;
  const HEADER_HEIGHT = 36;
  const navAndHeaderHeight = NAV_HEIGHT + HEADER_HEIGHT;
  const availableForRows = panelHeight > 0 ? panelHeight - navAndHeaderHeight - 40 : 0;
  const cellHeight = numRows > 0 && availableForRows > 0 ? Math.max(Math.floor(availableForRows / numRows), 50) : 100;

  return (
    <div style={{ padding: 0, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 48px)', overflow: 'hidden', background: 'white' }}>
      {/* HEADER */}
      <div style={{ background: 'white', padding: '10px 28px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>Kalender Cuti Tim</h1>
          <p style={{ color: '#64748b', margin: '2px 0 0', fontSize: 11 }}>Lihat jadwal cuti seluruh tim dalam kalender</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={fetchData} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 700, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={12} />Refresh
          </button>
        </div>
      </div>

      {/* BODY */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* LEFT: Calendar */}
        <div ref={leftPanelRef} style={{ flex: 1, overflow: 'hidden', padding: '20px 28px', background: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
          {loading && <LoadingOverlay />}
          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#dc2626', fontSize: 13, marginBottom: 16, flexShrink: 0 }}>
              <AlertCircle size={16} />
              {error}
              <button onClick={fetchData} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: 600, fontSize: 12 }}>Coba lagi</button>
            </div>
          )}

          {/* Month Navigation */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexShrink: 0, height: NAV_HEIGHT }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button onClick={goPrev} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#475569' }}>
                <ChevronLeft size={16} />
              </button>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0, minWidth: 180, textAlign: 'center' }}>
                {MONTH_NAMES[currentMonth]} {currentYear}
              </h2>
              <button onClick={goNext} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#475569' }}>
                <ChevronRight size={16} />
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button onClick={goToday} style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 6, padding: '6px 14px', fontSize: 11, fontWeight: 600, color: '#2563eb', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={12} />Hari Ini
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div style={{ background: 'white', borderRadius: 10, border: '1px solid #e2e8f0', overflow: 'hidden', flex: 1, display: 'flex', flexDirection: 'column' }}>
            {/* Day headers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', background: '#f1f5f9', borderBottom: '1px solid #e2e8f0', flexShrink: 0, height: HEADER_HEIGHT }}>
              {DAY_HEADERS.map((d, i) => (
                <div key={d} style={{ padding: '8px 4px', textAlign: 'center', fontSize: 11, fontWeight: 700, color: i >= 5 ? '#94a3b8' : '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {d}
                </div>
              ))}
            </div>

            {/* Date cells */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gridTemplateRows: `repeat(${numRows}, 1fr)`, flex: 1 }}>
              {/* Empty cells for offset */}
              {emptyCells.map((i) => (
                <div key={`empty-${i}`} style={{ height: cellHeight, borderRight: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9', background: '#fafafa', overflow: 'hidden' }} />
              ))}

              {/* Day cells */}
              {days.map((day) => {
                const dateKey = formatDateStr(day);
                const dayLeaves = (leaveMap[dateKey] || []).filter((l) => !hiddenTypes.has(l.leave_type));
                const today = isToday(day);
                const weekend = isWeekend(day);
                const hovered = hoveredDate === dateKey;

                return (
                  <div
                    key={dateKey}
                    onMouseEnter={() => setHoveredDate(dateKey)}
                    onMouseLeave={() => setHoveredDate(null)}
                    style={{
                      height: cellHeight,
                      borderRight: '1px solid #f1f5f9',
                      borderBottom: '1px solid #f1f5f9',
                      background: weekend ? '#f8fafc' : 'white',
                      padding: '4px 6px',
                      position: 'relative',
                      outline: today ? '2px solid #3b82f6' : undefined,
                      outlineOffset: -2,
                      zIndex: today ? 1 : undefined,
                      overflow: 'hidden',
                    }}
                  >
                    <span style={{
                      fontSize: 12,
                      fontWeight: today ? 800 : 500,
                      color: today ? '#2563eb' : weekend ? '#94a3b8' : '#334155',
                    }}>
                      {day.getDate()}
                    </span>

                    {/* Leave badges */}
                    <div style={{ marginTop: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                      {dayLeaves.slice(0, cellHeight < 60 ? 1 : cellHeight < 80 ? 2 : 3).map((leave, idx) => (
                        <div
                          key={`${leave.req_id}-${idx}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 3,
                            padding: '1px 3px',
                            borderRadius: 3,
                            background: (LEAVE_TYPE_COLORS[leave.leave_type] || '#6b7280') + '18',
                            fontSize: 8,
                            fontWeight: 600,
                            color: LEAVE_TYPE_COLORS[leave.leave_type] || '#6b7280',
                            lineHeight: '12px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          <span style={{
                            width: 5,
                            height: 5,
                            borderRadius: '50%',
                            background: LEAVE_TYPE_COLORS[leave.leave_type] || '#6b7280',
                            flexShrink: 0,
                          }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {getInitials(leave.employee_name)} {leave.employee_name.split(' ')[0]}
                          </span>
                        </div>
                      ))}
                      {dayLeaves.length > (cellHeight < 60 ? 1 : cellHeight < 80 ? 2 : 3) && (
                        <div style={{ fontSize: 8, color: '#64748b', fontWeight: 600, paddingLeft: 3 }}>
                          +{dayLeaves.length - (cellHeight < 60 ? 1 : cellHeight < 80 ? 2 : 3)} lainnya
                        </div>
                      )}
                    </div>

                    {/* Hover tooltip */}
                    {hovered && dayLeaves.length > 0 && (
                      <div style={{
                        position: 'absolute',
                        bottom: '100%',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: '#0f172a',
                        color: 'white',
                        borderRadius: 8,
                        padding: '10px 14px',
                        minWidth: 200,
                        maxWidth: 280,
                        zIndex: 100,
                        boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                        marginBottom: 6,
                      }}>
                        <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 6, color: '#94a3b8' }}>
                          {day.getDate()} {MONTH_NAMES[day.getMonth()]} {day.getFullYear()}
                        </div>
                        {dayLeaves.map((leave, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, fontSize: 11 }}>
                            <span style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: LEAVE_TYPE_COLORS[leave.leave_type] || '#6b7280',
                              flexShrink: 0,
                            }} />
                            <span style={{ fontWeight: 600 }}>{leave.employee_name}</span>
                            <span style={{ color: '#94a3b8', fontSize: 10 }}>({leave.leave_type})</span>
                          </div>
                        ))}
                        {/* Arrow */}
                        <div style={{
                          position: 'absolute',
                          bottom: -5,
                          left: '50%',
                          transform: 'translateX(-50%) rotate(45deg)',
                          width: 10,
                          height: 10,
                          background: '#0f172a',
                        }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Legend */}
          <div style={{ marginTop: 12, background: 'white', borderRadius: 10, border: '1px solid #e2e8f0', padding: '10px 16px', flexShrink: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>Jenis Cuti</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {allLeaveTypes.map((type) => {
                const hidden = hiddenTypes.has(type);
                return (
                  <button
                    key={type}
                    onClick={() => toggleType(type)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '3px 8px',
                      borderRadius: 16,
                      border: '1px solid #e2e8f0',
                      background: hidden ? '#f1f5f9' : 'white',
                      cursor: 'pointer',
                      opacity: hidden ? 0.5 : 1,
                      transition: 'opacity 0.15s',
                    }}
                  >
                    <span style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: LEAVE_TYPE_COLORS[type] || '#6b7280',
                    }} />
                    <span style={{ fontSize: 10, fontWeight: 600, color: '#334155' }}>{type}</span>
                  </button>
                );
              })}
              {allLeaveTypes.length === 0 && (
                <span style={{ fontSize: 11, color: '#94a3b8' }}>Tidak ada data</span>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Who's Off Today sidebar */}
        <div style={{ width: 280, borderLeft: '1px solid #e2e8f0', background: 'white', overflowY: 'auto', padding: '16px', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Users size={14} color="#0f172a" />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Yang Sedang Cuti Hari Ini</span>
            </div>
            <span style={{
              background: todayLeaves.length > 0 ? '#eff6ff' : '#f1f5f9',
              color: todayLeaves.length > 0 ? '#2563eb' : '#94a3b8',
              fontSize: 11,
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: 10,
            }}>
              {todayLeaves.length}
            </span>
          </div>

          {todayLeaves.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 16px', textAlign: 'center' }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#fefce8', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <Sun size={24} color="#eab308" />
              </div>
              <p style={{ fontSize: 12, fontWeight: 600, color: '#64748b', margin: 0 }}>Tidak ada cuti hari ini</p>
              <p style={{ fontSize: 11, color: '#94a3b8', margin: '4px 0 0' }}>Semua tim hadir</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {todayLeaves.map((leave, idx) => {
                const color = LEAVE_TYPE_COLORS[leave.leave_type] || '#6b7280';
                const endDate = new Date(leave.end_date + 'T00:00:00');
                const endFormatted = `${endDate.getDate()} ${MONTH_NAMES[endDate.getMonth()]}`;
                return (
                  <div key={`${leave.req_id}-${idx}`} style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1px solid #f1f5f9',
                    background: '#fafbfc',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <div style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: color + '20',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 10,
                        fontWeight: 700,
                        color: color,
                        flexShrink: 0,
                      }}>
                        {getInitials(leave.employee_name)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {leave.employee_name}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 36 }}>
                      <span style={{
                        fontSize: 9,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 10,
                        background: color + '18',
                        color: color,
                      }}>
                        {leave.leave_type}
                      </span>
                      <span style={{ fontSize: 10, color: '#94a3b8' }}>
                        s/d {endFormatted}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { RefreshCw, Search, Check, X, Calendar, User, FileText, Clock, CalendarDays, TrendingUp, Droplets, Heart, Baby, AlertCircle } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import LoadingOverlay from "@/components/LoadingOverlay";

interface LeaveQuota {
  id: string;
  employee_id: string;
  employee_name?: string;
  year: number;
  total_days: number;
  used_days: number;
  leave_type: string;
}

interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name?: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  total_days: number;
  status: string;
  reason?: string;
}

interface EmployeeDropdownItem {
  id: string;
  name: string;
  emp_number: string;
}

interface Select2Option {
  value: string | number;
  label: string;
}

const LEAVE_TYPE_COLORS: Record<string, { color: string; bg: string }> = {
  Annual: { color: '#166534', bg: '#dcfce7' },
  Sick: { color: '#9a3412', bg: '#fff7ed' },
  Special: { color: '#581c87', bg: '#faf5ff' },
  Maternity: { color: '#831843', bg: '#fdf2f8' },
  Paternity: { color: '#1e3a5f', bg: '#eff6ff' },
  Bereavement: { color: '#44403c', bg: '#f5f5f4' },
};

const LEAVE_TYPE_LABELS: Record<string, string> = {
  Annual: 'Cuti Tahunan',
  Sick: 'Cuti Sakit',
  Special: 'Cuti Khusus',
  Maternity: 'Cuti Melahirkan',
  Paternity: 'Cuti Ayah',
  Bereavement: 'Cuti Duka',
};

const LEAVE_TYPE_ICONS: Record<string, React.ReactNode> = {
  Annual: <CalendarDays size={18} />,
  Sick: <Droplets size={18} />,
  Special: <TrendingUp size={18} />,
  Maternity: <Heart size={18} />,
  Paternity: <Baby size={18} />,
  Bereavement: <AlertCircle size={18} />,
};

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  PENDING: { color: '#854d0e', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  Pending: { color: '#854d0e', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  APPROVED: { color: '#166534', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  Approved: { color: '#166534', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  REJECTED: { color: '#991b1b', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
  Rejected: { color: '#991b1b', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
};

const LEAVE_TYPES = ['Annual', 'Sick', 'Special', 'Maternity', 'Paternity', 'Bereavement'];

const Select2: React.FC<{
  value: string;
  onChange: (value: string) => void;
  options: Select2Option[];
  placeholder?: string;
  icon?: React.ReactNode;
}> = ({ value, onChange, options, placeholder = 'Semua...', icon }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const triggerRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });

  const selectedOption = options.find(opt => String(opt.value) === String(value));

  const updateCoords = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updateCoords();
      window.addEventListener('scroll', updateCoords, true);
      window.addEventListener('resize', updateCoords, true);
    }
    return () => {
      window.removeEventListener('scroll', updateCoords, true);
      window.removeEventListener('resize', updateCoords, true);
    };
  }, [isOpen]);

  const filtered = options.filter(opt =>
    opt.label.toLowerCase().includes(search.toLowerCase()) ||
    String(opt.value).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div
        ref={triggerRef}
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        style={{
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          minHeight: '38px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1',
          borderRadius: '8px', padding: '6px 12px', fontSize: '13px', color: selectedOption ? '#0f172a' : '#94a3b8',
          position: 'relative', userSelect: 'none', width: '100%', maxWidth: 400,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {icon || <User size={14} color="#94a3b8" />}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <span style={{ fontSize: '10px', color: '#64748b' }}>▼</span>
      </div>

      {isOpen && typeof document !== 'undefined' && ReactDOM.createPortal(
        <>
          <div onClick={() => setIsOpen(false)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, background: 'transparent' }} />
          <div style={{
            position: 'absolute', top: `${coords.top + 4}px`, left: `${coords.left}px`, width: `${coords.width}px`,
            backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px',
            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', zIndex: 100000,
            display: 'flex', flexDirection: 'column', maxHeight: '300px', overflow: 'hidden'
          }}>
            <div style={{ padding: '8px', borderBottom: '1px solid #f1f5f9' }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, border: '1px solid #e2e8f0', borderRadius: 6, padding: '4px 8px' }}>
                <Search size={13} color="#94a3b8" />
                <input type="text" autoFocus placeholder="Cari karyawan..." value={search} onChange={e => setSearch(e.target.value)}
                  style={{ border: 'none', outline: 'none', fontSize: 12, flex: 1, color: '#0f172a', background: 'transparent' }}
                />
              </div>
            </div>
            <div style={{ overflowY: 'auto', flex: 1 }}>
              <div
                onClick={() => { onChange(''); setIsOpen(false); setSearch(''); }}
                style={{
                  padding: '8px 12px', fontSize: '12px', cursor: 'pointer', color: !value ? '#2563eb' : '#64748b',
                  backgroundColor: !value ? '#eff6ff' : 'transparent', fontWeight: !value ? 600 : 400,
                }}
                onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
                onMouseLeave={e => e.currentTarget.style.backgroundColor = !value ? '#eff6ff' : 'transparent'}
              >
                {placeholder}
              </div>
              {filtered.map((opt, idx) => (
                <div key={`${opt.value}-${idx}`}
                  onClick={() => { onChange(String(opt.value)); setIsOpen(false); setSearch(''); }}
                  style={{
                    padding: '8px 12px', fontSize: '12px', cursor: 'pointer',
                    color: String(opt.value) === String(value) ? '#2563eb' : '#334155',
                    backgroundColor: String(opt.value) === String(value) ? '#eff6ff' : 'transparent',
                    fontWeight: String(opt.value) === String(value) ? 600 : 400,
                  }}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = String(opt.value) === String(value) ? '#eff6ff' : 'transparent'}
                >
                  {opt.label}
                </div>
              ))}
              {filtered.length === 0 && (
                <div style={{ padding: '12px', textAlign: 'center', fontSize: '11px', color: '#94a3b8' }}>Tidak ada data</div>
              )}
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  );
};

function CircularProgress({ used, total, color, size = 80 }: { used: number; total: number; color: string; size?: number }) {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = total > 0 ? Math.min((used / total) * 100, 100) : 0;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--border)"
        strokeWidth={6}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
    </svg>
  );
}

export default function LeaveBalancePage() {
  const [loading, setLoading] = useState(true);
  const [quotas, setQuotas] = useState<LeaveQuota[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [employees, setEmployees] = useState<EmployeeDropdownItem[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');

  const currentYear = new Date().getFullYear();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [quotaRes, leaveRes, empRes] = await Promise.all([
        apiRequest(`/hrm/leave-balance?year=${currentYear}`).catch(() => []),
        apiRequest('/hrm/leaves').catch(() => []),
        apiRequest('/hrm/employees/dropdown').catch(() => []),
      ]);

      const quotaData = Array.isArray(quotaRes) ? quotaRes : (quotaRes?.data || []);
      const leaveData = Array.isArray(leaveRes) ? leaveRes : (leaveRes?.data || []);
      const empData = Array.isArray(empRes) ? empRes : [];

      setQuotas(quotaData);
      setLeaves(leaveData);
      setEmployees(empData);
    } catch (err: any) {
      alert('Gagal memuat data: ' + (err.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const employeeOptions: Select2Option[] = useMemo(() =>
    employees.map(emp => ({
      value: String(emp.id),
      label: emp.emp_number ? `${emp.emp_number} - ${emp.name}` : emp.name,
    })),
    [employees]
  );

  const filteredQuotas = quotas.filter(q => {
    if (selectedEmployee && String(q.employee_id) !== String(selectedEmployee)) return false;
    if (q.year && q.year !== currentYear) return false;
    return true;
  });

  const filteredLeaves = leaves.filter(l => {
    if (selectedEmployee && String(l.employee_id) !== String(selectedEmployee)) return false;
    return true;
  }).sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime());

  const getQuotaForType = (type: string) => {
    const q = filteredQuotas.find(quota =>
      (quota.leave_type || '').toLowerCase() === type.toLowerCase()
    );
    return q || null;
  };

  const getLeaveTypeColor = (type: string) => {
    return LEAVE_TYPE_COLORS[type] || LEAVE_TYPE_COLORS.Annual;
  };

  const formatDate = (d: string) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getStatusBadge = (status: string) => {
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
        color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}`,
      }}>
        {status.toLowerCase() === 'approved' && <Check size={11} />}
        {status.toLowerCase() === 'rejected' && <X size={11} />}
        {status.toLowerCase() === 'pending' && <Clock size={11} />}
        {cfg.label}
      </span>
    );
  };

  const totalRemaining = LEAVE_TYPES.reduce((sum, type) => {
    const q = getQuotaForType(type);
    if (q) return sum + (q.total_days - q.used_days);
    return sum;
  }, 0);

  return (
    <div style={{ padding: 0, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 48px)', overflow: 'hidden', background: 'white' }}>
      <div style={{ background: 'white', padding: '10px 28px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>Saldo Cuti</h1>
          <p style={{ color: '#64748b', margin: '2px 0 0', fontSize: 11 }}>Dashboard saldo dan riwayat cuti karyawan</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={fetchData} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 700, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={12} />Refresh
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 28px', background: '#f8fafc' }}>
        <LoadingOverlay loading={loading} text="Memuat saldo cuti..." />

        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6, display: 'block' }}>Filter Karyawan</label>
          <Select2
            value={selectedEmployee}
            onChange={setSelectedEmployee}
            options={employeeOptions}
            placeholder="Semua Karyawan"
            icon={<User size={14} color="#94a3b8" />}
          />
        </div>

        <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CalendarDays size={16} color="#64748b" />
          <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Ringkasan Saldo Cuti {currentYear}</span>
          <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 'auto' }}>
            Sisa total: <strong style={{ color: '#166534' }}>{totalRemaining} hari</strong>
          </span>
        </div>

        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: 16, marginBottom: 28,
        }}>
          {LEAVE_TYPES.map(type => {
            const quota = getQuotaForType(type);
            const total = quota?.total_days || 0;
            const used = quota?.used_days || 0;
            const remaining = total - used;
            const typeColors = getLeaveTypeColor(type);
            const icon = LEAVE_TYPE_ICONS[type];

            return (
              <div
                key={type}
                style={{
                  background: '#ffffff', borderRadius: 12, padding: 20,
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.06)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
                  transition: 'box-shadow 0.2s, transform 0.2s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.06)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CircularProgress used={used} total={total || 1} color={typeColors.color} size={84} />
                  <div style={{
                    position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center',
                    transform: 'rotate(0deg)',
                  }}>
                    <span style={{ fontSize: 18, fontWeight: 800, color: typeColors.color, lineHeight: 1 }}>
                      {remaining}
                    </span>
                    <span style={{ fontSize: 9, color: '#94a3b8', fontWeight: 500 }}>hari</span>
                  </div>
                </div>

                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '4px 10px', borderRadius: 20,
                  backgroundColor: typeColors.bg,
                }}>
                  <span style={{ color: typeColors.color }}>{icon}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: typeColors.color }}>
                    {LEAVE_TYPE_LABELS[type] || type}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 16, fontSize: 11, color: '#64748b' }}>
                  <span>Terpakai: <strong style={{ color: '#0f172a' }}>{used}</strong></span>
                  <span>Total: <strong style={{ color: '#0f172a' }}>{total}</strong></span>
                </div>

                <div style={{
                  width: '100%', height: 4, backgroundColor: '#f1f5f9', borderRadius: 2, overflow: 'hidden',
                }}>
                  <div style={{
                    width: `${total > 0 ? (used / total) * 100 : 0}%`,
                    height: '100%', backgroundColor: typeColors.color, borderRadius: 2,
                    transition: 'width 0.6s ease',
                  }} />
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileText size={16} color="#64748b" />
          <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Riwayat Pengajuan Cuti</span>
          <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 'auto' }}>
            {filteredLeaves.length} data
          </span>
        </div>

        <div style={{
          background: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden',
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 700, color: '#475569', fontSize: 11, whiteSpace: 'nowrap' }}>Jenis Cuti</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 700, color: '#475569', fontSize: 11, whiteSpace: 'nowrap' }}>Tanggal</th>
                  <th style={{ padding: '10px 16px', textAlign: 'center', fontWeight: 700, color: '#475569', fontSize: 11, whiteSpace: 'nowrap' }}>Hari</th>
                  <th style={{ padding: '10px 16px', textAlign: 'center', fontWeight: 700, color: '#475569', fontSize: 11, whiteSpace: 'nowrap' }}>Status</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 700, color: '#475569', fontSize: 11, whiteSpace: 'nowrap' }}>Alasan</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeaves.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 40, textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        <Calendar size={32} color="#cbd5e1" />
                        <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>
                          {selectedEmployee ? 'Belum ada riwayat cuti untuk karyawan ini' : 'Belum ada data cuti'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredLeaves.map((leave, idx) => {
                    const typeColors = getLeaveTypeColor(leave.leave_type);
                    return (
                      <tr
                        key={leave.id || idx}
                        style={{
                          borderBottom: idx < filteredLeaves.length - 1 ? '1px solid #f1f5f9' : 'none',
                          transition: 'background 0.15s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <td style={{ padding: '10px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{
                              width: 4, height: 28, borderRadius: 2,
                              backgroundColor: typeColors.color, flexShrink: 0,
                            }} />
                            <div>
                              <span style={{
                                display: 'inline-block', padding: '2px 8px', borderRadius: 4,
                                fontSize: 11, fontWeight: 600,
                                color: typeColors.color, backgroundColor: typeColors.bg,
                              }}>
                                {LEAVE_TYPE_LABELS[leave.leave_type] || leave.leave_type}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '10px 16px', color: '#334155', whiteSpace: 'nowrap' }}>
                          {formatDate(leave.start_date)}
                          {leave.end_date && leave.end_date !== leave.start_date && (
                            <span style={{ color: '#94a3b8' }}> → {formatDate(leave.end_date)}</span>
                          )}
                        </td>
                        <td style={{ padding: '10px 16px', textAlign: 'center', fontWeight: 600, color: '#0f172a' }}>
                           {leave.total_days || '-'}
                        </td>
                        <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                          {getStatusBadge(leave.status)}
                        </td>
                        <td style={{ padding: '10px 16px', color: '#64748b', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {leave.reason || '-'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ height: 20 }} />
      </div>
    </div>
  );
}

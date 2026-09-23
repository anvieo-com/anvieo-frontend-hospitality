'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, Trash2, RotateCw, CheckCircle, AlertCircle,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Shield, X, AlertTriangle
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import styles from './login-monitoring.module.css';
import { usePerm } from '@/components/PermissionGate';

interface SessionItem {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  session_id: string;
  status: string;
  ip_address: string;
  device_os: string;
  device_browser: string;
  device_type: string;
  created_at: string;
  last_seen_at: string;
  revoked_at: string;
  revoked_reason: string;
}

interface EventItem {
  id: string;
  event_type: string;
  user_id: string;
  email: string;
  full_name: string;
  session_db_id: string;
  request_id: string;
  ip_address: string;
  device_os: string;
  device_browser: string;
  device_type: string;
  details: any;
  created_at: string;
}

type TabType = 'sessions' | 'events';

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  variant: 'danger' | 'warning';
  onConfirm: () => void;
}

export default function LoginMonitoringPage() {
  const { canCreate, canUpdate, canDelete, canPrint } = usePerm('/settings/login-monitoring');
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [error, setError] = useState<string>('');
  const [activeTab, setActiveTab] = useState<TabType>('sessions');

  const [search, setSearch] = useState('');

  const [sessPage, setSessPage] = useState(1);
  const [evtPage, setEvtPage] = useState(1);
  const [sessLimit, setSessLimit] = useState(25);
  const [evtLimit, setEvtLimit] = useState(25);
  const [sessJump, setSessJump] = useState('');
  const [evtJump, setEvtJump] = useState('');

  const [selectedSessions, setSelectedSessions] = useState<Set<string>>(new Set());
  const [selectedEvents, setSelectedEvents] = useState<Set<string>>(new Set());

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>({ open: false, title: '', message: '', variant: 'danger', onConfirm: () => {} });

  const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const askConfirm = (title: string, message: string, variant: 'danger' | 'warning', onConfirm: () => void) => {
    setConfirm({ open: true, title, message, variant, onConfirm });
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/workspace/login-monitoring');
      setSessions(res?.sessions || []);
      setEvents(res?.events || []);
    } catch (e: any) {
      setError(e.message || 'Gagal memuat data monitoring login');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filteredSessions = sessions.filter(s => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (s.full_name || '').toLowerCase().includes(q) ||
           (s.email || '').toLowerCase().includes(q) ||
           (s.ip_address || '').toLowerCase().includes(q) ||
           (s.status || '').toLowerCase().includes(q);
  });

  const filteredEvents = events.filter(e => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (e.full_name || '').toLowerCase().includes(q) ||
           (e.email || '').toLowerCase().includes(q) ||
           (e.ip_address || '').toLowerCase().includes(q) ||
           (e.event_type || '').toLowerCase().includes(q);
  });

  const sessTotal = filteredSessions.length;
  const evtTotal = filteredEvents.length;
  const sessTotalPages = Math.max(1, Math.ceil(sessTotal / sessLimit));
  const evtTotalPages = Math.max(1, Math.ceil(evtTotal / evtLimit));
  const paginatedSessions = filteredSessions.slice((sessPage - 1) * sessLimit, sessPage * sessLimit);
  const paginatedEvents = filteredEvents.slice((evtPage - 1) * evtLimit, evtPage * evtLimit);

  useEffect(() => { setSessPage(1); setEvtPage(1); setSelectedSessions(new Set()); setSelectedEvents(new Set()); }, [search, sessLimit, evtLimit]);

  const toggleSession = (id: string) => {
    setSelectedSessions(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  };
  const toggleAllSessions = () => {
    if (selectedSessions.size === paginatedSessions.length && paginatedSessions.length > 0) setSelectedSessions(new Set());
    else setSelectedSessions(new Set(paginatedSessions.map(s => s.id)));
  };
  const toggleEvent = (id: string) => {
    setSelectedEvents(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  };
  const toggleAllEvents = () => {
    if (selectedEvents.size === paginatedEvents.length && paginatedEvents.length > 0) setSelectedEvents(new Set());
    else setSelectedEvents(new Set(paginatedEvents.map(e => e.id)));
  };

  const deleteSession = (id: string) => {
    askConfirm('Hapus Session', 'Yakin ingin menghapus session ini?', 'danger', async () => {
      try {
        await api.delete(`/workspace/login-monitoring/sessions/${id}`);
        triggerToast('Session berhasil dihapus.');
        load();
      } catch (err: any) { triggerToast(err.message || 'Gagal menghapus session', 'error'); }
    });
  };

  const deleteSelectedSessions = () => {
    if (selectedSessions.size === 0) return;
    askConfirm('Hapus Session Terpilih', `Yakin ingin menghapus ${selectedSessions.size} session terpilih?`, 'danger', async () => {
      try {
        await api.post('/workspace/login-monitoring/sessions/delete-many', { ids: Array.from(selectedSessions) });
        triggerToast(`${selectedSessions.size} session berhasil dihapus.`);
        setSelectedSessions(new Set());
        load();
      } catch (err: any) { triggerToast(err.message || 'Gagal menghapus session', 'error'); }
    });
  };

  const deleteAllSessions = () => {
    if (sessions.length === 0) return;
    askConfirm('Hapus Semua Session', 'Tindakan ini akan menghapus SEMUA session dan tidak dapat dibatalkan!', 'danger', async () => {
      try {
        await api.delete('/workspace/login-monitoring/sessions');
        triggerToast('Semua session berhasil dihapus.');
        setSelectedSessions(new Set());
        load();
      } catch (err: any) { triggerToast(err.message || 'Gagal menghapus semua session', 'error'); }
    });
  };

  const deleteEvent = (id: string) => {
    askConfirm('Hapus Event', 'Yakin ingin menghapus event ini?', 'danger', async () => {
      try {
        await api.delete(`/workspace/login-monitoring/events/${id}`);
        triggerToast('Event berhasil dihapus.');
        load();
      } catch (err: any) { triggerToast(err.message || 'Gagal menghapus event', 'error'); }
    });
  };

  const deleteSelectedEvents = () => {
    if (selectedEvents.size === 0) return;
    askConfirm('Hapus Event Terpilih', `Yakin ingin menghapus ${selectedEvents.size} event terpilih?`, 'danger', async () => {
      try {
        await api.post('/workspace/login-monitoring/events/delete-many', { ids: Array.from(selectedEvents) });
        triggerToast(`${selectedEvents.size} event berhasil dihapus.`);
        setSelectedEvents(new Set());
        load();
      } catch (err: any) { triggerToast(err.message || 'Gagal menghapus event', 'error'); }
    });
  };

  const deleteAllEvents = () => {
    if (events.length === 0) return;
    askConfirm('Hapus Semua Event', 'Tindakan ini akan menghapus SEMUA event dan tidak dapat dibatalkan!', 'danger', async () => {
      try {
        await api.delete('/workspace/login-monitoring/events');
        triggerToast('Semua event berhasil dihapus.');
        setSelectedEvents(new Set());
        load();
      } catch (err: any) { triggerToast(err.message || 'Gagal menghapus semua event', 'error'); }
    });
  };

  const formatDt = (iso: string | null) => {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch { return iso; }
  };

  const eventLabel = (t: string) => {
    const map: Record<string, string> = {
      login_success: 'Login Berhasil', logout: 'Logout', session_revoked: 'Session Dicabut',
      login_request_created: 'Permintaan Dibuat', login_request_approved: 'Disetujui',
      login_request_denied: 'Ditolak', login_request_auto_approved: 'Auto Disetujui',
    };
    return map[t] || t;
  };

  const getInitials = (name: string) => {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className={styles.container}>
      <LoadingOverlay loading={loading} text="Memuat monitoring login..." />

      {/* Toast */}
      {toast && (
        <div className={styles.toast} style={{
          background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2',
          borderColor: toast.type === 'success' ? '#86efac' : '#fca5a5',
          color: toast.type === 'success' ? '#166534' : '#991b1b',
        }}>
          {toast.type === 'success' ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Confirm Modal */}
      {confirm.open && (
        <div className={styles.modalOverlay} onClick={() => setConfirm(c => ({ ...c, open: false }))}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <div className={styles.modalIcon} style={{
              background: confirm.variant === 'danger' ? '#fef2f2' : '#fffbeb',
              color: confirm.variant === 'danger' ? '#dc2626' : '#d97706',
            }}>
              <AlertTriangle size={24} />
            </div>
            <h3 className={styles.modalTitle}>{confirm.title}</h3>
            <p className={styles.modalMessage}>{confirm.message}</p>
            <div className={styles.modalActions}>
              <button className={styles.modalCancel} onClick={() => setConfirm(c => ({ ...c, open: false }))}>Batal</button>
              <button className={styles.modalConfirm} style={{
                background: confirm.variant === 'danger' ? '#dc2626' : '#d97706',
              }} onClick={() => { confirm.onConfirm(); setConfirm(c => ({ ...c, open: false })); }}>
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── HEADER ── */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerIcon}><Shield size={16} /></div>
          <div>
            <h1>Monitoring Login</h1>
            <p>Pantau session &amp; histori event login</p>
          </div>
        </div>

        <div className={styles.kpiRow}>
          <div className={styles.kpiCard}>
            <span className={styles.kpiVal}>{sessions.length}</span>
            <span className={styles.kpiLbl}>Total Session</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiVal} style={{ color: '#16a34a' }}>{sessions.filter(s => s.status === 'active').length}</span>
            <span className={styles.kpiLbl}>Aktif</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiVal} style={{ color: '#dc2626' }}>{sessions.filter(s => s.status === 'revoked').length}</span>
            <span className={styles.kpiLbl}>Dicabut</span>
          </div>
          <div className={styles.kpiCard}>
            <span className={styles.kpiVal}>{events.length}</span>
            <span className={styles.kpiLbl}>Total Event</span>
          </div>
        </div>

        <div className={styles.headerActions}>
          <div className={styles.searchBox}>
            <Search size={14} color="#64748b" />
            <input placeholder="Cari user, IP, status..." value={search} onChange={e => setSearch(e.target.value)} />
            {search && (
              <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}>
                <X size={12} color="#94a3b8" />
              </button>
            )}
          </div>
          {activeTab === 'sessions' && canDelete && (
            <>
              {selectedSessions.size > 0 && (
                <button className={styles.btnDanger} onClick={deleteSelectedSessions}>
                  <Trash2 size={14} /> Hapus ({selectedSessions.size})
                </button>
              )}
              <button className={styles.btnDanger} onClick={deleteAllSessions} disabled={sessions.length === 0}>
                <Trash2 size={14} /> Hapus Semua
              </button>
            </>
          )}
          {activeTab === 'events' && canDelete && (
            <>
              {selectedEvents.size > 0 && (
                <button className={styles.btnDanger} onClick={deleteSelectedEvents}>
                  <Trash2 size={14} /> Hapus ({selectedEvents.size})
                </button>
              )}
              <button className={styles.btnDanger} onClick={deleteAllEvents} disabled={events.length === 0}>
                <Trash2 size={14} /> Hapus Semua
              </button>
            </>
          )}
          <button className={styles.actionBtn} onClick={load} title="Muat Ulang">
            <RotateCw size={14} />
          </button>
        </div>
      </header>

      {/* Tab Bar */}
      <div className={styles.tabBar}>
        <button className={`${styles.tabBtn} ${activeTab === 'sessions' ? styles.tabBtnActive : ''}`}
          onClick={() => { setActiveTab('sessions'); setSelectedEvents(new Set()); }}>
          Sessions <span className={styles.tabCount}>{sessTotal}</span>
        </button>
        <button className={`${styles.tabBtn} ${activeTab === 'events' ? styles.tabBtnActive : ''}`}
          onClick={() => { setActiveTab('events'); setSelectedSessions(new Set()); }}>
          Events <span className={styles.tabCount}>{evtTotal}</span>
        </button>
      </div>

      {/* ── BODY ── */}
      <div className={styles.body}>
        <div className={styles.mainGrid}>
          {error && (
            <div style={{ padding: '10px 16px', background: '#fef2f2', borderBottom: '1px solid #fecaca', color: '#991b1b', fontSize: 13, fontWeight: 600 }}>
              {error}
            </div>
          )}

          <div className={styles.tableScroll}>
            {activeTab === 'sessions' ? (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th style={{ width: 36 }}><input type="checkbox" className={styles.checkbox} checked={paginatedSessions.length > 0 && selectedSessions.size === paginatedSessions.length} onChange={toggleAllSessions} /></th>
                    <th>User</th>
                    <th>Status</th>
                    <th>IP Address</th>
                    <th>Device</th>
                    <th>Dibuat</th>
                    <th>Terakhir Dilihat</th>
                    <th>Dicabut</th>
                    <th style={{ textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedSessions.length === 0 ? (
                    <tr><td colSpan={9} className={styles.emptyRow}>{loading ? 'Memuat...' : 'Tidak ada data session.'}</td></tr>
                  ) : paginatedSessions.map(s => (
                    <tr key={s.id} className={selectedSessions.has(s.id) ? styles.selected : ''}>
                      <td><input type="checkbox" className={styles.checkbox} checked={selectedSessions.has(s.id)} onChange={() => toggleSession(s.id)} /></td>
                      <td>
                        <div className={styles.userCell}>
                          <div className={styles.userAvatar}>{getInitials(s.full_name)}</div>
                          <div>
                            <div className={styles.userName}>{s.full_name || '-'}</div>
                            <div className={styles.userEmail}>{s.email || '-'}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`${styles.statusBadge} ${s.status === 'active' ? styles.status_active : styles.status_revoked}`}>
                          {s.status === 'active' ? 'Aktif' : 'Dicabut'}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{s.ip_address || '-'}</td>
                      <td>
                        <div className={styles.cellStack}>
                          <span className={styles.cellPrimary}>{s.device_browser || '-'}</span>
                          <span className={styles.cellSub}>{s.device_os || '-'} / {s.device_type || '-'}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: 12 }}>{formatDt(s.created_at)}</td>
                      <td style={{ fontSize: 12 }}>{formatDt(s.last_seen_at)}</td>
                      <td>
                        {s.revoked_at ? (
                          <div className={styles.cellStack}>
                            <span className={styles.cellSub}>{formatDt(s.revoked_at)}</span>
                            {s.revoked_reason && <span className={styles.cellSub} style={{ color: '#dc2626' }}>{s.revoked_reason}</span>}
                          </div>
                        ) : '-'}
                      </td>
                      <td>
                        <div className={styles.rowActions}>
                          {canDelete && <button className={styles.btnDelete} onClick={() => deleteSession(s.id)} title="Hapus"><Trash2 size={13} /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th style={{ width: 36 }}><input type="checkbox" className={styles.checkbox} checked={paginatedEvents.length > 0 && selectedEvents.size === paginatedEvents.length} onChange={toggleAllEvents} /></th>
                    <th>Waktu</th>
                    <th>Event</th>
                    <th>User</th>
                    <th>IP Address</th>
                    <th>Device</th>
                    <th>Detail</th>
                    <th style={{ textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedEvents.length === 0 ? (
                    <tr><td colSpan={8} className={styles.emptyRow}>{loading ? 'Memuat...' : 'Tidak ada data event.'}</td></tr>
                  ) : paginatedEvents.map(e => (
                    <tr key={e.id} className={selectedEvents.has(e.id) ? styles.selected : ''}>
                      <td><input type="checkbox" className={styles.checkbox} checked={selectedEvents.has(e.id)} onChange={() => toggleEvent(e.id)} /></td>
                      <td style={{ fontSize: 12 }}>{formatDt(e.created_at)}</td>
                      <td><span className={`${styles.eventBadge} ${styles[`event_${e.event_type}`] || ''}`}>{eventLabel(e.event_type)}</span></td>
                      <td>
                        <div className={styles.userCell}>
                          <div className={styles.userAvatar}>{getInitials(e.full_name)}</div>
                          <div>
                            <div className={styles.userName}>{e.full_name || '-'}</div>
                            <div className={styles.userEmail}>{e.email || '-'}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{e.ip_address || '-'}</td>
                      <td>
                        <div className={styles.cellStack}>
                          <span className={styles.cellPrimary}>{e.device_browser || '-'}</span>
                          <span className={styles.cellSub}>{e.device_os || '-'} / {e.device_type || '-'}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: 11, color: '#64748b', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {e.details ? JSON.stringify(e.details) : '-'}
                      </td>
                      <td>
                        <div className={styles.rowActions}>
                          {canDelete && <button className={styles.btnDelete} onClick={() => deleteEvent(e.id)} title="Hapus"><Trash2 size={13} /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {activeTab === 'sessions' ? (
            <div className={styles.pagination}>
              <span className={styles.pageInfo}>Menampilkan {sessTotal === 0 ? 0 : (sessPage - 1) * sessLimit + 1}–{Math.min(sessPage * sessLimit, sessTotal)} dari {sessTotal} record</span>
              <div className={styles.pageActions}>
                <select className={styles.limitSelect} value={sessLimit} onChange={e => setSessLimit(parseInt(e.target.value))}>
                  {[20, 50, 100].map(v => <option key={v} value={v}>Tampilkan {v}</option>)}
                </select>
                <div className={styles.pageDivider} />
                <button className={styles.btnPage} disabled={sessPage <= 1} onClick={() => setSessPage(1)}><ChevronsLeft size={14} /></button>
                <button className={styles.btnPage} disabled={sessPage <= 1} onClick={() => setSessPage(sessPage - 1)}><ChevronLeft size={14} /></button>
                <div className={styles.pageJump}>
                  <input className={styles.jumpInput} type="number" min={1} max={sessTotalPages} value={sessJump} placeholder={String(sessPage)}
                    onChange={e => setSessJump(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { const n = parseInt(sessJump); if (!isNaN(n)) setSessPage(Math.min(Math.max(n, 1), sessTotalPages)); setSessJump(''); } }}
                    onBlur={() => { const n = parseInt(sessJump); if (!isNaN(n)) setSessPage(Math.min(Math.max(n, 1), sessTotalPages)); setSessJump(''); }} />
                  <span className={styles.pageOf}>/ {sessTotalPages}</span>
                </div>
                <button className={styles.btnPage} disabled={sessPage >= sessTotalPages} onClick={() => setSessPage(sessPage + 1)}><ChevronRight size={14} /></button>
                <button className={styles.btnPage} disabled={sessPage >= sessTotalPages} onClick={() => setSessPage(sessTotalPages)}><ChevronsRight size={14} /></button>
              </div>
            </div>
          ) : (
            <div className={styles.pagination}>
              <span className={styles.pageInfo}>Menampilkan {evtTotal === 0 ? 0 : (evtPage - 1) * evtLimit + 1}–{Math.min(evtPage * evtLimit, evtTotal)} dari {evtTotal} record</span>
              <div className={styles.pageActions}>
                <select className={styles.limitSelect} value={evtLimit} onChange={e => setEvtLimit(parseInt(e.target.value))}>
                  {[20, 50, 100].map(v => <option key={v} value={v}>Tampilkan {v}</option>)}
                </select>
                <div className={styles.pageDivider} />
                <button className={styles.btnPage} disabled={evtPage <= 1} onClick={() => setEvtPage(1)}><ChevronsLeft size={14} /></button>
                <button className={styles.btnPage} disabled={evtPage <= 1} onClick={() => setEvtPage(evtPage - 1)}><ChevronLeft size={14} /></button>
                <div className={styles.pageJump}>
                  <input className={styles.jumpInput} type="number" min={1} max={evtTotalPages} value={evtJump} placeholder={String(evtPage)}
                    onChange={e => setEvtJump(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { const n = parseInt(evtJump); if (!isNaN(n)) setEvtPage(Math.min(Math.max(n, 1), evtTotalPages)); setEvtJump(''); } }}
                    onBlur={() => { const n = parseInt(evtJump); if (!isNaN(n)) setEvtPage(Math.min(Math.max(n, 1), evtTotalPages)); setEvtJump(''); }} />
                  <span className={styles.pageOf}>/ {evtTotalPages}</span>
                </div>
                <button className={styles.btnPage} disabled={evtPage >= evtTotalPages} onClick={() => setEvtPage(evtPage + 1)}><ChevronRight size={14} /></button>
                <button className={styles.btnPage} disabled={evtPage >= evtTotalPages} onClick={() => setEvtPage(evtTotalPages)}><ChevronsRight size={14} /></button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

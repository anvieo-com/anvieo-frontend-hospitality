'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, Clock, History, LockOpen, Plus, RefreshCw, Search, Wrench, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { cookieHelper } from '@/lib/cookieHelper';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2 } from '@/components/Select2';

type Severity = 'out_of_order' | 'out_of_service';

interface RoomBlock {
  id: string;
  room_id: string;
  room_number: string;
  floor_number?: number | null;
  severity: Severity;
  reason: string;
  start_date: string;
  end_date: string;
  reported_by?: string | null;
  status: string;
  unblocked_by?: string | null;
  unblocked_at?: string | null;
  unblock_reason?: string | null;
  target_housekeeping_status?: string | null;
}

interface Room {
  id: string;
  room_number: string;
  room_type_name?: string;
  floor_name?: string;
  front_desk_status?: string;
}

interface Booking {
  id: string;
  reservation_no: string;
  room_id: string | null;
  guest_name: string;
  check_in_date: string;
  check_out_date: string;
}

const SEVERITY: Record<Severity, { label: string; short: string; hint: string; chip: string }> = {
  out_of_order: { label: 'Out of Order (OOO)', short: 'OOO', hint: 'Rusak, tidak bisa dijual', chip: 'chip-danger' },
  out_of_service: { label: 'Out of Service (OOS)', short: 'OOS', hint: 'Ditutup sementara, perbaikan ringan', chip: 'chip-warning' },
};
const isBlocked = (s?: string): s is Severity => s === 'out_of_order' || s === 'out_of_service';

const HK_LABEL: Record<string, string> = { clean: 'Bersih', dirty: 'Kotor', inspected: 'Sudah diperiksa', touch_up: 'Perlu dirapikan' };

const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const fmtDate = (iso?: string | null) =>
  iso ? new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '-';
// Server menyimpan jam dalam UTC tanpa penanda zona.
const fmtTime = (iso?: string | null) =>
  iso ? new Date(/Z|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';

const currentUserName = () => {
  try {
    const u = JSON.parse(cookieHelper.get('user') || '{}');
    return u.full_name || u.name || u.username || u.email || '';
  } catch {
    return '';
  }
};

export default function RoomStatusPage() {
  const { canCreate, canUpdate } = usePerm('/hotel/maintenance/room-status');
  const canWrite = canCreate || canUpdate;

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'active' | 'history'>('active');
  const [blocks, setBlocks] = useState<RoomBlock[]>([]);
  const [history, setHistory] = useState<RoomBlock[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [businessDate, setBusinessDate] = useState('');
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState<'all' | Severity>('all');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [form, setForm] = useState<{ room_id: string; severity: Severity; reason: string; start_date: string; end_date: string } | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [release, setRelease] = useState<{ block: RoomBlock; reason: string; target: 'dirty' | 'clean' } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [activeRes, historyRes, roomRes, dateRes] = await Promise.all([
        api.get('/hotel/rooms/ooo?status=active&limit=1000'),
        api.get('/hotel/rooms/ooo/history?limit=500'),
        api.get('/hotel/rooms'),
        api.get('/hotel/business-date'),
      ]);
      setBlocks(activeRes?.data || []);
      setHistory((historyRes?.data || []).filter((b: RoomBlock) => b.status !== 'active'));
      setRooms(roomRes || []);
      setBusinessDate(dateRes?.current_business_date || '');
      setLoadError('');
    } catch (e) {
      setLoadError(apiErrorMessage(e, 'Gagal memuat status kamar.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Reservasi yang akan terkena blokir, supaya teknisi tahu sebelum menyimpan.
  const formRoom = form?.room_id;
  const formStart = form?.start_date;
  const formEnd = form?.end_date;
  useEffect(() => {
    setBookings([]);
    if (!formRoom || !formStart || !formEnd || formEnd < formStart) return;
    let stale = false;
    api
      .get(`/hotel/rooms/schedule-history?room_id=${formRoom}&start_date=${formStart}&end_date=${formEnd}`)
      .then((res: { schedule?: Booking[] }) => {
        if (!stale) {
          setBookings((res?.schedule || []).filter((b) => b.room_id === formRoom && b.check_in_date <= formEnd && b.check_out_date > formStart));
        }
      })
      .catch((e: unknown) => {
        if (!stale) notify(apiErrorMessage(e, 'Reservasi kamar ini tidak bisa diperiksa.'), false);
      });
    return () => {
      stale = true;
    };
  }, [formRoom, formStart, formEnd]);

  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);
  const isLate = (b: RoomBlock) => Boolean(businessDate) && b.end_date < businessDate;

  // Kamar yang ditandai OOO/OOS dari layar lain (mis. housekeeping) tanpa catatan alasan dan tanggal.
  const unrecorded = useMemo(() => {
    const recorded = new Set(blocks.map((b) => b.room_id));
    return rooms.filter((r) => isBlocked(r.front_desk_status) && !recorded.has(r.id));
  }, [rooms, blocks]);

  const match = (b: RoomBlock) => {
    const q = search.trim().toLowerCase();
    return (
      (severity === 'all' || b.severity === severity) &&
      (!q || [b.room_number, b.reason, b.reported_by, b.unblocked_by].some((v) => (v || '').toLowerCase().includes(q)))
    );
  };
  const rows = (tab === 'active' ? blocks : history).filter(match);

  const openForm = (room?: Room) =>
    setForm({
      room_id: room?.id || '',
      severity: isBlocked(room?.front_desk_status) ? room.front_desk_status : 'out_of_order',
      reason: '',
      start_date: businessDate,
      end_date: businessDate ? addDays(businessDate, 1) : '',
    });

  const submitBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.room_id) return notify('Pilih kamar yang akan diblokir.', false);
    if (form.reason.trim().length < 3) return notify('Tulis alasannya, minimal 3 huruf.', false);
    if (form.end_date < form.start_date) return notify('Tanggal selesai tidak boleh sebelum tanggal mulai.', false);
    setSaving(true);
    try {
      await api.post('/hotel/rooms/ooo', { ...form, reason: form.reason.trim(), reported_by: currentUserName() || undefined });
      notify(`Kamar ${roomById.get(form.room_id)?.room_number || ''} sudah diblokir.`);
      setForm(null);
      fetchData();
    } catch (err) {
      notify(apiErrorMessage(err, 'Gagal memblokir kamar.'), false);
    } finally {
      setSaving(false);
    }
  };

  const submitRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!release) return;
    setSaving(true);
    try {
      await api.post(`/hotel/rooms/ooo/${release.block.id}/unblock`, {
        unblock_reason: release.reason.trim() || undefined,
        unblocked_by: currentUserName() || undefined,
        target_housekeeping_status: release.target,
      });
      notify(`Blokir kamar ${release.block.room_number} sudah dibuka.`);
      setRelease(null);
      fetchData();
    } catch (err) {
      notify(apiErrorMessage(err, 'Gagal membuka blokir kamar.'), false);
      fetchData();
    } finally {
      setSaving(false);
    }
  };

  const cards = [
    { label: 'Total diblokir', value: blocks.length, color: '#64748b', icon: <Wrench size={16} /> },
    { label: 'Out of Order (OOO)', value: blocks.filter((b) => b.severity === 'out_of_order').length, color: '#dc2626', icon: <AlertTriangle size={16} /> },
    { label: 'Out of Service (OOS)', value: blocks.filter((b) => b.severity === 'out_of_service').length, color: '#d97706', icon: <Wrench size={16} /> },
    { label: 'Lewat target selesai', value: blocks.filter(isLate).length, color: '#2563eb', icon: <Clock size={16} /> },
  ];

  const roomOptions = rooms
    .filter((r) => !blocks.some((b) => b.room_id === r.id))
    .map((r) => ({
      value: r.id,
      label: `Kamar ${r.room_number}`,
      subLabel: r.front_desk_status === 'occupied' ? 'Sedang ditempati tamu' : [r.room_type_name, r.floor_name].filter(Boolean).join(' · '),
      disabled: r.front_desk_status === 'occupied',
    }));

  return (
    <div className="erp-page">
      {(loading || saving) && <LoadingOverlay />}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wrench size={18} color="var(--brand)" />
            <span>Status Kamar (OOO / OOS)</span>
          </div>
          <div className="erp-topbar-sub">
            Maintenance &middot; Kamar yang tidak bisa dijual, alasannya, dan target selesainya
            {businessDate && <> &middot; Tanggal bisnis {fmtDate(businessDate)}</>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0, whiteSpace: 'nowrap' }}>
          <button type="button" className="erp-btn" onClick={fetchData}>
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          {canWrite && (
            <button type="button" className="erp-btn erp-btn-primary" onClick={() => openForm()} disabled={!businessDate}>
              <Plus size={14} />
              <span>Blokir Kamar</span>
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          data-keep-color
          className="dark-keep-bg"
          style={{
            position: 'fixed', top: 76, right: 24, zIndex: 10001, maxWidth: 420, display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 16px', borderRadius: 8, background: toast.ok ? '#059669' : '#dc2626', color: '#fff', fontWeight: 600, fontSize: 13,
          }}
        >
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="erp-scroll">
        {loadError ? (
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>
            <div style={{ color: 'var(--danger)', fontWeight: 600, marginBottom: 12 }}>{loadError}</div>
            <button type="button" className="erp-btn" style={{ display: 'inline-flex' }} onClick={fetchData}>Coba lagi</button>
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
              {cards.map((c) => (
                <div key={c.label} className="erp-card" style={{ padding: '14px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: c.color }}>
                    {c.icon}
                    <span>{c.label}</span>
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{c.value}</div>
                </div>
              ))}
            </div>

            {unrecorded.length > 0 && (
              <div className="erp-card" style={{ padding: '14px 16px', marginBottom: 16, borderLeft: '3px solid #d97706' }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{unrecorded.length} kamar ditandai OOO/OOS tanpa catatan</div>
                <div style={{ fontSize: 12, color: 'var(--text-sub)', margin: '2px 0 10px' }}>
                  Statusnya diubah dari layar lain, jadi alasan dan target selesainya belum ada.
                  {canWrite && ' Klik kamar untuk melengkapi catatannya.'}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {unrecorded.map((r) => (
                    <button key={r.id} type="button" className="erp-btn" style={{ border: '1px solid var(--border)' }} disabled={!canWrite || !businessDate} onClick={() => openForm(r)}>
                      Kamar {r.room_number} ({r.front_desk_status === 'out_of_order' ? 'OOO' : 'OOS'})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12, alignItems: 'center' }}>
              <button type="button" className={`erp-btn ${tab === 'active' ? 'erp-btn-primary' : ''}`} onClick={() => setTab('active')}>
                <Wrench size={14} />
                <span>Sedang Diblokir ({blocks.length})</span>
              </button>
              <button type="button" className={`erp-btn ${tab === 'history' ? 'erp-btn-primary' : ''}`} onClick={() => setTab('history')}>
                <History size={14} />
                <span>Riwayat ({history.length})</span>
              </button>
              <div style={{ flex: 1 }} />
              <select
                className="erp-select"
                style={{ width: 180 }}
                aria-label="Saring jenis blokir"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as 'all' | Severity)}
              >
                <option value="all">Semua jenis</option>
                <option value="out_of_order">Out of Order (OOO)</option>
                <option value="out_of_service">Out of Service (OOS)</option>
              </select>
              <div style={{ position: 'relative', width: 240 }}>
                <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-sub)' }} />
                <input
                  className="erp-input"
                  style={{ paddingLeft: 32 }}
                  placeholder="Cari kamar, alasan, atau petugas"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="erp-card" style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Kamar</th>
                    <th>Jenis</th>
                    <th>Alasan</th>
                    <th>Periode</th>
                    <th>Pelapor</th>
                    {tab === 'history' && <th>Dibuka</th>}
                    {tab === 'active' && canWrite && <th style={{ textAlign: 'right' }}>Aksi</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-sub)' }}>
                        {loading
                          ? 'Memuat...'
                          : search || severity !== 'all'
                            ? 'Tidak ada yang cocok dengan pencarian ini.'
                            : tab === 'active'
                              ? 'Tidak ada kamar yang sedang diblokir.'
                              : 'Belum ada riwayat blokir kamar.'}
                      </td>
                    </tr>
                  ) : (
                    rows.map((b) => {
                      const sev = SEVERITY[b.severity] || { label: b.severity, short: b.severity, chip: 'chip-info' };
                      const room = roomById.get(b.room_id);
                      return (
                        <tr key={b.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{b.room_number}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                              {[room?.room_type_name, room?.floor_name || (b.floor_number ? `Lantai ${b.floor_number}` : '')].filter(Boolean).join(' · ')}
                            </div>
                          </td>
                          <td><span className={`chip ${sev.chip}`} title={sev.label}>{sev.short}</span></td>
                          <td style={{ minWidth: 150, maxWidth: 360, overflowWrap: 'break-word' }}>{b.reason}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <div>{fmtDate(b.start_date)}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>s/d {fmtDate(b.end_date)}</div>
                            {tab === 'active' && isLate(b) && <span className="chip chip-danger" style={{ marginTop: 4 }}>Lewat target selesai</span>}
                          </td>
                          <td>{b.reported_by || '-'}</td>
                          {tab === 'history' && (
                            <td style={{ minWidth: 200, maxWidth: 300, overflowWrap: 'break-word' }}>
                              <div>{fmtTime(b.unblocked_at)}{b.unblocked_by ? ` oleh ${b.unblocked_by}` : ''}</div>
                              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                                {[b.unblock_reason, b.target_housekeeping_status && `Kamar dilepas: ${HK_LABEL[b.target_housekeeping_status] || b.target_housekeeping_status}`]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                            </td>
                          )}
                          {tab === 'active' && canWrite && (
                            <td style={{ textAlign: 'right' }}>
                              <button
                                type="button"
                                className="erp-btn"
                                style={{ display: 'inline-flex', whiteSpace: 'nowrap', border: '1px solid var(--border)' }}
                                onClick={() => setRelease({ block: b, reason: '', target: 'dirty' })}
                              >
                                <LockOpen size={14} />
                                <span>Buka Blokir</span>
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {form && (
        <div className="erp-drawer-overlay" onClick={() => setForm(null)}>
          <form className="erp-drawer" style={{ width: 520, maxWidth: '100vw' }} onClick={(e) => e.stopPropagation()} onSubmit={submitBlock}>
            <div className="erp-drawer-header">
              <div style={{ fontWeight: 800, fontSize: 15 }}>Blokir Kamar</div>
              <button type="button" className="erp-drawer-close" aria-label="Tutup" onClick={() => setForm(null)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="erp-field">
                <label className="erp-label">Kamar</label>
                <Select2 value={form.room_id} onChange={(v) => setForm({ ...form, room_id: v })} options={roomOptions} placeholder="Pilih kamar" searchPlaceholder="Cari nomor kamar" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Jenis</label>
                {(Object.keys(SEVERITY) as Severity[]).map((s) => (
                  <label key={s} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '4px 0', cursor: 'pointer' }}>
                    <input type="radio" name="severity" checked={form.severity === s} onChange={() => setForm({ ...form, severity: s })} />
                    <span><b>{SEVERITY[s].label}</b>: {SEVERITY[s].hint}</span>
                  </label>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label" htmlFor="ooo-start">Mulai</label>
                  <input id="ooo-start" type="date" className="erp-input" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div className="erp-field">
                  <label className="erp-label" htmlFor="ooo-end">Target selesai</label>
                  <input id="ooo-end" type="date" className="erp-input" required min={form.start_date} value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                </div>
              </div>
              <div className="erp-field">
                <label className="erp-label" htmlFor="ooo-reason">Alasan</label>
                <textarea
                  id="ooo-reason"
                  className="erp-input"
                  rows={3}
                  style={{ height: 'auto', padding: 10, resize: 'vertical' }}
                  placeholder="Contoh: AC tidak dingin, menunggu suku cadang"
                  required
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </div>
              {bookings.length > 0 && (
                <div className="erp-card" style={{ padding: 12, borderLeft: '3px solid #dc2626', fontSize: 12.5 }}>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>Ada {bookings.length} reservasi di kamar ini pada tanggal tersebut</div>
                  {bookings.map((b) => (
                    <div key={b.id}>{b.guest_name} ({b.reservation_no}), {fmtDate(b.check_in_date)} s/d {fmtDate(b.check_out_date)}</div>
                  ))}
                  <div style={{ color: 'var(--text-sub)', marginTop: 6 }}>Minta front office memindahkan tamunya. Blokir ini tidak memindahkan reservasi.</div>
                </div>
              )}
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Kamar langsung ditutup dari penjualan dan ditandai kotor setelah disimpan.</div>
            </div>
            <div className="erp-drawer-footer">
              <button type="button" className="erp-btn" onClick={() => setForm(null)}>Batal</button>
              <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>Blokir Kamar</button>
            </div>
          </form>
        </div>
      )}

      {release && (
        <div className="erp-drawer-overlay" onClick={() => setRelease(null)}>
          <form className="erp-drawer" style={{ width: 520, maxWidth: '100vw' }} onClick={(e) => e.stopPropagation()} onSubmit={submitRelease}>
            <div className="erp-drawer-header">
              <div style={{ fontWeight: 800, fontSize: 15 }}>Buka Blokir Kamar {release.block.room_number}</div>
              <button type="button" className="erp-drawer-close" aria-label="Tutup" onClick={() => setRelease(null)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ fontSize: 13 }}>
                <span className={`chip ${SEVERITY[release.block.severity]?.chip || 'chip-info'}`}>{SEVERITY[release.block.severity]?.label || release.block.severity}</span>
                <div style={{ marginTop: 8 }}>{release.block.reason}</div>
              </div>
              <div className="erp-field">
                <label className="erp-label">Kondisi kamar saat dilepas</label>
                {([['dirty', 'Kotor: housekeeping membersihkan dulu'], ['clean', 'Bersih: siap dijual sekarang']] as const).map(([v, label]) => (
                  <label key={v} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '4px 0', cursor: 'pointer' }}>
                    <input type="radio" name="target" checked={release.target === v} onChange={() => setRelease({ ...release, target: v })} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <div className="erp-field">
                <label className="erp-label" htmlFor="ooo-solution">Hasil perbaikan</label>
                <textarea
                  id="ooo-solution"
                  className="erp-input"
                  rows={3}
                  style={{ height: 'auto', padding: 10, resize: 'vertical' }}
                  placeholder="Contoh: kompresor AC diganti, sudah dites 2 jam"
                  required
                  value={release.reason}
                  onChange={(e) => setRelease({ ...release, reason: e.target.value })}
                />
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button type="button" className="erp-btn" onClick={() => setRelease(null)}>Batal</button>
              <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>Buka Blokir</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

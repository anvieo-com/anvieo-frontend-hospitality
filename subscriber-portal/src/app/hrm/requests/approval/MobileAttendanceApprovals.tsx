'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AlertTriangle, Check, ClipboardCheck, Clock, ExternalLink, Eye, MapPin, MessageSquare, Smartphone, X } from 'lucide-react';
import { Avatar, Person } from '@/app/mobile-app/components/Avatar';
import { ACTIONS, EmptyRow, RowActions } from '@/app/mobile-app/components/ListFrame';
import LoadingOverlay from '@/components/LoadingOverlay';
import { api, apiErrorMessage } from '@/lib/api';
import AttendanceLocationMap, { type AttendancePoint } from './AttendanceLocationMap';

const endpoint = '/hrm/approvals/mobile-attendance';
const pageSize = 30;
const kinds = {
  late_in: 'Terlambat check-in',
  missed_in: 'Lupa absen masuk',
  missed_out: 'Lupa absen pulang',
};
const statuses = {
  pending: { label: 'Menunggu', chip: 'chip-warning' },
  approved: { label: 'Disetujui', chip: 'chip-success' },
  rejected: { label: 'Ditolak', chip: 'chip-danger' },
};
const columns = ['Karyawan', 'Pengajuan', 'Shift', 'Lokasi', 'Alasan', ACTIONS];

type Status = keyof typeof statuses;
type Action = 'approve' | 'reject';
interface AttendanceRequest {
  id: string;
  employee_name: string;
  employee_number: string;
  position: string | null;
  workplace: string | null;
  kind: keyof typeof kinds;
  status: Status;
  attendance_date: string;
  shift_name: string;
  timezone: string;
  proposed_at: string;
  reported_at: string;
  shift_start: string;
  shift_end: string;
  grace_in: number;
  grace_out: number;
  reason: string;
  review_notes: string | null;
  reviewed_at: string | null;
  reviewer_name: string | null;
  attendance_point: AttendancePoint | null;
  evidence: {
    lat: number;
    lng: number;
    address?: string;
    gps_accuracy: number;
    gps_captured_at: string;
    attendance_point_name?: string;
    attendance_point_address?: string;
    distance_meters?: number;
    outside_radius?: boolean;
    is_fake_gps?: boolean;
    fake_app_name?: string;
    device_name?: string;
    device?: string;
    os?: string;
    os_version?: string;
    network_type?: string;
    battery?: number;
    app_version?: string;
  };
}

const ZONES: Record<string, string> = { 'Asia/Jakarta': 'WIB', 'Asia/Pontianak': 'WIB', 'Asia/Makassar': 'WITA', 'Asia/Jayapura': 'WIT' };
const zone = (item: AttendanceRequest) => ZONES[item.timezone] ?? item.timezone;
const format = (date: string, timeZone: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('id-ID', { ...options, timeZone }).format(new Date(date));
const clock = (date: string, timeZone: string) => format(date, timeZone, { hour: '2-digit', minute: '2-digit' });
const dateTime = (date: string, timeZone: string) => format(date, timeZone, { dateStyle: 'medium', timeStyle: 'short' });
// attendance_date adalah tanggal tanpa jam, jadi tidak boleh ikut digeser zona waktu.
const day = (date: string, weekday?: 'long') => format(`${date}T00:00:00Z`, 'UTC', { weekday, day: 'numeric', month: 'short', year: 'numeric' });
const distance = (meters: number) => meters < 1000
  ? `${Math.round(meters).toLocaleString('id-ID')} m`
  : `${(meters / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} km`;

function duration(minutes: number) {
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return [hours && `${hours} jam`, (rest || !hours) && `${rest} menit`].filter(Boolean).join(' ');
}

/** Selisih jam yang diajukan dari jadwal. Aturannya sama dengan `post_attendance` di server. */
function deviation(item: AttendanceRequest) {
  const checkOut = item.kind === 'missed_out';
  const [from, to] = checkOut ? [item.proposed_at, item.shift_end] : [item.shift_start, item.proposed_at];
  const minutes = (new Date(to).getTime() - new Date(from).getTime()) / 60000;
  const off = checkOut ? minutes > item.grace_out : item.kind === 'late_in' || minutes > item.grace_in;
  if (!off) return { off, text: checkOut ? 'Sesuai jam pulang' : 'Tepat waktu' };
  return { off, text: `${checkOut ? 'Pulang cepat' : 'Terlambat'} ${duration(Math.max(0, Math.trunc(minutes)))}` };
}

function locationState({ evidence }: AttendanceRequest) {
  if (evidence.is_fake_gps) return { chip: 'chip-danger', label: 'Lokasi palsu' };
  if (evidence.outside_radius == null) return { chip: '', label: 'Tanpa titik absen' };
  return evidence.outside_radius ? { chip: 'chip-danger', label: 'Di luar radius' } : { chip: 'chip-success', label: 'Di dalam radius' };
}

const muted: CSSProperties = { fontSize: 11, color: 'var(--text-sub)', marginTop: 2 };
const clamp: CSSProperties = {
  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere', minWidth: 110, maxWidth: 260,
};
// Tombol keputusan tetap terlihat walau tabelnya harus digulir ke samping.
const pinned: CSSProperties = { position: 'sticky', right: 0, background: 'var(--surface)', boxShadow: '-1px 0 0 var(--border)' };

function Group({ icon, title, aside, children }: { icon: ReactNode; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="erp-card" style={{ overflow: 'hidden' }}>
      <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <h3 className="erp-card-label" style={{ margin: 0 }}>{icon}{title}</h3>
        {aside}
      </div>
      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>{children}</div>
    </section>
  );
}

function Fields({ children }: { children: ReactNode }) {
  return <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '14px 20px' }}>{children}</dl>;
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div style={{ minWidth: 0, gridColumn: wide ? '1 / -1' : undefined }}>
      <dt style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 3 }}>{label}</dt>
      <dd style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-main)', overflowWrap: 'anywhere' }}>{children || '—'}</dd>
    </div>
  );
}

function Metric({ label, value, note, tone }: { label: string; value: string; note: string; tone?: string }) {
  return (
    <div style={{ padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)', minWidth: 0 }}>
      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{label}</div>
      <div style={{ fontSize: 17, fontWeight: 700, margin: '3px 0', color: tone ?? 'var(--text-main)' }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-sub)', overflowWrap: 'anywhere' }}>{note}</div>
    </div>
  );
}

export default function MobileAttendanceApprovals({
  canApprove, refreshKey, onReview,
}: {
  canApprove: boolean;
  refreshKey: number;
  onReview: () => void;
}) {
  const [status, setStatus] = useState<Status | ''>('pending');
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<AttendanceRequest[]>([]);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AttendanceRequest | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState<{ id: string; action: Action } | null>(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);
  const [revision, setRevision] = useState(0);
  const busy = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    const params = new URLSearchParams({ skip: String(page * pageSize), limit: String(pageSize) });
    if (status) params.set('status', status);
    api.get(`${endpoint}?${params}`)
      .then(data => {
        if (!active) return;
        setRows(data.items);
        setPhotos(data.photos ?? {});
        setHasMore(data.has_more);
        if (page > 0 && data.items.length === 0) setPage(page - 1);
      })
      .catch(err => {
        if (active) {
          setRows([]);
          setHasMore(false);
          setLoadError(apiErrorMessage(err, 'Gagal memuat pengajuan absensi.'));
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, status, refreshKey, revision]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const close = useCallback(() => {
    if (busy.current) return;
    setSelected(null);
    setError('');
  }, []);

  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, close]);

  const open = (item: AttendanceRequest) => {
    setSelected(item);
    setRejecting(null);
    setNotes('');
    setError('');
  };

  async function review(item: AttendanceRequest, action: Action, note = '') {
    if (busy.current || !canApprove) return;
    busy.current = true;
    setSaving({ id: item.id, action });
    setError('');
    try {
      await api.post(`${endpoint}/${item.id}/review`, { action, notes: note.trim() });
      setToast({ ok: true, text: action === 'approve'
        ? `Pengajuan ${item.employee_name} disetujui dan absensinya tercatat.`
        : `Pengajuan ${item.employee_name} ditolak.` });
      setSelected(null);
      setRejecting(null);
      setNotes('');
      setRevision(value => value + 1);
      onReview();
    } catch (err) {
      const text = apiErrorMessage(err, 'Gagal menyimpan keputusan HR.');
      if (selected) setError(text);
      else setToast({ ok: false, text: `${item.employee_name}: ${text}` });
    } finally {
      busy.current = false;
      setSaving(null);
    }
  }

  return (
    <div style={{ flex: 1, minHeight: 0, padding: 16, display: 'flex' }}>
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} role={toast.ok ? 'status' : 'alert'}>{toast.text}</div>}
      <div className="erp-card" style={{ position: 'relative', flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <LoadingOverlay loading={loading} text="Memuat pengajuan absensi..." />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '12px 16px', borderBottom: '1px solid var(--border)' }} role="group" aria-label="Status pengajuan">
          {([...Object.entries(statuses).map(([key, { label }]) => [key, label]), ['', 'Semua']] as [Status | '', string][]).map(([key, label]) => (
            <button key={key} type="button" className={`erp-btn erp-btn-sm ${status === key ? 'erp-btn-primary' : 'erp-btn-secondary'}`} aria-pressed={status === key}
              onClick={() => { setStatus(key); setPage(0); setRejecting(null); }}>{label}</button>
          ))}
        </div>
        <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
          <table className="erp-table erp-table-compact" style={{ minWidth: 1000 }}>
            <thead><tr>{columns.map(column => (
              <th key={column} scope="col" style={column === ACTIONS ? { textAlign: 'right', right: 0, zIndex: 21 } : undefined}>{column}</th>
            ))}</tr></thead>
            <tbody>
              {rows.map(item => {
                const late = deviation(item), place = locationState(item);
                const deciding = item.status === 'pending' && canApprove;
                return (
                  <tr key={item.id} style={{ cursor: 'pointer' }} onClick={() => open(item)}>
                    <td style={{ minWidth: 165 }}><Person name={item.employee_name} sub={[item.employee_number, item.position].filter(Boolean).join(' · ')} photo={photos[item.employee_number]} /></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 600 }}>{kinds[item.kind]}</div>
                      <div style={{ ...muted, color: late.off ? 'var(--danger)' : 'var(--text-sub)' }}>{clock(item.proposed_at, item.timezone)} {zone(item)} · {late.text}</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div>{day(item.attendance_date)}</div>
                      <div style={muted}>{item.shift_name} · {clock(item.shift_start, item.timezone)}–{clock(item.shift_end, item.timezone)}</div>
                    </td>
                    <td>
                      <span className={`chip ${place.chip}`} style={{ whiteSpace: 'nowrap' }}>{place.label}</span>
                      {item.evidence.distance_meters != null && <div style={{ ...muted, whiteSpace: 'nowrap' }}>{distance(item.evidence.distance_meters)} dari titik</div>}
                    </td>
                    <td><div style={clamp} title={item.reason}>{item.reason}</div></td>
                    <td style={pinned} onClick={event => event.stopPropagation()}>
                      {rejecting === item.id ? (
                        <form style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }} onSubmit={event => { event.preventDefault(); review(item, 'reject', notes); }}>
                          <input className="erp-input" autoFocus maxLength={1000} aria-label="Alasan penolakan" placeholder="Alasan (opsional)" value={notes} disabled={!!saving}
                            style={{ width: 170, height: 28, fontSize: 12 }} onChange={event => setNotes(event.target.value)}
                            onKeyDown={event => { if (event.key === 'Escape') setRejecting(null); }} />
                          <button type="submit" className="erp-btn erp-btn-sm erp-btn-danger" disabled={!!saving}>{saving?.id === item.id ? 'Menolak…' : 'Tolak'}</button>
                          <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" disabled={!!saving} onClick={() => setRejecting(null)}>Batal</button>
                        </form>
                      ) : (
                        <RowActions>
                          {!deciding && <span className={`chip ${statuses[item.status].chip}`}>{statuses[item.status].label}</span>}
                          <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" aria-label={`Detail ${item.employee_name}`} onClick={() => open(item)}><Eye size={13} /> Detail</button>
                          {deciding && (
                            <>
                              <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" style={{ color: 'var(--danger)' }} disabled={!!saving}
                                aria-label={`Tolak ${item.employee_name}`} onClick={() => { setRejecting(item.id); setNotes(''); }}><X size={13} /> Tolak</button>
                              <button type="button" className="erp-btn erp-btn-sm erp-btn-primary" disabled={!!saving}
                                aria-label={`Setujui ${item.employee_name}`} onClick={() => review(item, 'approve')}><Check size={13} /> {saving?.id === item.id ? 'Menyimpan…' : 'Setujui'}</button>
                            </>
                          )}
                        </RowActions>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && rows.length === 0 && (
                <EmptyRow columns={columns.length}>{loadError ? <span role="alert">{loadError}</span> : 'Belum ada pengajuan untuk status ini.'}</EmptyRow>
              )}
            </tbody>
          </table>
        </div>
        {(page > 0 || hasMore) && (
          <div className="erp-card-footer" style={{ gap: 8 }}>
            <button className="erp-btn erp-btn-sm erp-btn-secondary" disabled={loading || page === 0} onClick={() => setPage(page - 1)}>Sebelumnya</button>
            <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>Halaman {page + 1}</span>
            <button className="erp-btn erp-btn-sm erp-btn-secondary" disabled={loading || !hasMore} onClick={() => setPage(page + 1)}>Berikutnya</button>
          </div>
        )}
      </div>

      {selected && (
        <RequestDetail item={selected} photo={photos[selected.employee_number]} canDecide={canApprove && selected.status === 'pending'}
          notes={notes} onNotes={setNotes} saving={saving?.action ?? null} error={error} onClose={close}
          onReview={action => review(selected, action, notes)} />
      )}
    </div>
  );
}

function RequestDetail({ item, photo, canDecide, notes, onNotes, saving, error, onClose, onReview }: {
  item: AttendanceRequest; photo?: string; canDecide: boolean; notes: string; onNotes: (value: string) => void;
  saving: Action | null; error: string; onClose: () => void; onReview: (action: Action) => void;
}) {
  const { evidence: gps, attendance_point: point, timezone } = item;
  const checkOut = item.kind === 'missed_out';
  const late = deviation(item), place = locationState(item);
  const device = gps.device_name || gps.device;
  const coordinates = `${gps.lat.toFixed(6)}, ${gps.lng.toFixed(6)}`;

  return (
    <div className="erp-drawer-overlay" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="erp-drawer erp-drawer-wide" role="dialog" aria-modal="true" aria-labelledby="mobile-attendance-title">
        <div className="erp-drawer-header" style={{ padding: '14px 24px', gap: '10px 16px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: '1 1 260px' }}>
            <Avatar name={item.employee_name} photo={photo} size={52} />
            <div style={{ minWidth: 0 }}>
              <h2 id="mobile-attendance-title" style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--text-main)' }}>{item.employee_name}</h2>
              <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>{[item.employee_number, item.position, item.workplace].filter(Boolean).join(' · ')}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <span className="chip chip-info">{kinds[item.kind]}</span>
            <span className={`chip ${statuses[item.status].chip}`}>{statuses[item.status].label}</span>
            <button type="button" className="erp-btn-icon" aria-label="Tutup detail" autoFocus onClick={onClose} disabled={!!saving}><X size={16} /></button>
          </div>
        </div>

        <div className="erp-drawer-body" style={{ padding: 20, background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {gps.is_fake_gps && (
            <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, fontSize: 13, fontWeight: 600, background: 'var(--danger-light)', color: 'var(--danger)' }}>
              <AlertTriangle size={16} /> Lokasi perangkat terindikasi palsu{gps.fake_app_name && ` (${gps.fake_app_name})`}.
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
            <Metric label={checkOut ? 'Jadwal pulang' : 'Jadwal masuk'} value={`${clock(checkOut ? item.shift_end : item.shift_start, timezone)} ${zone(item)}`}
              note={`Toleransi ${checkOut ? item.grace_out : item.grace_in} menit`} />
            <Metric label={checkOut ? 'Jam pulang yang diajukan' : 'Jam masuk yang diajukan'} value={`${clock(item.proposed_at, timezone)} ${zone(item)}`}
              note={format(item.proposed_at, timezone, { dateStyle: 'medium' })} />
            <Metric label="Selisih dari jadwal" value={late.text} note={late.off ? 'Melewati toleransi' : 'Dalam toleransi'} tone={late.off ? 'var(--danger)' : 'var(--success)'} />
            <Metric label="Jarak dari titik absen" value={gps.distance_meters == null ? '—' : distance(gps.distance_meters)} note={place.label}
              tone={place.chip === 'chip-danger' ? 'var(--danger)' : place.chip && 'var(--success)' || undefined} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))', gap: 16, alignItems: 'start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
              <Group icon={<Clock size={14} />} title="Shift dan waktu">
                <Fields>
                  <Field label="Tanggal shift">{day(item.attendance_date, 'long')}</Field>
                  <Field label="Shift">{item.shift_name}</Field>
                  <Field label="Jam kerja">{clock(item.shift_start, timezone)} – {clock(item.shift_end, timezone)} {zone(item)}</Field>
                  <Field label="Diajukan pada">{dateTime(item.reported_at, timezone)}</Field>
                </Fields>
              </Group>
              <Group icon={<MessageSquare size={14} />} title="Alasan karyawan">
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'var(--text-main)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.reason}</p>
              </Group>
              <Group icon={<Smartphone size={14} />} title="Perangkat">
                <Fields>
                  <Field label="HP">{device}</Field>
                  <Field label="Sistem">{[gps.os, gps.os_version].filter(Boolean).join(' ')}</Field>
                  <Field label="Jaringan">{gps.network_type}</Field>
                  <Field label="Baterai">{gps.battery != null && `${gps.battery}%`}</Field>
                </Fields>
              </Group>
              <Group icon={<ClipboardCheck size={14} />} title="Keputusan HR">
                {canDecide ? (
                  <label className="erp-field">
                    <span className="erp-label">Catatan (opsional)</span>
                    <textarea className="erp-textarea" rows={3} maxLength={1000} value={notes} disabled={!!saving} onChange={event => onNotes(event.target.value)} />
                  </label>
                ) : item.status === 'pending' ? (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-sub)' }}>Belum diputuskan. Akun Anda tidak punya hak Setujui.</p>
                ) : (
                  <Fields>
                    <Field label={`${statuses[item.status].label} oleh`}>{item.reviewer_name}</Field>
                    <Field label="Waktu keputusan">{item.reviewed_at && dateTime(item.reviewed_at, timezone)}</Field>
                    <Field label="Catatan" wide>{item.review_notes}</Field>
                  </Fields>
                )}
              </Group>
            </div>

            <Group icon={<MapPin size={14} />} title={item.kind === 'late_in' ? 'Lokasi check-in' : 'Lokasi saat mengajukan'}
              aside={<span className={`chip ${place.chip}`}>{place.label}</span>}>
              <AttendanceLocationMap lat={gps.lat} lng={gps.lng} point={point} outside={!!gps.outside_radius} name={item.employee_name} photo={photo} />
              {point && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', fontSize: 11, color: 'var(--text-sub)' }}>
                  <span>Avatar: posisi karyawan</span><span>Titik biru: titik absen</span><span>Lingkaran: radius {point.radius_meters} m</span>
                </div>
              )}
              <Fields>
                <Field label="Titik absen terdekat">{gps.attendance_point_name}</Field>
                <Field label="Akurasi GPS">± {Math.round(gps.gps_accuracy).toLocaleString('id-ID')} m</Field>
                <Field label="Alamat titik absen" wide>{gps.attendance_point_address}</Field>
                {gps.address && <Field label="Alamat karyawan" wide>{gps.address}</Field>}
                <Field label="Koordinat karyawan">
                  <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${gps.lat},${gps.lng}`)}`} target="_blank" rel="noopener noreferrer"
                    title="Buka di Google Maps" style={{ color: 'var(--brand)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>{coordinates}<ExternalLink size={12} aria-hidden="true" /></a>
                </Field>
                <Field label="GPS diambil pada">{dateTime(gps.gps_captured_at, timezone)}</Field>
              </Fields>
            </Group>
          </div>
        </div>

        {canDecide && (
          <div className="erp-drawer-footer" style={{ padding: '14px 24px', alignItems: 'center' }}>
            {error && <p role="alert" style={{ margin: '0 auto 0 0', fontSize: 13, color: 'var(--danger)' }}>{error}</p>}
            <button type="button" className="erp-btn erp-btn-secondary" style={{ color: 'var(--danger)' }} disabled={!!saving} onClick={() => onReview('reject')}><X size={15} /> {saving === 'reject' ? 'Menolak…' : 'Tolak'}</button>
            <button type="button" className="erp-btn erp-btn-primary" disabled={!!saving} onClick={() => onReview('approve')}><Check size={15} /> {saving === 'approve' ? 'Menyimpan…' : 'Setujui dan catat absensi'}</button>
          </div>
        )}
      </section>
    </div>
  );
}

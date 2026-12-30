'use client';

import { useCallback, useEffect, useState } from 'react';
import LoadingOverlay from '@/components/LoadingOverlay';
import { api, apiErrorMessage } from '@/lib/api';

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

type Status = keyof typeof statuses;
interface AttendanceRequest {
  id: string;
  employee_name: string;
  employee_number: string;
  kind: keyof typeof kinds;
  status: Status;
  attendance_date: string;
  shift_name: string;
  timezone: string;
  proposed_at: string;
  reported_at: string;
  shift_start: string;
  shift_end: string;
  reason: string;
  review_notes: string | null;
  reviewed_at: string | null;
  evidence: {
    lat: number;
    lng: number;
    gps_accuracy: number;
    gps_captured_at: string;
    attendance_point_name?: string;
    distance_meters?: number;
    outside_radius?: boolean;
    is_fake_gps?: boolean;
    device_name?: string;
    network_type?: string;
  };
}

function time(date: string, timezone: string) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: timezone,
  }).format(new Date(date));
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
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AttendanceRequest | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ skip: String(page * pageSize), limit: String(pageSize) });
    if (status) params.set('status', status);
    api.get(`${endpoint}?${params}`)
      .then(data => {
        if (!active) return;
        setRows(data.items);
        setHasMore(data.has_more);
        if (page > 0 && data.items.length === 0) setPage(page - 1);
      })
      .catch(err => {
        if (active) {
          setRows([]);
          setHasMore(false);
          setError(apiErrorMessage(err, 'Gagal memuat pengajuan absensi.'));
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, status, refreshKey, revision]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const close = useCallback(() => {
    if (saving) return;
    setSelected(null);
    setError('');
  }, [saving]);

  async function review(action: 'approve' | 'reject') {
    if (!selected || saving || !canApprove) return;
    setSaving(true);
    setError('');
    try {
      await api.post(`${endpoint}/${selected.id}/review`, { action, notes: notes.trim() });
      setToast(action === 'approve' ? 'Pengajuan disetujui dan absensi diperbarui.' : 'Penolakan tersimpan di riwayat HR.');
      setSelected(null);
      setRevision(value => value + 1);
      onReview();
    } catch (err) {
      setError(apiErrorMessage(err, 'Gagal menyimpan keputusan HR.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="erp-scroll">
      {toast && <div className="erp-toast success" role="status">{toast}</div>}
      <div className="erp-form-row">
        <label className="erp-field">
          <span className="erp-label">Status pengajuan</span>
          <select className="erp-select" value={status} onChange={event => {
            setStatus(event.target.value as Status | '');
            setPage(0);
          }}>
            <option value="">Semua status</option>
            {Object.entries(statuses).map(([value, config]) => (
              <option key={value} value={value}>{config.label}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="erp-card" style={{ marginTop: 16, position: 'relative', overflowX: 'auto' }}>
        <LoadingOverlay loading={loading} text="Memuat pengajuan absensi..." />
        <table className="erp-table">
          <thead>
            <tr><th>Karyawan</th><th>Jenis Pengajuan</th><th>Tanggal Shift</th><th>Status</th><th>Aksi</th></tr>
          </thead>
          <tbody>
            {rows.map(item => (
              <tr key={item.id}>
                <td>{item.employee_name}<div>{item.employee_number}</div></td>
                <td>{kinds[item.kind]}</td>
                <td>{item.attendance_date} · {item.shift_name}</td>
                <td><span className={`chip ${statuses[item.status].chip}`}>{statuses[item.status].label}</span></td>
                <td><button className="erp-btn" type="button" onClick={() => {
                  setSelected(item);
                  setNotes('');
                  setError('');
                }}>Detail</button></td>
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={5} role={error ? 'alert' : undefined}>{error || 'Belum ada pengajuan untuk status ini.'}</td></tr>
            )}
          </tbody>
        </table>
        {(page > 0 || hasMore) && (
          <div className="erp-card-footer" style={{ display: 'flex', gap: 8, padding: 12 }}>
            <button className="erp-btn" disabled={loading || page === 0} onClick={() => setPage(page - 1)}>Sebelumnya</button>
            <button className="erp-btn" disabled={loading || !hasMore} onClick={() => setPage(page + 1)}>Berikutnya</button>
          </div>
        )}
      </div>

      {selected && (
        <div className="erp-drawer-overlay" onClick={event => { if (event.target === event.currentTarget) close(); }}>
          <section className="erp-drawer" role="dialog" aria-modal="true" aria-labelledby="mobile-attendance-title" style={{ width: 'min(100%, 720px)' }}>
            <div className="erp-drawer-header">
              <strong id="mobile-attendance-title">{kinds[selected.kind]}</strong>
              <button className="erp-btn-icon" aria-label="Tutup detail" onClick={close} disabled={saving}>×</button>
            </div>
            <div className="erp-drawer-body">
              <dl className="erp-form-row">
                <div><dt className="erp-label">Karyawan</dt><dd>{selected.employee_name} · {selected.employee_number}</dd></div>
                <div><dt className="erp-label">Shift</dt><dd>{selected.shift_name} · {selected.attendance_date}</dd></div>
                <div><dt className="erp-label">Jadwal</dt><dd>{time(selected.shift_start, selected.timezone)} – {time(selected.shift_end, selected.timezone)}</dd></div>
                <div><dt className="erp-label">Jam absensi yang diajukan</dt><dd>{time(selected.proposed_at, selected.timezone)} ({selected.timezone})</dd></div>
                <div><dt className="erp-label">Waktu pengajuan</dt><dd>{time(selected.reported_at, selected.timezone)}</dd></div>
                <div><dt className="erp-label">Status</dt><dd><span className={`chip ${statuses[selected.status].chip}`}>{statuses[selected.status].label}</span></dd></div>
              </dl>
              <p className="erp-label">Alasan karyawan</p>
              <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{selected.reason}</p>
              <h3>Lokasi saat pengajuan</h3>
              <dl className="erp-form-row">
                <div><dt className="erp-label">Koordinat</dt><dd>{selected.evidence.lat.toFixed(6)}, {selected.evidence.lng.toFixed(6)}</dd></div>
                <div><dt className="erp-label">Akurasi GPS</dt><dd>{selected.evidence.gps_accuracy.toLocaleString('id-ID')} m</dd></div>
                <div><dt className="erp-label">Waktu pengambilan GPS</dt><dd>{time(selected.evidence.gps_captured_at, selected.timezone)}</dd></div>
                <div><dt className="erp-label">Titik absensi terdekat</dt><dd>{selected.evidence.attendance_point_name ?? '—'} {selected.evidence.distance_meters != null && `· ${selected.evidence.distance_meters.toLocaleString('id-ID')} m`}</dd></div>
                <div><dt className="erp-label">Radius</dt><dd>{selected.evidence.outside_radius == null ? '—' : selected.evidence.outside_radius ? 'Di luar radius' : 'Di dalam radius'}</dd></div>
                {selected.evidence.is_fake_gps && <div><dt className="erp-label">Indikasi GPS</dt><dd>Lokasi tiruan terdeteksi</dd></div>}
              </dl>
              {selected.status !== 'pending' && (
                <>
                  <p className="erp-label">Keputusan HR {selected.reviewed_at && `· ${time(selected.reviewed_at, selected.timezone)}`}</p>
                  {selected.review_notes && <p style={{ whiteSpace: 'pre-wrap' }}>{selected.review_notes}</p>}
                </>
              )}
              {selected.status === 'pending' && canApprove && (
                <label className="erp-field">
                  <span className="erp-label">Catatan keputusan HR (opsional)</span>
                  <textarea className="erp-textarea" rows={3} maxLength={1000} value={notes} disabled={saving} onChange={event => setNotes(event.target.value)} />
                </label>
              )}
              {error && <p role="alert">{error}</p>}
            </div>
            {selected.status === 'pending' && canApprove && (
              <div className="erp-drawer-footer">
                <button className="erp-btn" disabled={saving} onClick={() => review('reject')}>Tolak</button>
                <button className="erp-btn erp-btn-primary" disabled={saving} onClick={() => review('approve')}>
                  {saving ? 'Menyimpan…' : 'Setujui dan catat absensi'}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

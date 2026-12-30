'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Building2, MapPin, Pencil, Plus } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';
import PointBranchDialog, { type NewBranchPayload, useCanOpenBranch } from '@/components/PointBranchDialog';
import { apiRequest } from '@/lib/api';

const POINTS_PAGE = '/hrm/absensi/titik-absensi';

// Baris dari GET /hrm/attendance-points; 'approved' = pengajuan titik absen yang sudah disetujui.
export interface AttendancePoint {
  id: string;
  kind: 'approved' | 'branch';
  nama_lokasi: string;
  alamat?: string | null;
  lat?: number | null;
  long?: number | null;
  timezone?: string | null;
  phone?: string | null;
  pic?: string | null;
  reason?: string | null;
  id_cabang?: string | null;
  cabang_name?: string | null;
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      style={{ border: 'none', background: 'transparent', padding: '2px 3px', cursor: 'pointer', color: 'var(--brand)', borderRadius: 3, display: 'inline-flex' }}
    >
      <Plus size={13} />
    </button>
  );
}

export function PointRow({ point, indent, selected, onSelect }: {
  point: AttendancePoint; indent: number; selected: boolean; onSelect: (point: AttendancePoint) => void;
}) {
  return (
    <div
      onClick={() => onSelect(point)}
      title={`Titik absen: ${point.nama_lokasi}`}
      style={{
        padding: `6px 10px 6px ${indent}px`,
        borderBottom: '1px solid var(--border)',
        borderLeft: selected ? '3px solid var(--brand)' : '3px solid transparent',
        background: selected ? 'var(--brand-light)' : 'transparent',
        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7,
      }}
    >
      <MapPin size={12} style={{ color: '#16a34a', flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, fontSize: 11, fontWeight: selected ? 700 : 500, color: selected ? 'var(--brand)' : 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {point.nama_lokasi}
      </span>
      <span style={{ fontSize: 9.5, color: 'var(--text-faint)', flexShrink: 0 }}>Titik absen</span>
    </div>
  );
}

export function PointDetail({ point, branchHere, onBranchCreated }: {
  point: AttendancePoint;
  /** Nama cabang yang sudah ada tepat di titik ini. */
  branchHere?: string;
  onBranchCreated: (branch: { id: string; name: string }) => void;
}) {
  const { canRead, canCreate, canUpdate } = usePerm(POINTS_PAGE);
  const canOpenBranch = useCanOpenBranch();
  const [converting, setConverting] = useState(false);
  const hasPosition = point.lat != null && point.long != null;
  const convert = async (branch: NewBranchPayload | null) => {
    const created = await apiRequest(`/hrm/attendance-points/approved/${point.id}/branch`, { method: 'POST', body: JSON.stringify(branch) });
    setConverting(false);
    onBranchCreated(created);
  };
  const rows: [string, React.ReactNode][] = [
    ['Cabang', point.cabang_name || 'Belum ditautkan ke cabang'],
    ['Alamat', point.alamat],
    ['Koordinat', hasPosition && (
      <a href={`https://www.google.com/maps?q=${point.lat},${point.long}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--brand)' }}>
        {point.lat}, {point.long}
      </a>
    )],
    ['Timezone', point.timezone],
    ['PIC', point.pic],
    ['Telepon', point.phone],
    ['Keterangan', point.reason],
  ];
  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{point.nama_lokasi}</h1>
          <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: '4px 0 0' }}>
            {branchHere ? `Titik absen, lokasinya sama dengan cabang ${branchHere}` : 'Titik absen yang sudah disetujui'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          {canOpenBranch && (canCreate || canUpdate) && hasPosition && !branchHere && (
            <button type="button" className="erp-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} onClick={() => setConverting(true)}>
              <Building2 size={14} /> Jadikan cabang
            </button>
          )}
          {canRead && (
            <Link href={POINTS_PAGE} className="erp-btn erp-btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Pencil size={14} /> Kelola titik
            </Link>
          )}
        </div>
      </div>
      {converting && <PointBranchDialog mode="convert" place={point} onClose={() => setConverting(false)} onSubmit={convert} />}
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '4px 16px' }}>
        {rows.map(([label, value]) => (
          <div key={label} style={{ display: 'flex', gap: 16, padding: '10px 0', fontSize: 12.5 }}>
            <span style={{ width: 110, flexShrink: 0, color: 'var(--text-sub)' }}>{label}</span>
            <span style={{ color: 'var(--text-main)' }}>{value || '-'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

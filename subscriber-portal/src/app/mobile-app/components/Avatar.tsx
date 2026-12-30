'use client';

import ProfileImage from '@/components/ProfileImage';

const COLORS = ['#2563eb', '#7c3aed', '#be185d', '#15803d', '#c2410c', '#0f766e', '#a16207', '#4338ca'];

const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || '?';
const colorOf = (name: string) => COLORS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length];

/** Foto profil karyawan dengan inisial sebagai cadangan. */
export function Avatar({ name, photo, size = 36 }: { name: string; photo?: string | null; size?: number }) {
  const shape = { width: size, height: size, borderRadius: '50%', flexShrink: 0 };
  return (
    <ProfileImage sources={[photo]} style={{ ...shape, objectFit: 'cover', border: '1px solid var(--border)' }} fallback={
      <span aria-hidden="true" data-keep-color style={{
        ...shape, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        background: colorOf(name), color: '#ffffff', fontSize: Math.round(size * 0.36), fontWeight: 700,
      }}>{initials(name)}</span>
    } />
  );
}

/** Avatar dengan nama di atas dan keterangan kecil (NIK, email) di bawahnya. */
export function Person({ name, sub, photo, size }: { name: string; sub?: string | null; photo?: string | null; size?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
      <Avatar name={name} photo={photo} size={size} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>{name}</div>
        {sub && <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 1 }}>{sub}</div>}
      </div>
    </div>
  );
}

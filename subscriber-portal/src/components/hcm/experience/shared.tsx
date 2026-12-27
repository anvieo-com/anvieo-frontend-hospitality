'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ClipboardList, Compass, MessageSquareText } from 'lucide-react';
import { usePermission } from '@/components/PermissionProvider';

export const experience = '/hcm/experience';
export const DESCRIPTIONS = {
  feedback: 'Bagikan pengalaman kerja dan lihat tindak lanjut HR.',
  growth: 'Lihat jalur jabatan, keterampilan, dan rencana belajar Anda.',
  manage: 'Buka survei, baca hasil gabungan, dan sampaikan langkah perbaikan.',
};

const menus = [
  { key: 'feedback', title: 'Suara Karyawan', icon: MessageSquareText },
  { key: 'growth', title: 'Karier Saya', icon: Compass },
  { key: 'manage', title: 'Kelola Survei', icon: ClipboardList },
] as const;

export const formatDate = (date: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date));

export const actionStatus = { planned: 'Direncanakan', in_progress: 'Sedang berjalan', completed: 'Selesai' };

export type Survey = { id: string; title: string; opens_on: string; ends_on: string };
export type Action = {
  topic: string;
  topic_label: string;
  text: string;
  due: string;
  status: keyof typeof actionStatus;
};

export const employeeLinkMessage = 'Akun ini perlu terhubung ke satu profil karyawan aktif. Hubungi HR jika email login Anda berbeda dengan email yang tercatat di HRM.';

export function ExperiencePage({ area, toolbar, children }: {
  area: keyof typeof DESCRIPTIONS; toolbar?: ReactNode; children: ReactNode;
}) {
  const { hasPermission } = usePermission();
  const selected = menus.find(item => item.key === area);
  return <div className="erp-page">
    <header className="erp-topbar" style={{ height: 'auto', minHeight: 64, paddingBlock: 10, gap: 8, flexWrap: 'wrap' }}>
      <div><h1 className="erp-topbar-title">{selected?.title}</h1>
        <div className="erp-topbar-sub">{DESCRIPTIONS[area]}</div></div>
      {toolbar}
    </header>
    <div className="erp-scroll" style={{ padding: 'clamp(12px, 2.4vw, 26px)' }}>
      <div style={{ display: 'grid', gap: 18, maxWidth: 1160, marginInline: 'auto' }}>
        <nav aria-label="Pengalaman Karyawan" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {menus.filter(menu => hasPermission(`${experience}/${menu.key}`, 'read')).map(({ key, title, icon: Icon }) =>
            <Link key={key} href={`${experience}/${key}`} aria-current={key === area ? 'page' : undefined}
              className={`erp-btn ${key === area ? 'erp-btn-primary' : ''}`}><Icon size={15} aria-hidden="true" /> {title}</Link>)}
        </nav>
        {children}
      </div>
    </div>
  </div>;
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="erp-card" style={{ padding: 16, display: 'grid', gap: 12, minWidth: 0 }}>
    <h2 style={{ fontWeight: 700 }}>{title}</h2>
    {children}
  </section>;
}

export function ExperienceError({ message }: { message: string }) {
  return message ? <p role="alert" style={{ color: 'var(--danger)' }}>{message}</p> : null;
}

export function PublishedAction({ action }: { action: Action }) {
  return <div style={{ display: 'grid', gap: 5 }}>
    <strong>{action.topic_label} · {actionStatus[action.status]}</strong>
    <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{action.text}</p>
    <small style={{ color: 'var(--text-muted)' }}>Target {formatDate(action.due)}</small>
  </div>;
}

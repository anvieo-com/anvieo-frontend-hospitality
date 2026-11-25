'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  CalendarRange, 
  FileText, 
  ClipboardCheck, 
  ShieldCheck,
  Wrench
} from 'lucide-react';

interface TabItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  badge?: string;
}

const NAV_TABS: TabItem[] = [
  {
    href: '/rental',
    label: 'Ringkasan & KPI',
    icon: LayoutDashboard,
  },
  {
    href: '/rental/availability',
    label: 'Jadwal & Slot Waktu',
    icon: CalendarRange,
    badge: 'Live',
  },
  {
    href: '/rental/contracts',
    label: 'Kontrak Sewa & TTD',
    icon: FileText,
  },
  {
    href: '/rental/handovers',
    label: 'Serah Terima & Inspeksi',
    icon: ClipboardCheck,
  },
  {
    href: '/rental/deposits',
    label: 'Escrow & Deposit',
    icon: ShieldCheck,
  },
  {
    href: '/rental/maintenance',
    label: 'Pemeliharaan & Servis',
    icon: Wrench,
  },
];

export default function RentalNavTabs() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/rental') {
      return pathname === '/rental';
    }
    return pathname.startsWith(href);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 6,
        padding: '8px 12px',
        marginBottom: 16,
        background: 'var(--surface, #ffffff)',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: 10,
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
        {NAV_TABS.map((tab) => {
          const active = isActive(tab.href);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 14px',
                borderRadius: 7,
                fontSize: 12,
                fontWeight: active ? 700 : 500,
                textDecoration: 'none',
                color: active ? '#ffffff' : 'var(--text-sub, #64748b)',
                background: active ? 'var(--brand, #2563eb)' : 'transparent',
                transition: 'all 0.15s ease',
              }}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 800,
                    padding: '1px 6px',
                    borderRadius: 10,
                    background: active ? 'rgba(255,255,255,0.25)' : 'var(--bg-secondary, #f1f5f9)',
                    color: active ? '#ffffff' : 'var(--text-main, #0f172a)',
                    textTransform: 'uppercase',
                  }}
                >
                  {tab.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

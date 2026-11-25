'use client';

import React from 'react';
import Link from 'link';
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
    <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 mb-6">
      <div className="flex space-x-1 sm:space-x-2 overflow-x-auto scrollbar-none py-2">
        {NAV_TABS.map((tab) => {
          const active = isActive(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                active
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/80 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Icon size={16} className={active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full ${
                    active
                      ? 'bg-emerald-200 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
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

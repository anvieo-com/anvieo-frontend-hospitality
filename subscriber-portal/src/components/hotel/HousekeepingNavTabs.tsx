'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BedDouble, Calendar, AlertCircle, ClipboardList, Users, ArrowRight, Sparkles,
  Layers, CheckSquare, Settings
} from 'lucide-react';

interface HousekeepingNavTabsProps {
  counts?: {
    rooms?: number;
    schedules?: number;
    discrepancies?: number;
    tasks?: number;
    maids?: number;
    statuses?: number;
    assignments?: number;
  };
}

export default function HousekeepingNavTabs({ counts }: HousekeepingNavTabsProps) {
  const pathname = usePathname();

  const opsTabs = [
    {
      href: '/hotel/housekeeping/rooms',
      label: 'Housekeeping Operations (Dashboard)',
      icon: BedDouble,
      count: counts?.rooms,
    },
    {
      href: '/hotel/housekeeping/schedules',
      label: 'Penjadwalan Harian',
      icon: Calendar,
      count: counts?.schedules,
    },
    {
      href: '/hotel/housekeeping/discrepancies',
      label: 'Discrepancy (Selisih FD/HK)',
      icon: AlertCircle,
      count: counts?.discrepancies,
    },
  ];

  const masterTabs = [
    {
      href: '/hotel/housekeeping/room-statuses',
      label: 'Master Room Status',
      icon: Layers,
      count: counts?.statuses,
    },
    {
      href: '/hotel/housekeeping/tasks',
      label: 'Master Tugas (Tasks)',
      icon: ClipboardList,
      count: counts?.tasks,
    },
    {
      href: '/hotel/housekeeping/task-assignments',
      label: 'Task Assignment',
      icon: CheckSquare,
      count: counts?.assignments,
    },
    {
      href: '/hotel/housekeeping/maids',
      label: 'Attendant & Maid (HRM)',
      icon: Users,
      count: counts?.maids,
    },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        padding: '8px 12px',
        marginBottom: 16,
        background: 'var(--surface, #ffffff)',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: 10,
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        {/* Operations Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
          {opsTabs.map((tab) => {
            const isActive = pathname === tab.href || pathname?.startsWith(tab.href + '/');
            const Icon = tab.icon;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 7,
                  fontSize: 12,
                  fontWeight: isActive ? 700 : 500,
                  textDecoration: 'none',
                  color: isActive ? '#ffffff' : 'var(--text-sub, #64748b)',
                  background: isActive ? 'var(--brand, #2563eb)' : 'transparent',
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '1px 6px',
                      borderRadius: 10,
                      fontSize: 10,
                      fontWeight: 700,
                      background: isActive ? 'rgba(255,255,255,0.25)' : 'var(--surface-hover, #f1f5f9)',
                      color: isActive ? '#ffffff' : 'var(--text-main, #0f172a)',
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        <div style={{ width: 1, height: 18, background: 'var(--border, #e2e8f0)', margin: '0 4px' }} />

        {/* Master & Config Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
          {masterTabs.map((tab) => {
            const isActive = pathname === tab.href || pathname?.startsWith(tab.href + '/');
            const Icon = tab.icon;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 7,
                  fontSize: 12,
                  fontWeight: isActive ? 700 : 500,
                  textDecoration: 'none',
                  color: isActive ? '#ffffff' : 'var(--text-sub, #64748b)',
                  background: isActive ? 'var(--brand, #2563eb)' : 'transparent',
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '1px 6px',
                      borderRadius: 10,
                      fontSize: 10,
                      fontWeight: 700,
                      background: isActive ? 'rgba(255,255,255,0.25)' : 'var(--surface-hover, #f1f5f9)',
                      color: isActive ? '#ffffff' : 'var(--text-main, #0f172a)',
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Front Desk Shortcut Link */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <Link
          href="/hotel/front-desk"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 11px',
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 600,
            textDecoration: 'none',
            color: 'var(--brand, #2563eb)',
            background: 'rgba(37, 99, 235, 0.08)',
            border: '1px solid rgba(37, 99, 235, 0.2)',
          }}
          title="Buka Front Desk Room Board"
        >
          <Sparkles size={12} />
          <span>Front Desk Board</span>
          <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
}

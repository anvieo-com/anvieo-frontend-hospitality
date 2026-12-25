'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Calendar, FileText, Monitor, Building, Package, Sparkles
} from 'lucide-react';

interface BanquetNavTabsProps {
  counts?: {
    bookings?: number;
    proformas?: number;
    venues?: number;
    packages?: number;
  };
}

export default function BanquetNavTabs({ counts }: BanquetNavTabsProps) {
  const pathname = usePathname();

  // Group 1: Operasional & Reservasi Acara
  const eventTabs = [
    {
      href: '/hotel/banquet/bookings',
      label: 'Banquet Bookings & Diary',
      icon: Calendar,
      count: counts?.bookings,
    },
    {
      href: '/hotel/banquet/proforma',
      label: 'Pro Forma Proposals',
      icon: FileText,
      count: counts?.proformas,
    },
    {
      href: '/hotel/banquet/signage',
      label: 'Lobby Digital Signage',
      icon: Monitor,
    },
  ];

  // Group 2: Master & Konfigurasi Banquet
  const masterTabs = [
    {
      href: '/hotel/banquet/venues',
      label: 'Master Venues & Function Halls',
      icon: Building,
      count: counts?.venues,
    },
    {
      href: '/hotel/banquet/packages',
      label: 'Paket & Tema Acara',
      icon: Package,
      count: counts?.packages,
    },
  ];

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
      {/* Group 1: Event & Bookings */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {eventTabs.map((tab) => {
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
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: 10,
                    background: isActive ? 'rgba(255,255,255,0.25)' : 'var(--bg-secondary, #f1f5f9)',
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

      {/* Divider */}
      <div style={{ width: 1, height: 20, background: 'var(--border, #e2e8f0)', margin: '0 4px' }} />

      {/* Group 2: Master & Configuration */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #94a3b8)', padding: '0 4px', textTransform: 'uppercase', letterSpacing: 0.5 }}>
          Master:
        </span>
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
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: 10,
                    background: isActive ? 'rgba(255,255,255,0.25)' : 'var(--bg-secondary, #f1f5f9)',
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
  );
}

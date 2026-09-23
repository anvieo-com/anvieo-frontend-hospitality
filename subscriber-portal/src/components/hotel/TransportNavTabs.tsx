'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, MapPin, Car, Clock } from 'lucide-react';

interface TransportNavTabsProps {
  counts?: {
    modes?: number;
    stations?: number;
    names?: number;
    schedules?: number;
  };
}

export default function TransportNavTabs({ counts }: TransportNavTabsProps) {
  const pathname = usePathname();

  const tabs = [
    {
      href: '/hotel/configuration/transport-mode',
      label: 'Mode Transportasi',
      icon: Compass,
      count: counts?.modes
    },
    {
      href: '/hotel/configuration/transport-stations',
      label: 'Titik Transit & Stasiun',
      icon: MapPin,
      count: counts?.stations
    },
    {
      href: '/hotel/configuration/transport-names',
      label: 'Armada & Operator',
      icon: Car,
      count: counts?.names
    },
    {
      href: '/hotel/configuration/transport-schedules',
      label: 'Jadwal & Rute Operasional',
      icon: Clock,
      count: counts?.schedules
    },
  ];

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 8px',
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        marginBottom: 12,
        overflowX: 'auto'
      }}
    >
      {tabs.map((tab) => {
        const isActive = pathname === tab.href;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 14px',
              borderRadius: 6,
              fontSize: 12,
              fontWeight: isActive ? 700 : 500,
              textDecoration: 'none',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
              background: isActive ? 'var(--brand)' : 'transparent',
              color: isActive ? '#ffffff' : 'var(--text-sub)',
            }}
          >
            <Icon size={14} />
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: 10,
                  background: isActive ? 'rgba(255, 255, 255, 0.25)' : 'var(--border)',
                  color: isActive ? '#ffffff' : 'var(--text-main)',
                }}
              >
                {tab.count}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

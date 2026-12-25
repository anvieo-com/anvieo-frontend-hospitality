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
  const isHotelTransportRoute = pathname.startsWith('/hotel/transport');

  const tabs = [
    {
      href: isHotelTransportRoute ? '/hotel/transport/mode' : '/hotel/configuration/transport-mode',
      matches: ['/hotel/transport/mode', '/hotel/configuration/transport-mode'],
      label: 'Mode Transportasi',
      icon: Compass,
      count: counts?.modes
    },
    {
      href: isHotelTransportRoute ? '/hotel/transport/stations' : '/hotel/configuration/transport-stations',
      matches: ['/hotel/transport/stations', '/hotel/configuration/transport-stations'],
      label: 'Titik Transit & Stasiun',
      icon: MapPin,
      count: counts?.stations
    },
    {
      href: isHotelTransportRoute ? '/hotel/transport/names' : '/hotel/configuration/transport-names',
      matches: ['/hotel/transport/names', '/hotel/configuration/transport-names'],
      label: 'Armada & Operator',
      icon: Car,
      count: counts?.names
    },
    {
      href: isHotelTransportRoute ? '/hotel/transport/schedules' : '/hotel/configuration/transport-schedules',
      matches: ['/hotel/transport/schedules', '/hotel/configuration/transport-schedules'],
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
        const isActive = tab.matches.some(m => pathname.startsWith(m));
        const Icon = tab.icon;
        return (
          <Link
            key={tab.label}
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

      <Link
        href="/hotel/tools/advance-search"
        style={{
          marginLeft: 'auto',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          borderRadius: 6,
          fontSize: 11,
          fontWeight: 600,
          textDecoration: 'none',
          color: 'var(--brand)',
          background: 'rgba(230, 92, 0, 0.08)',
          border: '1px solid rgba(230, 92, 0, 0.2)',
          whiteSpace: 'nowrap'
        }}
        title="Kembali ke Menu Tools & Utilities"
      >
        <span>&larr; Tools & Utilities</span>
      </Link>
    </div>
  );
}

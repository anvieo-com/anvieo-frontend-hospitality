'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Search, Bell, Phone, PackageSearch, Mail, Type, AlarmClock,
  Compass, Car, MapPin, Clock, Calculator
} from 'lucide-react';
import HotelCalculatorModal from './HotelCalculatorModal';

interface ToolsUtilitiesNavTabsProps {
  activeCategory?: 'tools' | 'utilities' | 'transport';
  counts?: {
    reminders?: number;
    lostFound?: number;
    messages?: number;
    wakeups?: number;
    schedules?: number;
  };
}

export default function ToolsUtilitiesNavTabs({ counts }: ToolsUtilitiesNavTabsProps) {
  const pathname = usePathname();
  const [calcOpen, setCalcOpen] = useState(false);

  // Group 1: Tools
  const toolsTabs = [
    {
      href: '/hotel/tools/advance-search',
      label: 'Advance Search',
      icon: Search,
    },
    {
      href: '/hotel/tools/reminders',
      label: 'Reminder',
      icon: Bell,
      count: counts?.reminders,
    },
  ];

  // Group 2: Utilities
  const utilitiesTabs = [
    {
      href: '/hotel/utilities/phone-directory',
      label: 'Phone Directory',
      icon: Phone,
    },
    {
      href: '/hotel/utilities/lost-found',
      label: 'Lost & Found',
      icon: PackageSearch,
      count: counts?.lostFound,
    },
    {
      href: '/hotel/utilities/message-box',
      label: 'Message Box',
      icon: Mail,
      count: counts?.messages,
    },
    {
      href: '/hotel/utilities/change-messages',
      label: 'Change Messages',
      icon: Type,
    },
    {
      href: '/hotel/utilities/wake-up-calls',
      label: 'Wakeup Call List',
      icon: AlarmClock,
      count: counts?.wakeups,
    },
  ];

  // Group 3: Transport
  const transportTabs = [
    {
      href: '/hotel/transport/mode',
      label: 'Mode',
      icon: Compass,
    },
    {
      href: '/hotel/transport/names',
      label: 'Transport Name',
      icon: Car,
    },
    {
      href: '/hotel/transport/stations',
      label: 'Station',
      icon: MapPin,
    },
    {
      href: '/hotel/transport/schedules',
      label: 'Schedule',
      icon: Clock,
      count: counts?.schedules,
    },
  ];

  const renderTab = (tab: any) => {
    const isActive = pathname === tab.href;
    const Icon = tab.icon;
    return (
      <Link
        key={tab.href}
        href={tab.href}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          padding: '6px 12px',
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
        {typeof tab.count === 'number' && tab.count > 0 && (
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: '1px 6px',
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
  };

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '6px 12px',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          marginBottom: 14,
          overflowX: 'auto',
          flexWrap: 'wrap'
        }}
      >
        {/* Section 1: Tools */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 800,
              color: 'var(--brand)',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              paddingRight: 4
            }}
          >
            Tools:
          </span>
          {toolsTabs.map(renderTab)}
        </div>

        <div style={{ width: 1, height: 18, background: 'var(--border)' }} />

        {/* Section 2: Utilities */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 800,
              color: '#10b981',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              paddingRight: 4
            }}
          >
            Utilities:
          </span>
          {utilitiesTabs.map(renderTab)}
          <button
            type="button"
            onClick={() => setCalcOpen(true)}
            className="erp-btn"
            style={{
              height: 28,
              fontSize: 11,
              padding: '0 10px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6
            }}
            title="Buka Kalkulator Kasir & Akuntansi"
          >
            <Calculator size={13} color="#f59e0b" />
            <span>Kalkulator</span>
          </button>
        </div>

        <div style={{ width: 1, height: 18, background: 'var(--border)' }} />

        {/* Section 3: Transport */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 800,
              color: '#38bdf8',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              paddingRight: 4
            }}
          >
            Transport:
          </span>
          {transportTabs.map(renderTab)}
        </div>
      </div>

      <HotelCalculatorModal isOpen={calcOpen} onClose={() => setCalcOpen(false)} />
    </>
  );
}

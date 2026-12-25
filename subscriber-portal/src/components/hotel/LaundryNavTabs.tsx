'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Shirt, Sparkles, FileText, Building2, ClipboardList, Clock,
  Layers, ListChecks, Tag, Folder, Box, Zap
} from 'lucide-react';

interface LaundryNavTabsProps {
  counts?: {
    undelivered?: number;
    pendingLinen?: number;
    guestOrders?: number;
    hotelOrders?: number;
  };
}

export default function LaundryNavTabs({ counts }: LaundryNavTabsProps) {
  const pathname = usePathname();

  // Group 1: Transaksi
  const transactionTabs = [
    {
      href: '/hotel/laundry/guest-laundry',
      label: 'Guest Laundry',
      icon: Sparkles,
    },
    {
      href: '/hotel/laundry/guest-list',
      label: 'Guest Laundry List',
      icon: FileText,
      count: counts?.guestOrders,
    },
    {
      href: '/hotel/laundry/hotel-laundry',
      label: 'Hotel Laundry',
      icon: Building2,
    },
    {
      href: '/hotel/laundry/hotel-list',
      label: 'Hotel Laundry List',
      icon: ClipboardList,
      count: counts?.hotelOrders,
    },
    {
      href: '/hotel/laundry/undelivered',
      label: 'Undelivered Guest Items',
      icon: Clock,
      count: counts?.undelivered,
      highlight: true,
    },
  ];

  // Group 2: Daily Linen
  const linenTabs = [
    {
      href: '/hotel/laundry/daily-linen',
      label: 'Daily Linen',
      icon: Layers,
    },
    {
      href: '/hotel/laundry/daily-linen-list',
      label: 'Daily Linen List',
      icon: ListChecks,
      count: counts?.pendingLinen,
    },
  ];

  // Group 3: Konfigurasi Master
  const masterTabs = [
    {
      href: '/hotel/laundry/items',
      label: 'Items & Pricing',
      icon: Tag,
    },
    {
      href: '/hotel/laundry/services',
      label: 'Services',
      icon: Sparkles,
    },
    {
      href: '/hotel/laundry/categories',
      label: 'Category',
      icon: Folder,
    },
    {
      href: '/hotel/laundry/packaging',
      label: 'Return Garments In',
      icon: Box,
    },
    {
      href: '/hotel/laundry/service-tiers',
      label: 'Hotel Services (Tiers)',
      icon: Zap,
    },
  ];

  const renderTab = (tab: any) => {
    const isActive = pathname === tab.href;
    const Icon = tab.icon;

    return (
      <Link
        key={tab.href}
        href={tab.href}
        prefetch
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          fontSize: 12,
          fontWeight: isActive ? 600 : 500,
          color: isActive ? 'var(--brand, #2563eb)' : 'var(--text-sub, #64748b)',
          borderBottom: isActive ? '2px solid var(--brand, #2563eb)' : '2px solid transparent',
          background: isActive ? 'var(--surface-hover, rgba(37, 99, 235, 0.05))' : 'transparent',
          borderRadius: '6px 6px 0 0',
          textDecoration: 'none',
          whiteSpace: 'nowrap',
          transition: 'all 0.15s ease',
        }}
      >
        <Icon size={14} color={isActive ? 'var(--brand, #2563eb)' : 'var(--text-faint, #94a3b8)'} />
        <span>{tab.label}</span>
        {tab.count !== undefined && tab.count > 0 && (
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: '1px 6px',
              borderRadius: 10,
              background: tab.highlight ? '#ef4444' : isActive ? 'var(--brand, #2563eb)' : '#94a3b8',
              color: '#ffffff',
              minWidth: 16,
              textAlign: 'center',
              lineHeight: '14px',
            }}
          >
            {tab.count}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div
      style={{
        background: 'var(--surface, #ffffff)',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        padding: '0 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 8,
        minHeight: 42,
        flexShrink: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          overflowX: 'auto',
          maxWidth: '100%',
          scrollbarWidth: 'none',
        }}
      >
        {/* Section 1: Transaksi */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--text-faint, #94a3b8)',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              paddingRight: 4,
            }}
          >
            Transaksi:
          </span>
          {transactionTabs.map(renderTab)}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--border, #e2e8f0)', margin: '0 8px' }} />

        {/* Section 2: Daily Linen */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--text-faint, #94a3b8)',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              paddingRight: 4,
            }}
          >
            Linen:
          </span>
          {linenTabs.map(renderTab)}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--border, #e2e8f0)', margin: '0 8px' }} />

        {/* Section 3: Konfigurasi Master */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--text-faint, #94a3b8)',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              paddingRight: 4,
            }}
          >
            Master:
          </span>
          {masterTabs.map(renderTab)}
        </div>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  GlassWater, Layers, FileText, AlertTriangle, Package, Receipt, Sparkles
} from 'lucide-react';

interface MinibarNavTabsProps {
  counts?: {
    audits?: number;
    allocations?: number;
    vouchers?: number;
    breakages?: number;
    items?: number;
  };
}

export default function MinibarNavTabs({ counts }: MinibarNavTabsProps) {
  const pathname = usePathname();

  // Group 1: In-Room Operations & Billing
  const opsTabs = [
    {
      href: '/hotel/minibar/audits',
      label: 'Pemeriksaan Fisik & Folio',
      icon: GlassWater,
      count: counts?.audits,
    },
    {
      href: '/hotel/minibar/vouchers',
      label: 'Voucher Mutasi (Issue/Return)',
      icon: FileText,
      count: counts?.vouchers,
    },
    {
      href: '/hotel/minibar/breakages',
      label: 'Barang Rusak & Kadaluarsa',
      icon: AlertTriangle,
      count: counts?.breakages,
    },
  ];

  // Group 2: Catalog & Room Par Presets
  const configTabs = [
    {
      href: '/hotel/minibar/allocations',
      label: 'Alokasi Par Stock Kamar',
      icon: Layers,
      count: counts?.allocations,
    },
    {
      href: '/hotel/minibar/items',
      label: 'Katalog & Tarif Barang',
      icon: Package,
      count: counts?.items,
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
        {/* Ops Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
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
                      fontSize: 10,
                      padding: '1px 6px',
                      borderRadius: 10,
                      background: isActive ? 'rgba(255,255,255,0.25)' : 'var(--bg-tertiary, #e2e8f0)',
                      color: isActive ? '#ffffff' : 'inherit',
                      fontWeight: 700,
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Separator */}
        <div style={{ width: 1, height: 20, background: 'var(--border, #e2e8f0)', margin: '0 4px' }} />

        {/* Config Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {configTabs.map((tab) => {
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
                      padding: '1px 6px',
                      borderRadius: 10,
                      background: isActive ? 'rgba(255,255,255,0.25)' : 'var(--bg-tertiary, #e2e8f0)',
                      color: isActive ? '#ffffff' : 'inherit',
                      fontWeight: 700,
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

      {/* Direct Folio Integration Link */}
      <Link
        href="/hotel/folios"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          borderRadius: 7,
          fontSize: 12,
          fontWeight: 600,
          textDecoration: 'none',
          color: 'var(--accent-primary, #2563eb)',
          background: 'rgba(37,99,235,0.08)',
          border: '1px solid rgba(37,99,235,0.2)',
          transition: 'all 0.15s ease',
        }}
        title="Buka Master Buku Tagihan Folio Tamu"
      >
        <Receipt size={14} />
        <span>Buku Folio Tamu Hotel</span>
      </Link>
    </div>
  );
}

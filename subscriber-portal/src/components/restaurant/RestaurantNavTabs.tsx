'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutGrid, Monitor, Flame, ShoppingBag, LayoutDashboard,
  Calendar, BookOpen, Scale, Boxes, Clock, FileCheck,
  Gift, Printer, BarChart2, ArrowUpRight, DollarSign, Users, Briefcase,
  QrCode, AlertCircle
} from 'lucide-react';

export const RESTAURANT_NAV_ITEMS = [
  { href: '/restaurant', label: 'Overview', icon: LayoutGrid },
  { href: '/restaurant/pos', label: 'POS Kasir', icon: Monitor },
  { href: '/restaurant/kds', label: 'Kitchen (KDS)', icon: Flame },
  { href: '/restaurant/orders', label: 'Daftar Pesanan', icon: ShoppingBag },
  { href: '/restaurant/seating', label: 'Denah Meja', icon: LayoutDashboard },
  { href: '/restaurant/reservations', label: 'Reservasi & Antrean', icon: Calendar },
  { href: '/restaurant/table-qr', label: 'QR Meja', icon: QrCode },
  { href: '/restaurant/catalog', label: 'Katalog Menu', icon: BookOpen },
  { href: '/restaurant/recipes', label: 'Resep & HPP (BOM)', icon: Scale },
  { href: '/restaurant/inventory', label: 'Stok Bahan Dapur', icon: Boxes },
  { href: '/restaurant/sessions', label: 'Sesi Kasir & Shift', icon: Clock },
  { href: '/restaurant/daily-finance', label: 'Tutup Kasir EOD', icon: FileCheck },
  { href: '/restaurant/loyalty', label: 'Diskon & Loyalitas', icon: Gift },
  { href: '/restaurant/printers', label: 'Printer & Hardware', icon: Printer },
  { href: '/restaurant/reasons', label: 'Alasan Kasir', icon: AlertCircle },
  { href: '/restaurant/reports', label: 'Laporan Resto', icon: BarChart2 },
];

export default function RestaurantNavTabs() {
  const pathname = usePathname();

  return (
    <div style={{
      background: 'var(--surface, #ffffff)',
      borderBottom: '1px solid var(--border, #e2e8f0)',
      padding: '0 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      flexShrink: 0
    }}>
      {/* Resto Sub-Module Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {RESTAURANT_NAV_ITEMS.map(item => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/restaurant' && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '11px 12px',
                fontSize: 12,
                fontWeight: isActive ? 700 : 500,
                color: isActive ? 'var(--brand, #0284c7)' : 'var(--text-sub, #64748b)',
                borderBottom: isActive ? '2px solid var(--brand, #0284c7)' : '2px solid transparent',
                textDecoration: 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <Icon size={14} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* External Integration Bridges (Anvieo Modules: Finance, HR, Payroll) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingLeft: 12, borderLeft: '1px solid var(--border, #e2e8f0)' }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-faint, #94a3b8)', textTransform: 'uppercase', letterSpacing: 0.4 }}>
          Integrasi:
        </span>
        <Link
          href="/finance/journal"
          title="Buka Modul Akuntansi & Jurnal Umum Anvieo"
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: '4px 8px',
            borderRadius: 6,
            background: 'rgba(2, 132, 199, 0.08)',
            color: '#0284c7',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <DollarSign size={11} />
          <span>Akuntansi</span>
          <ArrowUpRight size={10} />
        </Link>
        <Link
          href="/hrm/absensi"
          title="Buka Modul Kepegawaian & Shift HRM Anvieo"
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: '4px 8px',
            borderRadius: 6,
            background: 'rgba(16, 185, 129, 0.08)',
            color: '#059669',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Users size={11} />
          <span>HR &amp; Shift</span>
          <ArrowUpRight size={10} />
        </Link>
        <Link
          href="/payroll/gaji-karyawan"
          title="Buka Modul Payroll Penggajian Anvieo"
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: '4px 8px',
            borderRadius: 6,
            background: 'rgba(139, 92, 246, 0.08)',
            color: '#7c3aed',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <Briefcase size={11} />
          <span>Payroll</span>
          <ArrowUpRight size={10} />
        </Link>
      </div>
    </div>
  );
}

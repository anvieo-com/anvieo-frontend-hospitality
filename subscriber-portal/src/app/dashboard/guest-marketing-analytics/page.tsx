'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { usePermission } from '@/components/PermissionProvider';
import DraggableGrid from '@/components/analytics/DraggableGrid';
import AnalyticsWidgetCard from '@/components/analytics/AnalyticsWidgetCard';
import AnalyticsPageHeader, { FilterState } from '@/components/analytics/AnalyticsPageHeader';
import AnalyticsAccessDenied from '@/components/analytics/AnalyticsAccessDenied';
import AnalyticsDataTable from '@/components/analytics/AnalyticsDataTable';

const EChartWrapper = dynamic(() => import('@/components/analytics/EChartWrapper'), { ssr: false });

// ── Chart Options ─────────────────────────────────────────────────────────────

function getTreemapOption() {
  return {
    tooltip: { formatter: (p: any) => `<b>${p.name}</b><br/>Kontribusi: <b>Rp ${(p.value * 1_300_000).toLocaleString('id-ID')}</b>` },
    series: [{
      type: 'treemap',
      roam: false,
      nodeClick: false,
      drillDownIcon: '▶',
      levels: [
        { itemStyle: { borderColor: '#fff', borderWidth: 3, gapWidth: 3 }, upperLabel: { show: false } },
        { itemStyle: { borderColor: '#fff', borderWidth: 1, gapWidth: 1 }, label: { show: true, fontSize: 11 } },
      ],
      data: [
        {
          name: 'Corporate Direct', value: 52,
          itemStyle: { color: '#1d4ed8' },
          children: [
            { name: 'PT Pertamina EP', value: 28, itemStyle: { color: '#3b82f6' } },
            { name: 'PT Kaltim Prima', value: 16, itemStyle: { color: '#60a5fa' } },
            { name: 'CV Borneo Mandiri', value: 8, itemStyle: { color: '#93c5fd' } },
          ],
        },
        {
          name: 'OTA (Online Travel Agent)', value: 38,
          itemStyle: { color: '#0891b2' },
          children: [
            { name: 'Traveloka', value: 22, itemStyle: { color: '#06b6d4' } },
            { name: 'Tiket.com', value: 11, itemStyle: { color: '#67e8f9' } },
            { name: 'Agoda', value: 5, itemStyle: { color: '#a5f3fc' } },
          ],
        },
        {
          name: 'Direct Walk-In / Telpon', value: 24,
          itemStyle: { color: '#15803d' },
          children: [
            { name: 'Tamu Perorangan', value: 18, itemStyle: { color: '#16a34a' } },
            { name: 'Reservasi Telpon', value: 6, itemStyle: { color: '#4ade80' } },
          ],
        },
        {
          name: 'Government & BUMN', value: 14,
          itemStyle: { color: '#d97706' },
          children: [
            { name: 'Dinas Pemprov', value: 10, itemStyle: { color: '#f59e0b' } },
            { name: 'Kementerian', value: 4, itemStyle: { color: '#fbbf24' } },
          ],
        },
      ],
      label: { show: true, fontSize: 12, fontWeight: 600, color: '#fff' },
      breadcrumb: { show: false },
    }],
  };
}

function getChordOption() {
  // Using graph circular layout to simulate chord diagram relationships
  const origins = ['Balikpapan', 'Samarinda', 'Jakarta', 'Surabaya', 'Makassar'];
  const roomTypes = ['Deluxe AC', 'Superior AC', 'Suite Family', 'Standard Fan'];
  const nodes = [
    ...origins.map((name, i) => ({
      name, symbolSize: [24, 22, 28, 20, 18][i],
      x: Math.cos((i / origins.length) * Math.PI * 2) * 160,
      y: Math.sin((i / origins.length) * Math.PI * 2) * 160,
      itemStyle: { color: ['#3b82f6', '#0891b2', '#8b5cf6', '#16a34a', '#f59e0b'][i] },
      category: 0,
    })),
    ...roomTypes.map((name, i) => ({
      name, symbolSize: [26, 22, 20, 18][i],
      x: Math.cos(((i + 0.5) / roomTypes.length) * Math.PI * 2) * 80,
      y: Math.sin(((i + 0.5) / roomTypes.length) * Math.PI * 2) * 80,
      itemStyle: { color: ['#1d4ed8', '#7c3aed', '#d97706', '#6b7280'][i] },
      category: 1,
    })),
  ];
  return {
    tooltip: { formatter: (p: any) => p.dataType === 'edge' ? `${p.data.source} → ${p.data.target}<br/>Jumlah: <b>${p.data.value} Kamar</b>` : `<b>${p.name}</b>` },
    series: [{
      type: 'graph',
      layout: 'none',
      data: nodes,
      links: [
        { source: 'Balikpapan', target: 'Deluxe AC', value: 25, lineStyle: { color: '#3b82f6' } },
        { source: 'Balikpapan', target: 'Standard Fan', value: 12, lineStyle: { color: '#3b82f6' } },
        { source: 'Samarinda', target: 'Superior AC', value: 18, lineStyle: { color: '#0891b2' } },
        { source: 'Samarinda', target: 'Deluxe AC', value: 10, lineStyle: { color: '#0891b2' } },
        { source: 'Jakarta', target: 'Suite Family', value: 20, lineStyle: { color: '#8b5cf6' } },
        { source: 'Jakarta', target: 'Deluxe AC', value: 15, lineStyle: { color: '#8b5cf6' } },
        { source: 'Surabaya', target: 'Superior AC', value: 14, lineStyle: { color: '#16a34a' } },
        { source: 'Makassar', target: 'Deluxe AC', value: 8, lineStyle: { color: '#f59e0b' } },
      ],
      lineStyle: { opacity: 0.65, width: 2, curveness: 0.3 },
      label: { show: true, position: 'right', color: '#374151', fontSize: 11, fontWeight: 600 },
      roam: false,
      emphasis: { focus: 'adjacency', lineStyle: { width: 4 } },
    }],
  };
}

function getScatterOption() {
  const data: [number, number, number, string][] = [
    [1, 175, 17.5, 'Balikpapan'],
    [1, 250, 25, 'Jakarta'],
    [2, 175, 38, 'Samarinda'],
    [2, 250, 55, 'Jakarta'],
    [3, 350, 115, 'Jakarta'],
    [4, 175, 72, 'Balikpapan'],
    [5, 350, 182, 'Surabaya'],
    [7, 250, 185, 'Jakarta'],
    [10, 175, 192, 'Balikpapan'],
    [14, 250, 365, 'Corporate'],
    [3, 250, 82, 'Samarinda'],
    [2, 125, 28, 'Balikpapan'],
    [1, 125, 13.5, 'Makassar'],
    [6, 350, 225, 'Corporate'],
    [4, 250, 108, 'Surabaya'],
    [8, 175, 155, 'Government'],
  ];
  return {
    tooltip: { formatter: (p: any) => `<b>${p.data[3]}</b><br/>Lama Menginap: ${p.data[0]} malam<br/>Tarif/Malam: Rp ${(p.data[1] * 1000).toLocaleString('id-ID')}<br/>Total Pengeluaran: Rp ${(p.data[2] * 1000).toLocaleString('id-ID')}` },
    grid: { left: 56, right: 24, top: 24, bottom: 44 },
    xAxis: {
      name: 'Lama Menginap (Malam)', nameLocation: 'middle', nameGap: 28, nameTextStyle: { color: '#64748b' },
      axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#f1f5f9' } },
    },
    yAxis: {
      name: 'Tarif per Malam (Ribu Rp)', nameLocation: 'middle', nameGap: 42, nameTextStyle: { color: '#64748b' },
      axisLabel: { color: '#64748b', formatter: (v: number) => `${v}rb` }, splitLine: { lineStyle: { color: '#f1f5f9' } },
    },
    series: [{
      name: 'Tamu',
      type: 'scatter',
      symbolSize: (d: number[]) => Math.min(50, Math.max(12, d[2] / 5)),
      itemStyle: { color: '#3b82f6', opacity: 0.75, borderColor: '#1d4ed8', borderWidth: 1 },
      data: data,
      emphasis: { itemStyle: { opacity: 1, shadowBlur: 12, shadowColor: 'rgba(37,99,235,0.5)' } },
    }],
  };
}

// Top Accounts Table
const TOP_ACCOUNTS = [
  { account: 'PT Pertamina EP', segment: 'Corporate', room_nights: 34, revenue: 'Rp 7.650.000', share: '14.8%' },
  { account: 'Traveloka (OTA)', segment: 'OTA', room_nights: 28, revenue: 'Rp 5.950.000', share: '11.5%' },
  { account: 'PT Kaltim Prima Coal', segment: 'Corporate', room_nights: 22, revenue: 'Rp 5.500.000', share: '10.6%' },
  { account: 'Tiket.com (OTA)', segment: 'OTA', room_nights: 18, revenue: 'Rp 3.825.000', share: '7.4%' },
  { account: 'Dinas Pemprov Kaltim', segment: 'Government', room_nights: 16, revenue: 'Rp 3.200.000', share: '6.2%' },
  { account: 'Kementerian ESDM', segment: 'Government', room_nights: 12, revenue: 'Rp 2.700.000', share: '5.2%' },
  { account: 'CV Borneo Mandiri', segment: 'Corporate', room_nights: 10, revenue: 'Rp 2.250.000', share: '4.3%' },
  { account: 'Direct Walk-In Individu', segment: 'Direct', room_nights: 48, revenue: 'Rp 7.200.000', share: '13.9%' },
];

// Table Renderers for Enlarged Modal View
function renderTreemapTable() {
  const data = [
    { id: 1, seg: 'Corporate Direct', account: 'PT Pertamina EP', rn: '34 RN', rev: 'Rp 36.400.000', share: '28.3%' },
    { id: 2, seg: 'Corporate Direct', account: 'PT Kaltim Prima Coal', rn: '22 RN', rev: 'Rp 20.800.000', share: '16.2%' },
    { id: 3, seg: 'Corporate Direct', account: 'CV Borneo Mandiri', rn: '10 RN', rev: 'Rp 10.400.000', share: '8.1%' },
    { id: 4, seg: 'OTA (Online Travel Agent)', account: 'Traveloka', rn: '28 RN', rev: 'Rp 28.600.000', share: '22.3%' },
    { id: 5, seg: 'OTA (Online Travel Agent)', account: 'Tiket.com', rn: '18 RN', rev: 'Rp 14.300.000', share: '11.1%' },
    { id: 6, seg: 'OTA (Online Travel Agent)', account: 'Agoda', rn: '8 RN', rev: 'Rp 6.500.000', share: '5.1%' },
    { id: 7, seg: 'Direct Walk-In / Telepon', account: 'Tamu Walk-In Individu', rn: '48 RN', rev: 'Rp 23.400.000', share: '18.2%' },
    { id: 8, seg: 'Direct Walk-In / Telepon', account: 'Reservasi WhatsApp / Telpon', rn: '12 RN', rev: 'Rp 7.800.000', share: '6.1%' },
    { id: 9, seg: 'Government & BUMN', account: 'Dinas Pemprov Kaltim', rn: '16 RN', rev: 'Rp 13.000.000', share: '10.1%' },
    { id: 10, seg: 'Government & BUMN', account: 'Kementerian ESDM', rn: '12 RN', rev: 'Rp 5.200.000', share: '4.0%' },
  ];
  const columns = [
    { key: 'seg', header: 'Kategori Pasar', width: 180, render: (r: any) => <strong>{r.seg}</strong> },
    { key: 'account', header: 'Akun / Sumber Bisnis', width: 190 },
    { key: 'rn', header: 'Room Nights', align: 'center' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.rn}</span> },
    { key: 'rev', header: 'Kontribusi Revenue', align: 'right' as const, render: (r: any) => <strong>{r.rev}</strong> },
    { key: 'share', header: 'Pangsa Pasar (%)', align: 'center' as const },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Total Distribusi: 318 Room Nights | Estimasi Kontribusi: Rp 128.450.000 (100% Terpetakan)"
    />
  );
}

function renderChordTable() {
  const data = [
    { id: 1, kota: 'Balikpapan', kamar: 'Deluxe AC', vol: '25 Kamar', rev: 'Rp 12.500.000', note: 'Mayoritas business traveler & corporate check-in' },
    { id: 2, kota: 'Balikpapan', kamar: 'Standard Fan', vol: '12 Kamar', rev: 'Rp 3.600.000', note: 'Transit & short stay budget traveler' },
    { id: 3, kota: 'Samarinda', kamar: 'Superior AC', vol: '18 Kamar', rev: 'Rp 7.200.000', note: 'Kunjungan dinas & keluarga akhir pekan' },
    { id: 4, kota: 'Samarinda', kamar: 'Deluxe AC', vol: '10 Kamar', rev: 'Rp 5.000.000', note: 'Event & corporate meeting traveler' },
    { id: 5, kota: 'Jakarta', kamar: 'Suite Family', vol: '20 Kamar', rev: 'Rp 14.000.000', note: 'Family vacation & long stay VIP project' },
    { id: 6, kota: 'Jakarta', kamar: 'Deluxe AC', vol: '15 Kamar', rev: 'Rp 7.500.000', note: 'Kunjungan direksi & vendor Jakarta' },
    { id: 7, kota: 'Surabaya', kamar: 'Superior AC', vol: '14 Kamar', rev: 'Rp 5.600.000', note: 'Distributor logistik & ekspedisi' },
    { id: 8, kota: 'Makassar', kamar: 'Deluxe AC', vol: '8 Kamar', rev: 'Rp 4.000.000', note: 'Transit antar pulau & bisnis maritim' },
  ];
  const columns = [
    { key: 'kota', header: 'Kota Asal Tamu', width: 140, render: (r: any) => <strong>{r.kota}</strong> },
    { key: 'kamar', header: 'Tipe Kamar Dipilih', width: 150 },
    { key: 'vol', header: 'Volume Kamar', align: 'center' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.vol}</span> },
    { key: 'rev', header: 'Total Nilai (Rp)', align: 'right' as const, render: (r: any) => <strong>{r.rev}</strong> },
    { key: 'note', header: 'Karakteristik & Profil Tamu' },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Total Hubungan Asal Tamu: 122 Kamar | Kota Terbanyak: Balikpapan (37 Kamar) disusul Jakarta (35 Kamar)"
    />
  );
}

function renderScatterTable() {
  const data = [
    { id: 1, kota: 'Balikpapan', los: '1 Malam', adr: 'Rp 175.000', total: 'Rp 175.000', kat: 'Transit / Short Stay' },
    { id: 2, kota: 'Jakarta', los: '1 Malam', adr: 'Rp 250.000', total: 'Rp 250.000', kat: 'Short Stay Business' },
    { id: 3, kota: 'Samarinda', los: '2 Malam', adr: 'Rp 175.000', total: 'Rp 350.000', kat: 'Weekend Stay' },
    { id: 4, kota: 'Jakarta', los: '2 Malam', adr: 'Rp 250.000', total: 'Rp 500.000', kat: 'Business Meeting' },
    { id: 5, kota: 'Jakarta', los: '3 Malam', adr: 'Rp 350.000', total: 'Rp 1.050.000', kat: 'VIP Family Stay' },
    { id: 6, kota: 'Balikpapan', los: '4 Malam', adr: 'Rp 175.000', total: 'Rp 700.000', kat: 'Corporate Extended' },
    { id: 7, kota: 'Surabaya', los: '5 Malam', adr: 'Rp 350.000', total: 'Rp 1.750.000', kat: 'Project Executive' },
    { id: 8, kota: 'Jakarta', los: '7 Malam', adr: 'Rp 250.000', total: 'Rp 1.750.000', kat: 'Long Stay Corporate' },
    { id: 9, kota: 'Balikpapan', los: '10 Malam', adr: 'Rp 175.000', total: 'Rp 1.750.000', kat: 'Monthly Contract' },
    { id: 10, kota: 'Corporate', los: '14 Malam', adr: 'Rp 250.000', total: 'Rp 3.500.000', kat: 'Long Stay Project' },
    { id: 11, kota: 'Samarinda', los: '3 Malam', adr: 'Rp 250.000', total: 'Rp 750.000', kat: 'Government Official' },
    { id: 12, kota: 'Balikpapan', los: '2 Malam', adr: 'Rp 125.000', total: 'Rp 250.000', kat: 'Budget Traveler' },
    { id: 13, kota: 'Makassar', los: '1 Malam', adr: 'Rp 125.000', total: 'Rp 125.000', kat: 'Transit Island' },
    { id: 14, kota: 'Corporate', los: '6 Malam', adr: 'Rp 350.000', total: 'Rp 2.100.000', kat: 'VIP Consultant' },
    { id: 15, kota: 'Surabaya', los: '4 Malam', adr: 'Rp 250.000', total: 'Rp 1.000.000', kat: 'Trading Partner' },
    { id: 16, kota: 'Government', los: '8 Malam', adr: 'Rp 175.000', total: 'Rp 1.400.000', kat: 'Birokrasi & Dinas' },
  ];
  const columns = [
    { key: 'kota', header: 'Asal Tamu / Segmen', width: 140, render: (r: any) => <strong>{r.kota}</strong> },
    { key: 'los', header: 'Lama Menginap (LoS)', align: 'center' as const },
    { key: 'adr', header: 'Tarif / Malam (ADR)', align: 'right' as const },
    { key: 'total', header: 'Total Pengeluaran Kamar', align: 'right' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.total}</span> },
    { key: 'kat', header: 'Kategori Belanja Tamu' },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Rata-rata Sampel Tamu: Lama Menginap 4.5 Malam | Tarif Rata-rata Rp 228.000/Malam | Pengeluaran Rata-rata Rp 1.050.000"
    />
  );
}

function renderTopAccountsTable() {
  const columns = [
    { key: 'account', header: 'Nama Mitra / Akun', render: (r: any) => <strong>{r.account}</strong> },
    { key: 'segment', header: 'Segmen', align: 'center' as const },
    { key: 'room_nights', header: 'Room Nights', align: 'center' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.room_nights} RN</span> },
    { key: 'revenue', header: 'Revenue (MTD)', align: 'right' as const, render: (r: any) => <strong>{r.revenue}</strong> },
    { key: 'share', header: 'Pangsa (%)', align: 'center' as const },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={TOP_ACCOUNTS}
      footer="Total 8 Akun Mitra Utama: 188 Room Nights | Rp 37.375.000 (Kontribusi: 76.5% dari seluruh pemesanan terikat)"
    />
  );
}

const KPI_TAMU = [
  { label: 'Total Tamu (MTD)', value: '318 Pax', sub: '+22 pax dibanding Oktober', trend: 'up' as const },
  { label: 'Avg. Length of Stay (ALOS)', value: '2.4 Malam', sub: 'Meningkat dari 1.8 malam', trend: 'up' as const },
  { label: 'Repeat Guest Ratio', value: '34.6%', sub: '110 dari 318 tamu kembali menginap', trend: 'up' as const },
  { label: 'Segmen Dominan', value: 'Corporate', sub: '41% kontribusi room nights', trend: 'neutral' as const },
];

export default function GuestMarketingAnalyticsPage() {
  const { hasPermission, loading: permLoading, isAdmin } = usePermission();
  const canRead = isAdmin || hasPermission('/dashboard/guest-marketing-analytics', 'read');

  const [filter, setFilter] = useState<FilterState>({
    period: 'mtd',
    startDate: '2026-11-01',
    endDate: '2026-11-23',
  });

  const kpis = React.useMemo(() => {
    if (filter.period === 'today') {
      return [
        { label: 'Total Tamu (Hari Ini)', value: '18 Pax', sub: 'Kedatangan hari ini', trend: 'up' as const },
        { label: 'Avg. Length of Stay (ALOS)', value: '2.1 Malam', sub: 'Rata-rata menginap tamu tiba', trend: 'up' as const },
        { label: 'Repeat Guest Ratio', value: '38.9%', sub: '7 dari 18 tamu loyal / returning', trend: 'up' as const },
        { label: 'Segmen Dominan', value: 'Corporate', sub: '50% tamu hari ini', trend: 'neutral' as const },
      ];
    }
    if (filter.period === '7d') {
      return [
        { label: 'Total Tamu (7 Hari)', value: '94 Pax', sub: '+14 pax dibanding pekan lalu', trend: 'up' as const },
        { label: 'Avg. Length of Stay (ALOS)', value: '2.3 Malam', sub: 'Stabil di atas 2 malam', trend: 'up' as const },
        { label: 'Repeat Guest Ratio', value: '36.2%', sub: '34 dari 94 tamu adalah returning', trend: 'up' as const },
        { label: 'Segmen Dominan', value: 'Corporate & OTA', sub: 'Total 78% kontribusi', trend: 'up' as const },
      ];
    }
    if (filter.period === 'custom') {
      const start = filter.startDate || '2026-11-01';
      const end = filter.endDate || '2026-11-23';
      const days = Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 3600 * 24)) + 1);
      const estPax = Math.round(days * 13.8);
      return [
        { label: `Total Tamu (${days} Hari)`, value: `${estPax} Pax`, sub: `Rentang: ${start} s/d ${end}`, trend: 'up' as const },
        { label: 'Avg. Length of Stay (ALOS)', value: '2.4 Malam', sub: 'Estimasi rata-rata periode', trend: 'up' as const },
        { label: 'Repeat Guest Ratio', value: '35.0%', sub: 'Konsistensi loyalitas tamu', trend: 'up' as const },
        { label: 'Segmen Dominan', value: 'Corporate', sub: 'Dominasi reservasi korporasi', trend: 'neutral' as const },
      ];
    }
    return KPI_TAMU;
  }, [filter]);

  const segmentColors: Record<string, { bg: string; color: string }> = {
    Corporate: { bg: '#dbeafe', color: '#1d4ed8' },
    OTA: { bg: '#e0f2fe', color: '#0369a1' },
    Government: { bg: '#fef9c3', color: '#a16207' },
    Direct: { bg: '#dcfce7', color: '#15803d' },
  };

  if (permLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
        <div style={{ color: 'var(--text-muted, #64748b)', fontSize: 14 }}>Memeriksa hak akses...</div>
      </div>
    );
  }

  if (!canRead) {
    return <AnalyticsAccessDenied pageTitle="Analisa Tamu & Sumber Bisnis" />;
  }

  return (
    <div className="erp-page">
      <div className="erp-scroll" style={{ padding: '20px 24px 48px' }}>
        <AnalyticsPageHeader
          title="Analisa Tamu & Sumber Bisnis"
          subtitle="Profil Tamu, Segmen & Kinerja Pemasaran"
          icon="👥"
          filter={filter}
          onFilterChange={(f) => setFilter((prev) => ({ ...prev, ...f }))}
          kpis={kpis}
        />

        <DraggableGrid storageKey="anvieo_layout_guest">

        {/* Treemap Segmentasi */}
        <AnalyticsWidgetCard
          widgetId="widget-treemap-segment"
          title="Treemap: Distribusi Sumber Bisnis & Sub-Segmen Pasar (Klik untuk Drill-Down)"
          colSpan={6}
          chartId="treemapSegment"
          reportLink="/hotel/reports?category=05_Marketing_and_Analysis"
          expandedTable={renderTreemapTable()}
        >
          <EChartWrapper option={getTreemapOption()} chartId="treemapSegment" style={{ height: 320 }} />
        </AnalyticsWidgetCard>

        {/* Chord Diagram */}
        <AnalyticsWidgetCard
          widgetId="widget-chord-flow"
          title="Relasi Asal Kota Tamu → Preferensi Tipe Kamar (Chord Graph)"
          colSpan={6}
          chartId="chordFlow"
          reportLink="/hotel/reports?category=03_Front_Office"
          expandedTable={renderChordTable()}
        >
          <EChartWrapper option={getChordOption()} chartId="chordFlow" style={{ height: 320 }} />
        </AnalyticsWidgetCard>

        {/* Scatter / Bubble Chart */}
        <AnalyticsWidgetCard
          widgetId="widget-scatter-los"
          title="Scatter Bubble: Korelasi Lama Menginap vs Tarif Kamar (ADR) vs Total Pengeluaran Tamu"
          colSpan={8}
          chartId="scatterLoS"
          reportLink="/hotel/reports?category=05_Marketing_and_Analysis"
          expandedTable={renderScatterTable()}
        >
          <EChartWrapper option={getScatterOption()} chartId="scatterLoS" style={{ height: 300 }} />
        </AnalyticsWidgetCard>

        {/* Top Accounts Table */}
        <AnalyticsWidgetCard
          widgetId="widget-top-accounts"
          title="Top 8 Akun Mitra & Agen — Peringkat Kontribusi Room Nights"
          colSpan={4}
          reportLink="/hotel/reports?category=06_Direct_Billing_and_Company"
          expandedTable={renderTopAccountsTable()}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
              <thead>
                <tr>
                  {['Akun / Mitra', 'Segmen', 'Nights', 'Revenue', '%'].map((h) => (
                    <th key={h} style={{ padding: '7px 8px', textAlign: 'left', color: '#64748b', fontWeight: 700, fontSize: '0.68rem', textTransform: 'uppercase', borderBottom: '1px solid var(--border,#e2e8f0)', background: 'var(--bg-hover,#f8fafc)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TOP_ACCOUNTS.map((r, i) => {
                  const sc = segmentColors[r.segment] ?? { bg: '#f1f5f9', color: '#475569' };
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle,#f1f5f9)' }}>
                      <td style={{ padding: '7px 8px', fontWeight: 600, color: 'var(--text-dark,#0f172a)', fontSize: '0.75rem' }}>{r.account}</td>
                      <td style={{ padding: '7px 8px' }}>
                        <span style={{ padding: '2px 6px', borderRadius: 4, fontSize: '0.67rem', fontWeight: 700, background: sc.bg, color: sc.color }}>{r.segment}</span>
                      </td>
                      <td style={{ padding: '7px 8px', textAlign: 'center', color: 'var(--text-muted,#475569)', fontWeight: 600 }}>{r.room_nights}</td>
                      <td style={{ padding: '7px 8px', color: '#1d4ed8', fontWeight: 700 }}>{r.revenue}</td>
                      <td style={{ padding: '7px 8px', color: '#475569' }}>{r.share}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </AnalyticsWidgetCard>

      </DraggableGrid>
      </div>
    </div>
  );
}

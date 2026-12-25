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

function getSankeyOption() {
  return {
    tooltip: { trigger: 'item', triggerOn: 'mousemove' },
    series: [{
      type: 'sankey',
      layout: 'none',
      emphasis: { focus: 'adjacency' },
      nodeAlign: 'justify',
      nodeWidth: 16,
      nodeGap: 10,
      data: [
        { name: 'Direct Walk-In', itemStyle: { color: '#3b82f6' } },
        { name: 'Traveloka / Agoda', itemStyle: { color: '#06b6d4' } },
        { name: 'Tiket.com', itemStyle: { color: '#8b5cf6' } },
        { name: 'Corporate Contract', itemStyle: { color: '#2563eb' } },
        { name: 'Government / BUMN', itemStyle: { color: '#f59e0b' } },
        { name: 'Pendapatan Kamar', itemStyle: { color: '#1d4ed8' } },
        { name: 'F&B & Resto', itemStyle: { color: '#16a34a' } },
        { name: 'Laundry & Minibar', itemStyle: { color: '#d97706' } },
        { name: 'Kas Tunai Front Desk', itemStyle: { color: '#059669' } },
        { name: 'Transfer Bank / QRIS', itemStyle: { color: '#2563eb' } },
        { name: 'City Ledger (Piutang)', itemStyle: { color: '#dc2626' } },
      ],
      links: [
        { source: 'Direct Walk-In', target: 'Pendapatan Kamar', value: 22 },
        { source: 'Direct Walk-In', target: 'F&B & Resto', value: 8 },
        { source: 'Traveloka / Agoda', target: 'Pendapatan Kamar', value: 35 },
        { source: 'Tiket.com', target: 'Pendapatan Kamar', value: 18 },
        { source: 'Corporate Contract', target: 'Pendapatan Kamar', value: 42 },
        { source: 'Corporate Contract', target: 'F&B & Resto', value: 12 },
        { source: 'Corporate Contract', target: 'Laundry & Minibar', value: 8 },
        { source: 'Government / BUMN', target: 'Pendapatan Kamar', value: 15 },
        { source: 'Pendapatan Kamar', target: 'Kas Tunai Front Desk', value: 28 },
        { source: 'Pendapatan Kamar', target: 'Transfer Bank / QRIS', value: 70 },
        { source: 'Pendapatan Kamar', target: 'City Ledger (Piutang)', value: 34 },
        { source: 'F&B & Resto', target: 'Kas Tunai Front Desk', value: 12 },
        { source: 'F&B & Resto', target: 'Transfer Bank / QRIS', value: 8 },
        { source: 'Laundry & Minibar', target: 'Transfer Bank / QRIS', value: 8 },
      ],
      lineStyle: { color: 'gradient', curveness: 0.5, opacity: 0.4 },
      label: { color: '#1e293b', fontSize: 11, fontWeight: 600 },
    }],
  };
}

function getSunburstOption() {
  return {
    tooltip: { trigger: 'item', formatter: (p: any) => `<b>${p.name}</b><br/>Nilai: Rp ${(p.value * 1_200_000).toLocaleString('id-ID')}` },
    series: [{
      type: 'sunburst',
      radius: ['18%', '92%'],
      sort: undefined,
      emphasis: { focus: 'ancestor' },
      label: { rotate: 'radial', fontSize: 10, fontWeight: 600, color: '#fff', minAngle: 10 },
      data: [{
        name: 'Total Revenue',
        itemStyle: { color: '#1d4ed8' },
        children: [
          {
            name: 'Kamar (76%)',
            itemStyle: { color: '#3b82f6' },
            children: [
              { name: 'Suite Family', value: 28, itemStyle: { color: '#93c5fd' } },
              { name: 'Superior AC', value: 32, itemStyle: { color: '#60a5fa' } },
              { name: 'Deluxe AC', value: 42, itemStyle: { color: '#3b82f6' } },
              { name: 'Standard Fan', value: 20, itemStyle: { color: '#2563eb' } },
            ],
          },
          {
            name: 'F&B (14%)',
            itemStyle: { color: '#16a34a' },
            children: [
              { name: 'Resto / Breakfast', value: 15, itemStyle: { color: '#4ade80' } },
              { name: 'Banquet Hall', value: 20, itemStyle: { color: '#16a34a' } },
            ],
          },
          {
            name: 'Extra (10%)',
            itemStyle: { color: '#d97706' },
            children: [
              { name: 'Laundry', value: 8, itemStyle: { color: '#fbbf24' } },
              { name: 'Minibar', value: 6, itemStyle: { color: '#d97706' } },
              { name: 'Lain-lain', value: 4, itemStyle: { color: '#92400e' } },
            ],
          },
        ],
      }],
    }],
  };
}

function getComboOption() {
  const labels = ['Sen 17', 'Sel 18', 'Rab 19', 'Kam 20', 'Jum 21', 'Sab 22', 'Min 23'];
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    legend: {
      data: ['Total Revenue (Juta Rp)', 'ADR (Ribu Rp)', 'Okupansi %'],
      bottom: 0, textStyle: { color: '#64748b', fontSize: 11 },
    },
    grid: { left: 56, right: 56, top: 24, bottom: 44 },
    xAxis: { type: 'category', data: labels, axisLabel: { color: '#64748b' } },
    yAxis: [
      { type: 'value', name: 'Juta Rp', nameTextStyle: { color: '#64748b', fontSize: 10 }, axisLabel: { color: '#64748b', formatter: (v: number) => `${v}` }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
      { type: 'value', name: '%', min: 0, max: 100, nameTextStyle: { color: '#64748b', fontSize: 10 }, axisLabel: { color: '#64748b', formatter: (v: number) => `${v}%` }, splitLine: { show: false } },
    ],
    series: [
      {
        name: 'Total Revenue (Juta Rp)', type: 'bar', data: [14.2, 16.8, 15.5, 18.4, 24.8, 28.2, 20.1],
        itemStyle: { color: '#3b82f6', borderRadius: [4, 4, 0, 0] },
      },
      {
        name: 'ADR (Ribu Rp)', type: 'line', yAxisIndex: 0,
        data: [182, 192, 188, 215, 248, 262, 225],
        lineStyle: { color: '#f59e0b', width: 2 }, symbol: 'circle', symbolSize: 6,
        itemStyle: { color: '#f59e0b' },
      },
      {
        name: 'Okupansi %', type: 'line', yAxisIndex: 1,
        data: [65, 73, 71, 81, 96, 100, 84],
        lineStyle: { color: '#22c55e', width: 2 }, symbol: 'diamond', symbolSize: 6,
        itemStyle: { color: '#22c55e' },
      },
    ],
  };
}

// City Ledger Table
const CITY_LEDGER = [
  { perusahaan: 'PT Pertamina EP', jumlah: 'Rp 4.200.000', jatuh_tempo: '2026-11-30', status: 'Belum Lunas', aging: '8 hari' },
  { perusahaan: 'PT Kaltim Prima Coal', jumlah: 'Rp 3.750.000', jatuh_tempo: '2026-12-05', status: 'Belum Lunas', aging: '13 hari' },
  { perusahaan: 'Dinas Pemprov Kaltim', jumlah: 'Rp 2.850.000', jatuh_tempo: '2026-11-25', status: 'Jatuh Tempo', aging: '2 hari' },
  { perusahaan: 'CV Borneo Mandiri', jumlah: 'Rp 1.500.000', jatuh_tempo: '2026-12-10', status: 'Belum Lunas', aging: '18 hari' },
  { perusahaan: 'Kementerian ESDM', jumlah: 'Rp 2.500.000', jatuh_tempo: '2026-11-28', status: 'Belum Lunas', aging: '5 hari' },
];

// Table Renderers for Enlarged Modal View
function renderSankeyTable() {
  const data = [
    { id: 1, source: 'Corporate Contract', target: 'Pendapatan Kamar', pay: 'Transfer Bank / QRIS', val: 'Rp 42.000.000', share: '32.7%' },
    { id: 2, source: 'Traveloka / Agoda', target: 'Pendapatan Kamar', pay: 'Transfer Bank / QRIS', val: 'Rp 35.000.000', share: '27.2%' },
    { id: 3, source: 'Direct Walk-In', target: 'Pendapatan Kamar', pay: 'Kas Tunai Front Desk', val: 'Rp 22.000.000', share: '17.1%' },
    { id: 4, source: 'Tiket.com', target: 'Pendapatan Kamar', pay: 'Transfer Bank / QRIS', val: 'Rp 18.000.000', share: '14.0%' },
    { id: 5, source: 'Government / BUMN', target: 'Pendapatan Kamar', pay: 'City Ledger (Piutang)', val: 'Rp 15.000.000', share: '11.7%' },
    { id: 6, source: 'Corporate Contract', target: 'F&B & Resto', pay: 'Transfer Bank / QRIS', val: 'Rp 12.000.000', share: '9.3%' },
    { id: 7, source: 'Corporate Contract', target: 'Laundry & Minibar', pay: 'Transfer Bank / QRIS', val: 'Rp 8.000.000', share: '6.2%' },
    { id: 8, source: 'Direct Walk-In', target: 'F&B & Resto', pay: 'Kas Tunai Front Desk', val: 'Rp 8.000.000', share: '6.2%' },
  ];
  const columns = [
    { key: 'source', header: 'Sumber Bisnis (Source)', width: 170, render: (r: any) => <strong>{r.source}</strong> },
    { key: 'target', header: 'Kategori Layanan', width: 160 },
    { key: 'pay', header: 'Arus Kas / Metode Bayar', width: 170 },
    { key: 'val', header: 'Nilai Transaksi (Rp)', align: 'right' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.val}</span> },
    { key: 'share', header: 'Kontribusi (%)', align: 'center' as const },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Total Aliran Pendapatan Terkonsolidasi: Rp 128.450.000 (100% Tercatat di PMS & Akuntansi)"
    />
  );
}

function renderSunburstTable() {
  const data = [
    { id: 1, cat: 'Pendapatan Kamar', sub: 'Deluxe AC', val: 'Rp 50.400.000', share: '39.2%', ach: '105%' },
    { id: 2, cat: 'Pendapatan Kamar', sub: 'Superior AC', val: 'Rp 38.400.000', share: '29.9%', ach: '98%' },
    { id: 3, cat: 'Pendapatan Kamar', sub: 'Suite Family', val: 'Rp 33.600.000', share: '26.2%', ach: '112%' },
    { id: 4, cat: 'Pendapatan Kamar', sub: 'Standard Fan', val: 'Rp 24.000.000', share: '18.7%', ach: '92%' },
    { id: 5, cat: 'F&B & Restoran', sub: 'Banquet & Meeting Hall', val: 'Rp 24.000.000', share: '18.7%', ach: '108%' },
    { id: 6, cat: 'F&B & Restoran', sub: 'Resto & Breakfast', val: 'Rp 18.000.000', share: '14.0%', ach: '96%' },
    { id: 7, cat: 'Layanan Tambahan', sub: 'Laundry & Linen', val: 'Rp 9.600.000', share: '7.5%', ach: '104%' },
    { id: 8, cat: 'Layanan Tambahan', sub: 'Minibar Kamar', val: 'Rp 7.200.000', share: '5.6%', ach: '88%' },
    { id: 9, cat: 'Layanan Tambahan', sub: 'Lain-lain & Late Check-out', val: 'Rp 4.800.000', share: '3.7%', ach: '100%' },
  ];
  const columns = [
    { key: 'cat', header: 'Departemen / Kategori', width: 170, render: (r: any) => <strong>{r.cat}</strong> },
    { key: 'sub', header: 'Sub-Layanan / Tipe Kamar', width: 180 },
    { key: 'val', header: 'Nilai Pendapatan', align: 'right' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.val}</span> },
    { key: 'share', header: 'Porsi Kategori', align: 'center' as const },
    {
      key: 'ach', header: 'Capaian Target', align: 'center' as const,
      render: (r: any) => (
        <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: parseInt(r.ach) >= 100 ? '#dcfce7' : '#fef9c3', color: parseInt(r.ach) >= 100 ? '#16a34a' : '#a16207' }}>
          {r.ach}
        </span>
      ),
    },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Total Pendapatan Terkonsolidasi: Rp 128.450.000 (Kamar: 76% | F&B: 14% | Ekstra: 10%)"
    />
  );
}

function renderComboTable() {
  const data = [
    { id: 1, hari: 'Senin, 17 Nov', rev: 'Rp 14.200.000', adr: 'Rp 182.000', occ: '65%', revpar: 'Rp 118.300', status: 'Reguler' },
    { id: 2, hari: 'Selasa, 18 Nov', rev: 'Rp 16.800.000', adr: 'Rp 192.000', occ: '73%', revpar: 'Rp 140.160', status: 'Optimal' },
    { id: 3, hari: 'Rabu, 19 Nov', rev: 'Rp 15.500.000', adr: 'Rp 188.000', occ: '71%', revpar: 'Rp 133.480', status: 'Optimal' },
    { id: 4, hari: 'Kamis, 20 Nov', rev: 'Rp 18.400.000', adr: 'Rp 215.000', occ: '81%', revpar: 'Rp 174.150', status: 'Tinggi' },
    { id: 5, hari: 'Jumat, 21 Nov', rev: 'Rp 24.800.000', adr: 'Rp 248.000', occ: '96%', revpar: 'Rp 238.080', status: 'Peak Weekend' },
    { id: 6, hari: 'Sabtu, 22 Nov', rev: 'Rp 28.200.000', adr: 'Rp 262.000', occ: '100%', revpar: 'Rp 262.000', status: 'Sold Out' },
    { id: 7, hari: 'Minggu, 23 Nov', rev: 'Rp 20.100.000', adr: 'Rp 225.000', occ: '84%', revpar: 'Rp 189.000', status: 'Tinggi' },
  ];
  const columns = [
    { key: 'hari', header: 'Hari / Tanggal', width: 140, render: (r: any) => <strong>{r.hari}</strong> },
    { key: 'rev', header: 'Total Revenue', align: 'right' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.rev}</span> },
    { key: 'adr', header: 'Average Daily Rate (ADR)', align: 'right' as const, render: (r: any) => <span style={{ color: '#d97706', fontWeight: 600 }}>{r.adr}</span> },
    { key: 'occ', header: 'Okupansi (%)', align: 'center' as const, render: (r: any) => <span style={{ color: '#16a34a', fontWeight: 700 }}>{r.occ}</span> },
    { key: 'revpar', header: 'RevPAR', align: 'right' as const },
    {
      key: 'status', header: 'Status Kinerja', align: 'center' as const,
      render: (r: any) => (
        <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: r.status === 'Sold Out' || r.status === 'Peak Weekend' ? '#dcfce7' : '#eff6ff', color: r.status === 'Sold Out' || r.status === 'Peak Weekend' ? '#16a34a' : '#2563eb' }}>
          {r.status}
        </span>
      ),
    },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Total Akumulasi 7 Hari: Rp 138.000.000 | Rata-rata ADR: Rp 216.000 | Rata-rata Okupansi: 81.4% (RevPAR: Rp 175.800)"
    />
  );
}

function renderCityLedgerTable() {
  const columns = [
    { key: 'perusahaan', header: 'Perusahaan / Instansi', render: (r: any) => <strong>{r.perusahaan}</strong> },
    { key: 'jumlah', header: 'Jumlah Tagihan', align: 'right' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.jumlah}</span> },
    { key: 'jatuh_tempo', header: 'Tanggal Jatuh Tempo', align: 'center' as const },
    { key: 'aging', header: 'Usia Piutang (Aging)', align: 'center' as const },
    {
      key: 'status', header: 'Status Piutang', align: 'center' as const,
      render: (r: any) => (
        <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: r.status === 'Jatuh Tempo' ? '#fef2f2' : '#fef9c3', color: r.status === 'Jatuh Tempo' ? '#dc2626' : '#a16207' }}>
          {r.status}
        </span>
      ),
    },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={CITY_LEDGER}
      footer="Total Piutang Beredar: Rp 14.800.000 (5 Akun Mitra Korporat, 1 Tagihan Telah Jatuh Tempo)"
    />
  );
}

const KPI_REVENUE = [
  { label: 'Total Revenue (MTD)', value: 'Rp 128,45 Jt', sub: '+12.8% dibanding Nov tahun lalu', trend: 'up' as const },
  { label: 'Average Daily Rate (ADR)', value: 'Rp 235.000', sub: 'Target: Rp 220.000 ✓', trend: 'up' as const },
  { label: 'RevPAR (Rev per Avail. Room)', value: 'Rp 184.240', sub: 'Meningkat dari Rp 162.000 bulan lalu', trend: 'up' as const },
  { label: 'City Ledger Outstanding', value: 'Rp 14,80 Jt', sub: '7 Akun korporat belum lunas', trend: 'down' as const },
];

export default function RevenueAnalyticsPage() {
  const { hasPermission, loading: permLoading, isAdmin } = usePermission();
  const canRead = isAdmin || hasPermission('/dashboard/revenue-analytics', 'read');

  const [filter, setFilter] = useState<FilterState>({
    period: 'mtd',
    startDate: '2026-11-01',
    endDate: '2026-11-23',
  });

  const kpis = React.useMemo(() => {
    if (filter.period === 'today') {
      return [
        { label: 'Total Revenue (Hari Ini)', value: 'Rp 4,85 Jt', sub: '+8.2% vs kemarin', trend: 'up' as const },
        { label: 'Average Daily Rate (ADR)', value: 'Rp 245.000', sub: 'Target: Rp 220.000 ✓', trend: 'up' as const },
        { label: 'RevPAR (Hari Ini)', value: 'Rp 195.400', sub: 'Okupansi hari ini 79.8%', trend: 'up' as const },
        { label: 'City Ledger Hari Ini', value: 'Rp 1,20 Jt', sub: '1 Transaksi invoice korporat', trend: 'neutral' as const },
      ];
    }
    if (filter.period === '7d') {
      return [
        { label: 'Total Revenue (7 Hari)', value: 'Rp 34,20 Jt', sub: '+11.5% vs 7 hari sebelumnya', trend: 'up' as const },
        { label: 'Average Daily Rate (ADR)', value: 'Rp 238.500', sub: 'Target: Rp 220.000 ✓', trend: 'up' as const },
        { label: 'RevPAR (7 Hari)', value: 'Rp 188.100', sub: 'Tren okupansi meningkat', trend: 'up' as const },
        { label: 'City Ledger Outstanding', value: 'Rp 5,40 Jt', sub: '3 Akun korporat aktif', trend: 'down' as const },
      ];
    }
    if (filter.period === 'custom') {
      const start = filter.startDate || '2026-11-01';
      const end = filter.endDate || '2026-11-23';
      const days = Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 3600 * 24)) + 1);
      const estRev = (days * 4.3).toFixed(2).replace('.', ',');
      return [
        { label: `Total Revenue (${days} Hari)`, value: `Rp ${estRev} Jt`, sub: `Rentang ${start} s/d ${end}`, trend: 'up' as const },
        { label: 'Average Daily Rate (ADR)', value: 'Rp 236.000', sub: 'Rata-rata periode kustom', trend: 'up' as const },
        { label: 'RevPAR (Periode Kustom)', value: 'Rp 185.300', sub: 'Estimasi periode terpilih', trend: 'up' as const },
        { label: 'City Ledger Periode', value: `Rp ${(days * 0.52).toFixed(2).replace('.', ',')} Jt`, sub: 'Outstanding rentang kustom', trend: 'neutral' as const },
      ];
    }
    return KPI_REVENUE;
  }, [filter]);

  if (permLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
        <div style={{ color: 'var(--text-muted, #64748b)', fontSize: 14 }}>Memeriksa hak akses...</div>
      </div>
    );
  }

  if (!canRead) {
    return <AnalyticsAccessDenied pageTitle="Analisa Finansial & Revenue" />;
  }

  return (
    <div className="erp-page">
      <div className="erp-scroll" style={{ padding: '20px 24px 48px' }}>
        <AnalyticsPageHeader
          title="Analisa Finansial & Revenue"
          subtitle="Ringkasan Finansial, Revenue & Ledger"
          icon="💰"
          filter={filter}
          onFilterChange={(f) => setFilter((prev) => ({ ...prev, ...f }))}
          kpis={kpis}
        />

        <DraggableGrid storageKey="anvieo_layout_revenue">

        {/* Sankey Chart */}
        <AnalyticsWidgetCard
          widgetId="widget-rev-sankey"
          title="Aliran Revenue: Sumber Bisnis → Kategori Layanan → Metode Pembayaran (Sankey)"
          colSpan={8}
          chartId="revSankey"
          reportLink="/hotel/reports?category=07_Night_Audit"
          expandedTable={renderSankeyTable()}
        >
          <EChartWrapper option={getSankeyOption()} chartId="revSankey" style={{ height: 340 }} />
        </AnalyticsWidgetCard>

        {/* Sunburst Chart */}
        <AnalyticsWidgetCard
          widgetId="widget-rev-sunburst"
          title="Hirarki & Komposisi Pendapatan (Sunburst Drill-Down)"
          colSpan={4}
          chartId="revSunburst"
          reportLink="/hotel/reports?category=08_Back_Office"
          expandedTable={renderSunburstTable()}
        >
          <EChartWrapper option={getSunburstOption()} chartId="revSunburst" style={{ height: 340 }} />
        </AnalyticsWidgetCard>

        {/* Dual Axis Combination Chart */}
        <AnalyticsWidgetCard
          widgetId="widget-rev-combo"
          title="Analisa Kombinasi Finansial: Revenue (Bar) vs ADR & Okupansi (Line) — Dual Axis"
          colSpan={12}
          chartId="revCombo"
          reportLink="/hotel/reports?category=07_Night_Audit"
          expandedTable={renderComboTable()}
        >
          <EChartWrapper option={getComboOption()} chartId="revCombo" style={{ height: 300 }} />
        </AnalyticsWidgetCard>

        {/* City Ledger Table */}
        <AnalyticsWidgetCard
          widgetId="widget-city-ledger"
          title="Aging Piutang City Ledger — Tagihan Korporat Belum Lunas"
          colSpan={12}
          reportLink="/hotel/reports?category=06_Direct_Billing_and_Company"
          expandedTable={renderCityLedgerTable()}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  {['Perusahaan / Mitra', 'Jumlah Tagihan', 'Jatuh Tempo', 'Aging', 'Status'].map((h) => (
                    <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: '#64748b', fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', borderBottom: '1px solid var(--border,#e2e8f0)', background: 'var(--bg-hover,#f8fafc)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CITY_LEDGER.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle,#f1f5f9)' }}>
                    <td style={{ padding: '9px 10px', fontWeight: 600, color: 'var(--text-dark,#0f172a)' }}>{r.perusahaan}</td>
                    <td style={{ padding: '9px 10px', fontWeight: 700, color: '#dc2626' }}>{r.jumlah}</td>
                    <td style={{ padding: '9px 10px', color: 'var(--text-muted,#475569)' }}>{r.jatuh_tempo}</td>
                    <td style={{ padding: '9px 10px', color: '#d97706', fontWeight: 600 }}>{r.aging}</td>
                    <td style={{ padding: '9px 10px' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: r.status === 'Jatuh Tempo' ? '#fef2f2' : '#fef9c3', color: r.status === 'Jatuh Tempo' ? '#dc2626' : '#a16207' }}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AnalyticsWidgetCard>

      </DraggableGrid>
      </div>
    </div>
  );
}

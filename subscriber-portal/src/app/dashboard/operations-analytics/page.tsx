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

function getRadarOption() {
  return {
    tooltip: {},
    legend: {
      data: ['Realisasi Aktual', 'Standar SOP Minimum'],
      bottom: 0,
      textStyle: { color: '#64748b', fontSize: 11 },
    },
    radar: {
      indicator: [
        { name: 'Kec. Check-In (mnt)', max: 100 },
        { name: 'Kerapihan HK', max: 100 },
        { name: 'SLA Resolusi Insiden', max: 100 },
        { name: 'Linen Turnaround', max: 100 },
        { name: 'Ketertiban Kas', max: 100 },
        { name: 'Kepuasan Tamu (CSAT)', max: 100 },
      ],
      axisName: { color: '#64748b', fontSize: 11 },
      splitLine: { lineStyle: { color: '#e2e8f0' } },
      splitArea: { areaStyle: { color: ['rgba(37,99,235,0.02)', 'rgba(37,99,235,0.05)'] } },
    },
    series: [{
      name: 'Kinerja vs Target',
      type: 'radar',
      data: [
        {
          value: [92, 95, 90, 88, 96, 97],
          name: 'Realisasi Aktual',
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { color: '#2563eb', width: 2 },
          areaStyle: { color: 'rgba(37,99,235,0.15)' },
          itemStyle: { color: '#2563eb' },
        },
        {
          value: [80, 85, 80, 80, 90, 80],
          name: 'Standar SOP Minimum',
          symbol: 'diamond',
          symbolSize: 5,
          lineStyle: { color: '#f59e0b', type: 'dashed', width: 1.5 },
          areaStyle: { color: 'rgba(245,158,11,0.08)' },
          itemStyle: { color: '#f59e0b' },
        },
      ],
    }],
  };
}

function getGanttOption() {
  const categories = [
    'Maid A — Lantai 1',
    'Maid B — Lantai 1',
    'Maid C — Lantai 2',
    'Teknisi — Engineering',
    'Supervisor — Inspeksi',
  ];
  const baseDate = '2026-11-23T';
  type GanttItem = { name: string; value: [number, number, number]; itemStyle?: { color: string } };
  const data: GanttItem[] = [
    { name: 'Bersih Kamar 101', value: [0, +new Date(`${baseDate}08:00`), +new Date(`${baseDate}08:28`)], itemStyle: { color: '#3b82f6' } },
    { name: 'Bersih Kamar 102', value: [0, +new Date(`${baseDate}08:35`), +new Date(`${baseDate}09:00`)], itemStyle: { color: '#3b82f6' } },
    { name: 'Bersih Kamar 104', value: [0, +new Date(`${baseDate}09:10`), +new Date(`${baseDate}09:38`)], itemStyle: { color: '#3b82f6' } },
    { name: 'Bersih Kamar 201', value: [1, +new Date(`${baseDate}08:00`), +new Date(`${baseDate}08:35`)], itemStyle: { color: '#3b82f6' } },
    { name: 'Bersih Kamar 203', value: [1, +new Date(`${baseDate}08:45`), +new Date(`${baseDate}09:20`)], itemStyle: { color: '#3b82f6' } },
    { name: 'Bersih Kamar 301', value: [2, +new Date(`${baseDate}08:00`), +new Date(`${baseDate}08:30`)], itemStyle: { color: '#3b82f6' } },
    { name: 'Bersih Kamar 302', value: [2, +new Date(`${baseDate}09:00`), +new Date(`${baseDate}09:28`)], itemStyle: { color: '#3b82f6' } },
    { name: 'Perbaikan AC R201', value: [3, +new Date(`${baseDate}09:00`), +new Date(`${baseDate}10:30`)], itemStyle: { color: '#f59e0b' } },
    { name: 'Perbaikan Kunci R104', value: [3, +new Date(`${baseDate}11:00`), +new Date(`${baseDate}11:30`)], itemStyle: { color: '#f59e0b' } },
    { name: 'Inspeksi Lantai 1', value: [4, +new Date(`${baseDate}09:30`), +new Date(`${baseDate}09:50`)], itemStyle: { color: '#16a34a' } },
    { name: 'Inspeksi Lantai 2', value: [4, +new Date(`${baseDate}10:00`), +new Date(`${baseDate}10:20`)], itemStyle: { color: '#16a34a' } },
  ];
  return {
    tooltip: {
      formatter: (p: any) => {
        if (p.componentType !== 'series') return '';
        const start = new Date(p.data.value[1]).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        const end = new Date(p.data.value[2]).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        return `<b>${p.data.name}</b><br/>${start} – ${end}`;
      },
    },
    grid: { left: 155, right: 24, top: 24, bottom: 24 },
    xAxis: { type: 'time', axisLabel: { color: '#64748b', fontSize: 10 }, splitLine: { lineStyle: { color: '#f1f5f9' } } },
    yAxis: { type: 'category', data: categories, axisLabel: { color: '#64748b', fontSize: 11 } },
    series: [{
      type: 'custom',
      renderItem: (_: unknown, api: any) => {
        const categoryIndex = api.value(0);
        const start = api.coord([api.value(1), categoryIndex]);
        const end = api.coord([api.value(2), categoryIndex]);
        const height = api.size([0, 1])[1] * 0.55;
        return {
          type: 'rect',
          shape: { x: start[0], y: start[1] - height / 2, width: Math.max(4, end[0] - start[0]), height, r: 4 },
          style: api.style(),
        };
      },
      encode: { x: [1, 2], y: 0 },
      data,
    }],
  };
}

function getStackedBarOption() {
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: {
      data: ['Kamar Dibersihkan', 'Linen Diganti', 'Tiket Maintenance'],
      bottom: 0,
      textStyle: { color: '#64748b', fontSize: 11 },
    },
    grid: { left: 46, right: 24, top: 24, bottom: 44 },
    xAxis: {
      type: 'category',
      data: ['Lantai 1 (8 Kamar)', 'Lantai 2 (8 Kamar)', 'Lantai 3 (6 Kamar)', 'Area Publik & Lobby'],
      axisLabel: { color: '#64748b', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: '#64748b' },
      splitLine: { lineStyle: { color: '#f1f5f9' } },
    },
    series: [
      {
        name: 'Kamar Dibersihkan', type: 'bar', stack: 'total',
        data: [8, 8, 6, 0],
        itemStyle: { color: '#3b82f6', borderRadius: [0, 0, 0, 0] },
        label: { show: true, position: 'inside', fontSize: 11, color: '#fff', fontWeight: 700 },
      },
      {
        name: 'Linen Diganti', type: 'bar', stack: 'total',
        data: [6, 7, 5, 2],
        itemStyle: { color: '#06b6d4' },
        label: { show: true, position: 'inside', fontSize: 11, color: '#fff', fontWeight: 700 },
      },
      {
        name: 'Tiket Maintenance', type: 'bar', stack: 'total',
        data: [3, 2, 4, 1],
        itemStyle: { color: '#f59e0b', borderRadius: [4, 4, 0, 0] },
        label: { show: true, position: 'inside', fontSize: 11, color: '#fff', fontWeight: 700 },
      },
    ],
  };
}

// Incident Table
const INCIDENTS = [
  { tiket: 'INC-2026-0421', kamar: '201', kategori: 'AC / Pendingin Udara', prioritas: 'Tinggi', dept: 'Engineering', waktu: '09:12', status: 'Proses', statusC: 'pending' },
  { tiket: 'INC-2026-0420', kamar: '104', kategori: 'Kunci Pintu Elektronik', prioritas: 'Sedang', dept: 'Engineering', waktu: '08:45', status: 'Selesai', statusC: 'done' },
  { tiket: 'INC-2026-0419', kamar: '102', kategori: 'Air Panas / Shower', prioritas: 'Sedang', dept: 'Engineering', waktu: '07:30', status: 'Selesai', statusC: 'done' },
  { tiket: 'INC-2026-0418', kamar: 'Lobby', kategori: 'Kebersihan / Spill', prioritas: 'Rendah', dept: 'Housekeeping', waktu: '06:55', status: 'Selesai', statusC: 'done' },
  { tiket: 'INC-2026-0417', kamar: '301', kategori: 'TV / Remote Rusak', prioritas: 'Rendah', dept: 'Engineering', waktu: '06:15', status: 'Selesai', statusC: 'done' },
];

// Table Renderers for Enlarged Modal View
function renderRadarTable() {
  const data = [
    { id: 1, aspek: 'Kecepatan Check-In Tamu (<5 mnt)', aktual: '92%', target: '80%', dev: '+12%', status: 'Sesuai SOP' },
    { id: 2, aspek: 'Kerapihan & Kebersihan HK', aktual: '95%', target: '85%', dev: '+10%', status: 'Sesuai SOP' },
    { id: 3, aspek: 'SLA Resolusi Insiden Tamu', aktual: '90%', target: '80%', dev: '+10%', status: 'Sesuai SOP' },
    { id: 4, aspek: 'Linen Turnaround & Laundry', aktual: '88%', target: '80%', dev: '+8%', status: 'Sesuai SOP' },
    { id: 5, aspek: 'Ketertiban Kasir & Folio', aktual: '96%', target: '90%', dev: '+6%', status: 'Sesuai SOP' },
    { id: 6, aspek: 'Kepuasan Tamu (CSAT Feedback)', aktual: '97%', target: '80%', dev: '+17%', status: 'Sangat Baik' },
  ];
  const columns = [
    { key: 'aspek', header: 'Dimensi / Aspek Operasional', width: 220, render: (r: any) => <strong>{r.aspek}</strong> },
    { key: 'aktual', header: 'Realisasi Aktual', align: 'center' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.aktual}</span> },
    { key: 'target', header: 'Standar SOP Minimum', align: 'center' as const },
    { key: 'dev', header: 'Deviasi Kinerja', align: 'center' as const, render: (r: any) => <span style={{ color: '#16a34a', fontWeight: 700 }}>{r.dev}</span> },
    {
      key: 'status', header: 'Status Audit SOP', align: 'center' as const,
      render: (r: any) => (
        <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: '#dcfce7', color: '#16a34a' }}>
          {r.status}
        </span>
      ),
    },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Rata-rata Skor Operasional Keseluruhan: 93.0% (Standar SOP Minimum: 82.5% | Tingkat Kepatuhan: 112.7%)"
    />
  );
}

function renderGanttTable() {
  const data = [
    { id: 1, staf: 'Maid A (Lantai 1)', task: 'Bersih Kamar 101', dept: 'Housekeeping', start: '08:00', end: '08:28', durasi: '28 Menit', status: 'Selesai' },
    { id: 2, staf: 'Maid A (Lantai 1)', task: 'Bersih Kamar 102', dept: 'Housekeeping', start: '08:35', end: '09:00', durasi: '25 Menit', status: 'Selesai' },
    { id: 3, staf: 'Maid A (Lantai 1)', task: 'Bersih Kamar 104', dept: 'Housekeeping', start: '09:10', end: '09:38', durasi: '28 Menit', status: 'Selesai' },
    { id: 4, staf: 'Maid B (Lantai 1)', task: 'Bersih Kamar 201', dept: 'Housekeeping', start: '08:00', end: '08:35', durasi: '35 Menit', status: 'Selesai' },
    { id: 5, staf: 'Maid B (Lantai 1)', task: 'Bersih Kamar 203', dept: 'Housekeeping', start: '08:45', end: '09:20', durasi: '35 Menit', status: 'Selesai' },
    { id: 6, staf: 'Maid C (Lantai 2)', task: 'Bersih Kamar 301', dept: 'Housekeeping', start: '08:00', end: '08:30', durasi: '30 Menit', status: 'Selesai' },
    { id: 7, staf: 'Maid C (Lantai 2)', task: 'Bersih Kamar 302', dept: 'Housekeeping', start: '09:00', end: '09:28', durasi: '28 Menit', status: 'Selesai' },
    { id: 8, staf: 'Teknisi Joko', task: 'Perbaikan AC R201', dept: 'Engineering', start: '09:00', end: '10:30', durasi: '90 Menit', status: 'Selesai' },
    { id: 9, staf: 'Teknisi Joko', task: 'Perbaikan Kunci R104', dept: 'Engineering', start: '11:00', end: '11:30', durasi: '30 Menit', status: 'Selesai' },
    { id: 10, staf: 'Supervisor Wahyu', task: 'Inspeksi Kamar Lantai 1', dept: 'Supervisor HK', start: '09:30', end: '09:50', durasi: '20 Menit', status: 'Inspected' },
    { id: 11, staf: 'Supervisor Wahyu', task: 'Inspeksi Kamar Lantai 2', dept: 'Supervisor HK', start: '10:00', end: '10:20', durasi: '20 Menit', status: 'Inspected' },
  ];
  const columns = [
    { key: 'staf', header: 'Petugas / Staff', width: 160, render: (r: any) => <strong>{r.staf}</strong> },
    { key: 'dept', header: 'Departemen', width: 130 },
    { key: 'task', header: 'Aktivitas Tugas', width: 170 },
    { key: 'start', header: 'Jam Mulai', align: 'center' as const },
    { key: 'end', header: 'Jam Selesai', align: 'center' as const },
    { key: 'durasi', header: 'Durasi Pengerjaan', align: 'center' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 600 }}>{r.durasi}</span> },
    {
      key: 'status', header: 'Status Akhir', align: 'center' as const,
      render: (r: any) => (
        <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: '#dcfce7', color: '#16a34a' }}>
          {r.status}
        </span>
      ),
    },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Total 11 Tiket Pekerjaan: Rata-rata Durasi Pembersihan 28.4 Menit (SOP ≤ 30 Menit — 100% Selesai Tepat Waktu)"
    />
  );
}

function renderStackedTable() {
  const data = [
    { id: 1, area: 'Lantai 1 (8 Kamar)', hk: 8, linen: 6, maint: 3, total: 17, stat: 'Bersih & Siap Jual' },
    { id: 2, area: 'Lantai 2 (8 Kamar)', hk: 8, linen: 7, maint: 2, total: 17, stat: 'Bersih & Siap Jual' },
    { id: 3, area: 'Lantai 3 (6 Kamar)', hk: 6, linen: 5, maint: 4, total: 15, stat: 'Bersih & Siap Jual' },
    { id: 4, area: 'Area Publik & Lobby', hk: 0, linen: 2, maint: 1, total: 3, stat: 'Terawat' },
  ];
  const columns = [
    { key: 'area', header: 'Area Operasional / Lantai', width: 170, render: (r: any) => <strong>{r.area}</strong> },
    { key: 'hk', header: 'Kamar Dibersihkan', align: 'center' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.hk}</span> },
    { key: 'linen', header: 'Linen Diganti (Set)', align: 'center' as const, render: (r: any) => <span style={{ color: '#0891b2', fontWeight: 700 }}>{r.linen}</span> },
    { key: 'maint', header: 'Tiket Maintenance', align: 'center' as const, render: (r: any) => <span style={{ color: '#d97706', fontWeight: 700 }}>{r.maint}</span> },
    { key: 'total', header: 'Total Aktivitas', align: 'center' as const, render: (r: any) => <strong>{r.total}</strong> },
    {
      key: 'stat', header: 'Status Kesiapan', align: 'center' as const,
      render: (r: any) => (
        <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: '#dcfce7', color: '#16a34a' }}>
          {r.stat}
        </span>
      ),
    },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Total Keseluruhan Properti: 22 Kamar Selesai Dibersihkan | 20 Set Linen Baru | 10 Pekerjaan Maintenance"
    />
  );
}

function renderIncidentTable() {
  const columns = [
    { key: 'tiket', header: 'Nomor Tiket', width: 130, render: (r: any) => <code style={{ color: '#2563eb', fontWeight: 700 }}>{r.tiket}</code> },
    { key: 'kamar', header: 'Kamar / Lokasi', align: 'center' as const },
    { key: 'kategori', header: 'Kategori Insiden', width: 170 },
    {
      key: 'prioritas', header: 'Prioritas', align: 'center' as const,
      render: (r: any) => {
        const bg = r.prioritas === 'Tinggi' ? '#fef2f2' : r.prioritas === 'Sedang' ? '#fef9c3' : '#f0fdf4';
        const color = r.prioritas === 'Tinggi' ? '#dc2626' : r.prioritas === 'Sedang' ? '#a16207' : '#16a34a';
        return <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: bg, color }}>{r.prioritas}</span>;
      },
    },
    { key: 'dept', header: 'Departemen Bertanggung Jawab' },
    { key: 'waktu', header: 'Jam Lapor', align: 'center' as const },
    {
      key: 'status', header: 'Status Penyelesaian', align: 'center' as const,
      render: (r: any) => (
        <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: r.statusC === 'done' ? '#dcfce7' : '#fef9c3', color: r.statusC === 'done' ? '#16a34a' : '#a16207' }}>
          {r.status}
        </span>
      ),
    },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={INCIDENTS}
      footer="Total Tiket Insiden Hari Ini: 5 Tiket (4 Selesai / SLA Terpenuhi, 1 Dalam Proses Pengerjaan Engineering)"
    />
  );
}

const KPI_OPS = [
  { label: 'Avg. Durasi Pembersihan', value: '22 Menit', sub: 'SOP Standar ≤ 25 Menit ✓', trend: 'up' as const },
  { label: 'Kamar Siap Jual (Inspected)', value: '94.2%', sub: '21 dari 22 kamar tersedia siap jual', trend: 'up' as const },
  { label: 'SLA Resolusi Insiden', value: '98.1%', sub: 'Rata-rata penyelesaian < 30 menit', trend: 'up' as const },
  { label: 'Skor Kepuasan Tamu (CSAT)', value: '4.8 / 5.0', sub: 'Berdasarkan 84 form feedback masuk', trend: 'up' as const },
];

export default function OperationsAnalyticsPage() {
  const { hasPermission, loading: permLoading, isAdmin } = usePermission();
  const canRead = isAdmin || hasPermission('/dashboard/operations-analytics', 'read');

  const [filter, setFilter] = useState<FilterState>({
    period: 'today',
    startDate: '2026-11-23',
    endDate: '2026-11-23',
  });

  const kpis = React.useMemo(() => {
    if (filter.period === 'today') {
      return [
        { label: 'Avg. Durasi Pembersihan', value: '22 Menit', sub: 'Hari Ini (SOP ≤ 25 Menit ✓)', trend: 'up' as const },
        { label: 'Kamar Siap Jual (Inspected)', value: '94.2%', sub: '21 dari 22 kamar siap hari ini', trend: 'up' as const },
        { label: 'SLA Resolusi Insiden', value: '98.1%', sub: 'Rata-rata selesai < 30 menit', trend: 'up' as const },
        { label: 'Skor CSAT Hari Ini', value: '4.8 / 5.0', sub: '12 feedback hari ini', trend: 'up' as const },
      ];
    }
    if (filter.period === '7d') {
      return [
        { label: 'Avg. Durasi (7 Hari)', value: '23 Menit', sub: 'Konsisten di bawah SOP 25 Menit', trend: 'up' as const },
        { label: 'Kamar Siap Jual (Rata-rata)', value: '96.5%', sub: '7 hari terakhir', trend: 'up' as const },
        { label: 'SLA Resolusi Insiden', value: '97.4%', sub: '42 dari 43 tiket terselesaikan', trend: 'up' as const },
        { label: 'Skor CSAT (7 Hari)', value: '4.85 / 5.0', sub: 'Berdasarkan 54 feedback tamu', trend: 'up' as const },
      ];
    }
    if (filter.period === 'custom') {
      const start = filter.startDate || '2026-11-01';
      const end = filter.endDate || '2026-11-23';
      return [
        { label: 'Avg. Durasi Pembersihan', value: '22.4 Menit', sub: `Periode: ${start} s/d ${end}`, trend: 'up' as const },
        { label: 'Kamar Siap Jual', value: '95.8%', sub: `Rata-rata periode kustom`, trend: 'up' as const },
        { label: 'SLA Resolusi Insiden', value: '98.0%', sub: `Kinerja filter rentang kustom`, trend: 'up' as const },
        { label: 'Skor CSAT Periode', value: '4.82 / 5.0', sub: `Akumulasi penilaian periode ini`, trend: 'up' as const },
      ];
    }
    return KPI_OPS;
  }, [filter]);

  if (permLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
        <div style={{ color: 'var(--text-muted, #64748b)', fontSize: 14 }}>Memeriksa hak akses...</div>
      </div>
    );
  }

  if (!canRead) {
    return <AnalyticsAccessDenied pageTitle="Analisa Operasional & Layanan" />;
  }

  return (
    <div className="erp-page">
      <div className="erp-scroll" style={{ padding: '20px 24px 48px' }}>
        <AnalyticsPageHeader
          title="Analisa Operasional & Layanan"
          subtitle="Monitoring Operasional Kamar & Layanan"
          icon="🏨"
          filter={filter}
          onFilterChange={(f) => setFilter((prev) => ({ ...prev, ...f }))}
          kpis={kpis}
        />

        <DraggableGrid storageKey="anvieo_layout_operations">

        {/* Radar Chart */}
        <AnalyticsWidgetCard
          widgetId="widget-ops-radar"
          title="Radar: Kinerja Multi-Dimensi Departemen Operasional vs Standar SOP"
          colSpan={6}
          chartId="opsRadar"
          reportLink="/hotel/reports?category=11_House_Keeping_Report"
          expandedTable={renderRadarTable()}
        >
          <EChartWrapper option={getRadarOption()} chartId="opsRadar" style={{ height: 320 }} />
        </AnalyticsWidgetCard>

        {/* Gantt Chart */}
        <AnalyticsWidgetCard
          widgetId="widget-ops-gantt"
          title="Timeline Kerja Petugas Housekeeping Hari Ini (Gantt Resource View)"
          colSpan={6}
          chartId="opsGantt"
          reportLink="/hotel/reports?category=11_House_Keeping_Report"
          expandedTable={renderGanttTable()}
        >
          <EChartWrapper option={getGanttOption()} chartId="opsGantt" style={{ height: 320 }} />
        </AnalyticsWidgetCard>

        {/* Stacked Bar Chart */}
        <AnalyticsWidgetCard
          widgetId="widget-ops-stacked"
          title="Stacked Bar: Volume Pembersihan Kamar, Pergantian Linen & Tiket Maintenance per Lantai"
          colSpan={8}
          chartId="opsStacked"
          reportLink="/hotel/reports?category=04_Room_Report"
          expandedTable={renderStackedTable()}
        >
          <EChartWrapper option={getStackedBarOption()} chartId="opsStacked" style={{ height: 290 }} />
        </AnalyticsWidgetCard>

        {/* Incident Log Table */}
        <AnalyticsWidgetCard
          widgetId="widget-incident-log"
          title="Log Tiket Insiden & Maintenance Aktif Hari Ini"
          colSpan={4}
          reportLink="/hotel/reports?category=15_GRM_Reports"
          expandedTable={renderIncidentTable()}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
              <thead>
                <tr>
                  {['Tiket', 'Kamar', 'Kategori', 'Prioritas', 'Status'].map((h) => (
                    <th key={h} style={{ padding: '7px 8px', textAlign: 'left', color: '#64748b', fontWeight: 700, fontSize: '0.67rem', textTransform: 'uppercase', borderBottom: '1px solid var(--border,#e2e8f0)', background: 'var(--bg-hover,#f8fafc)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {INCIDENTS.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle,#f1f5f9)' }}>
                    <td style={{ padding: '7px 8px', fontFamily: 'monospace', fontSize: '0.72rem', color: '#475569' }}>{r.tiket}</td>
                    <td style={{ padding: '7px 8px', fontWeight: 700, color: 'var(--text-dark,#0f172a)' }}>{r.kamar}</td>
                    <td style={{ padding: '7px 8px', color: '#475569' }}>{r.kategori}</td>
                    <td style={{ padding: '7px 8px' }}>
                      <span style={{
                        padding: '2px 6px', borderRadius: 4, fontSize: '0.67rem', fontWeight: 700,
                        background: r.prioritas === 'Tinggi' ? '#fef2f2' : r.prioritas === 'Sedang' ? '#fef9c3' : '#f0fdf4',
                        color: r.prioritas === 'Tinggi' ? '#dc2626' : r.prioritas === 'Sedang' ? '#a16207' : '#15803d',
                      }}>{r.prioritas}</span>
                    </td>
                    <td style={{ padding: '7px 8px' }}>
                      <span style={{ padding: '2px 6px', borderRadius: 4, fontSize: '0.67rem', fontWeight: 700, background: r.statusC === 'done' ? '#dcfce7' : '#fef9c3', color: r.statusC === 'done' ? '#16a34a' : '#a16207' }}>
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

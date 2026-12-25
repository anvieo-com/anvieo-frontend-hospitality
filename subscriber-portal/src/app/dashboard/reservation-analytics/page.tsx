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

function getHeatmapOption() {
  const days = Array.from({ length: 23 }, (_, i) => `${i + 1} Nov`);
  const roomTypes = ['Standard (Fan)', 'Deluxe (AC)', 'Superior (AC)', 'Suite Family'];
  const data: [number, number, number][] = [];
  const vals = [
    [85,92,78,90,95,100,88,76,82,91,93,88,72,80,96,90,84,88,79,95,100,88,78],
    [70,80,85,75,90,95,80,65,78,88,92,80,70,75,90,85,78,80,70,90,95,82,74],
    [60,75,70,65,85,90,75,55,68,80,85,75,62,70,82,78,70,72,65,85,90,78,68],
    [50,60,75,80,90,95,85,45,55,70,80,70,52,65,78,74,65,70,55,80,88,74,62],
  ];
  vals.forEach((row, ri) =>
    row.forEach((val, di) => data.push([ri, di, val]))
  );
  return {
    tooltip: {
      confine: true,
      extraCssText: 'z-index: 99999; box-shadow: 0 4px 14px rgba(0,0,0,0.15);',
      formatter: (p: any) => `<b>${roomTypes[p.data[0]]}</b><br/>${days[p.data[1]]}<br/>Okupansi: <b>${p.data[2]}%</b>`,
    },
    grid: { top: 14, bottom: 78, left: 120, right: 20 },
    xAxis: {
      type: 'category',
      data: days,
      axisLabel: { color: '#64748b', fontSize: 10, rotate: 45, margin: 8 },
      axisTick: { alignWithLabel: true },
      axisLine: { lineStyle: { color: '#cbd5e1' } },
    },
    yAxis: { type: 'category', data: roomTypes, axisLabel: { color: '#64748b', fontSize: 11 } },
    visualMap: {
      min: 40, max: 100, calculable: true, orient: 'horizontal', left: 'center', bottom: 0,
      itemWidth: 14, itemHeight: 180,
      inRange: { color: ['#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8', '#1e3a8a'] },
      textStyle: { color: '#64748b', fontSize: 10 },
    },
    series: [{
      name: 'Okupansi', type: 'heatmap', data,
      label: { show: true, fontSize: 9, formatter: (p: any) => `${p.data[2]}%`, color: '#1e3a8a' },
      emphasis: { itemStyle: { shadowBlur: 8, shadowColor: 'rgba(37,99,235,0.5)' } },
    }],
  };
}

function getFunnelOption() {
  return {
    tooltip: { trigger: 'item', formatter: '{b}: <b>{c} Reservasi</b> ({d}%)' },
    series: [{
      name: 'Konversi Reservasi',
      type: 'funnel',
      left: '5%', top: 20, bottom: 20, width: '90%',
      min: 0, max: 200, minSize: '10%', maxSize: '100%',
      sort: 'descending', gap: 3,
      label: { show: true, position: 'inside', color: '#fff', fontSize: 12, fontWeight: 700 },
      itemStyle: { borderColor: '#fff', borderWidth: 1 },
      data: [
        { value: 184, name: 'Inquiries Masuk', itemStyle: { color: '#93c5fd' } },
        { value: 142, name: 'Reservasi Dibuat', itemStyle: { color: '#3b82f6' } },
        { value: 118, name: 'DP / Konfirmasi', itemStyle: { color: '#2563eb' } },
        { value: 98,  name: 'Tamu Check-In', itemStyle: { color: '#1d4ed8' } },
      ],
    }],
  };
}

function getOccTrendOption() {
  const labels = ['Tgl 1','Tgl 3','Tgl 5','Tgl 8','Tgl 10','Tgl 13','Tgl 15','Tgl 18','Tgl 20','Tgl 22','Tgl 23'];
  const occ    = [62, 68, 71, 79, 83, 87, 91, 86, 92, 95, 88];
  const target = [75, 75, 75, 75, 75, 75, 75, 75, 75, 75, 75];
  return {
    tooltip: { trigger: 'axis' },
    legend: { data: ['Okupansi Aktual', 'Batas Target (75%)'], bottom: 0, textStyle: { color: '#64748b', fontSize: 11 } },
    grid: { left: 46, right: 24, top: 24, bottom: 44 },
    xAxis: { type: 'category', data: labels, axisLabel: { color: '#64748b', fontSize: 11 } },
    yAxis: {
      type: 'value', min: 40, max: 100,
      axisLabel: { color: '#64748b', fontSize: 11, formatter: (v: number) => `${v}%` },
      splitLine: { lineStyle: { color: '#f1f5f9' } },
    },
    series: [
      {
        name: 'Okupansi Aktual', type: 'line', data: occ, smooth: true,
        lineStyle: { color: '#2563eb', width: 2.5 },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(37,99,235,0.3)' }, { offset: 1, color: 'rgba(37,99,235,0.02)' }] } },
        symbol: 'circle', symbolSize: 7, itemStyle: { color: '#2563eb' },
        markArea: {
          itemStyle: { color: 'rgba(34,197,94,0.07)' },
          data: [[{ name: 'Zona Target Tercapai', yAxis: 75 }, { yAxis: 100 }]],
        },
      },
      {
        name: 'Batas Target (75%)', type: 'line', data: target,
        lineStyle: { color: '#22c55e', type: 'dashed', width: 1.5 },
        symbol: 'none',
        itemStyle: { color: '#22c55e' },
      },
    ],
  };
}

// Arrival Table Data
const ARRIVALS = [
  { tamu: 'Bpk. Rahmat Santoso', kamar: '101', tipe: 'Deluxe AC', nights: 2, status: 'Checked-In', statusClass: 'inhouse' },
  { tamu: 'PT Pertamina EP (Grp)', kamar: '104–106', tipe: 'Superior AC', nights: 3, status: 'Confirmed', statusClass: 'confirmed' },
  { tamu: 'Ibu Siti Rahmawati', kamar: '203', tipe: 'Suite Family', nights: 1, status: 'Expected', statusClass: 'pending' },
  { tamu: 'CV Borneo Mandiri', kamar: '205', tipe: 'Standard Fan', nights: 2, status: 'Confirmed', statusClass: 'confirmed' },
  { tamu: 'David Miller', kamar: '301', tipe: 'Deluxe AC', nights: 4, status: 'Confirmed', statusClass: 'confirmed' },
  { tamu: 'PT Kaltim Prima Coal', kamar: '302–303', tipe: 'Superior AC', nights: 5, status: 'Expected', statusClass: 'pending' },
  { tamu: 'Nana Sukmawati', kamar: '104', tipe: 'Standard Fan', nights: 1, status: 'Walk-In', statusClass: 'inhouse' },
];

// Table Renderers for Enlarged Modal View
function renderHeatmapTable() {
  const days = Array.from({ length: 23 }, (_, i) => `${i + 1} Nov 2026`);
  const vals = [
    [85,92,78,90,95,100,88,76,82,91,93,88,72,80,96,90,84,88,79,95,100,88,78],
    [70,80,85,75,90,95,80,65,78,88,92,80,70,75,90,85,78,80,70,90,95,82,74],
    [60,75,70,65,85,90,75,55,68,80,85,75,62,70,82,78,70,72,65,85,90,78,68],
    [50,60,75,80,90,95,85,45,55,70,80,70,52,65,78,74,65,70,55,80,88,74,62],
  ];
  const tableData = days.map((day, di) => {
    const s = vals[0][di];
    const d = vals[1][di];
    const sup = vals[2][di];
    const su = vals[3][di];
    const avg = Math.round((s + d + sup + su) / 4);
    return {
      id: di,
      tanggal: day,
      standard: `${s}%`,
      deluxe: `${d}%`,
      superior: `${sup}%`,
      suite: `${su}%`,
      rataRata: `${avg}%`,
      status: avg >= 85 ? 'Tinggi (Peak)' : avg >= 75 ? 'Optimal (Target)' : 'Sedang',
      statusColor: avg >= 85 ? '#16a34a' : avg >= 75 ? '#2563eb' : '#d97706',
      statusBg: avg >= 85 ? '#dcfce7' : avg >= 75 ? '#eff6ff' : '#fef3c7',
    };
  });

  const columns = [
    { key: 'tanggal', header: 'Tanggal', width: 130 },
    { key: 'standard', header: 'Standard (Fan)', align: 'center' as const },
    { key: 'deluxe', header: 'Deluxe (AC)', align: 'center' as const },
    { key: 'superior', header: 'Superior (AC)', align: 'center' as const },
    { key: 'suite', header: 'Suite Family', align: 'center' as const },
    { key: 'rataRata', header: 'Rata-rata Okupansi', align: 'center' as const, render: (r: any) => <strong>{r.rataRata}</strong> },
    {
      key: 'status', header: 'Status Kinerja', align: 'center' as const,
      render: (r: any) => (
        <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: r.statusBg, color: r.statusColor }}>
          {r.status}
        </span>
      ),
    },
  ];

  return (
    <AnalyticsDataTable
      columns={columns}
      data={tableData}
      footer="Rata-rata Periode MTD: Standard (Fan) 86.8% | Deluxe (AC) 80.6% | Superior (AC) 73.5% | Suite Family 71.3% — Total Rata-rata: 78.4% ✓"
    />
  );
}

function renderFunnelTable() {
  const data = [
    { id: 1, tahap: '1. Inquiries Masuk', volume: '184 Reservasi', rasio: '100%', drop: '-', catatan: 'Permintaan kamar via telepon, WhatsApp, walk-in, dan website' },
    { id: 2, tahap: '2. Reservasi Dibuat', volume: '142 Reservasi', rasio: '77.2%', drop: '-42 Inquiries (22.8%)', catatan: 'Draft booking telah dimasukkan ke dalam PMS' },
    { id: 3, tahap: '3. DP / Konfirmasi', volume: '118 Reservasi', rasio: '64.1%', drop: '-24 Reservasi (13.1%)', catatan: 'Pembayaran uang muka atau garansi korporat diterima' },
    { id: 4, tahap: '4. Tamu Check-In', volume: '98 Reservasi', rasio: '53.3%', drop: '-20 Belum Tiba (10.8%)', catatan: 'Kunci kamar diserahkan dan tamu in-house' },
  ];
  const columns = [
    { key: 'tahap', header: 'Tahapan Corong', width: 180, render: (r: any) => <strong>{r.tahap}</strong> },
    { key: 'volume', header: 'Volume Reservasi', align: 'center' as const },
    { key: 'rasio', header: 'Konversi (% Dari Awal)', align: 'center' as const, render: (r: any) => <span style={{ color: '#2563eb', fontWeight: 700 }}>{r.rasio}</span> },
    { key: 'drop', header: 'Selisih / Drop-Off', align: 'center' as const, render: (r: any) => <span style={{ color: r.drop === '-' ? '#64748b' : '#ef4444' }}>{r.drop}</span> },
    { key: 'catatan', header: 'Keterangan Operasional' },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Total Konversi Akhir: 98 Tamu Tiba dari 184 Inquiry Masuk (Rasio Sukses: 53.3% — Kategori Sangat Sehat)"
    />
  );
}

function renderTrendTable() {
  const dates = ['1 Nov', '3 Nov', '5 Nov', '8 Nov', '10 Nov', '13 Nov', '15 Nov', '18 Nov', '20 Nov', '22 Nov', '23 Nov'];
  const occ = [62, 68, 71, 79, 83, 87, 91, 86, 92, 95, 88];
  const data = dates.map((d, i) => {
    const val = occ[i];
    const target = 75;
    const diff = val - target;
    const isOk = diff >= 0;
    return {
      id: i,
      tanggal: d,
      aktual: `${val}%`,
      target: `${target}%`,
      selisih: `${isOk ? '+' : ''}${diff}%`,
      status: isOk ? 'Tercapai' : 'Di Bawah Target',
      isOk,
    };
  });
  const columns = [
    { key: 'tanggal', header: 'Tanggal', width: 120 },
    { key: 'aktual', header: 'Okupansi Aktual', align: 'center' as const, render: (r: any) => <strong>{r.aktual}</strong> },
    { key: 'target', header: 'Target SOP', align: 'center' as const },
    { key: 'selisih', header: 'Deviasi Target', align: 'center' as const, render: (r: any) => <span style={{ color: r.isOk ? '#16a34a' : '#ef4444', fontWeight: 700 }}>{r.selisih}</span> },
    {
      key: 'status', header: 'Status Pencapaian', align: 'center' as const,
      render: (r: any) => (
        <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: r.isOk ? '#dcfce7' : '#fef2f2', color: r.isOk ? '#16a34a' : '#dc2626' }}>
          {r.status}
        </span>
      ),
    },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={data}
      footer="Rata-rata Okupansi Periode: 82.5% vs Target 75.0% (Pencapaian: +7.5% di atas standar SOP)"
    />
  );
}

function renderArrivalsTable(statusColors: Record<string, string>, statusTextColors: Record<string, string>) {
  const columns = [
    { key: 'tamu', header: 'Nama Tamu / Akun', render: (r: any) => <strong>{r.tamu}</strong> },
    { key: 'kamar', header: 'Kamar', align: 'center' as const },
    { key: 'tipe', header: 'Tipe Kamar' },
    { key: 'nights', header: 'Durasi', align: 'center' as const, render: (r: any) => `${r.nights} Malam` },
    {
      key: 'status', header: 'Status Reservasi', align: 'center' as const,
      render: (r: any) => (
        <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: statusColors[r.statusClass], color: statusTextColors[r.statusClass] }}>
          {r.status}
        </span>
      ),
    },
  ];
  return (
    <AnalyticsDataTable
      columns={columns}
      data={ARRIVALS}
      footer="Total Kedatangan Hari Ini: 8 Reservasi Tamu (4 In-House / Tiba, 4 Menunggu Check-In)"
    />
  );
}

const KPI_RESERVASI = [
  { label: 'Rata-rata Okupansi (MTD)', value: '78.4%', sub: '+4.2% di atas target bulanan', trend: 'up' as const },
  { label: 'Total Booking Aktif', value: '142 Kamar', sub: 'Kombinasi Direct & OTA', trend: 'neutral' as const },
  { label: 'Conversion Rate', value: '68.2%', sub: '72 dari 105 inquiry terkonfirmasi', trend: 'up' as const },
  { label: 'Cancellation Rate (MTD)', value: '3.8%', sub: 'Turun 1.1% — kebijakan DP aman', trend: 'down' as const },
];

export default function ReservationAnalyticsPage() {
  const { hasPermission, loading: permLoading, isAdmin } = usePermission();
  const canRead = isAdmin || hasPermission('/dashboard/reservation-analytics', 'read');

  const [filter, setFilter] = useState<FilterState>({
    period: 'mtd',
    startDate: '2026-11-01',
    endDate: '2026-11-23',
  });

  const kpis = React.useMemo(() => {
    if (filter.period === 'today') {
      return [
        { label: 'Okupansi Hari Ini', value: '81.8%', sub: '18 dari 22 kamar terisi', trend: 'up' as const },
        { label: 'Check-In Hari Ini', value: '8 Kamar', sub: '4 Tiba, 4 Menunggu', trend: 'neutral' as const },
        { label: 'Conversion Rate', value: '72.4%', sub: 'Pemesanan hari ini tinggi', trend: 'up' as const },
        { label: 'Cancellation Rate', value: '1.2%', sub: 'Sangat rendah hari ini', trend: 'down' as const },
      ];
    }
    if (filter.period === '7d') {
      return [
        { label: 'Rata-rata Okupansi (7 Hari)', value: '79.2%', sub: '+3.5% vs pekan lalu', trend: 'up' as const },
        { label: 'Total Booking 7 Hari', value: '52 Kamar', sub: 'Puncak pada akhir pekan', trend: 'up' as const },
        { label: 'Conversion Rate (7 Hari)', value: '70.1%', sub: 'Inquiry terkonfirmasi', trend: 'up' as const },
        { label: 'Cancellation Rate (7 Hari)', value: '2.5%', sub: 'Terkendali via DP kebijakan', trend: 'down' as const },
      ];
    }
    if (filter.period === 'custom') {
      const start = filter.startDate || '2026-11-01';
      const end = filter.endDate || '2026-11-23';
      const days = Math.max(1, Math.round((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 3600 * 24)) + 1);
      return [
        { label: `Rata-rata Okupansi (${days} Hari)`, value: '78.9%', sub: `Periode: ${start} s/d ${end}`, trend: 'up' as const },
        { label: 'Total Booking Periode', value: `${Math.round(days * 6.2)} Kamar`, sub: 'Akumulasi pemesanan', trend: 'neutral' as const },
        { label: 'Conversion Rate Periode', value: '69.0%', sub: 'Rasio konversi reservasi', trend: 'up' as const },
        { label: 'Cancellation Rate Periode', value: '3.1%', sub: 'Rata-rata pembatalan', trend: 'down' as const },
      ];
    }
    return KPI_RESERVASI;
  }, [filter]);

  const statusColors: Record<string, string> = {
    inhouse: '#dcfce7',
    confirmed: '#dbeafe',
    pending: '#fef9c3',
  };
  const statusTextColors: Record<string, string> = {
    inhouse: '#16a34a',
    confirmed: '#1d4ed8',
    pending: '#a16207',
  };

  if (permLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 400 }}>
        <div style={{ color: 'var(--text-muted, #64748b)', fontSize: 14 }}>Memeriksa hak akses...</div>
      </div>
    );
  }

  if (!canRead) {
    return <AnalyticsAccessDenied pageTitle="Analisa Reservasi & Okupansi" />;
  }

  return (
    <div className="erp-page">
      <div className="erp-scroll" style={{ padding: '20px 24px 48px' }}>
        <AnalyticsPageHeader
          title="Analisa Reservasi & Okupansi"
          subtitle="Tren Okupansi, Reservasi & Pemesanan"
          icon="📅"
          filter={filter}
          onFilterChange={(f) => setFilter((prev) => ({ ...prev, ...f }))}
          kpis={kpis}
        />

        <DraggableGrid storageKey="anvieo_layout_reservation">

        {/* Heatmap Okupansi */}
        <AnalyticsWidgetCard
          widgetId="widget-occ-heatmap"
          title="Heatmap Okupansi Kamar per Tipe & Tanggal"
          colSpan={8}
          chartId="occHeatmap"
          reportLink="/hotel/reports?category=01_Reservation&report=1"
          expandedTable={renderHeatmapTable()}
        >
          <EChartWrapper option={getHeatmapOption()} chartId="occHeatmap" style={{ height: 340 }} />
        </AnalyticsWidgetCard>

        {/* Funnel Konversi */}
        <AnalyticsWidgetCard
          widgetId="widget-res-funnel"
          title="Corong Konversi Reservasi"
          colSpan={4}
          chartId="resFunnel"
          reportLink="/hotel/reports?category=01_Reservation&report=29"
          expandedTable={renderFunnelTable()}
        >
          <EChartWrapper option={getFunnelOption()} chartId="resFunnel" style={{ height: 310 }} />
        </AnalyticsWidgetCard>

        {/* Trend Okupansi */}
        <AnalyticsWidgetCard
          widgetId="widget-occ-trend"
          title="Trend Garis Okupansi Harian & Zona Target (Trend Line)"
          colSpan={8}
          chartId="occTrend"
          reportLink="/hotel/reports?category=07_Night_Audit"
          expandedTable={renderTrendTable()}
        >
          <EChartWrapper option={getOccTrendOption()} chartId="occTrend" style={{ height: 290 }} />
        </AnalyticsWidgetCard>

        {/* Arrival List Table */}
        <AnalyticsWidgetCard
          widgetId="widget-arrival-table"
          title="Daftar Kedatangan Hari Ini"
          colSpan={4}
          reportLink="/hotel/reports?category=01_Reservation&report=5"
          expandedTable={renderArrivalsTable(statusColors, statusTextColors)}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
              <thead>
                <tr>
                  {['Tamu', 'Kamar', 'Tipe', 'Malam', 'Status'].map((h) => (
                    <th key={h} style={{ padding: '7px 8px', textAlign: 'left', color: '#64748b', fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', borderBottom: '1px solid var(--border,#e2e8f0)', background: 'var(--bg-hover,#f8fafc)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ARRIVALS.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-subtle,#f1f5f9)' }}>
                    <td style={{ padding: '8px', fontWeight: 600, color: 'var(--text-dark,#0f172a)' }}>{r.tamu}</td>
                    <td style={{ padding: '8px', color: 'var(--text-muted,#475569)' }}>{r.kamar}</td>
                    <td style={{ padding: '8px', color: 'var(--text-muted,#475569)' }}>{r.tipe}</td>
                    <td style={{ padding: '8px', textAlign: 'center', color: 'var(--text-muted,#475569)' }}>{r.nights}</td>
                    <td style={{ padding: '8px' }}>
                      <span style={{ padding: '2px 7px', borderRadius: 4, fontSize: '0.7rem', fontWeight: 700, background: statusColors[r.statusClass], color: statusTextColors[r.statusClass] }}>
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

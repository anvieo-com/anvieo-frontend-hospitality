'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { 
  Utensils, Monitor, Flame, CheckCircle2, LayoutGrid, Calendar, 
  BookOpen, Clock, Receipt, FileCheck, BookMarked, 
  ArrowRight, TrendingUp, TrendingDown, Minus, RefreshCw,
  ShoppingBag, DollarSign, AlertTriangle, AlertCircle, ChefHat,
  Sparkles, Layers, ShieldCheck, ArrowUpRight, Radio, Activity
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';

interface MetricComparison {
  percent: number;
  direction: number; // 1: up, -1: down, 0: neutral
}

interface MetricValue {
  value: number;
  comparison?: MetricComparison;
  live?: boolean;
}

interface TableOccupancy {
  total_tables: number;
  occupied_tables: number;
  rate: number;
}

interface SalesTrend {
  labels: string[];
  sales: number[];
  orders: number[];
  granularity: string;
  currency: string;
}

interface OrderStatusItem {
  id: string;
  label: string;
  value: number;
  color: string;
}

interface TopProduct {
  id: string;
  name: string;
  total_quantity: number;
  total_sales: number;
}

interface LowStockItem {
  id: string;
  name: string;
  sku: string;
  current_stock: number;
  minimum_stock: number;
  unit_code: string;
  out_of_stock: boolean;
}

interface RestaurantOverviewData {
  kpi: {
    total_sales: MetricValue;
    total_orders: MetricValue;
    active_orders: MetricValue;
    average_order_value: MetricValue;
    table_occupancy: TableOccupancy;
  };
  sales_trend: SalesTrend;
  order_status_distribution: {
    items: OrderStatusItem[];
    total: number;
  };
  top_selling_products: TopProduct[];
  low_stock_alerts: LowStockItem[];
  table_status_breakdown: Record<string, number>;
  open_sessions_count: number;
}

// Preset filters - Default set to "this_month" (Bulanan)
const PRESETS = [
  { id: 'today', label: 'Hari Ini' },
  { id: 'last_7_days', label: '7 Hari Terakhir' },
  { id: 'this_month', label: 'Bulanan (Bulan Ini)' },
  { id: 'this_year', label: 'Tahunan' },
];

export default function RestaurantOverviewPage() {
  const [data, setData] = useState<RestaurantOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [preset, setPreset] = useState<string>('this_month'); // Default bulanan
  const [granularity, setGranularity] = useState<string>('auto');
  const [radarActive, setRadarActive] = useState<boolean>(true);
  const [hoveredPointIndex, setHoveredPointIndex] = useState<number | null>(null);

  const fetchOverview = useCallback(async (selectedPreset: string, selectedGranularity: string, isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await api.get(`/restaurant/overview?preset=${selectedPreset}&granularity=${selectedGranularity}`);
      if (res?.data) {
        setData(res.data);
      } else if (res?.success && res?.data) {
        setData(res.data);
      }
    } catch (e) {
      console.error('Failed to load restaurant overview', e);
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview(preset, granularity);
  }, [fetchOverview, preset, granularity]);

  // Live Radar Polling: automatically sync live orders & metrics every 12 seconds
  useEffect(() => {
    if (!radarActive) return;
    const interval = setInterval(() => {
      fetchOverview(preset, granularity, true);
    }, 12000);
    return () => clearInterval(interval);
  }, [radarActive, preset, granularity, fetchOverview]);

  const kpis = useMemo(() => {
    if (!data?.kpi) return null;
    return data.kpi;
  }, [data]);

  // Max values for chart coordinates
  const maxSales = useMemo(() => {
    if (!data?.sales_trend?.sales || data.sales_trend.sales.length === 0) return 100000;
    const max = Math.max(...data.sales_trend.sales);
    return max > 0 ? max : 100000;
  }, [data]);

  // Max quantity for top products progress bar
  const maxProductQty = useMemo(() => {
    if (!data?.top_selling_products || data.top_selling_products.length === 0) return 1;
    const max = Math.max(...data.top_selling_products.map(p => p.total_quantity));
    return max > 0 ? max : 1;
  }, [data]);

  // SVG Area Line + Bar Chart Geometry Calculation with clear X-Y Axis
  const chartPoints = useMemo(() => {
    if (!data?.sales_trend?.labels || data.sales_trend.labels.length === 0) return [];
    const count = data.sales_trend.labels.length;
    const svgWidth = 900;
    const svgHeight = 280;
    const plotLeft = 85;
    const plotRight = 865;
    const paddingTop = 28;
    const zeroY = 225;
    const plotWidth = plotRight - plotLeft;
    const plotHeight = zeroY - paddingTop;

    // Stride calculation so horizontal date labels never overlap
    const stride = count <= 8 ? 1 : count <= 14 ? 2 : count <= 24 ? 3 : Math.ceil(count / 7);

    // Dynamic bar width
    const barWidth = count <= 8 ? 26 : count <= 15 ? 16 : count <= 25 ? 10 : 7;

    return data.sales_trend.labels.map((lbl, idx) => {
      const x = count === 1 
        ? plotLeft + plotWidth / 2 
        : plotLeft + (idx / (count - 1)) * plotWidth;
      const salesVal = data.sales_trend.sales[idx] || 0;
      const ordersVal = data.sales_trend.orders[idx] || 0;
      const y = paddingTop + plotHeight - (salesVal / maxSales) * plotHeight;
      const barHeight = (salesVal / maxSales) * plotHeight;
      const barY = zeroY - barHeight;

      // Ensure horizontal date labels never collide (only show at stride intervals or edges)
      const showLabel = idx === 0 || idx === count - 1 || (idx % stride === 0);

      return {
        idx,
        label: lbl,
        sales: salesVal,
        orders: ordersVal,
        x,
        y,
        barY,
        barHeight,
        plotHeight,
        zeroY,
        plotLeft,
        plotRight,
        paddingTop,
        showLabel,
        barWidth
      };
    });
  }, [data, maxSales]);

  // SVG Path definitions for smooth line and area gradient
  const { linePath, areaPath } = useMemo(() => {
    if (chartPoints.length === 0) return { linePath: '', areaPath: '' };
    if (chartPoints.length === 1) {
      const p = chartPoints[0];
      return {
        linePath: `M ${p.x - 20} ${p.y} L ${p.x + 20} ${p.y}`,
        areaPath: `M ${p.x - 20} ${p.zeroY} L ${p.x - 20} ${p.y} L ${p.x + 20} ${p.y} L ${p.x + 20} ${p.zeroY} Z`
      };
    }

    const first = chartPoints[0];
    const last = chartPoints[chartPoints.length - 1];

    let lPath = `M ${first.x} ${first.y}`;
    for (let i = 1; i < chartPoints.length; i++) {
      lPath += ` L ${chartPoints[i].x} ${chartPoints[i].y}`;
    }

    const aPath = `${lPath} L ${last.x} ${first.zeroY} L ${first.x} ${first.zeroY} Z`;

    return { linePath: lPath, areaPath: aPath };
  }, [chartPoints]);

  // Currency Y-axis number formatter
  const formatYValue = (val: number) => {
    if (val >= 1_000_000) return `Rp ${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `Rp ${(val / 1_000).toFixed(0)}k`;
    return `Rp ${val}`;
  };

  // Order distribution pie chart geometry
  const pieSegments = useMemo(() => {
    if (!data?.order_status_distribution?.items) return [];
    const items = data.order_status_distribution.items.filter(it => it.value > 0);
    const total = data.order_status_distribution.total || items.reduce((a, b) => a + b.value, 0) || 1;
    const r = 58;
    const circumference = 2 * Math.PI * r;

    let accumulatedOffset = 0;
    return items.map((it) => {
      const proportion = it.value / total;
      const segmentStroke = proportion * circumference;
      const currentOffset = accumulatedOffset;
      accumulatedOffset += segmentStroke;

      return {
        ...it,
        proportion,
        segmentStroke,
        strokeDasharray: `${segmentStroke} ${circumference - segmentStroke}`,
        strokeDashoffset: -currentOffset,
        percentage: Math.round(proportion * 100)
      };
    });
  }, [data]);

  const quickStations = [
    {
      title: 'POS Cashier Terminal',
      desc: 'Touch-screen point of sale with live cart engine & multi-pay',
      href: '/restaurant/pos',
      icon: Monitor,
      color: '#0284c7',
      bg: 'rgba(2, 132, 199, 0.1)'
    },
    {
      title: 'Kitchen Display System (KDS)',
      desc: 'Real-time kitchen order tickets, prep timer & station routing',
      href: '/restaurant/kds',
      icon: Flame,
      color: '#ef4444',
      bg: 'rgba(239, 68, 68, 0.1)'
    },
    {
      title: 'Floor Plan & Table Seating',
      desc: 'Visual table map coordinates, merge/split & live occupancy',
      href: '/restaurant/seating',
      icon: LayoutGrid,
      color: '#10b981',
      bg: 'rgba(16, 185, 129, 0.1)'
    },
    {
      title: 'Menu & Recipe BOM Catalog',
      desc: 'Product catalog, modifier groups & ingredient portion costing',
      href: '/restaurant/catalog',
      icon: BookOpen,
      color: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.1)'
    },
    {
      title: 'Daily Finance & EOD Closing',
      desc: 'Cash handover reconciliation, X/Z reports & payment settlements',
      href: '/restaurant/daily-finance',
      icon: FileCheck,
      color: '#8b5cf6',
      bg: 'rgba(139, 92, 246, 0.1)'
    },
    {
      title: 'Accounting Journal Bridge',
      desc: 'Automated revenue posting & COGS journal sync to general ledger',
      href: '/restaurant/accounting-bridge',
      icon: BookMarked,
      color: '#06b6d4',
      bg: 'rgba(6, 182, 212, 0.1)'
    },
  ];

  return (
    <div style={{ 
      width: '100%', 
      height: '100%',
      overflowY: 'auto',
      overflowX: 'hidden',
      margin: 0,
      padding: 0,
      boxSizing: 'border-box',
      backgroundColor: 'var(--bg, #f8fafc)',
      color: 'var(--text-main, #0f172a)',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
    }}>
      {/* ─────────────────────────────────────────────────────────── */}
      {/* 1. STICKY TOPBAR HEADER (Standard Anvieo Format - 100% Width) */}
      {/* ─────────────────────────────────────────────────────────── */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        width: '100%',
        boxSizing: 'border-box',
        backgroundColor: 'var(--surface, #ffffff)',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        padding: '12px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        backdropFilter: 'blur(12px)',
        boxShadow: 'var(--shadow-subtle, 0 1px 3px rgba(0,0,0,0.04))'
      }}>
        {/* Left: Breadcrumbs & Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 'var(--radius-lg, 8px)',
            backgroundColor: 'rgba(2, 48, 71, 0.08)',
            color: 'var(--primary-doff, #023047)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Utensils size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11.5px', color: 'var(--text-secondary, #64748b)', fontWeight: 500 }}>
                Dashboard / Restaurant
              </span>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '1px 8px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 600,
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                color: '#059669',
                border: '1px solid rgba(16, 185, 129, 0.25)'
              }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#10b981' }} />
                Live Outlet
              </span>
            </div>
            <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: 'var(--text-main, #0f172a)', letterSpacing: '-0.02em' }}>
              Restaurant Overview
            </h1>
          </div>
        </div>

        {/* Right Controls: Radar Button, Presets, Refresh & POS Launch */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Radar Toggle Button */}
          <button
            type="button"
            onClick={() => setRadarActive(v => !v)}
            title={radarActive ? 'Radar Aktif: Sinkronisasi pesanan dapur otomatis tiap 12s' : 'Radar Nonaktif: Klik untuk mengaktifkan sinkronisasi otomatis'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: 'var(--radius-lg, 8px)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              border: radarActive ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid var(--border, #e2e8f0)',
              backgroundColor: radarActive ? 'rgba(16, 185, 129, 0.1)' : 'var(--surface, #ffffff)',
              color: radarActive ? '#059669' : 'var(--text-secondary, #64748b)',
              transition: 'all 0.15s ease'
            }}
          >
            <Radio 
              size={14} 
              style={{ 
                animation: radarActive ? 'pulse 2s infinite' : 'none',
                color: radarActive ? '#10b981' : 'var(--text-secondary, #94a3b8)'
              }} 
            />
            <span>{radarActive ? 'Radar: Aktif' : 'Radar: Nonaktif'}</span>
          </button>

          {/* Period Selector Tabs - Default Bulanan */}
          <div style={{
            display: 'inline-flex',
            padding: '3px',
            borderRadius: 'var(--radius-lg, 8px)',
            backgroundColor: 'var(--bg-secondary, #f1f5f9)',
            border: '1px solid var(--border, #e2e8f0)'
          }}>
            {PRESETS.map((p) => {
              const active = preset === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setPreset(p.id)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: active ? 600 : 500,
                    backgroundColor: active ? 'var(--primary-doff, #023047)' : 'transparent',
                    color: active ? '#ffffff' : 'var(--text-secondary, #64748b)',
                    transition: 'all 0.15s ease',
                    cursor: 'pointer'
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Refresh Button */}
          <button
            onClick={() => fetchOverview(preset, granularity)}
            disabled={loading}
            title="Refresh Data"
            style={{
              width: 34,
              height: 34,
              borderRadius: 'var(--radius-lg, 8px)',
              backgroundColor: 'var(--surface, #ffffff)',
              border: '1px solid var(--border, #e2e8f0)',
              color: 'var(--text-secondary, #64748b)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.04))'
            }}
          >
            <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          </button>

          {/* POS Launch Primary Action */}
          <Link
            href="/restaurant/pos"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 16px',
              borderRadius: 'var(--radius-lg, 8px)',
              backgroundColor: 'var(--primary-doff, #023047)',
              color: '#ffffff',
              fontSize: '12.5px',
              fontWeight: 600,
              textDecoration: 'none',
              boxShadow: '0 2px 4px rgba(2, 48, 71, 0.2)',
              transition: 'all 0.15s ease'
            }}
          >
            <Monitor size={15} />
            Launch POS
          </Link>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────── */}
      {/* 2. FULL WIDTH BODY CONTENT */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div style={{ width: '100%', boxSizing: 'border-box', padding: '24px 28px' }}>
        {/* KPI Topline Cards */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', 
          gap: '16px', 
          marginBottom: '24px' 
        }}>
          {/* KPI 1: Total Sales */}
          <div style={{
            position: 'relative',
            backgroundColor: 'var(--surface, #ffffff)',
            borderRadius: 'var(--radius-lg, 8px)',
            border: '1px solid var(--border, #e2e8f0)',
            padding: '16px 18px',
            boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.05))',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: '#F57C00' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-secondary, #64748b)' }}>Gross Sales</span>
              <div style={{ width: 32, height: 32, borderRadius: '6px', backgroundColor: 'rgba(245, 124, 0, 0.1)', color: '#F57C00', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Receipt size={17} />
              </div>
            </div>
            <div style={{ fontSize: '21px', fontWeight: 700, color: 'var(--text-main, #0f172a)', letterSpacing: '-0.02em' }}>
              {loading ? '...' : `Rp ${(kpis?.total_sales?.value || 0).toLocaleString('id-ID')}`}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', fontSize: '11.5px' }}>
              {kpis?.total_sales?.comparison && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '2px',
                  fontWeight: 600,
                  color: kpis.total_sales.comparison.direction >= 0 ? '#10b981' : '#ef4444'
                }}>
                  {kpis.total_sales.comparison.direction > 0 && <TrendingUp size={12} />}
                  {kpis.total_sales.comparison.direction < 0 && <TrendingDown size={12} />}
                  {kpis.total_sales.comparison.direction === 0 && <Minus size={12} />}
                  {kpis.total_sales.comparison.percent > 0 ? `+${kpis.total_sales.comparison.percent}%` : `${kpis.total_sales.comparison.percent}%`}
                </span>
              )}
              <span style={{ color: 'var(--text-secondary, #64748b)' }}>vs prev period</span>
            </div>
          </div>

          {/* KPI 2: Total Orders */}
          <div style={{
            position: 'relative',
            backgroundColor: 'var(--surface, #ffffff)',
            borderRadius: 'var(--radius-lg, 8px)',
            border: '1px solid var(--border, #e2e8f0)',
            padding: '16px 18px',
            boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.05))',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: '#0F766E' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-secondary, #64748b)' }}>Total Orders</span>
              <div style={{ width: 32, height: 32, borderRadius: '6px', backgroundColor: 'rgba(15, 118, 110, 0.1)', color: '#0F766E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShoppingBag size={17} />
              </div>
            </div>
            <div style={{ fontSize: '21px', fontWeight: 700, color: 'var(--text-main, #0f172a)', letterSpacing: '-0.02em' }}>
              {loading ? '...' : `${(kpis?.total_orders?.value || 0).toLocaleString('id-ID')} Orders`}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', fontSize: '11.5px' }}>
              {kpis?.total_orders?.comparison && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '2px',
                  fontWeight: 600,
                  color: kpis.total_orders.comparison.direction >= 0 ? '#10b981' : '#ef4444'
                }}>
                  {kpis.total_orders.comparison.direction > 0 && <TrendingUp size={12} />}
                  {kpis.total_orders.comparison.direction < 0 && <TrendingDown size={12} />}
                  {kpis.total_orders.comparison.direction === 0 && <Minus size={12} />}
                  {kpis.total_orders.comparison.percent > 0 ? `+${kpis.total_orders.comparison.percent}%` : `${kpis.total_orders.comparison.percent}%`}
                </span>
              )}
              <span style={{ color: 'var(--text-secondary, #64748b)' }}>billed volume</span>
            </div>
          </div>

          {/* KPI 3: Active Orders */}
          <div style={{
            position: 'relative',
            backgroundColor: 'var(--surface, #ffffff)',
            borderRadius: 'var(--radius-lg, 8px)',
            border: '1px solid var(--border, #e2e8f0)',
            padding: '16px 18px',
            boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.05))',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: '#E74C3C' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-secondary, #64748b)' }}>Active Kitchen Orders</span>
              <div style={{ width: 32, height: 32, borderRadius: '6px', backgroundColor: 'rgba(231, 76, 60, 0.1)', color: '#E74C3C', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Flame size={17} />
              </div>
            </div>
            <div style={{ fontSize: '21px', fontWeight: 700, color: '#e74c3c', letterSpacing: '-0.02em' }}>
              {loading ? '...' : `${kpis?.active_orders?.value || 0} In Progress`}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', fontSize: '11.5px' }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '1px 6px',
                borderRadius: '999px',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: '#dc2626',
                fontWeight: 600
              }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: '#ef4444' }} />
                Live KDS
              </span>
              <span style={{ color: 'var(--text-secondary, #64748b)' }}>cooking / dispatching</span>
            </div>
          </div>

          {/* KPI 4: Average Order Value (AOV) */}
          <div style={{
            position: 'relative',
            backgroundColor: 'var(--surface, #ffffff)',
            borderRadius: 'var(--radius-lg, 8px)',
            border: '1px solid var(--border, #e2e8f0)',
            padding: '16px 18px',
            boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.05))',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: '#3867D6' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-secondary, #64748b)' }}>Average Order Value</span>
              <div style={{ width: 32, height: 32, borderRadius: '6px', backgroundColor: 'rgba(56, 103, 214, 0.1)', color: '#3867D6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TrendingUp size={17} />
              </div>
            </div>
            <div style={{ fontSize: '21px', fontWeight: 700, color: 'var(--text-main, #0f172a)', letterSpacing: '-0.02em' }}>
              {loading ? '...' : `Rp ${(kpis?.average_order_value?.value || 0).toLocaleString('id-ID')}`}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', fontSize: '11.5px' }}>
              {kpis?.average_order_value?.comparison && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '2px',
                  fontWeight: 600,
                  color: kpis.average_order_value.comparison.direction >= 0 ? '#10b981' : '#ef4444'
                }}>
                  {kpis.average_order_value.comparison.direction > 0 && <TrendingUp size={12} />}
                  {kpis.average_order_value.comparison.direction < 0 && <TrendingDown size={12} />}
                  {kpis.average_order_value.comparison.direction === 0 && <Minus size={12} />}
                  {kpis.average_order_value.comparison.percent > 0 ? `+${kpis.average_order_value.comparison.percent}%` : `${kpis.average_order_value.comparison.percent}%`}
                </span>
              )}
              <span style={{ color: 'var(--text-secondary, #64748b)' }}>ticket average</span>
            </div>
          </div>

          {/* KPI 5: Table Occupancy */}
          <div style={{
            position: 'relative',
            backgroundColor: 'var(--surface, #ffffff)',
            borderRadius: 'var(--radius-lg, 8px)',
            border: '1px solid var(--border, #e2e8f0)',
            padding: '16px 18px',
            boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.05))',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: '#10B981' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-secondary, #64748b)' }}>Table Occupancy</span>
              <div style={{ width: 32, height: 32, borderRadius: '6px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <LayoutGrid size={17} />
              </div>
            </div>
            <div style={{ fontSize: '21px', fontWeight: 700, color: 'var(--text-main, #0f172a)', letterSpacing: '-0.02em' }}>
              {loading ? '...' : `${kpis?.table_occupancy?.rate || 0}%`}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', fontSize: '11.5px' }}>
              <span style={{
                display: 'inline-flex',
                padding: '1px 7px',
                borderRadius: '999px',
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                color: '#059669',
                fontWeight: 600
              }}>
                {kpis?.table_occupancy?.occupied_tables || 0} / {kpis?.table_occupancy?.total_tables || 0} Tables
              </span>
              <span style={{ color: 'var(--text-secondary, #64748b)' }}>dining floor</span>
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────── */}
        {/* 3. MIDDLE ROW: PRO X-Y AXIS SALES TREND & DONUT */}
        {/* ─────────────────────────────────────────────────────────── */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'minmax(0, 1.8fr) minmax(0, 1.1fr)', 
          gap: '20px', 
          marginBottom: '24px' 
        }}>
          {/* Left: Sales Performance Trend (Pro Cartesian X-Y Axis Chart) */}
          <div style={{
            backgroundColor: 'var(--surface, #ffffff)',
            borderRadius: 'var(--radius-lg, 8px)',
            border: '1px solid var(--border, #e2e8f0)',
            padding: '20px 22px',
            boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.05))',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Sales Performance Trend
                </h2>
                <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: 'var(--text-secondary, #64748b)' }}>
                  Grafik X-Y Axis: Bar volume pesanan & garis area omzet pendapatan
                </p>
              </div>
              
              {/* Granularity switch */}
              <div style={{
                display: 'inline-flex',
                padding: '2px',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-secondary, #f1f5f9)',
                border: '1px solid var(--border, #e2e8f0)'
              }}>
                {[
                  { id: 'auto', label: 'Auto' },
                  { id: 'hour', label: 'Per Jam' },
                  { id: 'day', label: 'Harian' },
                  { id: 'month', label: 'Bulanan' }
                ].map((g) => {
                  const active = granularity === g.id;
                  return (
                    <button
                      key={g.id}
                      onClick={() => setGranularity(g.id)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '5px',
                        fontSize: '11px',
                        fontWeight: active ? 600 : 500,
                        backgroundColor: active ? 'var(--surface, #ffffff)' : 'transparent',
                        color: active ? 'var(--text-main, #0f172a)' : 'var(--text-secondary, #64748b)',
                        boxShadow: active ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        cursor: 'pointer'
                      }}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cartesian SVG Chart with X-Y Axis & Horizontal Date Labels */}
            <div style={{ position: 'relative', width: '100%', height: '280px' }}>
              {chartPoints.length > 0 ? (
                <svg 
                  viewBox="0 0 900 280" 
                  style={{ width: '100%', height: '100%', overflow: 'visible' }}
                >
                  <defs>
                    {/* Area Gradient */}
                    <linearGradient id="trendAreaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F57C00" stopOpacity="0.28" />
                      <stop offset="90%" stopColor="#F57C00" stopOpacity="0.02" />
                    </linearGradient>

                    {/* Bar Gradient */}
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0284c7" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#0284c7" stopOpacity="0.3" />
                    </linearGradient>
                  </defs>

                  {/* ── 1. Y-AXIS HORIZONTAL GRID LINES & LABELS ── */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                    const y = 28 + (1 - ratio) * (225 - 28);
                    const val = Math.round(maxSales * ratio);
                    return (
                      <g key={`grid-${idx}`}>
                        {/* Horizontal guide line stretching from Y-axis to right */}
                        <line 
                          x1="85" 
                          y1={y} 
                          x2="865" 
                          y2={y} 
                          stroke="var(--border, #e2e8f0)" 
                          strokeDasharray={ratio === 0 ? "none" : "3,3"} 
                          strokeWidth="1" 
                        />
                        {/* Y-Axis tick mark */}
                        <line
                          x1="78"
                          y1={y}
                          x2="85"
                          y2={y}
                          stroke="var(--text-secondary, #64748b)"
                          strokeWidth="1.5"
                        />
                        {/* Y-Axis currency text label */}
                        <text 
                          x="72" 
                          y={y + 3.5} 
                          textAnchor="end" 
                          fontSize="10.5" 
                          fontWeight="600"
                          fill="var(--text-secondary, #64748b)"
                          fontFamily="sans-serif"
                        >
                          {formatYValue(val)}
                        </text>
                      </g>
                    );
                  })}

                  {/* ── 2. SOLID Y-AXIS & X-AXIS COORDINATE LINES ── */}
                  {/* Y-Axis Vertical Line */}
                  <line 
                    x1="85" 
                    y1="22" 
                    x2="85" 
                    y2="225" 
                    stroke="var(--text-secondary, #64748b)" 
                    strokeWidth="2" 
                  />
                  {/* Y-Axis Top Arrow Cap */}
                  <path 
                    d="M 81 28 L 85 22 L 89 28" 
                    fill="none" 
                    stroke="var(--text-secondary, #64748b)" 
                    strokeWidth="2" 
                  />
                  {/* Y-Axis Header Title */}
                  <text
                    x="85"
                    y="14"
                    textAnchor="start"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="var(--text-secondary, #64748b)"
                    fontFamily="sans-serif"
                    letterSpacing="0.05em"
                  >
                    REVENUE (IDR)
                  </text>

                  {/* X-Axis Horizontal Line */}
                  <line 
                    x1="85" 
                    y1="225" 
                    x2="870" 
                    y2="225" 
                    stroke="var(--text-secondary, #64748b)" 
                    strokeWidth="2" 
                  />
                  {/* X-Axis Right Arrow Cap */}
                  <path 
                    d="M 864 221 L 870 225 L 864 229" 
                    fill="none" 
                    stroke="var(--text-secondary, #64748b)" 
                    strokeWidth="2" 
                  />

                  {/* ── 3. UNDERLYING BAR CHART COLUMNS ── */}
                  {chartPoints.map((pt) => {
                    const isHovered = hoveredPointIndex === pt.idx;
                    return (
                      <rect
                        key={`bar-${pt.idx}`}
                        x={pt.x - pt.barWidth / 2}
                        y={pt.barY}
                        width={pt.barWidth}
                        height={Math.max(2, pt.barHeight)}
                        rx="3"
                        fill={isHovered ? "#ea580c" : "url(#barGradient)"}
                        style={{ transition: 'all 0.15s ease', cursor: 'pointer' }}
                        onMouseEnter={() => setHoveredPointIndex(pt.idx)}
                        onMouseLeave={() => setHoveredPointIndex(null)}
                      />
                    );
                  })}

                  {/* ── 4. TRANSLUCENT AREA GRADIENT UNDER THE LINE ── */}
                  {areaPath && (
                    <path
                      d={areaPath}
                      fill="url(#trendAreaGradient)"
                      style={{ pointerEvents: 'none' }}
                    />
                  )}

                  {/* ── 5. CONNECTED CONTINUOUS LINE CHART ── */}
                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#F57C00"
                      strokeWidth="2.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ pointerEvents: 'none' }}
                    />
                  )}

                  {/* ── 6. CONNECTED CIRCULAR DOTS & HORIZONTAL DATE TICKS ── */}
                  {chartPoints.map((pt) => {
                    const isHovered = hoveredPointIndex === pt.idx;
                    return (
                      <g 
                        key={`pt-${pt.idx}`}
                        onMouseEnter={() => setHoveredPointIndex(pt.idx)}
                        onMouseLeave={() => setHoveredPointIndex(null)}
                        style={{ cursor: 'pointer' }}
                      >
                        {/* Hover Pulse Halo */}
                        {isHovered && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r="8"
                            fill="rgba(245, 124, 0, 0.25)"
                          />
                        )}
                        {/* Dot on line */}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? 5.5 : 3.75}
                          fill="#ffffff"
                          stroke="#F57C00"
                          strokeWidth="2.5"
                          style={{ transition: 'all 0.15s ease' }}
                        />

                        {/* X-Axis Tick Mark and Strict Horizontal Date Label (Non-overlapping) */}
                        {pt.showLabel && (
                          <g>
                            <line
                              x1={pt.x}
                              y1="225"
                              x2={pt.x}
                              y2="231"
                              stroke="var(--text-secondary, #64748b)"
                              strokeWidth="1.5"
                            />
                            <text
                              x={pt.x}
                              y="248"
                              textAnchor="middle"
                              fontSize="10.5"
                              fontWeight={isHovered ? "700" : "500"}
                              fill={isHovered ? "var(--text-main, #0f172a)" : "var(--text-secondary, #64748b)"}
                              fontFamily="sans-serif"
                            >
                              {pt.label}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* X-Axis Bottom Right Title */}
                  <text
                    x="865"
                    y="266"
                    textAnchor="end"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="var(--text-secondary, #64748b)"
                    fontFamily="sans-serif"
                    letterSpacing="0.05em"
                  >
                    TANGGAL / PERIODE →
                  </text>
                </svg>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary, #64748b)', fontSize: '13px' }}>
                  Tidak ada data tren penjualan untuk periode ini
                </div>
              )}

              {/* Floating Tooltip Box on Point Hover */}
              {hoveredPointIndex !== null && chartPoints[hoveredPointIndex] && (
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  right: '16px',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  padding: '8px 14px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
                  pointerEvents: 'none',
                  zIndex: 10
                }}>
                  <div style={{ color: '#94a3b8', fontSize: '11px', marginBottom: '2px' }}>
                    {chartPoints[hoveredPointIndex].label}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '14px', color: '#F57C00' }}>
                    Rp {chartPoints[hoveredPointIndex].sales.toLocaleString('id-ID')}
                  </div>
                  <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
                    Volume: {chartPoints[hoveredPointIndex].orders} Pesanan
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Order Distribution by Status (Thick & Large Donut Chart) */}
          <div style={{
            backgroundColor: 'var(--surface, #ffffff)',
            borderRadius: 'var(--radius-lg, 8px)',
            border: '1px solid var(--border, #e2e8f0)',
            padding: '20px 22px',
            boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.05))',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ marginBottom: '14px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                Order Distribution by Status
              </h2>
              <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: 'var(--text-secondary, #64748b)' }}>
                Rincian tahapan antrean dapur & penyajian
              </p>
            </div>

            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {data?.order_status_distribution?.items ? (
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '170px minmax(0, 1fr)', 
                  gap: '20px', 
                  alignItems: 'center',
                  width: '100%' 
                }}>
                  {/* Thick & Large SVG Donut Chart */}
                  <div style={{ position: 'relative', width: '160px', height: '160px', margin: '0 auto' }}>
                    <svg viewBox="0 0 160 160" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                      {/* Base Track */}
                      <circle
                        cx="80"
                        cy="80"
                        r="58"
                        fill="transparent"
                        stroke="var(--bg-secondary, #f1f5f9)"
                        strokeWidth="22"
                      />
                      {/* Proportional Segments */}
                      {pieSegments.map((seg) => (
                        <circle
                          key={seg.id}
                          cx="80"
                          cy="80"
                          r="58"
                          fill="transparent"
                          stroke={seg.color}
                          strokeWidth="22"
                          strokeDasharray={seg.strokeDasharray}
                          strokeDashoffset={seg.strokeDashoffset}
                          strokeLinecap="butt"
                          style={{ transition: 'all 0.3s ease' }}
                        />
                      ))}
                    </svg>

                    {/* Donut Center Label: Large Number + Exact "TOTAL" */}
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      pointerEvents: 'none'
                    }}>
                      <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-main, #0f172a)', lineHeight: 1.1 }}>
                        {data.order_status_distribution.total}
                      </div>
                      <div style={{ 
                        fontSize: '11px', 
                        color: 'var(--text-secondary, #64748b)', 
                        fontWeight: 700, 
                        letterSpacing: '0.08em', 
                        marginTop: '3px' 
                      }}>
                        TOTAL
                      </div>
                    </div>
                  </div>

                  {/* Status Legend Breakdown */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {data.order_status_distribution.items.map((st) => {
                      const total = data.order_status_distribution.total || 1;
                      const pct = Math.round((st.value / total) * 100);
                      return (
                        <div key={st.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12.5px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: st.color, flexShrink: 0 }} />
                            <span style={{ color: 'var(--text-main, #0f172a)', fontWeight: 500 }}>{st.label}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>{st.value}</span>
                            <span style={{ color: 'var(--text-secondary, #64748b)', fontSize: '11.5px', width: '34px', textAlign: 'right' }}>
                              {pct}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary, #64748b)', fontSize: '13px' }}>
                  Tidak ada data pesanan
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────── */}
        {/* 4. BOTTOM OPERATIONS ROW: TOP PRODUCTS & LOW STOCK ALERTS */}
        {/* ─────────────────────────────────────────────────────────── */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', 
          gap: '20px', 
          marginBottom: '28px' 
        }}>
          {/* Left: Top Selling Products */}
          <div style={{
            backgroundColor: 'var(--surface, #ffffff)',
            borderRadius: 'var(--radius-lg, 8px)',
            border: '1px solid var(--border, #e2e8f0)',
            padding: '20px 22px',
            boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.05))'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Top Selling Menu Items
                </h2>
                <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: 'var(--text-secondary, #64748b)' }}>
                  Peringkat berdasarkan volume pesanan & omzet kotor
                </p>
              </div>
              <span style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: '6px',
                backgroundColor: 'rgba(245, 124, 0, 0.1)',
                color: '#d97706'
              }}>
                Top 5 Items
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {data?.top_selling_products && data.top_selling_products.length > 0 ? (
                data.top_selling_products.map((p, idx) => {
                  const fillWidth = Math.round((p.total_quantity / maxProductQty) * 100);
                  const rankColors = ['#EAB308', '#94A3B8', '#CD7F32'];
                  const badgeColor = rankColors[idx] || 'var(--text-secondary, #64748b)';

                  return (
                    <div
                      key={p.id || idx}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border, #f1f5f9)',
                        backgroundColor: 'var(--surface, #ffffff)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '6px',
                            backgroundColor: `${badgeColor}18`,
                            color: badgeColor,
                            fontSize: '12px',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            {idx + 1}
                          </span>
                          <span style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                            {p.name}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px' }}>
                          <span style={{ color: 'var(--text-secondary, #64748b)' }}>
                            <strong>{p.total_quantity}</strong> terjual
                          </span>
                          <strong style={{ color: 'var(--text-main, #0f172a)' }}>
                            Rp {p.total_sales.toLocaleString('id-ID')}
                          </strong>
                        </div>
                      </div>

                      {/* Progress Bar Fill */}
                      <div style={{ width: '100%', height: '4px', borderRadius: '999px', backgroundColor: 'var(--bg-secondary, #f1f5f9)', overflow: 'hidden' }}>
                        <div style={{ width: `${fillWidth}%`, height: '100%', borderRadius: '999px', backgroundColor: '#F57C00' }} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary, #64748b)', fontSize: '13px' }}>
                  Belum ada transaksi menu tercatat
                </div>
              )}
            </div>
          </div>

          {/* Right: Low Stock Alerts */}
          <div style={{
            backgroundColor: 'var(--surface, #ffffff)',
            borderRadius: 'var(--radius-lg, 8px)',
            border: '1px solid var(--border, #e2e8f0)',
            padding: '20px 22px',
            boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.05))'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Low Stock Inventory Alerts
                </h2>
                <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: 'var(--text-secondary, #64748b)' }}>
                  Bahan baku resep BOM mendekati atau di bawah batas minimum
                </p>
              </div>
              <span style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: '6px',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                <AlertTriangle size={12} />
                {data?.low_stock_alerts?.length || 0} Alerts
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {data?.low_stock_alerts && data.low_stock_alerts.length > 0 ? (
                data.low_stock_alerts.map((ing) => (
                  <div
                    key={ing.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid var(--border, #f1f5f9)',
                      backgroundColor: ing.out_of_stock ? 'rgba(239, 68, 68, 0.03)' : 'var(--surface, #ffffff)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: 32,
                        height: 32,
                        borderRadius: '8px',
                        backgroundColor: ing.out_of_stock ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                        color: ing.out_of_stock ? '#ef4444' : '#d97706',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {ing.out_of_stock ? <AlertCircle size={16} /> : <AlertTriangle size={16} />}
                      </div>
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                          {ing.name}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary, #64748b)' }}>
                          SKU: {ing.sku} · Min threshold: {ing.minimum_stock} {ing.unit_code}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '3px 9px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: ing.out_of_stock ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.12)',
                        color: ing.out_of_stock ? '#dc2626' : '#b45309'
                      }}>
                        {ing.out_of_stock ? 'Out of Stock' : `${ing.current_stock} ${ing.unit_code} left`}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ padding: '24px', textAlign: 'center', color: '#10b981', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                  <CheckCircle2 size={16} /> Semua saldo stok bahan baku dalam kondisi aman
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────── */}
        {/* 5. CORE OPERATIONAL STATIONS QUICK ACCESS */}
        {/* ─────────────────────────────────────────────────────────── */}
        <div style={{ marginBottom: '16px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 14px 0', color: 'var(--text-main, #0f172a)' }}>
            Core Operational Modules & Quick Access
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
            {quickStations.map((st, idx) => {
              const Icon = st.icon;
              return (
                <Link
                  key={idx}
                  href={st.href}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 18px',
                    borderRadius: 'var(--radius-lg, 8px)',
                    backgroundColor: 'var(--surface, #ffffff)',
                    border: '1px solid var(--border, #e2e8f0)',
                    boxShadow: 'var(--shadow-subtle, 0 1px 2px rgba(0,0,0,0.04))',
                    textDecoration: 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '8px',
                      backgroundColor: st.bg,
                      color: st.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Icon size={20} />
                    </div>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                        {st.title}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary, #64748b)', marginTop: '2px' }}>
                        {st.desc}
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={15} style={{ color: 'var(--text-secondary, #94a3b8)', flexShrink: 0 }} />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

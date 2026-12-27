'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  BadgeDollarSign,
  CalendarCheck,
  CreditCard,
  Package,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from './components/SpaShell';
import {
  EmptyState,
  FeedbackBanner,
  KpiCard,
  KpiGrid,
  SectionCard,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  btnSmSecondaryCls,
} from './components/SpaPrimitives';
import { SpaBooking, extractErrorMessage, formatDateTime, formatIdr } from './components/spaTypes';

interface DailyKpi {
  date: string;
  omzet: number;
  net_service_revenue: number;
  retail_revenue: number;
  total_bookings: number;
  booking_status_breakdown: Record<string, number>;
  zero_revenue_sessions: number;
  therapist_occupancy_pct: number;
  commission_accrued: number;
  low_stock_count: number;
  low_stock_items: { id: string; sku: string; name: string; current_stock: number }[];
}

export default function SpaDashboardPage() {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, loadingOutlets, outletError, refreshOutlets } =
    useSpaOutlets();
  const [kpi, setKpi] = useState<DailyKpi | null>(null);
  const [recentBookings, setRecentBookings] = useState<SpaBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [k, b] = await Promise.all([
        api.get<DailyKpi>(`/spa-wellness/reports/daily-kpi/${selectedOutletId}`),
        api.get<SpaBooking[]>(`/spa-wellness/bookings?outlet_id=${selectedOutletId}&limit=10`),
      ]);
      setKpi(k);
      setRecentBookings(b || []);
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [selectedOutletId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <SpaShell
      title="Dashboard & KPI Operasional"
      subtitle={selectedOutlet ? `${selectedOutlet.name} (${selectedOutlet.timezone})` : 'Ringkasan harian outlet'}
      loading={loadingOutlets || loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={async () => {
              setLoading(true);
              setError(null);
              try {
                await api.post('/spa-wellness/seed', {});
                await refreshOutlets();
                await loadData();
              } catch (e) {
                setError(extractErrorMessage(e));
              } finally {
                setLoading(false);
              }
            }}
            className={btnSecondaryCls}
          >
            <Package size={14} /> Isi Data Sample
          </button>
          <Link href="/spa-wellness/availability" className={btnSecondaryCls}>Kalender terapis</Link>
          <Link href="/spa-wellness/cashier" className={btnSecondaryCls}>
            <CreditCard size={14} /> POS Spa & Salon
          </Link>
          <Link href="/spa-wellness/bookings" className={btnPrimaryCls}>
            <CalendarCheck size={14} /> Reservasi & Booking
          </Link>
        </div>
      }
    >
      <FeedbackBanner error={error || outletError} onClear={() => setError(null)} />

      <KpiGrid>
        <KpiCard
          label="Omzet Hari Ini (Net + Retail)"
          value={formatIdr(kpi?.omzet)}
          hint={`Service ${formatIdr(kpi?.net_service_revenue)} · Retail ${formatIdr(kpi?.retail_revenue)}`}
          icon={<TrendingUp size={16} />}
        />
        <KpiCard
          label="Okupansi Terapis"
          value={`${kpi?.therapist_occupancy_pct ?? 0}%`}
          hint={`${kpi?.total_bookings ?? 0} booking terjadwal · Sesi 0-Rp: ${kpi?.zero_revenue_sessions ?? 0}`}
          icon={<UserCheck size={16} />}
        />
        <KpiCard
          label="Komisi Terakru Hari Ini"
          value={formatIdr(kpi?.commission_accrued)}
          hint="Ditahan H+3 sebelum eligible payout"
          icon={<BadgeDollarSign size={16} />}
        />
        <KpiCard
          label="Stok Di Bawah Minimum"
          value={kpi?.low_stock_count ?? 0}
          hint="Item perlu restock / opname"
          icon={<AlertTriangle size={16} />}
        />
      </KpiGrid>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, alignItems: 'start' }}>
        <SectionCard
          title={`Booking Terbaru (${recentBookings.length})`}
          subtitle="10 transaksi booking terakhir dengan pemisahan status layanan & pembayaran"
          icon={<CalendarCheck size={14} />}
          flushTable
          action={
            <Link href="/spa-wellness/bookings" className={btnSmSecondaryCls}>
              Lihat Semua
            </Link>
          }
          footer={<span style={{ fontSize: 11 }}>Menampilkan {recentBookings.length} booking terbaru</span>}
        >
          {recentBookings.length === 0 ? (
            <EmptyState message="Belum ada booking pada outlet ini. Buat customer & booking dari menu Operasional." />
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ minWidth: 160 }}>No. Booking & Jenis</th>
                  <th style={{ minWidth: 150 }}>Jadwal Mulai</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Layanan</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Pembayaran</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Tagihan Total</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                        {b.booking_number}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{b.session_type}</div>
                    </td>
                    <td>{formatDateTime(b.scheduled_start)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <StatusBadge status={b.service_status} />
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <StatusBadge status={b.payment_status} />
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatIdr(b.snapshot_total_payable)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <SectionCard title="Breakdown Status Hari Ini" icon={<Activity size={14} />}>
            {!kpi || Object.keys(kpi.booking_status_breakdown || {}).length === 0 ? (
              <EmptyState message="Belum ada aktivitas booking hari ini." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {Object.entries(kpi.booking_status_breakdown).map(([status, count]) => (
                  <div
                    key={status}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <StatusBadge status={status} />
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{count}</span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Stok Menipis"
            icon={<Package size={14} />}
            action={
              <Link href="/spa-wellness/inventory" className={btnSmSecondaryCls}>
                Kelola Stok
              </Link>
            }
          >
            {!kpi || kpi.low_stock_items.length === 0 ? (
              <EmptyState message="Semua item stok aman di atas minimum." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {kpi.low_stock_items.map((i) => (
                  <div
                    key={i.id}
                    className="erp-card"
                    style={{
                      padding: '8px 12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 12,
                    }}
                  >
                    <div>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{i.sku}</span>{' '}
                      <span>— {i.name}</span>
                    </div>
                    <span className="chip chip-warning">{i.current_stock}</span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </SpaShell>
  );
}

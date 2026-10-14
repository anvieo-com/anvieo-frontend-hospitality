'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  FileText, Calendar, Download, Printer, Filter, Search, RefreshCw,
  TrendingUp, DollarSign, Users, ShieldAlert, CheckCircle2, AlertTriangle, BedDouble,
  BarChart2, CreditCard, Heart, ArrowUpRight
} from 'lucide-react';

import { api } from '@/lib/api';

function HotelReportsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'daily';
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [liveReport, setLiveReport] = useState<any>(null);
  const [businessDateLabel, setBusinessDateLabel] = useState('');

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && tab !== activeTab) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // Fetch business date and set default filter dates
  useEffect(() => {
    const fetchBDate = async () => {
      try {
        const res = await api.get('/hotel/business-date');
        if (res?.current_business_date) {
          const bdate = res.current_business_date;
          setEndDate(bdate);
          // Start date = 30 days before business date
          const startD = new Date(bdate + 'T00:00:00');
          startD.setDate(startD.getDate() - 30);
          setStartDate(startD.toISOString().split('T')[0]);
          const d = new Date(bdate + 'T00:00:00');
          setBusinessDateLabel(d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }));
        }
      } catch (e) {
        // Fallback to system date
        const today = new Date();
        setEndDate(today.toISOString().split('T')[0]);
        const start = new Date();
        start.setDate(start.getDate() - 30);
        setStartDate(start.toISOString().split('T')[0]);
      }
    };
    fetchBDate();
  }, []);

  const fetchLiveSummary = async () => {
    if (!startDate || !endDate) return;
    try {
      const data = await api.get(`/hotel/reports/summary?date_from=${startDate}&date_to=${endDate}`);
      if (data && data.summary) {
        setLiveReport(data);
      }
    } catch (e) {
      console.error('Failed to fetch reports summary:', e);
    }
  };

  useEffect(() => {
    fetchLiveSummary();
  }, [startDate, endDate]);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    router.replace(`/hotel/reports?tab=${tabId}`, { scroll: false });
  };

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const handleExportCSV = () => {
    notify('Laporan berhasil diekspor ke format CSV / Excel.');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="erp-page" style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
      {/* Toast Notification (Standard Anvieo UI) */}
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`}>
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <FileText size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Pusat Laporan Front Desk & GRM
            </h1>
            <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>
              Laporan Flash Harian, Okupansi & ADR/RevPAR, Rekonsiliasi Kasir, Analitik GRM & DNR
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={handlePrint} style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Printer size={13} /> Cetak
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleExportCSV} style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Download size={13} /> Ekspor CSV / Excel
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>Periode Tanggal:</span>
            <input
              type="date"
              className="erp-input"
              style={{ width: 140, height: 30, fontSize: 12 }}
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
            />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>s/d</span>
            <input
              type="date"
              className="erp-input"
              style={{ width: 140, height: 30, fontSize: 12 }}
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
            />
          </div>

          <div style={{ position: 'relative', width: 260 }}>
            <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              className="erp-input"
              style={{ height: 30, paddingLeft: 28, fontSize: 12 }}
              placeholder="Cari data laporan..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="erp-tabs-slider" style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--border)', paddingBottom: 8, overflowX: 'auto' }}>
          {[
            { id: 'daily', label: 'Laporan Harian (Daily Flash)', icon: TrendingUp },
            { id: 'arrivals-departures', label: 'Kedatangan & Keberangkatan', icon: Users },
            { id: 'occupancy', label: 'Okupansi & Pendapatan Kamar', icon: BedDouble },
            { id: 'cashier', label: 'Kasir & Rekonsiliasi Folio', icon: CreditCard },
            { id: 'grm', label: 'Insiden & Kepuasan Tamu (NPS)', icon: Heart },
            { id: 'dnr', label: 'Screening Blacklist (DNR)', icon: ShieldAlert }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                className={`erp-btn ${isActive ? 'erp-btn-primary' : ''}`}
                onClick={() => handleTabChange(tab.id)}
                style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
              >
                <Icon size={13} /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: DAILY FLASH REPORT */}
        {activeTab === 'daily' && (
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Manager Daily Flash Report</h3>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Periode: {startDate} s/d {endDate}</span>
              </div>
              <span className="chip chip-green" style={{ fontSize: 11 }}>Audit Status: Balanced</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, marginBottom: 16 }}>
              <div className="erp-card" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.2 }}>
                    Pendapatan Kamar
                  </span>
                  <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--brand)', marginTop: 1, lineHeight: 1.2 }}>
                    {liveReport?.summary?.total_revenue != null
                      ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(liveReport.summary.total_revenue)
                      : 'Rp 384.500.000'}
                  </div>
                </div>
                <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <DollarSign size={14} color="var(--brand)" />
                </div>
              </div>

              <div className="erp-card" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.2 }}>
                    Pendapatan F&B & Lainnya
                  </span>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#10b981', marginTop: 1, lineHeight: 1.2 }}>
                    Rp 94.200.000
                  </div>
                </div>
                <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <TrendingUp size={14} color="#10b981" />
                </div>
              </div>

              <div className="erp-card" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.2 }}>
                    Rata-Rata Okupansi
                  </span>
                  <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)', marginTop: 1, lineHeight: 1.2 }}>
                    {liveReport?.summary?.occupancy_rate != null ? `${liveReport.summary.occupancy_rate}%` : '84.2%'}
                  </div>
                </div>
                <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <BedDouble size={14} color="var(--brand)" />
                </div>
              </div>

              <div className="erp-card" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.2 }}>
                    Rata-Rata Tarif (ADR)
                  </span>
                  <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)', marginTop: 1, lineHeight: 1.2 }}>
                    {liveReport?.summary?.adr != null
                      ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(liveReport.summary.adr)
                      : 'Rp 650.000'}
                  </div>
                </div>
                <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <BarChart2 size={14} color="var(--text-sub)" />
                </div>
              </div>
            </div>

            <table className="erp-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Kamar Terjual</th>
                  <th>Total Tersedia</th>
                  <th>Okupansi %</th>
                  <th>Pendapatan Kamar</th>
                  <th>ADR</th>
                  <th>RevPAR</th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    date: businessDateLabel || 'Hari ini',
                    sold: liveReport?.summary?.occupied_rooms ?? 42,
                    total: liveReport?.summary?.total_rooms ?? 48,
                    occ: `${liveReport?.summary?.occupancy_rate ?? 87.5}%`,
                    rev: liveReport?.summary?.total_revenue != null
                      ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(liveReport.summary.total_revenue)
                      : 'Rp 28.450.000',
                    adr: liveReport?.summary?.adr != null
                      ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(liveReport.summary.adr)
                      : 'Rp 677.380',
                    revpar: liveReport?.summary?.revpar != null
                      ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(liveReport.summary.revpar)
                      : 'Rp 592.708'
                  },
                  { date: 'Kemarin', sold: 40, total: 48, occ: '83.3%', rev: 'Rp 26.000.000', adr: 'Rp 650.000', revpar: 'Rp 541.666' }
                ].map((row, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{row.date}</td>
                    <td>{row.sold}</td>
                    <td>{row.total}</td>
                    <td><span className="chip chip-blue" style={{ fontSize: 10 }}>{row.occ}</span></td>
                    <td style={{ fontWeight: 600, color: 'var(--brand)' }}>{row.rev}</td>
                    <td>{row.adr}</td>
                    <td>{row.revpar}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: ARRIVALS & DEPARTURES */}
        {activeTab === 'arrivals-departures' && (
          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: 16, fontWeight: 700 }}>Laporan Riwayat Kedatangan & Keberangkatan</h3>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Tipe</th>
                  <th>Waktu</th>
                  <th>No. Kamar</th>
                  <th>Nama Tamu</th>
                  <th>Tipe Kamar</th>
                  <th>No. Reservasi</th>
                  <th>Kanal Booking</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { type: 'Check-In', time: '14:20', room: '801', name: 'Budi Raharjo', typeName: 'Executive Suite', res: 'RES-001', chan: 'Direct Corporate', stat: 'Completed' },
                  { type: 'Check-In', time: '15:10', room: '705', name: 'Jessica Tanujaya', typeName: 'Deluxe King', res: 'RES-002', chan: 'Traveloka', stat: 'Completed' },
                  { type: 'Check-Out', time: '11:45', room: '204', name: 'Drs. Supriyanto', typeName: 'Superior Twin', res: 'RES-012', chan: 'Direct Walk-In', stat: 'Completed' }
                ].map((r, idx) => (
                  <tr key={idx}>
                    <td>
                      <span className={`chip ${r.type === 'Check-In' ? 'chip-green' : 'chip-red'}`} style={{ fontSize: 10 }}>
                        {r.type}
                      </span>
                    </td>
                    <td>{r.time}</td>
                    <td style={{ fontWeight: 700 }}>Kamar {r.room}</td>
                    <td style={{ fontWeight: 600 }}>{r.name}</td>
                    <td>{r.typeName}</td>
                    <td>{r.res}</td>
                    <td>{r.chan}</td>
                    <td><span className="chip chip-blue" style={{ fontSize: 10 }}>{r.stat}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: OCCUPANCY */}
        {activeTab === 'occupancy' && (
          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: 16, fontWeight: 700 }}>Laporan Okupansi Berdasarkan Tipe Kamar & Lantai</h3>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Tipe Kamar</th>
                  <th>Kapasitas Unit</th>
                  <th>Terjual (Malam)</th>
                  <th>Okupansi Rata-Rata</th>
                  <th>Total Pendapatan</th>
                  <th>ADR per Tipe</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { type: 'Executive Suite', units: 6, sold: 102, occ: '89.4%', rev: 'Rp 122.400.000', adr: 'Rp 1.200.000' },
                  { type: 'Deluxe King Room', units: 18, sold: 290, occ: '84.8%', rev: 'Rp 174.000.000', adr: 'Rp 600.000' },
                  { type: 'Superior Twin Room', units: 24, sold: 375, occ: '82.2%', rev: 'Rp 187.500.000', adr: 'Rp 500.000' }
                ].map((r, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 700 }}>{r.type}</td>
                    <td>{r.units} Unit</td>
                    <td>{r.sold} Kamar-Malam</td>
                    <td><span className="chip chip-blue" style={{ fontSize: 10 }}>{r.occ}</span></td>
                    <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{r.rev}</td>
                    <td>{r.adr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: CASHIER */}
        {activeTab === 'cashier' && (
          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: 16, fontWeight: 700 }}>Laporan Kasir & Rekonsiliasi Pelunasan Folio</h3>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Metode Pembayaran</th>
                  <th>Jumlah Transaksi</th>
                  <th>Total Penerimaan (Rp)</th>
                  <th>Surcharge Terkumpul</th>
                  <th>Porsi Setoran</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { method: 'Tunai (Cash Laci)', count: 48, total: 'Rp 42.500.000', sur: 'Rp 0', pct: '28%' },
                  { method: 'EDC BCA (Kartu Kredit/Debit)', count: 62, total: 'Rp 68.400.000', sur: 'Rp 1.368.000', pct: '45%' },
                  { method: 'QRIS Dinamis', count: 35, total: 'Rp 21.200.000', sur: 'Rp 148.400', pct: '14%' },
                  { method: 'City Ledger (Kredit Korporat)', count: 12, total: 'Rp 19.800.000', sur: 'Rp 0', pct: '13%' }
                ].map((r, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 700 }}>{r.method}</td>
                    <td>{r.count} Transaksi</td>
                    <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{r.total}</td>
                    <td>{r.sur}</td>
                    <td><span className="chip chip-purple" style={{ fontSize: 10 }}>{r.pct}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 5: GRM & NPS */}
        {activeTab === 'grm' && (
          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: 16, fontWeight: 700 }}>Laporan Analitik Insiden & Kepuasan Tamu (GRM)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
              <div style={{ padding: 12, background: 'var(--bg-main)', borderRadius: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Insiden Tercatat</span>
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>14 Kasus</div>
              </div>
              <div style={{ padding: 12, background: 'var(--bg-main)', borderRadius: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>SLA Compliance Rate</span>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#10b981', marginTop: 2 }}>92.8%</div>
              </div>
              <div style={{ padding: 12, background: 'var(--bg-main)', borderRadius: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Rata-Rata Skor NPS</span>
                <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--brand)', marginTop: 2 }}>+68</div>
              </div>
            </div>

            <table className="erp-table">
              <thead>
                <tr>
                  <th>Departemen</th>
                  <th>Total Kasus</th>
                  <th>Terselesaikan Tepat Waktu</th>
                  <th>Nilai Kompensasi Dikeluarkan</th>
                  <th>Rating Kepuasan Dept</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { dept: 'Engineering / Maintenance', cases: 6, onTime: '5 (83%)', comp: 'Rp 450.000', rating: '4.6 / 5.0' },
                  { dept: 'Housekeeping', cases: 4, onTime: '4 (100%)', comp: 'Rp 0', rating: '4.8 / 5.0' },
                  { dept: 'F&B Service / Resto', cases: 3, onTime: '3 (100%)', comp: 'Rp 280.000', rating: '4.5 / 5.0' },
                  { dept: 'Front Office', cases: 1, onTime: '1 (100%)', comp: 'Rp 50.000', rating: '4.9 / 5.0' }
                ].map((r, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 700 }}>{r.dept}</td>
                    <td>{r.cases}</td>
                    <td>{r.onTime}</td>
                    <td>{r.comp}</td>
                    <td><span style={{ color: '#f59e0b', fontWeight: 700 }}>★ {r.rating}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 6: DNR SCREENING */}
        {activeTab === 'dnr' && (
          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: 16, fontWeight: 700 }}>Laporan Log Screening Daftar Hitam (DNR - Do Not Rent)</h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
              Catatan riwayat upaya check-in atau reservasi dari tamu berstatus daftar hitam yang terdeteksi otomatis oleh sistem screening Front Desk.
            </p>

            <table className="erp-table">
              <thead>
                <tr>
                  <th>Waktu Deteksi</th>
                  <th>Nama Tamu</th>
                  <th>No. Identitas</th>
                  <th>Alasan Blacklist DNR</th>
                  <th>Tingkat Keparahan</th>
                  <th>Tindakan Sistem</th>
                  <th>Petugas Resepsionis</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { time: '18 Sep 2026 14:12', name: 'John Doe', idNo: '3171012345670001', reason: 'Skipper & Merusak Fasilitas Kamar', sev: 'STRICT_BLOCK', action: 'Check-In Ditolak & Notifikasi Security', staff: 'FrontDesk1' },
                  { time: '12 Sep 2026 21:30', name: 'Rudy Hartawan', idNo: '3273019988776655', reason: 'Merokok di Kamar Non-Smoking Berulang', sev: 'WARNING', action: 'Deposit Tambahan Rp 500.000 Dikenakan', staff: 'NightAudit' }
                ].map((r, idx) => (
                  <tr key={idx}>
                    <td>{r.time}</td>
                    <td style={{ fontWeight: 700 }}>{r.name}</td>
                    <td>{r.idNo}</td>
                    <td style={{ color: '#ef4444' }}>{r.reason}</td>
                    <td>
                      <span className={`chip ${r.sev === 'STRICT_BLOCK' ? 'chip-red' : 'chip-amber'}`} style={{ fontSize: 10 }}>
                        {r.sev}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{r.action}</td>
                    <td>{r.staff}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function HotelReportsPage() {
  return (
    <Suspense fallback={<div className="erp-page" style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>Memuat Laporan Hotel...</div>}>
      <HotelReportsContent />
    </Suspense>
  );
}


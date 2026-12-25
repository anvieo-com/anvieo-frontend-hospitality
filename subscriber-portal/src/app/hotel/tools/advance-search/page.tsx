'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Search, RefreshCw, Download, Filter, User, BedDouble,
  FileText, Calendar, Building2, Phone, Mail, CreditCard,
  CheckCircle, AlertCircle, Eye, ExternalLink, RotateCcw,
  Sparkles, ShieldCheck, MapPin
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import ToolsUtilitiesNavTabs from '@/components/hotel/ToolsUtilitiesNavTabs';

interface GuestSearchResult {
  id: string;
  reservation_id?: string;
  folio_id?: string;
  folio_no?: string;
  reservation_no?: string;
  guest_id?: string;
  guest_name: string;
  phone?: string;
  email?: string;
  id_number?: string;
  room_number?: string;
  room_type_name?: string;
  status: string;
  arrival_date?: string;
  departure_date?: string;
  vip_status?: string;
  company?: string;
  total_charges: number;
  total_payments: number;
  balance: number;
  city?: string;
  country?: string;
  notes?: string;
}

export default function AdvanceSearchPage() {
  const [results, setResults] = useState<GuestSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Search Criteria State
  const [filters, setFilters] = useState({
    keyword: '',
    guest_name: '',
    room_number: '',
    reservation_no: '',
    phone: '',
    email: '',
    id_number: '',
    vip_status: 'all',
    arrival_from: '',
    arrival_to: '',
    departure_from: '',
    departure_to: '',
    company: '',
    status: 'all',
    city: ''
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const executeSearch = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v && v !== 'all') params.append(k, v);
      });

      const res = await api.get(`/hotel/tools/advance-search?${params.toString()}`);
      if (Array.isArray(res)) {
        setResults(res);
      } else {
        setResults([]);
      }
      setHasSearched(true);
    } catch (err: any) {
      console.error('Advance search failed', err);
      notify('Gagal memuat hasil pencarian data tamu', false);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    // Initial fetch to load default list of guests
    executeSearch();
  }, []);

  const handleReset = () => {
    setFilters({
      keyword: '',
      guest_name: '',
      room_number: '',
      reservation_no: '',
      phone: '',
      email: '',
      id_number: '',
      vip_status: 'all',
      arrival_from: '',
      arrival_to: '',
      departure_from: '',
      departure_to: '',
      company: '',
      status: 'all',
      city: ''
    });
  };

  const exportCSV = () => {
    if (results.length === 0) {
      notify('Tidak ada data untuk diekspor', false);
      return;
    }
    const headers = ['No Reservasi', 'No Folio', 'Nama Tamu', 'Kamar', 'Status', 'Check-In', 'Check-Out', 'Telepon', 'Perusahaan', 'Total Tagihan', 'Saldo'];
    const rows = results.map(r => [
      `"${r.reservation_no || ''}"`,
      `"${r.folio_no || ''}"`,
      `"${r.guest_name || ''}"`,
      `"${r.room_number || ''}"`,
      `"${r.status || ''}"`,
      `"${r.arrival_date || ''}"`,
      `"${r.departure_date || ''}"`,
      `"${r.phone || ''}"`,
      `"${r.company || ''}"`,
      r.total_charges || 0,
      r.balance || 0
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Advance_Search_Tamu_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('Data berhasil diekspor ke CSV');
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const getStatusChip = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('in_house') || s === 'checked_in') return <span className="chip chip-success">In-House</span>;
    if (s.includes('reserved') || s === 'confirmed') return <span className="chip chip-info">Reserved</span>;
    if (s.includes('checked_out') || s === 'departed') return <span className="chip chip-purple">Checked-Out</span>;
    if (s.includes('cancel')) return <span className="chip chip-danger">Canceled</span>;
    return <span className="chip chip-warning">{status}</span>;
  };

  // KPI Calculations
  const totalFound = results.length;
  const inHouseCount = results.filter(r => (r.status || '').toLowerCase().includes('in_house') || r.status === 'checked_in').length;
  const totalBalance = results.reduce((acc, curr) => acc + (curr.balance || 0), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Mencari arsip tamu..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Pinned Top Bar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Search size={18} color="var(--brand)" />
            <span>Advance Search (Pencarian Tamu Komprehensif)</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Tools &middot; Cari data tamu berdasarkan fakta profil, riwayat reservasi, tagihan folio, dan status kamar
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={executeSearch} title="Muat Ulang Data">
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="erp-btn" onClick={exportCSV}>
            <Download size={14} /> Export CSV
          </button>
          <button className="erp-btn erp-btn-primary" onClick={executeSearch}>
            <Search size={14} /> Eksekusi Pencarian
          </button>
        </div>
      </div>

      {/* Scrollable Content Body */}
      <div className="erp-scroll">
        <ToolsUtilitiesNavTabs />

        {/* KPI Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Tamu Ditemukan</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>{totalFound} Record</div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>Sesuai Kriteria Filter</div>
          </div>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Tamu In-House Aktif</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#10b981', marginTop: 4 }}>{inHouseCount} Tamu</div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Sedang Menginap di Kamar</div>
          </div>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Total Saldo / Piutang</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: totalBalance > 0 ? '#ef4444' : 'var(--text-main)', marginTop: 4 }}>
              {formatRupiah(totalBalance)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Akumulasi Tagihan Terbuka</div>
          </div>
        </div>

        {/* Detailed Search Criteria Form Box */}
        <div className="erp-card" style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
              <Filter size={15} color="var(--brand)" />
              <span>Parameter & Fakta Pencarian Tamu (Search Criteria)</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="erp-btn" style={{ height: 28, fontSize: 11 }} onClick={handleReset}>
                <RotateCcw size={12} /> Reset Filter
              </button>
              <button className="erp-btn erp-btn-primary" style={{ height: 28, fontSize: 11 }} onClick={executeSearch}>
                <Search size={12} /> Terapkan Filter
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div className="erp-field">
              <label className="erp-label">Kata Kunci Cepat</label>
              <input
                className="erp-input"
                placeholder="Nama, No Res, Telepon..."
                value={filters.keyword}
                onChange={e => setFilters({ ...filters, keyword: e.target.value })}
                onKeyDown={e => e.key === 'Enter' && executeSearch()}
              />
            </div>
            <div className="erp-field">
              <label className="erp-label">Nama Tamu</label>
              <input
                className="erp-input"
                placeholder="e.g. Budi Raharjo"
                value={filters.guest_name}
                onChange={e => setFilters({ ...filters, guest_name: e.target.value })}
                onKeyDown={e => e.key === 'Enter' && executeSearch()}
              />
            </div>
            <div className="erp-field">
              <label className="erp-label">Nomor Kamar</label>
              <input
                className="erp-input"
                placeholder="e.g. 801, 705"
                value={filters.room_number}
                onChange={e => setFilters({ ...filters, room_number: e.target.value })}
                onKeyDown={e => e.key === 'Enter' && executeSearch()}
              />
            </div>
            <div className="erp-field">
              <label className="erp-label">No. Reservasi / Folio</label>
              <input
                className="erp-input"
                placeholder="e.g. RSV-202610-001"
                value={filters.reservation_no}
                onChange={e => setFilters({ ...filters, reservation_no: e.target.value })}
                onKeyDown={e => e.key === 'Enter' && executeSearch()}
              />
            </div>

            <div className="erp-field">
              <label className="erp-label">No. Telepon / HP</label>
              <input
                className="erp-input"
                placeholder="0812..."
                value={filters.phone}
                onChange={e => setFilters({ ...filters, phone: e.target.value })}
                onKeyDown={e => e.key === 'Enter' && executeSearch()}
              />
            </div>
            <div className="erp-field">
              <label className="erp-label">Alamat Email</label>
              <input
                className="erp-input"
                placeholder="guest@mail.com"
                value={filters.email}
                onChange={e => setFilters({ ...filters, email: e.target.value })}
                onKeyDown={e => e.key === 'Enter' && executeSearch()}
              />
            </div>
            <div className="erp-field">
              <label className="erp-label">No. KTP / Paspor</label>
              <input
                className="erp-input"
                placeholder="NIK / No Identitas"
                value={filters.id_number}
                onChange={e => setFilters({ ...filters, id_number: e.target.value })}
                onKeyDown={e => e.key === 'Enter' && executeSearch()}
              />
            </div>
            <div className="erp-field">
              <label className="erp-label">Status VIP</label>
              <select
                className="erp-select"
                value={filters.vip_status}
                onChange={e => setFilters({ ...filters, vip_status: e.target.value })}
              >
                <option value="all">Semua Status VIP</option>
                <option value="REGULAR">Regular</option>
                <option value="VIP">VIP</option>
                <option value="VVIP">VVIP / President</option>
              </select>
            </div>

            <div className="erp-field">
              <label className="erp-label">Check-In Dari</label>
              <input
                type="date"
                className="erp-input"
                value={filters.arrival_from}
                onChange={e => setFilters({ ...filters, arrival_from: e.target.value })}
              />
            </div>
            <div className="erp-field">
              <label className="erp-label">Check-In Sampai</label>
              <input
                type="date"
                className="erp-input"
                value={filters.arrival_to}
                onChange={e => setFilters({ ...filters, arrival_to: e.target.value })}
              />
            </div>
            <div className="erp-field">
              <label className="erp-label">Perusahaan / Travel Agent</label>
              <input
                className="erp-input"
                placeholder="Nama PT / Agensi"
                value={filters.company}
                onChange={e => setFilters({ ...filters, company: e.target.value })}
                onKeyDown={e => e.key === 'Enter' && executeSearch()}
              />
            </div>
            <div className="erp-field">
              <label className="erp-label">Status Reservasi</label>
              <select
                className="erp-select"
                value={filters.status}
                onChange={e => setFilters({ ...filters, status: e.target.value })}
              >
                <option value="all">Semua Status</option>
                <option value="in_house">In-House (Menginap)</option>
                <option value="confirmed">Confirmed / Reserved</option>
                <option value="checked_out">Checked-Out</option>
                <option value="canceled">Canceled</option>
              </select>
            </div>
          </div>
        </div>

        {/* Primary Data Table */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', minHeight: 400 }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <User size={15} />
              <span>Hasil Pencarian Tamu & Transaksi ({results.length})</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Klik aksi untuk membuka lembar folio atau profil tamu 360
            </span>
          </div>

          <div style={{ overflowX: 'auto', flex: 1 }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 150 }}>Reservasi & Folio</th>
                  <th style={{ minWidth: 220 }}>Tamu & Kontak</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Kamar</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 180 }}>Periode Menginap</th>
                  <th style={{ width: 160 }}>Perusahaan & Kota</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Total Tagihan</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Saldo Folio</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {results.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: 50, color: 'var(--text-faint)' }}>
                      {hasSearched ? 'Tidak ada tamu yang cocok dengan kriteria pencarian.' : 'Gunakan filter di atas untuk memulai pencarian tamu.'}
                    </td>
                  </tr>
                ) : (
                  results.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                          {row.reservation_no || '-'}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', fontFamily: 'monospace' }}>
                          {row.folio_no || '-'}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 700, fontSize: 13 }}>{row.guest_name}</span>
                          {row.vip_status && row.vip_status !== 'REGULAR' && (
                            <span className="chip chip-purple" style={{ fontSize: 9, padding: '1px 5px' }}>
                              {row.vip_status}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2, display: 'flex', gap: 8 }}>
                          {row.phone && <span><Phone size={10} style={{ display: 'inline', marginRight: 2 }} />{row.phone}</span>}
                          {row.id_number && <span>ID: {row.id_number}</span>}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: 14 }}>
                          {row.room_number || '-'}
                        </span>
                        <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{row.room_type_name || ''}</div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {getStatusChip(row.status)}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        <div>{row.arrival_date || '-'}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>s/d {row.departure_date || '-'}</div>
                      </td>
                      <td style={{ fontSize: 12 }}>
                        <div style={{ fontWeight: 600 }}>{row.company || '-'}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{row.city || '-'}</div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        {formatRupiah(row.total_charges || 0)}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: (row.balance || 0) > 0 ? '#ef4444' : '#10b981' }}>
                        {formatRupiah(row.balance || 0)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                          <Link
                            href={row.folio_id ? `/hotel/folios?folio_id=${row.folio_id}` : '/hotel/folios'}
                            className="erp-btn-icon"
                            title="Buka Lembar Folio Kasir"
                          >
                            <CreditCard size={13} color="var(--brand)" />
                          </Link>
                          <Link
                            href={`/hotel/guests?search=${encodeURIComponent(row.guest_name)}`}
                            className="erp-btn-icon"
                            title="Buka Guest 360 Profile"
                          >
                            <Eye size={13} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="erp-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Menampilkan {results.length} data tamu terpilih
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="erp-btn" style={{ height: 26, fontSize: 11 }} onClick={exportCSV}>
                Download Ringkasan
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

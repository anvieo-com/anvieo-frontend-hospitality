'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Heart, Sparkles, AlertTriangle, MessageSquare, Star, Gift, User,
  Calendar, Clock, Shield, Search, RefreshCw, CheckCircle2, ChevronRight,
  Send, Phone, MapPin, Coffee, BedDouble, AlertCircle, ArrowUpRight, Plus, ExternalLink, Eye, Check
} from 'lucide-react';
import { api } from '@/lib/api';
import Link from 'next/link';
import DashboardSliderDrawer from '@/components/dashboard/DashboardSliderDrawer';

interface VIPGuest {
  id: string;
  name: string;
  salutation: string;
  vip_tier: 'VVIP' | 'VIP1' | 'VIP2' | 'REGULAR';
  room_number?: string;
  status: 'in_house' | 'expected_arrival' | 'checked_out';
  pillow_preference: string;
  bed_preference: string;
  special_request?: string;
  phone: string;
  ltv_revenue: number;
  total_stays: number;
}

interface IncidentItem {
  id: string;
  guest_name: string;
  room_number: string;
  department: 'FRONT_OFFICE' | 'HOUSEKEEPING' | 'FNB' | 'MAINTENANCE';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  sla_minutes_left: number;
  created_at: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
}

export default function GRMDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'vip' | 'incidents' | 'sentiment' | 'celebrations'>('vip');
  const [search, setSearch] = useState('');
  const [timeFilter, setTimeFilter] = useState<'today' | '7d' | 'mtd' | 'custom'>('today');
  const [customStart, setCustomStart] = useState('2026-11-01');
  const [customEnd, setCustomEnd] = useState('2026-11-23');
  const [appliedCustom, setAppliedCustom] = useState(false);
  const [expandedSection, setExpandedSection] = useState<'vip' | 'incidents' | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const handleApplyCustom = () => {
    setAppliedCustom(true);
    notify(`Filter rentang kustom diterapkan: ${customStart} s/d ${customEnd}`);
    setTimeout(() => setAppliedCustom(false), 2000);
  };

  // Mock initial data if API endpoints are bootstrapping
  const [vipGuests, setVipGuests] = useState<VIPGuest[]>([
    {
      id: 'g1',
      name: 'Budi Raharjo',
      salutation: 'Bapak',
      vip_tier: 'VVIP',
      room_number: '801',
      status: 'in_house',
      pillow_preference: 'Goose Feather (Bulu Angsa)',
      bed_preference: 'Orthopedic Firm',
      special_request: 'Sediakan buah segar lokal & majalah bisnis setiap pagi',
      phone: '081299887766',
      ltv_revenue: 34500000,
      total_stays: 14
    },
    {
      id: 'g2',
      name: 'Jessica Tanujaya',
      salutation: 'Ibu',
      vip_tier: 'VIP1',
      room_number: '705',
      status: 'expected_arrival',
      pillow_preference: 'Memory Foam',
      bed_preference: 'Plush Soft',
      special_request: 'Bebas late checkout s/d 15:00, non-smoking high floor',
      phone: '081122334455',
      ltv_revenue: 18200000,
      total_stays: 8
    },
    {
      id: 'g3',
      name: 'Prof. Dr. Irwan Hidayat',
      salutation: 'Prof.',
      vip_tier: 'VIP2',
      room_number: '602',
      status: 'in_house',
      pillow_preference: 'Bolster Dacron',
      bed_preference: 'King Bed Standard',
      special_request: 'Koran Kompas pagi & teh chamomile malam',
      phone: '081800112233',
      ltv_revenue: 11400000,
      total_stays: 5
    }
  ]);

  const [incidents, setIncidents] = useState<IncidentItem[]>([
    {
      id: 'inc-1',
      guest_name: 'Budi Raharjo',
      room_number: '801',
      department: 'MAINTENANCE',
      severity: 'CRITICAL',
      title: 'AC Kamar kurang dingin (Suhu bertahan di 26°C)',
      sla_minutes_left: 12,
      created_at: '10 menit yang lalu',
      status: 'IN_PROGRESS'
    },
    {
      id: 'inc-2',
      guest_name: 'Anita Wijaya',
      room_number: '412',
      department: 'HOUSEKEEPING',
      severity: 'MEDIUM',
      title: 'Tambahan handuk mandi belum terantar',
      sla_minutes_left: 45,
      created_at: '25 menit yang lalu',
      status: 'OPEN'
    },
    {
      id: 'inc-3',
      guest_name: 'Rian Pratama',
      room_number: '305',
      department: 'FNB',
      severity: 'HIGH',
      title: 'Pesanan Room Service terlambat >40 menit',
      sla_minutes_left: 8,
      created_at: '35 menit yang lalu',
      status: 'OPEN'
    }
  ]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [guestsRes, incidentsRes] = await Promise.all([
          api.get('/hotel/guests').catch(() => []),
          api.get('/hotel/incidents').catch(() => [])
        ]);

        if (Array.isArray(guestsRes) && guestsRes.length > 0) {
          const mappedVIPs: VIPGuest[] = guestsRes
            .filter((g: any) => g.vip_tier && g.vip_tier !== 'REGULAR')
            .map((g: any) => ({
              id: g.id,
              name: `${g.first_name || ''} ${g.last_name || ''}`.trim() || g.guest_code,
              salutation: g.salutation || 'Bpk/Ibu',
              vip_tier: g.vip_tier,
              room_number: '801',
              status: 'in_house',
              pillow_preference: g.preferences?.pillow || 'Goose Feather',
              bed_preference: g.preferences?.bed || 'Orthopedic Firm',
              special_request: g.notes || 'Pelayanan VVIP',
              phone: g.phone || '-',
              ltv_revenue: Number(g.total_revenue) || 0,
              total_stays: g.total_stays || 1
            }));
          if (mappedVIPs.length > 0) setVipGuests(mappedVIPs);
        }

        if (Array.isArray(incidentsRes) && incidentsRes.length > 0) {
          const mappedInc: IncidentItem[] = incidentsRes.map((i: any) => ({
            id: i.id,
            guest_name: i.guest_name || 'Tamu',
            room_number: i.room_number || '-',
            department: (i.category || 'MAINTENANCE') as any,
            severity: (i.priority || 'HIGH') as any,
            title: i.title || 'Insiden',
            sla_minutes_left: i.status === 'RESOLVED' ? 0 : 15,
            created_at: i.reported_at ? new Date(i.reported_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Hari ini',
            status: i.status as any
          }));
          setIncidents(mappedInc);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredVIPs = useMemo(() => {
    return vipGuests.filter(g =>
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      (g.room_number && g.room_number.includes(search))
    );
  }, [vipGuests, search]);

  return (
    <div className="erp-page" style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
      {/* Toast Notification */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}
        >
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderBottom: '1px solid var(--border)' }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
            GRM & Guest 360 Hub
          </h1>
          <p style={{ fontSize: 12, margin: '2px 0 0', color: 'var(--text-muted)' }}>
            Layanan VIP & Manajemen Insiden Tamu
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Time View Filter Buttons */}
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'today' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('today'); notify('Filter waktu: Hari Ini'); }}
            >
              Hari Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === '7d' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('7d'); notify('Filter waktu: 7 Hari'); }}
            >
              7 Hari
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('mtd'); notify('Filter waktu: Bulan Ini'); }}
            >
              Bulan Ini
            </button>
          </div>

          {/* Separator */}
          <div className="erp-filter-separator" />

          {/* Direct Date Range with Icon Apply */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              type="date"
              className="erp-input"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Mulai"
            />
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>–</span>
            <input
              type="date"
              className="erp-input"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Akhir"
            />
            <button
              type="button"
              className={`erp-btn-icon-apply ${appliedCustom ? 'applied' : ''}`}
              style={{ height: 28, width: 28 }}
              onClick={handleApplyCustom}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>

          <Link href="/hotel/grm/guests" className="erp-btn" style={{ height: 32, fontSize: 12 }}>
            Tamu 360
          </Link>
          <Link href="/hotel/grm/incidents" className="erp-btn" style={{ height: 32, fontSize: 12 }}>
            Tiket Insiden
          </Link>
          <Link href="/hotel/grm/follow-up" className="erp-btn" style={{ height: 32, fontSize: 12 }}>
            Follow-Up
          </Link>
          <Link href="/hotel/grm/feedbacks" className="erp-btn" style={{ height: 32, fontSize: 12 }}>
            Feedback Tamu
          </Link>
          <Link href="/hotel/grm/letters" className="erp-btn erp-btn-secondary" style={{ height: 32, fontSize: 12 }}>
            Surat Tamu
          </Link>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* KPI Metrics */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          <div className="erp-card" style={{ padding: 16, borderLeft: '4px solid #ec4899' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Tamu VIP In-House</span>
              <Sparkles size={16} color="#ec4899" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 8, color: 'var(--text-main)' }}>
              {vipGuests.filter(v => v.status === 'in_house').length} <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>Kamar</span>
            </div>
            <span style={{ fontSize: 11, color: '#10b981', marginTop: 4, display: 'block' }}>
              {vipGuests.filter(v => v.status === 'expected_arrival').length} Kedatangan VIP terjadwal hari ini
            </span>
          </div>

          <div className="erp-card" style={{ padding: 16, borderLeft: '4px solid #ef4444' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Insiden / Komplain Aktif</span>
              <AlertTriangle size={16} color="#ef4444" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 8, color: '#ef4444' }}>
              {incidents.filter(i => i.status !== 'RESOLVED').length} <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>Tiket</span>
            </div>
            <span style={{ fontSize: 11, color: '#ef4444', marginTop: 4, display: 'block' }}>
              1 Kasus Kritis (SLA &lt; 15 menit)
            </span>
          </div>

          <div className="erp-card" style={{ padding: 16, borderLeft: '4px solid #10b981' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Skor NPS Tamu</span>
              <Star size={16} color="#10b981" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 8, color: 'var(--text-main)' }}>
              +68 <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>/ 100</span>
            </div>
            <span style={{ fontSize: 11, color: '#10b981', marginTop: 4, display: 'block' }}>
              Rating rata-rata: 4.8 / 5.0 Bintang
            </span>
          </div>

          <div className="erp-card" style={{ padding: 16, borderLeft: '4px solid #3b82f6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Perayaan & Festival</span>
              <Gift size={16} color="#3b82f6" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 8, color: 'var(--text-main)' }}>
              4 <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>Tamu</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
              Ulang tahun & Hari Raya pekan ini
            </span>
          </div>
        </div>

        {/* Tab Selector */}
        <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
          <button
            className={`erp-btn ${activeTab === 'vip' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('vip')}
            style={{ fontSize: 12 }}
          >
            <Sparkles size={13} /> Daftar Tamu VIP & Preferensi
          </button>
          <button
            className={`erp-btn ${activeTab === 'incidents' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('incidents')}
            style={{ fontSize: 12 }}
          >
            <AlertTriangle size={13} /> Tiket Insiden & SLA Alert ({incidents.length})
          </button>
          <button
            className={`erp-btn ${activeTab === 'sentiment' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('sentiment')}
            style={{ fontSize: 12 }}
          >
            <MessageSquare size={13} /> GARDA AI Sentiment Tracker
          </button>
          <button
            className={`erp-btn ${activeTab === 'celebrations' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('celebrations')}
            style={{ fontSize: 12 }}
          >
            <Gift size={13} /> Perayaan Ulang Tahun & Festival
          </button>
        </div>

        {/* TAB 1: VIP GUESTS */}
        {activeTab === 'vip' && (
          <div className="erp-card">
            <div className="erp-card-header" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>Tamu VIP In-House & Kedatangan Terjadwal</span>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setExpandedSection('vip')}
                  style={{ height: 24, fontSize: 11, padding: '0 8px', fontWeight: 600 }}
                  title="Perbesar Tamu VIP (Slider 95%)"
                >
                  Perbesar 95%
                </button>
              </div>
              <div style={{ position: 'relative', width: 260 }}>
                <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  className="erp-input"
                  style={{ height: 30, paddingLeft: 28, fontSize: 12 }}
                  placeholder="Cari nama VIP atau kamar..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Tier & Sapaan</th>
                    <th>Nama Lengkap</th>
                    <th>Kamar</th>
                    <th>Status</th>
                    <th>Preferensi Bantal & Kasur</th>
                    <th>Catatan Layanan Khusus</th>
                    <th>LTV Belanja</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVIPs.map(guest => (
                    <tr key={guest.id}>
                      <td>
                        <span className={`chip ${guest.vip_tier === 'VVIP' ? 'chip-purple' : guest.vip_tier === 'VIP1' ? 'chip-blue' : 'chip-amber'}`} style={{ fontWeight: 700, fontSize: 11 }}>
                          {guest.vip_tier}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                          {guest.salutation} {guest.name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {guest.phone} • {guest.total_stays} kali menginap
                        </div>
                      </td>
                      <td>
                        {guest.room_number ? (
                          <span style={{ fontWeight: 700, color: 'var(--brand)' }}>Kamar {guest.room_number}</span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>Belum Dialokasikan</span>
                        )}
                      </td>
                      <td>
                        <span className={`chip ${guest.status === 'in_house' ? 'chip-green' : 'chip-blue'}`} style={{ fontSize: 10 }}>
                          {guest.status === 'in_house' ? 'In-House' : 'Tiba Hari Ini'}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Coffee size={11} color="var(--brand)" /> {guest.pillow_preference}
                        </div>
                        <div style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}>
                          <BedDouble size={11} /> {guest.bed_preference}
                        </div>
                      </td>
                      <td style={{ maxWidth: 240, fontSize: 11 }}>
                        {guest.special_request || '—'}
                      </td>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>
                        Rp {guest.ltv_revenue.toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link
                          href={`/hotel/guests?id=${guest.id}`}
                          className="erp-btn"
                          style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          title="Lihat Profil 360 Tamu"
                        >
                          <Eye size={12} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: INCIDENTS */}
        {activeTab === 'incidents' && (
          <div className="erp-card">
            <div className="erp-card-header" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>Tiket Keluhan Tamu & Countdown SLA</span>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setExpandedSection('incidents')}
                  style={{ height: 24, fontSize: 11, padding: '0 8px', fontWeight: 600 }}
                  title="Perbesar Tiket Insiden (Slider 95%)"
                >
                  Perbesar 95%
                </button>
              </div>
              <Link href="/hotel/incidents" className="erp-btn erp-btn-primary" style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Plus size={12} /> Buat Tiket
              </Link>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Prioritas</th>
                    <th>Departemen</th>
                    <th>Kamar & Tamu</th>
                    <th>Uraian Insiden</th>
                    <th>Waktu Kejadian</th>
                    <th>Sisa SLA</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right', width: 80 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map(inc => (
                    <tr key={inc.id}>
                      <td>
                        <span className={`chip ${inc.severity === 'CRITICAL' ? 'chip-red' : inc.severity === 'HIGH' ? 'chip-amber' : 'chip-blue'}`} style={{ fontWeight: 700 }}>
                          {inc.severity}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, fontSize: 11 }}>{inc.department}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>Kamar {inc.room_number}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{inc.guest_name}</div>
                      </td>
                      <td style={{ maxWidth: 300, fontSize: 12 }}>{inc.title}</td>
                      <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>{inc.created_at}</td>
                      <td>
                        <span style={{ fontWeight: 700, color: inc.sla_minutes_left <= 15 ? '#ef4444' : '#f59e0b', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={12} /> {inc.sla_minutes_left} Menit
                        </span>
                      </td>
                      <td>
                        <span className={`chip ${inc.status === 'OPEN' ? 'chip-amber' : 'chip-blue'}`} style={{ fontSize: 10 }}>
                          {inc.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="erp-btn erp-btn-primary"
                          style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          title="Selesaikan Tiket Insiden"
                          onClick={() => notify(`Tindak lanjut ins Kamar ${inc.room_number} telah didelegasikan`)}
                        >
                          <CheckCircle2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: SENTIMENT TRACKER */}
        {activeTab === 'sentiment' && (
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <Sparkles size={18} color="var(--brand)" />
              <span style={{ fontSize: 14, fontWeight: 700 }}>Analisis Sentimen Tamu Otomatis (GARDA AI Concierge)</span>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>
              GARDA AI memantau interaksi WhatsApp Concierge tamu in-house secara real-time dan mengekstraksi tingkat kepuasan, mendeteksi keluhan tersembunyi sebelum checkout.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
              <div style={{ padding: 14, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--card-bg)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>Kamar 801 - Budi Raharjo</span>
                  <span className="chip chip-red" style={{ fontSize: 10 }}>Sentimen Negatif</span>
                </div>
                <p style={{ fontSize: 11, fontStyle: 'italic', margin: '10px 0', color: 'var(--text-main)' }}>
                  &ldquo;Selamat malam, tolong teknisi cek AC kamar saya, suhunya panas sekali padahal sudah disetel 18.&rdquo;
                </p>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Otomatis memicu tiket darurat ke Maintenance Dept</span>
              </div>

              <div style={{ padding: 14, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--card-bg)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>Kamar 502 - Hendra Setiawan</span>
                  <span className="chip chip-green" style={{ fontSize: 10 }}>Sentimen Positif</span>
                </div>
                <p style={{ fontSize: 11, fontStyle: 'italic', margin: '10px 0', color: 'var(--text-main)' }}>
                  &ldquo;Terima kasih ya untuk cake ulang tahun dan ucapan selamat dari GM, keluarga saya sangat senang.&rdquo;
                </p>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Tercatat di Guest 360 LTV & Loyalty Experience</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CELEBRATIONS */}
        {activeTab === 'celebrations' && (
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <Gift size={18} color="#3b82f6" />
              <span style={{ fontSize: 14, fontWeight: 700 }}>Daftar Ulang Tahun Tamu & Hari Raya Festival</span>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20 }}>
              Kirimkan ucapan personal bertandatangan General Manager dan voucher diskon menginap otomatis ke WhatsApp tamu.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              <div style={{ padding: 14, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--card-bg)' }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>Ibu Jessica Tanujaya</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Ulang Tahun: 21 September (Besok)</div>
                <div style={{ fontSize: 11, margin: '8px 0', color: 'var(--brand)', fontWeight: 600 }}>Tamu VIP 1 • Kamar 705</div>
                <button
                  className="erp-btn erp-btn-primary"
                  style={{ height: 26, fontSize: 11, width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                  onClick={() => notify('Surat ucapan selamat ulang tahun & complementary cake berhasil dikirim!')}
                >
                  <Send size={11} /> Kirim Ucapan WhatsApp & Setup Cake
                </button>
              </div>

              <div style={{ padding: 14, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--card-bg)' }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>Bapak Ir. Bambang Soediro</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Festival: Perayaan Hari Raya Imlek</div>
                <div style={{ fontSize: 11, margin: '8px 0', color: 'var(--brand)', fontWeight: 600 }}>Tamu Regular • Loyal Customer</div>
                <button
                  className="erp-btn erp-btn-primary"
                  style={{ height: 26, fontSize: 11, width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                  onClick={() => notify('Kartu ucapan festival berhasil dikirimkan ke kontak WhatsApp!')}
                >
                  <Send size={11} /> Kirim Kartu Ucapan Digital
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 95% Slider Drawer for GRM Dashboard */}
      <DashboardSliderDrawer
        isOpen={Boolean(expandedSection)}
        onClose={() => setExpandedSection(null)}
        title={expandedSection === 'vip' ? 'Daftar Tamu VIP In-House & Expected Arrivals' : 'Tiket Insiden & Pemantauan SLA'}
        subtitle="Data Guest Relationship Management diperbesar pada slider kanan 95%"
      >
        <div className="erp-card" style={{ padding: 20 }}>
          {expandedSection === 'vip' && (
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Tier & Sapaan</th>
                  <th>Nama Lengkap</th>
                  <th>Kamar</th>
                  <th>Status</th>
                  <th>Preferensi Bantal & Kasur</th>
                  <th>Catatan Layanan Khusus</th>
                  <th>LTV Belanja</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredVIPs.map(guest => (
                  <tr key={`exp-${guest.id}`}>
                    <td>
                      <span className={`chip ${guest.vip_tier === 'VVIP' ? 'chip-purple' : guest.vip_tier === 'VIP1' ? 'chip-blue' : 'chip-amber'}`} style={{ fontWeight: 700, fontSize: 11 }}>
                        {guest.vip_tier}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 13 }}>
                        {guest.salutation} {guest.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {guest.phone} • {guest.total_stays} kali menginap
                      </div>
                    </td>
                    <td>
                      {guest.room_number ? (
                        <span style={{ fontWeight: 700, color: 'var(--brand)', fontSize: 13 }}>Kamar {guest.room_number}</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>Belum Dialokasikan</span>
                      )}
                    </td>
                    <td>
                      <span className={`chip ${guest.status === 'in_house' ? 'chip-green' : 'chip-blue'}`} style={{ fontSize: 10 }}>
                        {guest.status === 'in_house' ? 'In-House' : 'Tiba Hari Ini'}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontSize: 11 }}>Bantal: {guest.pillow_preference}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Kasur: {guest.bed_preference}</div>
                    </td>
                    <td style={{ fontSize: 11 }}>{guest.special_request || '—'}</td>
                    <td style={{ fontWeight: 700, fontSize: 13 }}>Rp {guest.ltv_revenue.toLocaleString('id-ID')}</td>
                    <td style={{ textAlign: 'right' }}>
                      <Link href={`/hotel/guests?id=${guest.id}`} className="erp-btn erp-btn-primary" style={{ height: 26, fontSize: 11, padding: '0 10px' }}>
                        Profil 360
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {expandedSection === 'incidents' && (
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Prioritas</th>
                  <th>Departemen</th>
                  <th>Kamar & Tamu</th>
                  <th>Uraian Insiden</th>
                  <th>Waktu Kejadian</th>
                  <th>Sisa SLA</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map(inc => (
                  <tr key={`exp-${inc.id}`}>
                    <td>
                      <span className={`chip ${inc.severity === 'CRITICAL' ? 'chip-danger' : inc.severity === 'HIGH' ? 'chip-amber' : 'chip-blue'}`} style={{ fontWeight: 700, fontSize: 11 }}>
                        {inc.severity}
                      </span>
                    </td>
                    <td><span className="chip" style={{ fontSize: 10 }}>{inc.department}</span></td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>Kamar {inc.room_number}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{inc.guest_name}</div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{inc.title}</td>
                    <td style={{ fontSize: 11, fontFamily: 'monospace' }}>{inc.created_at}</td>
                    <td>
                      <span style={{ fontWeight: 700, color: inc.sla_minutes_left <= 15 ? '#ef4444' : 'var(--text-main)' }}>
                        {inc.sla_minutes_left > 0 ? `${inc.sla_minutes_left} mnt` : 'Terlewati'}
                      </span>
                    </td>
                    <td>
                      <span className={`chip ${inc.status === 'IN_PROGRESS' ? 'chip-amber' : 'chip-green'}`} style={{ fontSize: 10 }}>
                        {inc.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link href="/hotel/incidents" className="erp-btn erp-btn-primary" style={{ height: 26, fontSize: 11, padding: '0 10px' }}>
                        Tindak Lanjut
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </DashboardSliderDrawer>
    </div>
  );
}

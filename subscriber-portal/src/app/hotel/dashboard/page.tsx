'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2, BedDouble, Calendar, ArrowRight, RefreshCw, CheckCircle,
  AlertCircle, DollarSign, TrendingUp, UserCheck, LogOut, Clock,
  ShieldAlert, Sparkles, Layers, Eye
} from 'lucide-react';
import { api } from '@/lib/api';
import Link from 'next/link';

export default function HotelDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [arrivals, setArrivals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [businessDate, setBusinessDate] = useState<string>('');
  const [isAuditNeeded, setIsAuditNeeded] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, roomsRes, rsvRes, bdateRes] = await Promise.all([
        api.get('/hotel/dashboard/stats'),
        api.get('/hotel/rooms'),
        api.get('/hotel/reservations?status=confirmed'),
        api.get('/hotel/business-date'),
      ]);
      setStats(statsRes || {});
      setRooms(Array.isArray(roomsRes) ? roomsRes : []);
      setArrivals(Array.isArray(rsvRes) ? rsvRes : []);
      if (bdateRes?.current_business_date) {
        const d = new Date(bdateRes.current_business_date + 'T00:00:00');
        setBusinessDate(d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }));
        setIsAuditNeeded(bdateRes.is_audit_needed || false);
      }
    } catch (e) {
      console.error("Failed to load hotel dashboard", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Group rooms by floor
  const roomsByFloor = rooms.reduce((acc: any, r: any) => {
    const fl = r.floor_number || 1;
    if (!acc[fl]) acc[fl] = [];
    acc[fl].push(r);
    return acc;
  }, {});

  const formatIDR = (val: any) => {
    const num = Number(val) || 0;
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num);
  };

  return (
    <div className="erp-page">
      {/* 1. TOPBAR */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={20} color="var(--brand)" />
            <span>Hotel Management & Operations Dashboard</span>
          </div>
          <div className="erp-topbar-sub">
            Dashboard · Operasional Kamar · Status Real-Time Properti & Metrik Performa
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {businessDate && (
            <span
              className={`chip ${isAuditNeeded ? 'chip-amber' : 'chip-blue'}`}
              style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px' }}
              title={isAuditNeeded ? 'Night Audit perlu dijalankan' : 'Tanggal Operasional Hotel'}
            >
              <Calendar size={12} />
              📅 Tgl Operasional: {businessDate}
              {isAuditNeeded && ' (Audit Diperlukan)'}
            </span>
          )}
          <button className="erp-btn" onClick={fetchDashboardData} title="Refresh data">
            <RefreshCw size={14} className={loading ? 'erp-spin' : ''} /> Refresh
          </button>
          <Link href="/hotel/stay-view" className="erp-btn erp-btn-primary">
            <Calendar size={14} /> Buka Stay View
          </Link>
        </div>
      </div>

      {/* 2. SCROLL CONTENT */}
      <div className="erp-scroll">
        {/* A. KPI SUMMARY CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
          {/* Card 1: Okupansi */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Tingkat Okupansi</span>
              <TrendingUp size={16} color="var(--brand)" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-main)', marginTop: 6 }}>
              {stats?.occupancy_rate_pct ?? 0}%
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              {stats?.occupied_rooms ?? 0} dari {stats?.total_rooms ?? 0} Kamar Terisi
            </div>
          </div>

          {/* Card 2: Vacant Clean */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Kamar Siap Jual</span>
              <CheckCircle size={16} color="#10b981" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#10b981', marginTop: 6 }}>
              {stats?.vacant_clean_rooms ?? 0}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Vacant Clean / Inspected
            </div>
          </div>

          {/* Card 3: Vacant Dirty */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Perlu Pembersihan</span>
              <Sparkles size={16} color="#f59e0b" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#f59e0b', marginTop: 6 }}>
              {stats?.vacant_dirty_rooms ?? 0}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Tugas Staf Housekeeping
            </div>
          </div>

          {/* Card 4: ADR */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Average Daily Rate (ADR)</span>
              <DollarSign size={16} color="var(--brand)" />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)', marginTop: 8 }}>
              {formatIDR(stats?.adr)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Rata-rata Pendapatan per Kamar
            </div>
          </div>

          {/* Card 5: RevPAR */}
          <div className="erp-card" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>RevPAR</span>
              <DollarSign size={16} color="#8b5cf6" />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#8b5cf6', marginTop: 8 }}>
              {formatIDR(stats?.revpar)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Revenue Per Available Room
            </div>
          </div>
        </div>

        {/* B. QUICK ACTION & OPERATIONAL HIGHLIGHTS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 20 }}>
          {/* Box 1: Today Arrivals */}
          <div className="erp-card">
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="erp-card-label">
                <UserCheck size={14} color="#10b981" />
                <span>Kedatangan Tamu Hari Ini ({arrivals.length})</span>
              </div>
              <Link href="/hotel/front-desk" style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600 }}>
                Front Desk Check-In &rarr;
              </Link>
            </div>
            <div style={{ padding: 12 }}>
              {arrivals.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)', fontSize: 12 }}>
                  Tidak ada jadwal check-in pending hari ini.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {arrivals.slice(0, 4).map((arr: any) => (
                    <div key={arr.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--surface-hover)', borderRadius: 6 }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{arr.guest_name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{arr.reservation_no} &middot; {arr.room_type_name}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span className="chip chip-info">{arr.total_nights} Malam</span>
                        <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>{formatIDR(arr.grand_total)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Box 2: Quick Links */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 12 }}>
              <Layers size={14} color="var(--brand)" />
              <span>Akses Cepat Modul Perhotelan</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Link href="/hotel/reservations" className="erp-btn" style={{ justifyContent: 'flex-start', height: 42 }}>
                <Calendar size={16} /> Buat Reservasi
              </Link>
              <Link href="/hotel/front-desk" className="erp-btn" style={{ justifyContent: 'flex-start', height: 42 }}>
                <UserCheck size={16} /> Fast Check-In
              </Link>
              <Link href="/hotel/folios" className="erp-btn" style={{ justifyContent: 'flex-start', height: 42 }}>
                <DollarSign size={16} /> Folio Billing
              </Link>
              <Link href="/hotel/master/rooms" className="erp-btn" style={{ justifyContent: 'flex-start', height: 42 }}>
                <BedDouble size={16} /> Master Kamar
              </Link>
            </div>
          </div>
        </div>

        {/* C. ROOM STATUS MATRIX GRID */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label">
              <BedDouble size={14} />
              <span>Matriks Status Kamar (Room Rack by Floor)</span>
            </div>
            <div style={{ display: 'flex', gap: 12, fontSize: 11, alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }}></span> Vacant Clean
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b' }}></span> Vacant Dirty
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6' }}></span> Occupied
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }}></span> Out of Order
              </span>
            </div>
          </div>

          <div style={{ padding: 18 }}>
            {Object.keys(roomsByFloor).length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                Belum ada kamar yang terdaftar.
              </div>
            ) : (
              Object.keys(roomsByFloor).sort().map(floorNum => (
                <div key={floorNum} style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8, textTransform: 'uppercase' }}>
                    Lantai {floorNum}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
                    {roomsByFloor[floorNum].map((r: any) => {
                      let badgeColor = '#10b981';
                      let statusText = 'Clean';
                      if (r.front_desk_status === 'occupied') {
                        badgeColor = '#3b82f6';
                        statusText = 'Occupied';
                      } else if (r.front_desk_status === 'out_of_order') {
                        badgeColor = '#ef4444';
                        statusText = 'OOO';
                      } else if (r.housekeeping_status === 'dirty') {
                        badgeColor = '#f59e0b';
                        statusText = 'Dirty';
                      }

                      return (
                        <div
                          key={r.id}
                          style={{
                            padding: '10px 12px',
                            background: 'var(--surface)',
                            border: `1.5px solid ${badgeColor}`,
                            borderRadius: 8,
                            boxShadow: 'var(--shadow-sm)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            height: 76
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)' }}>{r.room_number}</span>
                            <span style={{ fontSize: 9, fontWeight: 700, color: badgeColor, textTransform: 'uppercase' }}>{statusText}</span>
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-sub)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {r.room_type_name || 'Standard'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

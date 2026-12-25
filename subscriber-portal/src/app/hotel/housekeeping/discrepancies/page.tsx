'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle, RefreshCw, CheckCircle, AlertCircle, Eye,
  Building, User, Users, BedDouble, ShieldAlert, ArrowRight
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface DiscrepancyItem {
  room_number: string;
  anomaly_type: 'SLEEP_OUT' | 'UNREGISTERED_OCCUPANT' | 'PAX_MISMATCH';
  fd_status: string;
  fd_pax: number;
  hk_pax: number;
  guest_name: string;
  maid_name: string;
  schedule_number: string;
  notes?: string;
}

export default function HousekeepingDiscrepanciesPage() {
  const [loading, setLoading] = useState(true);
  const [discrepancies, setDiscrepancies] = useState<DiscrepancyItem[]>([]);
  const [currentDate, setCurrentDate] = useState<string>('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadDiscrepancies = async () => {
    setLoading(true);
    try {
      const res = await api.get('/hotel/housekeeping/discrepancies');
      setDiscrepancies(res?.items || []);
      setCurrentDate(res?.date || '');
    } catch (err: any) {
      notify(err.message || 'Gagal memuat laporan diskrepansi', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDiscrepancies();
  }, []);

  const getAnomalyMeta = (type: string) => {
    switch (type) {
      case 'SLEEP_OUT':
        return {
          title: 'SLEEP OUT (Kamar Terisi Namun Kosong / Tak Ditiduri)',
          color: '#f59e0b',
          desc: 'Tamu terdaftar di Front Desk, namun saat dibersihkan kamar dalam kondisi rapi tanpa tanda-tanda penghuni tidur.'
        };
      case 'UNREGISTERED_OCCUPANT':
        return {
          title: 'UNREGISTERED OCCUPANT (Penghuni Liar / Tak Terdaftar)',
          color: '#ef4444',
          desc: 'Front Desk mencatat kamar kosong (Vacant), namun attendant menemukan orang di dalam kamar.'
        };
      case 'PAX_MISMATCH':
        return {
          title: 'PAX MISMATCH (Ketidaksesuaian Jumlah Orang)',
          color: '#8b5cf6',
          desc: 'Jumlah orang yang tidur di kamar melebihi kapasitas yang didaftarkan pada Front Desk.'
        };
      default:
        return {
          title: type,
          color: '#64748b',
          desc: ''
        };
    }
  };

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={18} color="var(--brand)" />
            <span>Discrepancy &amp; Sleep-Out Anomaly Report</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Housekeeping Operations &middot; Pendeteksian otomatis konflik antara status Front Desk vs Pemeriksaan Fisik Housekeeping
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadDiscrepancies} title="Audit Ulang Hari Ini">
            <RefreshCw size={14} />
            <span>Audit Ulang Hari Ini</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {toast && (
          <div
            className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
            style={{
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              borderRadius: 8,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* SUMMARY STATS - COMPACT DENSITY */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, marginBottom: 14 }}>
          <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 10, borderLeft: '3px solid #ef4444' }}>
            <div style={{ padding: 6, borderRadius: 6, background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
              <ShieldAlert size={16} />
            </div>
            <div>
              <div style={{ fontSize: 10, color: 'var(--text-muted, #64748b)', fontWeight: 700, letterSpacing: '0.4px' }}>TOTAL DISKREPANSI HARI INI</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: discrepancies.length > 0 ? '#ef4444' : '#10b981' }}>
                {discrepancies.length} <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.85 }}>Kamar</span>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 10, borderLeft: '3px solid #f59e0b' }}>
            <div style={{ padding: 6, borderRadius: 6, background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>
              <BedDouble size={16} />
            </div>
            <div>
              <div style={{ fontSize: 10, color: 'var(--text-muted, #64748b)', fontWeight: 700, letterSpacing: '0.4px' }}>SLEEP OUT DETECTED</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#f59e0b' }}>
                {discrepancies.filter(d => d.anomaly_type === 'SLEEP_OUT').length} <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.85 }}>Kamar</span>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 10, borderLeft: '3px solid #8b5cf6' }}>
            <div style={{ padding: 6, borderRadius: 6, background: 'rgba(139,92,246,0.1)', color: '#8b5cf6' }}>
              <Users size={16} />
            </div>
            <div>
              <div style={{ fontSize: 10, color: 'var(--text-muted, #64748b)', fontWeight: 700, letterSpacing: '0.4px' }}>PAX HEADCOUNT MISMATCH</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#8b5cf6' }}>
                {discrepancies.filter(d => d.anomaly_type === 'PAX_MISMATCH' || d.anomaly_type === 'UNREGISTERED_OCCUPANT').length} <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.85 }}>Kamar</span>
              </div>
            </div>
          </div>
        </div>

        {/* DISCREPANCY LIST */}
        <div className="erp-card">
          <div className="erp-card-header">
            <span style={{ fontWeight: 800, fontSize: 14 }}>
              Daftar Temuan Anomali Kamar ({currentDate || 'Hari Ini'})
            </span>
          </div>

          <div style={{ padding: 16 }}>
            {discrepancies.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 0', color: '#10b981' }}>
                <CheckCircle size={44} style={{ marginBottom: 12 }} />
                <div style={{ fontSize: 18, fontWeight: 800 }}>Audit Sinkron &amp; Sempurna!</div>
                <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
                  Tidak ditemukan satupun selisih headcount atau status antara Front Desk dan Housekeeping.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {discrepancies.map((d, idx) => {
                  const meta = getAnomalyMeta(d.anomaly_type);
                  return (
                    <div
                      key={idx}
                      style={{
                        border: `1px solid ${meta.color}40`,
                        borderLeft: `5px solid ${meta.color}`,
                        borderRadius: 10,
                        padding: '16px 20px',
                        background: `${meta.color}08`,
                        display: 'grid',
                        gridTemplateColumns: '1.2fr 1fr 1fr',
                        alignItems: 'center',
                        gap: 16
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: 16, fontWeight: 900, color: 'var(--brand, #2563eb)' }}>
                            Kamar {d.room_number}
                          </span>
                          <span
                            className="chip"
                            style={{
                              background: meta.color,
                              color: '#fff',
                              fontSize: 10.5,
                              fontWeight: 800
                            }}
                          >
                            {d.anomaly_type}
                          </span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{meta.title}</div>
                        <div style={{ fontSize: 11.5, color: '#475569', marginTop: 3 }}>{meta.desc}</div>
                      </div>

                      {/* STATS COMPARISON */}
                      <div style={{ background: '#fff', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}>
                        <div><strong>Front Desk:</strong> {d.fd_status} ({d.fd_pax} Pax terdaftar)</div>
                        <div><strong>Tamu:</strong> {d.guest_name}</div>
                        <div style={{ marginTop: 4, color: meta.color, fontWeight: 800 }}>
                          Housekeeping Temukan: {d.hk_pax} Pax di kamar
                        </div>
                      </div>

                      {/* AUDIT INFO & ACTION */}
                      <div style={{ textAlign: 'right', fontSize: 11.5, color: '#64748b' }}>
                        <div>Petugas: <strong>{d.maid_name}</strong></div>
                        <div>Lembar Jadwal: {d.schedule_number}</div>
                        {d.notes && <div style={{ fontStyle: 'italic', marginTop: 4 }}>Catatan: &ldquo;{d.notes}&rdquo;</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  ClipboardCheck, 
  Search, 
  Filter, 
  RefreshCw, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle, 
  DollarSign, 
  ShieldAlert, 
  User, 
  Calendar, 
  FileText, 
  Wrench,
  ChevronDown,
  ChevronUp,
  Layers,
  ArrowUpRight,
  ArrowDownLeft,
  XCircle,
  Percent
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import RentalNavTabs from '../components/RentalNavTabs';

interface HandoverItemLog {
  id: string;
  rental_item_id: string;
  item_name: string;
  item_code: string;
  condition: 'good' | 'fair' | 'damaged';
  damage_charge: number;
  damage_notes?: string | null;
  needs_maintenance: boolean;
}

interface HandoverLogRecord {
  id: string;
  rental_contract_id: string;
  contract_number: string;
  customer_name: string;
  type: 'checkout' | 'checkin';
  happened_at: string;
  signed_name: string;
  charges_total: number;
  notes?: string | null;
  checklist?: Array<{ id: string; label: string; passed: boolean }>;
  items: HandoverItemLog[];
}

const FALLBACK_HANDOVER_LOGS: HandoverLogRecord[] = [
  {
    id: 'hnd-001',
    rental_contract_id: 'cnt-001',
    contract_number: 'RNT-202611-0081',
    customer_name: 'Bpk. Hendra Gunawan',
    type: 'checkout',
    happened_at: new Date(Date.now() - 3600000).toISOString(),
    signed_name: 'Staff Resepsionis - Dian',
    charges_total: 0,
    notes: 'Kunci ruang karaoke dan 2 mic wireless diserahkan dalam kondisi baterai penuh.',
    checklist: [
      { id: 'cleanliness', label: 'Kebersihan & Kerapian Ruangan', passed: true },
      { id: 'remote_control', label: 'Remote TV, Layar & Kontroler', passed: true },
      { id: 'mic_audio', label: 'Mikrofon Nirkabel & Kabel Audio', passed: true },
      { id: 'ac_ventilation', label: 'AC & Ventilasi Optimal', passed: true },
      { id: 'lighting_power', label: 'Penerangan & Stop Kontak Normal', passed: true },
    ],
    items: [
      {
        id: 'hi-1',
        rental_item_id: 'item-krk-01',
        item_name: 'Ruang Karaoke VIP 1 (12 Pax)',
        item_code: 'KRK-VIP-01',
        condition: 'good',
        damage_charge: 0,
        needs_maintenance: false,
      },
    ],
  },
  {
    id: 'hnd-002',
    rental_contract_id: 'cnt-002',
    customer_name: 'Ibu Sarah Paramitha',
    contract_number: 'RNT-202611-0082',
    type: 'checkout',
    happened_at: new Date(Date.now() - 1800000).toISOString(),
    signed_name: 'Staff Resepsionis - Dian',
    charges_total: 0,
    notes: 'Studio yoga diserahkan bersih, audio bluetooth terhubung lancar.',
    checklist: [
      { id: 'cleanliness', label: 'Kebersihan & Matras Olahraga', passed: true },
      { id: 'safety_body', label: 'Cermin & Dinding Studio Utuh Bebas Retak', passed: true },
      { id: 'gym_equipment', label: 'Peralatan Yoga Lengkap', passed: true },
    ],
    items: [
      {
        id: 'hi-2',
        rental_item_id: 'item-gym-01',
        item_name: 'Studio Gym & Yoga Private',
        item_code: 'GYM-STD-01',
        condition: 'good',
        damage_charge: 0,
        needs_maintenance: false,
      },
    ],
  },
  {
    id: 'hnd-003',
    rental_contract_id: 'cnt-004',
    contract_number: 'RNT-202611-0080',
    customer_name: 'Bpk. Ahmad Fauzi',
    type: 'checkin',
    happened_at: new Date(Date.now() - 79200000).toISOString(),
    signed_name: 'Staff Resepsionis - Dian',
    charges_total: 0,
    notes: 'Ruang dikembalikan tepat waktu, semua perangkat lengkap dan rapi.',
    checklist: [
      { id: 'cleanliness', label: 'Kebersihan Ruangan', passed: true },
      { id: 'remote_control', label: 'Remote TV & Kontroler', passed: true },
      { id: 'mic_audio', label: 'Mikrofon & Kabel', passed: true },
    ],
    items: [
      {
        id: 'hi-3',
        rental_item_id: 'item-krk-02',
        item_name: 'Ruang Karaoke Standar 2 (6 Pax)',
        item_code: 'KRK-STD-02',
        condition: 'good',
        damage_charge: 0,
        needs_maintenance: false,
      },
    ],
  },
  {
    id: 'hnd-004',
    rental_contract_id: 'cnt-000',
    contract_number: 'RNT-202611-0078',
    customer_name: 'Bpk. Rizal Pratama',
    type: 'checkin',
    happened_at: new Date(Date.now() - 172800000).toISOString(),
    signed_name: 'Supervisor - Anton',
    charges_total: 150000,
    notes: 'Satu unit mic wireless jatuh retak pada housing pelindung. Dikenakan denda penggantian part Rp 150.000 dari deposit.',
    checklist: [
      { id: 'cleanliness', label: 'Kebersihan Ruangan', passed: true },
      { id: 'remote_control', label: 'Remote TV & Kontroler', passed: true },
      { id: 'mic_audio', label: 'Mikrofon Nirkabel', passed: false },
    ],
    items: [
      {
        id: 'hi-4',
        rental_item_id: 'item-krk-03',
        item_name: 'Ruang Karaoke Standar 3',
        item_code: 'KRK-STD-03',
        condition: 'damaged',
        damage_charge: 150000,
        damage_notes: 'Housing mic wireless retak akibat jatuh',
        needs_maintenance: true,
      },
    ],
  },
];

export default function RentalHandoversPage() {
  const [logs, setLogs] = useState<HandoverLogRecord[]>(FALLBACK_HANDOVER_LOGS);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchHandovers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/rental/handovers');
      const list = Array.isArray(res) ? res : res?.data || [];
      if (list.length > 0) {
        setLogs(list);
      }
    } catch {
      // Keep fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHandovers();
  }, [fetchHandovers]);

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (typeFilter !== 'all' && l.type !== typeFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNumber = l.contract_number.toLowerCase().includes(q);
        const matchCustomer = l.customer_name.toLowerCase().includes(q);
        const matchStaff = l.signed_name.toLowerCase().includes(q);
        const matchItem = l.items.some((i) => i.item_name.toLowerCase().includes(q));
        if (!matchNumber && !matchCustomer && !matchStaff && !matchItem) {
          return false;
        }
      }
      return true;
    });
  }, [logs, typeFilter, searchQuery]);

  const metrics = useMemo(() => {
    const total = logs.length;
    const damagedCount = logs.filter((l) => l.items.some((i) => i.condition === 'damaged')).length;
    const goodRate = total > 0 ? Math.round(((total - damagedCount) / total) * 100) : 100;
    const totalCharges = logs.reduce((acc, curr) => acc + (curr.charges_total || 0), 0);
    const maintenanceCount = logs.reduce(
      (acc, curr) => acc + curr.items.filter((i) => i.needs_maintenance).length,
      0
    );

    return { total, goodRate, totalCharges, maintenanceCount };
  }, [logs]);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ClipboardCheck size={18} color="var(--brand, #2563eb)" />
            <span>Riwayat Serah Terima &amp; Inspeksi Fisik</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Audit Trail Checklist Kondisi Unit Sewa, Denda Kerusakan &amp; Kesiapan Fasilitas
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn erp-btn-secondary"
            onClick={() => fetchHandovers()}
            disabled={isLoading}
            title="Refresh Data"
          >
            <RefreshCw size={14} className={isLoading ? 'erp-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="erp-scroll">
        <RentalNavTabs />

        {/* KPI Mini Stats Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Total Inspeksi</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {metrics.total} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-faint)' }}>kali</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>Checkout &amp; Checkin terdata</div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Kondisi Bebas Rusak</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
              {metrics.goodRate}%
            </div>
            <div style={{ fontSize: 11, color: '#10b981', marginTop: 2, fontWeight: 600 }}>Unit kembali dalam keadaan prima</div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Total Denda Kerusakan</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#ef4444', marginTop: 4 }}>
              {formatRupiah(metrics.totalCharges)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Dipotong dari uang jaminan</div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Aset Butuh Servis</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#f59e0b', marginTop: 4 }}>
              {metrics.maintenanceCount} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-faint)' }}>item</span>
            </div>
            <div style={{ fontSize: 11, color: '#f59e0b', marginTop: 2, fontWeight: 600 }}>Masuk antrian pemeliharaan</div>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div 
          className="erp-card" 
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          {/* Type Filter Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'Semua Serah Terima' },
              { id: 'checkout', label: 'Serah Terima Keluar (Checkout)' },
              { id: 'checkin', label: 'Pengembalian (Checkin)' },
            ].map((tp) => (
              <button
                key={tp.id}
                type="button"
                onClick={() => setTypeFilter(tp.id)}
                className={`erp-btn erp-btn-sm ${typeFilter === tp.id ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              >
                {tp.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', minWidth: 260, flex: 1, maxWidth: 360 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              type="text"
              className="erp-input"
              style={{ paddingLeft: 34, height: 32, fontSize: 12 }}
              placeholder="Cari kontrak, tamu, atau staf..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Table Card */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No. Kontrak</th>
                  <th>Tamu Penyewa</th>
                  <th>Jenis Serah Terima</th>
                  <th>Waktu Kejadian</th>
                  <th>Petugas Staf</th>
                  <th>Denda Kerusakan</th>
                  <th style={{ textAlign: 'right' }}>Checklist</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-faint)' }}>
                      <ClipboardCheck size={28} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                      <div style={{ fontSize: 13, fontWeight: 600 }}>Tidak ada riwayat inspeksi ditemukan.</div>
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const isExpanded = expandedId === log.id;
                    const isCheckout = log.type === 'checkout';

                    return (
                      <React.Fragment key={log.id}>
                        <tr
                          onClick={() => toggleExpand(log.id)}
                          style={{ cursor: 'pointer' }}
                        >
                          <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>
                            {log.contract_number}
                          </td>
                          <td style={{ fontWeight: 600 }}>{log.customer_name}</td>
                          <td>
                            <span className={`chip ${isCheckout ? 'chip-info' : 'chip-success'}`}>
                              {isCheckout ? <ArrowUpRight size={11} style={{ marginRight: 3 }} /> : <ArrowDownLeft size={11} style={{ marginRight: 3 }} />}
                              {isCheckout ? 'Checkout Keluar' : 'Checkin Kembali'}
                            </span>
                          </td>
                          <td style={{ fontSize: 11, fontFamily: 'monospace' }}>
                            {new Date(log.happened_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })} • {new Date(log.happened_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td style={{ color: 'var(--text-sub)' }}>{log.signed_name}</td>
                          <td>
                            {log.charges_total > 0 ? (
                              <span style={{ fontWeight: 700, color: '#ef4444', fontFamily: 'monospace' }}>
                                {formatRupiah(log.charges_total)}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-faint)' }}>-</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="erp-btn-icon erp-btn-icon-sm"
                              title="Buka rincian"
                            >
                              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr style={{ background: 'var(--surface-hover)' }}>
                            <td colSpan={7} style={{ padding: 16 }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                {log.notes && (
                                  <div style={{ padding: 10, borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)', fontSize: 12 }}>
                                    <strong style={{ display: 'block', marginBottom: 2 }}>Catatan Petugas:</strong>
                                    <span style={{ color: 'var(--text-sub)' }}>{log.notes}</span>
                                  </div>
                                )}

                                {log.checklist && log.checklist.length > 0 && (
                                  <div>
                                    <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-sub)', marginBottom: 6 }}>
                                      Hasil Verifikasi Checklist Fisik:
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 6 }}>
                                      {log.checklist.map((c) => (
                                        <div
                                          key={c.id}
                                          className={`chip ${c.passed ? 'chip-success' : 'chip-danger'}`}
                                          style={{ padding: '6px 10px', fontSize: 11, borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6 }}
                                        >
                                          {c.passed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                                          <span>{c.label}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                <div>
                                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-sub)', marginBottom: 6 }}>
                                    Status Kondisi Item:
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    {log.items.map((it) => (
                                      <div
                                        key={it.id}
                                        style={{
                                          padding: 10,
                                          borderRadius: 8,
                                          background: 'var(--surface)',
                                          border: '1px solid var(--border)',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'space-between',
                                          fontSize: 12,
                                        }}
                                      >
                                        <div>
                                          <strong>{it.item_name}</strong>
                                          <span style={{ color: 'var(--text-faint)', marginLeft: 6 }}>({it.item_code})</span>
                                          {it.damage_notes && (
                                            <div style={{ color: '#ef4444', fontSize: 11, marginTop: 2 }}>
                                              Kerusakan: {it.damage_notes}
                                            </div>
                                          )}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                          <span className={`chip ${it.condition === 'good' ? 'chip-success' : it.condition === 'fair' ? 'chip-warning' : 'chip-danger'}`}>
                                            Kondisi: {it.condition}
                                          </span>
                                          {it.damage_charge > 0 && (
                                            <strong style={{ color: '#ef4444', fontFamily: 'monospace' }}>
                                              Denda: {formatRupiah(it.damage_charge)}
                                            </strong>
                                          )}
                                          {it.needs_maintenance && (
                                            <span className="chip chip-warning">Perlu Servis</span>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

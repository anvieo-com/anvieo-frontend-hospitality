'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  LayoutGrid, Plus, Users, Merge, Lock, Unlock, Check,
  RefreshCw, Layers, MapPin, Eye, CheckCircle2, AlertCircle,
  Clock, X, Search, Sparkles, Utensils
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface TableItem {
  id: string;
  table_number: string;
  floor: string;
  zone: string;
  capacity: number;
  shape: 'circle' | 'square' | 'rectangle';
  status: 'available' | 'occupied' | 'billed' | 'cleaning' | 'merged';
  guest_name?: string;
  active_order_id?: string;
  merged_with?: string[];
  is_blocked?: boolean;
  block_reason?: string;
}

const MOCK_TABLES: TableItem[] = [
  { id: 't1', table_number: 'T-01', floor: 'Lantai 1', zone: 'Indoor AC', capacity: 2, shape: 'square', status: 'available' },
  { id: 't2', table_number: 'T-02', floor: 'Lantai 1', zone: 'Indoor AC', capacity: 4, shape: 'rectangle', status: 'occupied', guest_name: 'Sarah Amelia', active_order_id: 'ORD-102' },
  { id: 't3', table_number: 'T-03', floor: 'Lantai 1', zone: 'Indoor AC', capacity: 4, shape: 'rectangle', status: 'billed', guest_name: 'Budi Santoso' },
  { id: 't4', table_number: 'T-04', floor: 'Lantai 1', zone: 'Indoor AC', capacity: 4, shape: 'square', status: 'occupied', guest_name: 'Hendra Wijaya', active_order_id: 'ORD-101' },
  { id: 't5', table_number: 'T-05', floor: 'Lantai 1', zone: 'Indoor AC', capacity: 2, shape: 'circle', status: 'cleaning' },
  { id: 't6', table_number: 'OUT-01', floor: 'Lantai 1', zone: 'Outdoor Smoking', capacity: 4, shape: 'square', status: 'available' },
  { id: 't7', table_number: 'OUT-02', floor: 'Lantai 1', zone: 'Outdoor Smoking', capacity: 4, shape: 'square', status: 'available' },
  { id: 't8', table_number: 'OUT-03', floor: 'Lantai 1', zone: 'Outdoor Smoking', capacity: 6, shape: 'rectangle', status: 'occupied', guest_name: 'Rudi & Rekan' },
  { id: 't9', table_number: 'VIP-01', floor: 'Lantai 2', zone: 'VIP Dining Room', capacity: 10, shape: 'rectangle', status: 'occupied', guest_name: 'PT Maju Bersama', active_order_id: 'ORD-103' },
  { id: 't10', table_number: 'VIP-02', floor: 'Lantai 2', zone: 'VIP Dining Room', capacity: 8, shape: 'rectangle', status: 'available', is_blocked: true, block_reason: 'Reservasi Acara Jam 19:00' },
  { id: 't11', table_number: 'ROOF-01', floor: 'Rooftop', zone: 'Lounge Bar', capacity: 4, shape: 'circle', status: 'available' },
  { id: 't12', table_number: 'ROOF-02', floor: 'Rooftop', zone: 'Lounge Bar', capacity: 4, shape: 'circle', status: 'available' },
];

export default function RestaurantSeatingPage() {
  const [tables, setTables] = useState<TableItem[]>(MOCK_TABLES);
  const [selectedFloor, setSelectedFloor] = useState('Semua');
  const [selectedZone, setSelectedZone] = useState('Semua');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [mergeMode, setMergeMode] = useState(false);
  const [selectedForMerge, setSelectedForMerge] = useState<string[]>([]);
  const [showBlockModal, setShowBlockModal] = useState<TableItem | null>(null);
  const [blockReasonInput, setBlockReasonInput] = useState('');

  const floors = ['Semua', 'Lantai 1', 'Lantai 2', 'Rooftop'];
  const zones = ['Semua', 'Indoor AC', 'Outdoor Smoking', 'VIP Dining Room', 'Lounge Bar'];

  const filteredTables = useMemo(() => {
    return tables.filter(t => {
      if (selectedFloor !== 'Semua' && t.floor !== selectedFloor) return false;
      if (selectedZone !== 'Semua' && t.zone !== selectedZone) return false;
      if (selectedStatus !== 'all' && t.status !== selectedStatus) return false;
      return true;
    });
  }, [tables, selectedFloor, selectedZone, selectedStatus]);

  const stats = useMemo(() => {
    const total = tables.length;
    const available = tables.filter(t => t.status === 'available').length;
    const occupied = tables.filter(t => t.status === 'occupied').length;
    const billed = tables.filter(t => t.status === 'billed').length;
    const cleaning = tables.filter(t => t.status === 'cleaning').length;
    const occRate = total > 0 ? Math.round(((occupied + billed) / total) * 100) : 0;
    return { total, available, occupied, billed, cleaning, occRate };
  }, [tables]);

  const toggleMergeSelect = (id: string) => {
    if (selectedForMerge.includes(id)) {
      setSelectedForMerge(selectedForMerge.filter(item => item !== id));
    } else {
      setSelectedForMerge([...selectedForMerge, id]);
    }
  };

  const handleExecuteMerge = () => {
    if (selectedForMerge.length < 2) return;
    const masterId = selectedForMerge[0];
    const memberIds = selectedForMerge.slice(1);
    const updated = tables.map(t => {
      if (t.id === masterId) {
        return { ...t, status: 'occupied' as const, merged_with: memberIds };
      }
      if (memberIds.includes(t.id)) {
        return { ...t, status: 'merged' as const, merged_with: [masterId] };
      }
      return t;
    });
    setTables(updated);
    setSelectedForMerge([]);
    setMergeMode(false);
  };

  const handleToggleBlock = (tbl: TableItem) => {
    setTables(tables.map(t => {
      if (t.id === tbl.id) {
        return { ...t, is_blocked: !t.is_blocked, block_reason: !t.is_blocked ? blockReasonInput || 'Pemblokiran Meja' : undefined };
      }
      return t;
    }));
    setShowBlockModal(null);
    setBlockReasonInput('');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg, #f8fafc)', color: 'var(--text-main, #0f172a)' }}>
      {/* Resto Global Sub-Module Navigation */}
      <RestaurantNavTabs />

      {/* ── HEADER ── */}
      <header style={{
        background: 'var(--surface, #ffffff)',
        padding: '14px 24px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: 'linear-gradient(135deg, #10b981, #059669)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(16, 185, 129, 0.25)'
          }}>
            <LayoutGrid size={18} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Denah Meja, Lantai &amp; Ruangan (Floors &amp; Seating)</h1>
            <p style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', margin: '2px 0 0 0' }}>
              Visualisasi tata letak denah meja, penggabungan meja (*table merges*), dan blokir meja sesuai dokumentasi Forkiva
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className={`erp-btn ${mergeMode ? 'erp-btn-primary' : ''}`}
            onClick={() => {
              setMergeMode(!mergeMode);
              setSelectedForMerge([]);
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, height: 32 }}
          >
            <Merge size={13} />
            <span>{mergeMode ? 'Batal Gabung Meja' : 'Gabung Meja (Merge)'}</span>
          </button>

          {mergeMode && (
            <button
              type="button"
              className="erp-btn erp-btn-success"
              disabled={selectedForMerge.length < 2}
              onClick={handleExecuteMerge}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, height: 32 }}
            >
              <Check size={13} />
              <span>Gabungkan {selectedForMerge.length} Meja</span>
            </button>
          )}

          <Link
            href="/restaurant/pos"
            className="erp-btn erp-btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, height: 32, textDecoration: 'none' }}
          >
            <Utensils size={13} />
            <span>POS Kasir</span>
          </Link>
        </div>
      </header>

      {/* ── KPI METRICS STRIP ── */}
      <div style={{
        background: 'var(--surface, #ffffff)',
        padding: '12px 24px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        overflowX: 'auto'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)' }}>Okupansi Meja:</span>
          <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--brand, #0284c7)' }}>{stats.occRate}%</span>
        </div>
        <div style={{ height: 16, width: 1, background: 'var(--border)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5 }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981' }} />
          <span>Tersedia: <strong>{stats.available}</strong></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5 }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }} />
          <span>Terisi: <strong>{stats.occupied}</strong></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5 }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b' }} />
          <span>Tagihan Tercetak: <strong>{stats.billed}</strong></span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5 }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#0284c7' }} />
          <span>Pembersihan: <strong>{stats.cleaning}</strong></span>
        </div>
      </div>

      {/* ── FLOOR & ZONE TABS ── */}
      <div style={{
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        {/* Floors */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {floors.map(fl => (
            <button
              key={fl}
              type="button"
              onClick={() => setSelectedFloor(fl)}
              style={{
                border: 'none',
                background: selectedFloor === fl ? '#0284c7' : 'var(--surface)',
                color: selectedFloor === fl ? '#fff' : 'var(--text-sub)',
                padding: '6px 14px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: selectedFloor === fl ? '0 1px 3px rgba(2,132,199,0.3)' : 'none',
                borderWidth: 1,
                borderStyle: 'solid',
                borderColor: selectedFloor === fl ? '#0284c7' : 'var(--border)'
              }}
            >
              {fl}
            </button>
          ))}
        </div>

        {/* Zones & Status Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select
            value={selectedZone}
            onChange={e => setSelectedZone(e.target.value)}
            className="erp-select"
            style={{ height: 30, fontSize: 11.5, padding: '0 8px' }}
          >
            {zones.map(z => (
              <option key={z} value={z}>{z === 'Semua' ? 'Semua Zona Ruangan' : z}</option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="erp-select"
            style={{ height: 30, fontSize: 11.5, padding: '0 8px' }}
          >
            <option value="all">Semua Status</option>
            <option value="available">Tersedia (Available)</option>
            <option value="occupied">Terisi (Occupied)</option>
            <option value="billed">Sudah Ditagih (Billed)</option>
            <option value="cleaning">Sedang Dibersihkan</option>
          </select>
        </div>
      </div>

      {/* ── TABLE GRID VIEW ── */}
      <div style={{ padding: '0 24px 30px' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: 16
        }}>
          {filteredTables.map(tbl => {
            const isSelectedMerge = selectedForMerge.includes(tbl.id);

            const statusColors: Record<string, { border: string; bg: string; badge: string; text: string }> = {
              available: { border: '#10b981', bg: 'rgba(16, 185, 129, 0.05)', badge: '#10b981', text: 'Tersedia' },
              occupied: { border: '#ef4444', bg: 'rgba(239, 68, 68, 0.05)', badge: '#ef4444', text: 'Terisi' },
              billed: { border: '#f59e0b', bg: 'rgba(245, 158, 11, 0.05)', badge: '#f59e0b', text: 'Ditagih' },
              cleaning: { border: '#0284c7', bg: 'rgba(2, 132, 199, 0.05)', badge: '#0284c7', text: 'Dibersihkan' },
              merged: { border: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.05)', badge: '#8b5cf6', text: 'Tergabung' }
            };

            const cfg = statusColors[tbl.status] || statusColors.available;

            return (
              <div
                key={tbl.id}
                className="erp-card"
                onClick={() => {
                  if (mergeMode) toggleMergeSelect(tbl.id);
                }}
                style={{
                  padding: 16,
                  borderRadius: 10,
                  border: isSelectedMerge ? '2px solid #8b5cf6' : `1.5px solid ${cfg.border}`,
                  background: isSelectedMerge ? 'rgba(139, 92, 246, 0.1)' : cfg.bg,
                  cursor: mergeMode ? 'pointer' : 'default',
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  transition: 'all 0.15s ease'
                }}
              >
                {/* Top row: Table No & Capacity */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)' }}>
                    {tbl.table_number}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-sub)' }}>
                    <Users size={12} />
                    <span>{tbl.capacity} Pax</span>
                  </div>
                </div>

                {/* Zone & Floor */}
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  {tbl.zone} &bull; {tbl.floor}
                </div>

                {/* Guest or Status Note */}
                <div style={{
                  minHeight: 28,
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: tbl.guest_name ? 'var(--text-main)' : 'var(--text-faint)',
                  display: 'flex',
                  alignItems: 'center'
                }}>
                  {tbl.is_blocked ? (
                    <span style={{ color: '#dc2626', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Lock size={12} /> {tbl.block_reason || 'Diblokir'}
                    </span>
                  ) : tbl.guest_name ? (
                    <span>Tamu: {tbl.guest_name}</span>
                  ) : (
                    <span>Siap Digunakan</span>
                  )}
                </div>

                {/* Bottom Status & Block Toggle */}
                <div style={{
                  marginTop: 6,
                  paddingTop: 8,
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <span style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: `${cfg.badge}20`,
                    color: cfg.badge
                  }}>
                    {cfg.text}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowBlockModal(tbl);
                    }}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      padding: 2,
                      color: tbl.is_blocked ? '#dc2626' : 'var(--text-faint)'
                    }}
                    title={tbl.is_blocked ? 'Buka Blokir Meja' : 'Blokir Meja (Reservasi/Maintenance)'}
                  >
                    {tbl.is_blocked ? <Unlock size={13} /> : <Lock size={13} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Block Table Modal */}
      {showBlockModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.4)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }} onClick={() => setShowBlockModal(null)}>
          <div style={{
            width: '100%',
            maxWidth: 400,
            background: 'var(--surface, #ffffff)',
            borderRadius: 12,
            padding: 24,
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 8px 0' }}>
              {showBlockModal.is_blocked ? 'Buka Blokir Meja' : 'Blokir Meja Operasional'}
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 14 }}>
              {showBlockModal.is_blocked
                ? `Buka kembali meja ${showBlockModal.table_number} agar dapat menerima pesanan & reservasi?`
                : `Blokir meja ${showBlockModal.table_number} untuk mencegah pemesanan atau reservasi pada jam tertentu.`}
            </p>

            {!showBlockModal.is_blocked && (
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', display: 'block', marginBottom: 4 }}>
                  Alasan Pemblokiran:
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Pemeliharaan meja / Private Event"
                  value={blockReasonInput}
                  onChange={e => setBlockReasonInput(e.target.value)}
                  className="erp-input"
                  style={{ width: '100%', height: 32, fontSize: 12 }}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setShowBlockModal(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className={`erp-btn ${showBlockModal.is_blocked ? 'erp-btn-primary' : 'erp-btn-danger'}`}
                onClick={() => handleToggleBlock(showBlockModal)}
              >
                {showBlockModal.is_blocked ? 'Ya, Buka Blokir' : 'Ya, Blokir Meja'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

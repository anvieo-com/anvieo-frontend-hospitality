'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Clock, Plus, Search, Filter, RefreshCw, CheckCircle2,
  AlertTriangle, DollarSign, ArrowUpRight, ArrowDownRight,
  User, Monitor, Coins, Check, X, ShieldAlert
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface SessionItem {
  id: string;
  register_name: string;
  cashier_name: string;
  opened_at: string;
  closed_at?: string;
  opening_cash_float: number;
  cash_sales: number;
  cash_in: number;
  cash_out: number;
  expected_cash: number;
  counted_cash?: number;
  discrepancy?: number;
  status: 'open' | 'closed';
  supervisor_name?: string;
}

interface CashMovementItem {
  id: string;
  session_id: string;
  type: 'cash_in' | 'cash_out';
  amount: number;
  reason: string;
  performed_by: string;
  timestamp: string;
}

const MOCK_SESSIONS: SessionItem[] = [
  {
    id: 'sess-1',
    register_name: 'Register Utama (Kasir 1)',
    cashier_name: 'Siti Rahma',
    opened_at: '2026-11-24 07:00',
    opening_cash_float: 500000,
    cash_sales: 1850000,
    cash_in: 0,
    cash_out: 50000,
    expected_cash: 2300000,
    status: 'open'
  },
  {
    id: 'sess-2',
    register_name: 'Register Bar & Lounge',
    cashier_name: 'Budi Santoso',
    opened_at: '2026-11-23 15:00',
    closed_at: '2026-11-23 23:30',
    opening_cash_float: 300000,
    cash_sales: 3200000,
    cash_in: 0,
    cash_out: 100000,
    expected_cash: 3400000,
    counted_cash: 3400000,
    discrepancy: 0,
    status: 'closed',
    supervisor_name: 'Manager Operasional'
  }
];

const MOCK_MOVEMENTS: CashMovementItem[] = [
  { id: 'cm-1', session_id: 'sess-1', type: 'cash_out', amount: 50000, reason: 'Beli galon air darurat & gas LPG', performed_by: 'Siti Rahma', timestamp: '2026-11-24 10:15' },
  { id: 'cm-2', session_id: 'sess-2', type: 'cash_out', amount: 100000, reason: 'Pengembalian uang kembalian pecahan kecil', performed_by: 'Budi Santoso', timestamp: '2026-11-23 18:30' }
];

export default function RestaurantSessionsPage() {
  const [activeTab, setActiveTab] = useState<'sessions' | 'movements'>('sessions');
  const [sessions, setSessions] = useState<SessionItem[]>(MOCK_SESSIONS);
  const [movements, setMovements] = useState<CashMovementItem[]>(MOCK_MOVEMENTS);

  const formatRupiah = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg, #f8fafc)', color: 'var(--text-main, #0f172a)' }}>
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
            background: 'linear-gradient(135deg, #0284c7, #6366f1)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)'
          }}>
            <Clock size={18} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Sesi Kasir, Register &amp; Mutasi Kas Laci (POS Sessions)</h1>
            <p style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', margin: '2px 0 0 0' }}>
              Manajemen shift kasir, modal awal (*opening float*), penutupan laci kas, dan rekonsiliasi selisih kas
            </p>
          </div>
        </div>

        <Link
          href="/restaurant/pos"
          className="erp-btn erp-btn-primary"
          style={{ textDecoration: 'none', fontSize: 12, height: 32, display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Monitor size={13} />
          <span>Buka POS Kasir</span>
        </Link>
      </header>

      {/* ── TABS ── */}
      <div style={{
        background: 'var(--surface, #ffffff)',
        padding: '10px 24px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        gap: 6
      }}>
        <button
          type="button"
          onClick={() => setActiveTab('sessions')}
          style={{
            border: 'none',
            background: activeTab === 'sessions' ? '#0284c7' : 'var(--bg, #f1f5f9)',
            color: activeTab === 'sessions' ? '#fff' : 'var(--text-sub)',
            padding: '6px 14px',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          Sesi Shift Kasir ({sessions.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('movements')}
          style={{
            border: 'none',
            background: activeTab === 'movements' ? '#0284c7' : 'var(--bg, #f1f5f9)',
            color: activeTab === 'movements' ? '#fff' : 'var(--text-sub)',
            padding: '6px 14px',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          Mutasi Kas Laci / Petty Cash ({movements.length})
        </button>
      </div>

      {/* ── CONTENT ── */}
      <div style={{ padding: '20px 24px' }}>
        {activeTab === 'sessions' && (
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr>
                  <th>Nama Register</th>
                  <th>Kasir Penanggung Jawab</th>
                  <th style={{ width: 140 }}>Waktu Buka / Tutup</th>
                  <th style={{ width: 120, textAlign: 'right' }}>Modal Awal</th>
                  <th style={{ width: 120, textAlign: 'right' }}>Penjualan Kas</th>
                  <th style={{ width: 120, textAlign: 'right' }}>Ekspektasi Kas</th>
                  <th style={{ width: 120, textAlign: 'right' }}>Kas Fisik (Counted)</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Selisih</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map(s => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{s.register_name}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>ID: {s.id}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.cashier_name}</div>
                      {s.supervisor_name && (
                        <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>Supervisor: {s.supervisor_name}</div>
                      )}
                    </td>
                    <td>
                      <div>Buka: {s.opened_at}</div>
                      <div style={{ color: 'var(--text-faint)' }}>Tutup: {s.closed_at || 'Masih Berjalan'}</div>
                    </td>
                    <td style={{ textAlign: 'right' }}>{formatRupiah(s.opening_cash_float)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: '#059669' }}>{formatRupiah(s.cash_sales)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatRupiah(s.expected_cash)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>
                      {s.counted_cash !== undefined ? formatRupiah(s.counted_cash) : '-'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {s.discrepancy !== undefined ? (
                        <span style={{ fontWeight: 700, color: s.discrepancy === 0 ? '#059669' : '#dc2626' }}>
                          {formatRupiah(s.discrepancy)}
                        </span>
                      ) : '-'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${s.status === 'open' ? 'chip-success' : 'chip-info'}`} style={{ fontSize: 10, textTransform: 'uppercase' }}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'movements' && (
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr>
                  <th style={{ width: 150 }}>Waktu Transaksi</th>
                  <th style={{ width: 120 }}>Tipe Mutasi</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Jumlah Uang</th>
                  <th>Alasan Operasional</th>
                  <th style={{ width: 150 }}>Petugas (Kasir)</th>
                </tr>
              </thead>
              <tbody>
                {movements.map(m => (
                  <tr key={m.id}>
                    <td>{m.timestamp}</td>
                    <td>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 4,
                        background: m.type === 'cash_in' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                        color: m.type === 'cash_in' ? '#059669' : '#dc2626'
                      }}>
                        {m.type === 'cash_in' ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
                        {m.type === 'cash_in' ? 'Kas Masuk' : 'Kas Keluar'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatRupiah(m.amount)}</td>
                    <td style={{ fontWeight: 600 }}>{m.reason}</td>
                    <td>{m.performed_by}</td>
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

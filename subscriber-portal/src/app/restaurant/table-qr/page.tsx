'use client';

import React, { useState } from 'react';
import {
  QrCode, Printer, Download, Share2, CheckCircle2,
  AlertTriangle, Eye, Sliders, ExternalLink, RefreshCw,
  Copy, Check, ShieldCheck
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface TableQrItem {
  id: string;
  table_number: string;
  zone_name: string;
  capacity: number;
  qr_token: string;
  ordering_mode: 'menu_only' | 'self_order' | 'self_order_and_pay';
  is_active: boolean;
  total_orders_today: number;
}

const MOCK_TABLE_QRS: TableQrItem[] = [
  { id: 't1', table_number: 'T01', zone_name: 'Main Dining Indoor', capacity: 4, qr_token: 'QR-T01-7F89', ordering_mode: 'self_order', is_active: true, total_orders_today: 14 },
  { id: 't2', table_number: 'T02', zone_name: 'Main Dining Indoor', capacity: 4, qr_token: 'QR-T02-4A21', ordering_mode: 'self_order', is_active: true, total_orders_today: 11 },
  { id: 't3', table_number: 'T03', zone_name: 'Main Dining Indoor', capacity: 2, qr_token: 'QR-T03-8B33', ordering_mode: 'self_order', is_active: true, total_orders_today: 8 },
  { id: 't4', table_number: 'T04', zone_name: 'Main Dining Indoor', capacity: 6, qr_token: 'QR-T04-1C90', ordering_mode: 'self_order', is_active: true, total_orders_today: 16 },
  { id: 't5', table_number: 'T05', zone_name: 'Garden Terrace Outdoor', capacity: 4, qr_token: 'QR-T05-9E52', ordering_mode: 'self_order', is_active: true, total_orders_today: 9 },
  { id: 't6', table_number: 'T06', zone_name: 'Garden Terrace Outdoor', capacity: 4, qr_token: 'QR-T06-3D14', ordering_mode: 'self_order', is_active: true, total_orders_today: 7 },
  { id: 'b1', table_number: 'BAR-01', zone_name: 'Bar & Lounge', capacity: 2, qr_token: 'QR-BAR1-2K88', ordering_mode: 'menu_only', is_active: true, total_orders_today: 5 },
  { id: 'v1', table_number: 'VIP-01', zone_name: 'Private VIP Room', capacity: 10, qr_token: 'QR-VIP1-9P44', ordering_mode: 'menu_only', is_active: false, total_orders_today: 0 }
];

export default function TableQrOrderingPage() {
  const [tables, setTables] = useState<TableQrItem[]>(MOCK_TABLE_QRS);
  const [selectedTable, setSelectedTable] = useState<TableQrItem>(MOCK_TABLE_QRS[0]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const handleCopyLink = (token: string) => {
    const url = `https://guest.anvieo.com/order?token=${token}`;
    navigator.clipboard?.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 1500);
  };

  const handleToggleActive = (id: string) => {
    setTables(tables.map(t => t.id === id ? { ...t, is_active: !t.is_active } : t));
    if (selectedTable.id === id) {
      setSelectedTable(prev => ({ ...prev, is_active: !prev.is_active }));
    }
  };

  const handleChangeMode = (id: string, mode: TableQrItem['ordering_mode']) => {
    setTables(tables.map(t => t.id === id ? { ...t, ordering_mode: mode } : t));
    if (selectedTable.id === id) {
      setSelectedTable(prev => ({ ...prev, ordering_mode: mode }));
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-app, #f8fafc)', display: 'flex', flexDirection: 'column' }}>
      <RestaurantNavTabs />

      <main style={{ padding: '24px', maxWidth: 1400, margin: '0 auto', width: '100%', flex: 1 }}>
        {/* Header Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7' }}>
                <QrCode size={22} />
              </div>
              <div>
                <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Pemesanan Mandiri Meja Tamu (Table QR Ordering)
                </h1>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-sub, #64748b)' }}>
                  Tamu dapat memindai QR Code di meja untuk melihat buku menu digital atau langsung memesan ke Kitchen KDS.
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={() => alert('Mencetak seluruh lembar QR meja (Tent Cards) format PDF A4...')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                border: '1px solid var(--border, #e2e8f0)',
                background: 'var(--surface, #ffffff)',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-main, #0f172a)',
                cursor: 'pointer'
              }}
            >
              <Printer size={15} />
              <span>Cetak Semua Label QR</span>
            </button>
          </div>
        </div>

        {/* Layout Split: Table List & Live QR Preview */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20 }}>
          {/* Table QR List */}
          <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                Daftar Meja &amp; Token Akses Tamu
              </h3>
              <span style={{ fontSize: 12, color: 'var(--text-sub, #64748b)' }}>
                {tables.filter(t => t.is_active).length} Meja QR Aktif
              </span>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Nomor Meja</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Area / Zona</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Mode Pemesanan</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Pesanan Hari Ini</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Status QR</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {tables.map(table => {
                  const isSelected = selectedTable.id === table.id;
                  return (
                    <tr
                      key={table.id}
                      onClick={() => setSelectedTable(table)}
                      style={{
                        borderBottom: '1px solid var(--border, #e2e8f0)',
                        background: isSelected ? 'rgba(2, 132, 199, 0.04)' : 'transparent',
                        cursor: 'pointer'
                      }}
                    >
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            padding: '4px 8px',
                            borderRadius: 6,
                            background: isSelected ? '#0284c7' : 'var(--bg-app, #f1f5f9)',
                            color: isSelected ? '#ffffff' : 'var(--text-main, #0f172a)',
                            fontWeight: 700,
                            fontFamily: 'monospace'
                          }}>
                            {table.table_number}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--text-sub, #64748b)' }}>({table.capacity} Kursi)</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px', color: 'var(--text-sub, #64748b)' }}>
                        {table.zone_name}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <select
                          value={table.ordering_mode}
                          onChange={e => handleChangeMode(table.id, e.target.value as any)}
                          onClick={e => e.stopPropagation()}
                          style={{
                            padding: '4px 8px',
                            borderRadius: 6,
                            border: '1px solid var(--border, #cbd5e1)',
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--text-main, #0f172a)',
                            background: 'var(--surface, #ffffff)'
                          }}
                        >
                          <option value="self_order">Pesan Mandiri (Kirim ke Dapur)</option>
                          <option value="menu_only">Lihat Menu Saja (Brosur)</option>
                          <option value="self_order_and_pay">Pesan &amp; Bayar QRIS Kasir</option>
                        </select>
                      </td>
                      <td style={{ padding: '14px 20px', textAlign: 'center', fontWeight: 600 }}>
                        {table.total_orders_today} pesanan
                      </td>
                      <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            handleToggleActive(table.id);
                          }}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            border: 'none',
                            cursor: 'pointer',
                            background: table.is_active ? 'rgba(16, 185, 129, 0.1)' : 'rgba(148, 163, 184, 0.15)',
                            color: table.is_active ? '#059669' : '#64748b'
                          }}
                        >
                          {table.is_active ? 'Aktif' : 'Non-Aktif'}
                        </button>
                      </td>
                      <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            handleCopyLink(table.qr_token);
                          }}
                          title="Salin Tautan Pemesanan Meja"
                          style={{
                            padding: '4px 8px',
                            borderRadius: 6,
                            border: '1px solid var(--border, #e2e8f0)',
                            background: 'var(--surface, #ffffff)',
                            cursor: 'pointer',
                            color: 'var(--text-sub, #64748b)'
                          }}
                        >
                          {copiedToken === table.qr_token ? <Check size={14} color="#059669" /> : <Copy size={14} />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Right Column: Live Table QR Card Preview */}
          <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-sub, #64748b)' }}>
                Pratinjau Meja {selectedTable.table_number}
              </span>
              <span style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 6,
                background: selectedTable.is_active ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                color: selectedTable.is_active ? '#059669' : '#dc2626'
              }}>
                {selectedTable.is_active ? 'Siap Dipindai' : 'QR Dinonaktifkan'}
              </span>
            </div>

            {/* Mock Tent Card Frame */}
            <div data-paper data-keep-color style={{
              width: 240,
              background: '#ffffff',
              borderRadius: 16,
              border: '2px solid #0284c7',
              padding: '20px 16px',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
              marginBottom: 20
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#0284c7', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Anvieo Grand Resto
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>
                MEJA {selectedTable.table_number}
              </div>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 14 }}>
                {selectedTable.zone_name}
              </div>

              {/* QR Graphic */}
              <div style={{
                width: 160,
                height: 160,
                margin: '0 auto',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6
              }}>
                <QrCode size={110} color="#0f172a" />
                <span style={{ fontSize: 10, fontFamily: 'monospace', fontWeight: 700, color: '#64748b' }}>
                  {selectedTable.qr_token}
                </span>
              </div>

              <div style={{ fontSize: 11, fontWeight: 600, color: '#0f172a', marginTop: 14 }}>
                Pindai untuk Pesan Menu
              </div>
              <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                Scan with Camera / WhatsApp
              </div>
            </div>

            {/* Quick Actions */}
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                onClick={() => alert(`Mengunduh label meja ${selectedTable.table_number} format SVG/PDF...`)}
                style={{
                  width: '100%',
                  padding: '9px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#0284c7',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: 'pointer'
                }}
              >
                <Download size={15} />
                <span>Unduh Gambar Label QR</span>
              </button>

              <button
                onClick={() => handleCopyLink(selectedTable.qr_token)}
                style={{
                  width: '100%',
                  padding: '9px',
                  borderRadius: 8,
                  border: '1px solid var(--border, #e2e8f0)',
                  background: 'var(--surface, #ffffff)',
                  color: 'var(--text-main, #0f172a)',
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: 'pointer'
                }}
              >
                {copiedToken === selectedTable.qr_token ? <Check size={15} color="#059669" /> : <Copy size={15} />}
                <span>{copiedToken === selectedTable.qr_token ? 'Tautan Disalin!' : 'Salin URL Tamu'}</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

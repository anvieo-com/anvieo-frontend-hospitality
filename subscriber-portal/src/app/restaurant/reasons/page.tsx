'use client';

import React, { useState } from 'react';
import {
  AlertCircle, Plus, Search, Filter, ShieldAlert,
  CheckCircle2, XCircle, Trash2, Edit2, Check, X
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface ReasonItem {
  id: string;
  code: string;
  type: 'cancellation' | 'item_void' | 'refund' | 'discount_override' | 'cash_movement';
  title: string;
  description: string;
  requires_manager_pin: boolean;
  is_active: boolean;
}

const MOCK_REASONS: ReasonItem[] = [
  {
    id: 'rsn-1',
    code: 'VOID_WRONG_INPUT',
    type: 'item_void',
    title: 'Salah Input Menu oleh Waiter',
    description: 'Kesalahan pemilihan varian produk atau item yang tidak diinginkan tamu sebelum dimasak.',
    requires_manager_pin: false,
    is_active: true
  },
  {
    id: 'rsn-2',
    code: 'VOID_FOOD_COMPLAINT',
    type: 'item_void',
    title: 'Komplain Tamu / Masakan Rusak / Asin',
    description: 'Makanan tidak sesuai standar rasa hotel, gosong, atau terdapat alergen.',
    requires_manager_pin: true,
    is_active: true
  },
  {
    id: 'rsn-3',
    code: 'CANCEL_GUEST_LEFT',
    type: 'cancellation',
    title: 'Tamu Meninggalkan Meja (Walk Out)',
    description: 'Pesanan belum dibayar dan tamu meninggalkan outlet resto.',
    requires_manager_pin: true,
    is_active: true
  },
  {
    id: 'rsn-4',
    code: 'REFUND_PAYMENT_ERROR',
    type: 'refund',
    title: 'Kelebihan Debet Mesin EDC / Double Charge',
    description: 'Transaksi tergesek dua kali pada mesin EDC bank merchant.',
    requires_manager_pin: true,
    is_active: true
  },
  {
    id: 'rsn-5',
    code: 'CASH_BUY_KITCHEN_URGENT',
    type: 'cash_movement',
    title: 'Kas Keluar: Pembelian Es Batu / Gas Elpiji Darurat',
    description: 'Petty cash keluar dari laci kasir untuk kebutuhan mendesak operasional dapur.',
    requires_manager_pin: false,
    is_active: true
  },
  {
    id: 'rsn-6',
    code: 'DISC_DIRECTOR_VIP',
    type: 'discount_override',
    title: 'Otorisasi Diskon Direksi / Owner Tamu VIP',
    description: 'Diskon pertemanan atau relasi eksekutif manajemen hotel.',
    requires_manager_pin: true,
    is_active: true
  }
];

export default function ReasonsPage() {
  const [reasons, setReasons] = useState<ReasonItem[]>(MOCK_REASONS);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // New Reason Form
  const [newCode, setNewCode] = useState('');
  const [newType, setNewType] = useState<ReasonItem['type']>('item_void');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newRequiresPin, setNewRequiresPin] = useState(true);

  const typeLabels: Record<ReasonItem['type'], string> = {
    cancellation: 'Pembatalan Pesanan',
    item_void: 'Void Item Makanan',
    refund: 'Pengembalian Dana (Refund)',
    discount_override: 'Otorisasi Diskon Khusus',
    cash_movement: 'Mutasi Kas Laci (Petty Cash)'
  };

  const handleCreateReason = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode || !newTitle) return;

    const r: ReasonItem = {
      id: `rsn-${Date.now()}`,
      code: newCode.toUpperCase(),
      type: newType,
      title: newTitle,
      description: newDesc,
      requires_manager_pin: newRequiresPin,
      is_active: true
    };

    setReasons([r, ...reasons]);
    setShowAddModal(false);
    setNewCode('');
    setNewTitle('');
    setNewDesc('');
  };

  const filteredReasons = reasons.filter(r => {
    const matchType = selectedType === 'all' || r.type === selectedType;
    const matchQuery = r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                       r.code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchType && matchQuery;
  });

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-app, #f8fafc)', display: 'flex', flexDirection: 'column' }}>
      <RestaurantNavTabs />

      <main style={{ padding: '24px', maxWidth: 1400, margin: '0 auto', width: '100%', flex: 1 }}>
        {/* Header Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7' }}>
                <AlertCircle size={22} />
              </div>
              <div>
                <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Alasan Operasional Kasir (Operational Reasons)
                </h1>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-sub, #64748b)' }}>
                  Master alasan standar untuk pembatalan order, void item dapur, refund pembayaran, dan mutasi kas kecil.
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={() => setShowAddModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                border: 'none',
                background: '#0284c7',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 2px 4px rgba(2, 132, 199, 0.2)'
              }}
            >
              <Plus size={16} />
              <span>Tambah Alasan Baru</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={() => setSelectedType('all')}
              style={{
                padding: '6px 12px',
                borderRadius: 20,
                border: '1px solid var(--border, #e2e8f0)',
                background: selectedType === 'all' ? '#0284c7' : 'var(--surface, #ffffff)',
                color: selectedType === 'all' ? '#ffffff' : 'var(--text-sub, #64748b)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Semua Kategori ({reasons.length})
            </button>
            <button
              onClick={() => setSelectedType('item_void')}
              style={{
                padding: '6px 12px',
                borderRadius: 20,
                border: '1px solid var(--border, #e2e8f0)',
                background: selectedType === 'item_void' ? '#0284c7' : 'var(--surface, #ffffff)',
                color: selectedType === 'item_void' ? '#ffffff' : 'var(--text-sub, #64748b)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Void Item
            </button>
            <button
              onClick={() => setSelectedType('cancellation')}
              style={{
                padding: '6px 12px',
                borderRadius: 20,
                border: '1px solid var(--border, #e2e8f0)',
                background: selectedType === 'cancellation' ? '#0284c7' : 'var(--surface, #ffffff)',
                color: selectedType === 'cancellation' ? '#ffffff' : 'var(--text-sub, #64748b)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Batal Order
            </button>
            <button
              onClick={() => setSelectedType('refund')}
              style={{
                padding: '6px 12px',
                borderRadius: 20,
                border: '1px solid var(--border, #e2e8f0)',
                background: selectedType === 'refund' ? '#0284c7' : 'var(--surface, #ffffff)',
                color: selectedType === 'refund' ? '#ffffff' : 'var(--text-sub, #64748b)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Refund
            </button>
            <button
              onClick={() => setSelectedType('cash_movement')}
              style={{
                padding: '6px 12px',
                borderRadius: 20,
                border: '1px solid var(--border, #e2e8f0)',
                background: selectedType === 'cash_movement' ? '#0284c7' : 'var(--surface, #ffffff)',
                color: selectedType === 'cash_movement' ? '#ffffff' : 'var(--text-sub, #64748b)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Kas Kecil
            </button>
          </div>

          <div style={{ position: 'relative', width: 280 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-sub, #94a3b8)' }} />
            <input
              type="text"
              placeholder="Cari alasan atau kode..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                borderRadius: 8,
                border: '1px solid var(--border, #e2e8f0)',
                background: 'var(--surface, #ffffff)',
                fontSize: 13
              }}
            />
          </div>
        </div>

        {/* Reasons Table */}
        <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', textAlign: 'left' }}>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Kode Alasan</th>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Kategori Operasional</th>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Nama Alasan &amp; Deskripsi</th>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Otorisasi PIN Manager</th>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredReasons.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                  <td style={{ padding: '14px 20px', fontFamily: 'monospace', fontWeight: 700, color: '#0284c7' }}>
                    {r.code}
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: 'rgba(2, 132, 199, 0.08)', color: '#0284c7' }}>
                      {typeLabels[r.type]}
                    </span>
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <strong style={{ color: 'var(--text-main, #0f172a)' }}>{r.title}</strong>
                    <div style={{ fontSize: 12, color: 'var(--text-sub, #64748b)', marginTop: 2 }}>{r.description}</div>
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    {r.requires_manager_pin ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 700, color: '#ea580c' }}>
                        <ShieldAlert size={13} />
                        Wajib PIN Supervisor
                      </span>
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--text-sub, #94a3b8)' }}>Kasir Bebas Pilih</span>
                    )}
                  </td>
                  <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                    <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600, background: 'rgba(16, 185, 129, 0.1)', color: '#059669' }}>
                      Aktif
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Modal: Tambah Alasan */}
        {showAddModal && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '16px'
          }}>
            <div style={{
              background: 'var(--surface, #ffffff)',
              borderRadius: 14,
              padding: '24px',
              maxWidth: 480,
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Tambah Alasan Operasional Baru
                </h3>
                <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateReason} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                      Kode Unik
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="VOID_SPOIL_01"
                      value={newCode}
                      onChange={e => setNewCode(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13, textTransform: 'uppercase' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                      Kategori Operasi
                    </label>
                    <select
                      value={newType}
                      onChange={e => setNewType(e.target.value as any)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13 }}
                    >
                      <option value="item_void">Void Item Menu</option>
                      <option value="cancellation">Pembatalan Pesanan</option>
                      <option value="refund">Refund Pembayaran</option>
                      <option value="discount_override">Diskon Khusus</option>
                      <option value="cash_movement">Kas Kecil (Petty Cash)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                    Judul Alasan
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Tamu Mengubah Pikiran Sebelum Disajikan"
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                    Deskripsi Detail
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Penjelasan konteks audit alasan ini..."
                    value={newDesc}
                    onChange={e => setNewDesc(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13, resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="chkMgrPin"
                    checked={newRequiresPin}
                    onChange={e => setNewRequiresPin(e.target.checked)}
                    style={{ width: 16, height: 16, accentColor: '#0284c7' }}
                  />
                  <label htmlFor="chkMgrPin" style={{ fontSize: 12, color: 'var(--text-main, #0f172a)', cursor: 'pointer' }}>
                    Wajib Otorisasi PIN Supervisor / Manajer saat dipilih kasir
                  </label>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', background: 'transparent', fontSize: 13, cursor: 'pointer' }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#0284c7', color: '#ffffff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Simpan Alasan
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

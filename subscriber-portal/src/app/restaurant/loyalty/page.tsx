'use client';

import React, { useState } from 'react';
import {
  Gift, Tag, Ticket, Award, Plus, Search, Filter,
  CheckCircle2, XCircle, Clock, Calendar, Percent,
  DollarSign, ChevronRight, Check, X, ShieldAlert
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface DiscountItem {
  id: string;
  name: string;
  code: string;
  type: 'percentage' | 'fixed_amount';
  value: number;
  min_order_amount: number;
  channel: 'all' | 'dine_in' | 'takeaway' | 'room_delivery';
  start_date: string;
  end_date: string;
  is_active: boolean;
  requires_supervisor_pin: boolean;
}

interface VoucherItem {
  id: string;
  code: string;
  description: string;
  discount_type: 'percentage' | 'fixed_amount';
  discount_value: number;
  max_usage: number;
  used_count: number;
  valid_until: string;
  is_active: boolean;
}

interface LoyaltyTierItem {
  id: string;
  tier_name: string;
  min_points: number;
  multiplier: number;
  perks: string;
  active_members: number;
}

const MOCK_DISCOUNTS: DiscountItem[] = [
  {
    id: 'disc-1',
    name: 'Diskon Happy Hour Sore (3-5 PM)',
    code: 'HAPPYHOUR20',
    type: 'percentage',
    value: 20,
    min_order_amount: 100000,
    channel: 'dine_in',
    start_date: '2026-11-01',
    end_date: '2026-12-31',
    is_active: true,
    requires_supervisor_pin: false
  },
  {
    id: 'disc-2',
    name: 'Diskon Tamu Hotel Menginap (In-House Guest)',
    code: 'HOTELGUEST10',
    type: 'percentage',
    value: 10,
    min_order_amount: 50000,
    channel: 'all',
    start_date: '2026-01-01',
    end_date: '2026-12-31',
    is_active: true,
    requires_supervisor_pin: false
  },
  {
    id: 'disc-3',
    name: 'Diskon Manager / Otorisasi Khusus F&B',
    code: 'MGRDISC30',
    type: 'percentage',
    value: 30,
    min_order_amount: 0,
    channel: 'all',
    start_date: '2026-01-01',
    end_date: '2026-12-31',
    is_active: true,
    requires_supervisor_pin: true
  },
  {
    id: 'disc-4',
    name: 'Potongan Flat Menu Sarapan Pagi',
    code: 'BREAKFAST25K',
    type: 'fixed_amount',
    value: 25000,
    min_order_amount: 150000,
    channel: 'dine_in',
    start_date: '2026-11-10',
    end_date: '2026-11-30',
    is_active: true,
    requires_supervisor_pin: false
  }
];

const MOCK_VOUCHERS: VoucherItem[] = [
  {
    id: 'vch-1',
    code: 'WELCOMERESTO50',
    description: 'Voucher Selamat Datang Tamu Suite Room',
    discount_type: 'fixed_amount',
    discount_value: 50000,
    max_usage: 100,
    used_count: 64,
    valid_until: '2026-12-31',
    is_active: true
  },
  {
    id: 'vch-2',
    code: 'WEEKENDCOFFEE',
    description: 'Gratis 1 Kopi Setiap Pembelian Pastry',
    discount_type: 'percentage',
    discount_value: 100,
    max_usage: 50,
    used_count: 48,
    valid_until: '2026-11-30',
    is_active: true
  },
  {
    id: 'vch-3',
    code: 'VIPDINING100K',
    description: 'Voucher Potongan Member Gold',
    discount_type: 'fixed_amount',
    discount_value: 100000,
    max_usage: 30,
    used_count: 12,
    valid_until: '2026-12-15',
    is_active: true
  }
];

const MOCK_TIERS: LoyaltyTierItem[] = [
  { id: 'tier-1', tier_name: 'Silver Member', min_points: 0, multiplier: 1.0, perks: 'Perolehan 1 Poin per Rp 10.000 belanja resto', active_members: 1420 },
  { id: 'tier-2', tier_name: 'Gold Member', min_points: 500, multiplier: 1.5, perks: 'Free welcome mocktail, 1.5x Poin, prioritas reservasi meja', active_members: 310 },
  { id: 'tier-3', tier_name: 'Platinum VIP', min_points: 1500, multiplier: 2.0, perks: 'Diskon permanen 10%, akses private dining room, 2x Poin', active_members: 68 }
];

export default function LoyaltyPage() {
  const [activeTab, setActiveTab] = useState<'discounts' | 'vouchers' | 'loyalty'>('discounts');
  const [searchQuery, setSearchQuery] = useState('');
  const [discounts, setDiscounts] = useState<DiscountItem[]>(MOCK_DISCOUNTS);
  const [vouchers, setVouchers] = useState<VoucherItem[]>(MOCK_VOUCHERS);
  const [showAddModal, setShowAddModal] = useState(false);

  // New discount modal state
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newType, setNewType] = useState<'percentage' | 'fixed_amount'>('percentage');
  const [newValue, setNewValue] = useState(10);
  const [newMinOrder, setNewMinOrder] = useState(50000);
  const [newRequiresPin, setNewRequiresPin] = useState(false);

  const handleCreateDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newCode) return;

    const item: DiscountItem = {
      id: `disc-${Date.now()}`,
      name: newName,
      code: newCode.toUpperCase(),
      type: newType,
      value: Number(newValue),
      min_order_amount: Number(newMinOrder),
      channel: 'all',
      start_date: new Date().toISOString().split('T')[0],
      end_date: '2026-12-31',
      is_active: true,
      requires_supervisor_pin: newRequiresPin
    };

    setDiscounts([item, ...discounts]);
    setShowAddModal(false);
    setNewName('');
    setNewCode('');
  };

  const filteredDiscounts = discounts.filter(d =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-app, #f8fafc)', display: 'flex', flexDirection: 'column' }}>
      <RestaurantNavTabs />

      <main style={{ padding: '24px', maxWidth: 1400, margin: '0 auto', width: '100%', flex: 1 }}>
        {/* Header Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7' }}>
                <Gift size={22} />
              </div>
              <div>
                <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Diskon, Voucher &amp; Program Loyalitas Resto
                </h1>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-sub, #64748b)' }}>
                  Kelola promo menu, diskon kasir POS, voucher bertarget, dan sistem loyalitas reward pelanggan.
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
              <span>Tambah Promosi Baru</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border, #e2e8f0)', marginBottom: 20 }}>
          <button
            onClick={() => setActiveTab('discounts')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'discounts' ? '2px solid #0284c7' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              fontSize: 13,
              fontWeight: activeTab === 'discounts' ? 700 : 500,
              color: activeTab === 'discounts' ? '#0284c7' : '#64748b',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <Tag size={15} />
            <span>Diskon Promosi Kasir ({discounts.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('vouchers')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'vouchers' ? '2px solid #0284c7' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              fontSize: 13,
              fontWeight: activeTab === 'vouchers' ? 700 : 500,
              color: activeTab === 'vouchers' ? '#0284c7' : '#64748b',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <Ticket size={15} />
            <span>Voucher &amp; Kupon ({vouchers.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('loyalty')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'loyalty' ? '2px solid #0284c7' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              fontSize: 13,
              fontWeight: activeTab === 'loyalty' ? 700 : 500,
              color: activeTab === 'loyalty' ? '#0284c7' : '#64748b',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <Award size={15} />
            <span>Tingkatan Member &amp; Poin Reward</span>
          </button>
        </div>

        {/* Tab Content: Discounts */}
        {activeTab === 'discounts' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12 }}>
              <div style={{ position: 'relative', width: 320 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-sub, #94a3b8)' }} />
                <input
                  type="text"
                  placeholder="Cari promo diskon atau kode..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 36px',
                    borderRadius: 8,
                    border: '1px solid var(--border, #e2e8f0)',
                    background: 'var(--surface, #ffffff)',
                    fontSize: 13,
                    color: 'var(--text-main, #0f172a)'
                  }}
                />
              </div>
            </div>

            <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', textAlign: 'left' }}>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Nama Promosi &amp; Kode</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Besaran Potongan</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Min. Order</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Kanal Layanan</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Otorisasi PIN</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDiscounts.map(disc => (
                    <tr key={disc.id} style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>{disc.name}</div>
                        <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#0284c7', background: 'rgba(2, 132, 199, 0.08)', padding: '2px 6px', borderRadius: 4, display: 'inline-block', marginTop: 4 }}>
                          {disc.code}
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px', fontWeight: 700, color: '#059669' }}>
                        {disc.type === 'percentage' ? `${disc.value}% OFF` : `Rp ${disc.value.toLocaleString('id-ID')} OFF`}
                      </td>
                      <td style={{ padding: '14px 20px', color: 'var(--text-sub, #64748b)' }}>
                        {disc.min_order_amount > 0 ? `Rp ${disc.min_order_amount.toLocaleString('id-ID')}` : 'Tanpa Minimum'}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'capitalize', color: 'var(--text-sub, #64748b)' }}>
                          {disc.channel === 'all' ? 'Semua Pesanan' : disc.channel.replace('_', ' ')}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        {disc.requires_supervisor_pin ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 700, color: '#ea580c' }}>
                            <ShieldAlert size={12} />
                            Wajib PIN Manager
                          </span>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-sub, #94a3b8)' }}>Otomatis Kasir</span>
                        )}
                      </td>
                      <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 600,
                          background: disc.is_active ? 'rgba(16, 185, 129, 0.1)' : 'rgba(148, 163, 184, 0.1)',
                          color: disc.is_active ? '#059669' : '#64748b'
                        }}>
                          {disc.is_active ? 'Aktif' : 'Non-Aktif'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab Content: Vouchers */}
        {activeTab === 'vouchers' && (
          <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', textAlign: 'left' }}>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Kode Voucher</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Deskripsi Kupon</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Nilai Potongan</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Penggunaan Kuota</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Berlaku Hingga</th>
                  <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {vouchers.map(vch => (
                  <tr key={vch.id} style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '14px 20px', fontFamily: 'monospace', fontWeight: 700, color: '#0284c7' }}>
                      {vch.code}
                    </td>
                    <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                      {vch.description}
                    </td>
                    <td style={{ padding: '14px 20px', fontWeight: 700, color: '#059669' }}>
                      {vch.discount_type === 'percentage' ? `${vch.discount_value}%` : `Rp ${vch.discount_value.toLocaleString('id-ID')}`}
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1, height: 6, background: '#e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ width: `${(vch.used_count / vch.max_usage) * 100}%`, height: '100%', background: '#0284c7' }} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>
                          {vch.used_count}/{vch.max_usage}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: '14px 20px', color: 'var(--text-sub, #64748b)' }}>
                      {vch.valid_until}
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                      <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600, background: 'rgba(16, 185, 129, 0.1)', color: '#059669' }}>
                        Tersedia
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab Content: Loyalty Tiers */}
        {activeTab === 'loyalty' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            {MOCK_TIERS.map(tier => (
              <div key={tier.id} style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>{tier.tier_name}</h3>
                    <span style={{ padding: '4px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: 'rgba(2, 132, 199, 0.1)', color: '#0284c7' }}>
                      {tier.multiplier}x Poin
                    </span>
                  </div>

                  <div style={{ fontSize: 13, color: 'var(--text-sub, #64748b)', marginBottom: 14 }}>
                    Ambang Batas Minimum: <strong style={{ color: 'var(--text-main, #0f172a)' }}>{tier.min_points} Poin</strong>
                  </div>

                  <div style={{ background: 'var(--bg-app, #f8fafc)', padding: '12px', borderRadius: 8, fontSize: 12, color: 'var(--text-main, #0f172a)', lineHeight: 1.5 }}>
                    <strong>Keuntungan (Perks):</strong><br />
                    {tier.perks}
                  </div>
                </div>

                <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid var(--border, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-sub, #64748b)' }}>Anggota Aktif:</span>
                  <strong style={{ fontSize: 14, color: '#059669' }}>{tier.active_members} Tamu</strong>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal: Tambah Diskon Baru */}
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
                  Tambah Promosi Diskon Kasir
                </h3>
                <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateDiscount} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                    Nama Promosi
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Promo Sarapan Hemat"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13 }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                      Kode Promo
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="SARAPAN15"
                      value={newCode}
                      onChange={e => setNewCode(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13, textTransform: 'uppercase' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                      Tipe Potongan
                    </label>
                    <select
                      value={newType}
                      onChange={e => setNewType(e.target.value as any)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13 }}
                    >
                      <option value="percentage">Persentase (%)</option>
                      <option value="fixed_amount">Nominal Flat (Rp)</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                      Nilai Potongan {newType === 'percentage' ? '(%)' : '(Rp)'}
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={newValue}
                      onChange={e => setNewValue(Number(e.target.value))}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13 }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                      Min. Nilai Order (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newMinOrder}
                      onChange={e => setNewMinOrder(Number(e.target.value))}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13 }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <input
                    type="checkbox"
                    id="chkPin"
                    checked={newRequiresPin}
                    onChange={e => setNewRequiresPin(e.target.checked)}
                    style={{ width: 16, height: 16, accentColor: '#0284c7' }}
                  />
                  <label htmlFor="chkPin" style={{ fontSize: 12, color: 'var(--text-main, #0f172a)', cursor: 'pointer' }}>
                    Wajib Otorisasi PIN Manager/Supervisor saat kasir menerapkan diskon ini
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
                    Simpan Promosi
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

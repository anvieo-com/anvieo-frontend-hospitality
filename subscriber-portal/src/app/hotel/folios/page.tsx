'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, CreditCard, Receipt, Search, RefreshCw, Plus, 
  DollarSign, CheckCircle2, AlertCircle, Calendar, ArrowUpRight, 
  ArrowDownLeft, Utensils, Coffee, Shirt, Sparkles, X, ChevronRight,
  Printer, User, Home
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import Link from 'next/link';

interface FolioTransaction {
  id: string;
  transaction_date: string;
  transaction_type: 'charge' | 'payment' | 'adjustment' | 'refund';
  category: string;
  description: string;
  amount: number;
  payment_method?: string;
  reference_no?: string;
  created_by_name?: string;
}

interface Folio {
  id: string;
  folio_no: string;
  reservation_id: string;
  room_number?: string;
  guest_name: string;
  total_charges: number;
  total_payments: number;
  balance: number;
  status: 'open' | 'settled' | 'transferred';
  opened_at: string;
  closed_at?: string;
  transactions?: FolioTransaction[];
}

export default function GuestFoliosPage() {
  const [folios, setFolios] = useState<Folio[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Selected Folio for Drawer / Detail
  const [selectedFolio, setSelectedFolio] = useState<Folio | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);

  // Modal Charge State (Tambah Biaya Ekstra)
  const [showChargeModal, setShowChargeModal] = useState<boolean>(false);
  const [chargeCategory, setChargeCategory] = useState<string>('restaurant');
  const [chargeDescription, setChargeDescription] = useState<string>('');
  const [chargeAmount, setChargeAmount] = useState<number>(0);
  const [postingCharge, setPostingCharge] = useState<boolean>(false);

  // Modal Payment State (Posting Pembayaran)
  const [showPaymentModal, setShowPaymentModal] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<string>('qris');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [postingPayment, setPostingPayment] = useState<boolean>(false);

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchFolios = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/folios');
      setFolios(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load folios:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFolios();
  }, []);

  // Fetch Folio Detail with transactions
  const loadFolioDetail = async (folioId: string) => {
    setLoadingDetail(true);
    try {
      const detail = await api.get(`/hotel/folios/${folioId}`);
      setSelectedFolio(detail);
    } catch (err: any) {
      console.error('Failed to load folio detail:', err);
    } finally {
      setLoadingDetail(false);
    }
  };

  // Filtered Folios
  const filteredFolios = useMemo(() => {
    return folios.filter(f => {
      const matchSearch = f.folio_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.guest_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.room_number && f.room_number.includes(searchTerm));
      const matchStatus = statusFilter === 'all' || f.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [folios, searchTerm, statusFilter]);

  // Open Charge Modal
  const handleOpenCharge = () => {
    setChargeCategory('restaurant');
    setChargeDescription('');
    setChargeAmount(0);
    setShowChargeModal(true);
  };

  // Submit Charge
  const handlePostCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFolio || chargeAmount <= 0) return;
    setPostingCharge(true);
    try {
      await api.post(`/hotel/folios/${selectedFolio.id}/transactions`, {
        transaction_type: 'charge',
        category: chargeCategory,
        description: chargeDescription || `Tagihan ${chargeCategory.toUpperCase()}`,
        amount: chargeAmount,
      });

      setNotification({ type: 'success', message: 'Biaya berhasil diposting ke folio tamu!' });
      setShowChargeModal(false);
      await loadFolioDetail(selectedFolio.id);
      await fetchFolios();
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Gagal memposting biaya' });
    } finally {
      setPostingCharge(false);
    }
  };

  // Open Payment Modal
  const handleOpenPayment = () => {
    if (!selectedFolio) return;
    setPaymentMethod('qris');
    setPaymentAmount(Math.max(0, Number(selectedFolio.balance || 0)));
    setPaymentRef('');
    setShowPaymentModal(true);
  };

  // Submit Payment
  const handlePostPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFolio || paymentAmount <= 0) return;
    setPostingPayment(true);
    try {
      await api.post(`/hotel/folios/${selectedFolio.id}/transactions`, {
        transaction_type: 'payment',
        category: 'settlement',
        description: `Pembayaran via ${paymentMethod.toUpperCase()}`,
        amount: paymentAmount,
        payment_method: paymentMethod,
        reference_no: paymentRef || undefined,
      });

      setNotification({ type: 'success', message: 'Pembayaran berhasil dibukukan!' });
      setShowPaymentModal(false);
      await loadFolioDetail(selectedFolio.id);
      await fetchFolios();
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Gagal memproses pembayaran' });
    } finally {
      setPostingPayment(false);
    }
  };

  // Total sums
  const totalOutstanding = useMemo(() => {
    return folios.filter(f => f.status === 'open').reduce((acc, f) => acc + Number(f.balance || 0), 0);
  }, [folios]);

  const totalCollected = useMemo(() => {
    return folios.reduce((acc, f) => acc + Number(f.total_payments || 0), 0);
  }, [folios]);

  return (
    <div className="erp-page">
      {/* ── TOPBAR ──────────────────────────────────────────────────────── */}
      <header className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #10b981, #059669)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            boxShadow: '0 4px 12px rgba(16,185,129,0.25)'
          }}>
            <Receipt size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                Guest Folio & Billing
              </h1>
              <span className="chip chip-success" style={{ fontSize: 11, fontWeight: 600 }}>
                Hotel & PMS
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
              Master Buku Tagihan Tamu, Biaya Incidental (Resto, Minibar, Laundry), & Pelunasan
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button 
            className="erp-btn erp-btn-secondary" 
            onClick={fetchFolios}
            title="Segarkan data"
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Segarkan</span>
          </button>
          <Link href="/hotel/front-desk" className="erp-btn erp-btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Home size={14} />
            <span>Front Desk</span>
          </Link>
        </div>
      </header>

      {/* ── NOTIFICATION TOAST ──────────────────────────────────────────── */}
      {notification && (
        <div style={{
          padding: '10px 16px',
          margin: '12px 24px 0',
          borderRadius: 8,
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: notification.type === 'success' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
          border: `1px solid ${notification.type === 'success' ? '#10b981' : '#ef4444'}`,
          color: notification.type === 'success' ? '#059669' : '#dc2626'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {notification.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{notification.message}</span>
          </div>
          <button 
            onClick={() => setNotification(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ── CONTENT SCROLL ──────────────────────────────────────────────── */}
      <main className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* KPI Summaries */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'rgba(239,68,68,0.12)',
              color: '#ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <CreditCard size={22} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>Piutang Folio Belum Lunas</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>
                Rp {totalOutstanding.toLocaleString('id-ID')}
              </div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'rgba(16,185,129,0.12)',
              color: '#10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <DollarSign size={22} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>Total Terbayar / Terkumpul</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>
                Rp {totalCollected.toLocaleString('id-ID')}
              </div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'rgba(37,99,235,0.12)',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Receipt size={22} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>Total Buku Folio</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>
                {folios.length} Folio
              </div>
            </div>
          </div>
        </div>

        {/* Toolbar & Filters */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className={`erp-btn ${statusFilter === 'all' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              onClick={() => setStatusFilter('all')}
              style={{ fontSize: 12, padding: '6px 14px' }}
            >
              Semua Folio ({folios.length})
            </button>
            <button
              className={`erp-btn ${statusFilter === 'open' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              onClick={() => setStatusFilter('open')}
              style={{ fontSize: 12, padding: '6px 14px' }}
            >
              Aktif / Open ({folios.filter(f => f.status === 'open').length})
            </button>
            <button
              className={`erp-btn ${statusFilter === 'settled' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              onClick={() => setStatusFilter('settled')}
              style={{ fontSize: 12, padding: '6px 14px' }}
            >
              Lunas / Settled ({folios.filter(f => f.status === 'settled').length})
            </button>
          </div>

          <div style={{ position: 'relative', width: 280 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input
              type="text"
              className="erp-input"
              placeholder="Cari folio, nama tamu, kamar..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>
        </div>

        {/* ── MAIN DATA TABLE CARD ─────────────────────────────────────── */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
              Daftar Buku Rekening Tamu (Guest Folios)
            </h2>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Menampilkan {filteredFolios.length} data
            </span>
          </div>

          <div className="erp-table-container">
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 140 }}>No. Folio</th>
                  <th>Nama Tamu</th>
                  <th style={{ width: 110 }}>No. Kamar</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Total Biaya</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Total Bayar</th>
                  <th style={{ width: 140, textAlign: 'right' }}>Sisa Saldo</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 140 }}>Tanggal Buka</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
                      <RefreshCw size={20} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                      <div>Memuat data folio...</div>
                    </td>
                  </tr>
                ) : filteredFolios.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-secondary)' }}>
                      <Receipt size={32} style={{ color: 'var(--text-secondary)', margin: '0 auto 10px' }} />
                      <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>Tidak Ada Folio Ditemukan</div>
                      <p style={{ margin: '4px 0 0', fontSize: 12 }}>Buku folio otomatis terbuat ketika reservasi kamar baru dibuat.</p>
                    </td>
                  </tr>
                ) : (
                  filteredFolios.map((f) => (
                    <tr 
                      key={f.id} 
                      onClick={() => loadFolioDetail(f.id)}
                      style={{ cursor: 'pointer', background: selectedFolio?.id === f.id ? 'var(--table-row-hover)' : undefined }}
                    >
                      <td style={{ fontWeight: 600, color: 'var(--accent-primary, #2563eb)' }}>
                        {f.folio_no}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{f.guest_name}</div>
                      </td>
                      <td>
                        {f.room_number ? (
                          <span style={{ fontWeight: 600 }}>Kamar {f.room_number}</span>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)', fontStyle: 'italic', fontSize: 12 }}>-</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)' }}>
                        Rp {Number(f.total_charges).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'right', color: '#10b981', fontWeight: 600 }}>
                        Rp {Number(f.total_payments).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: Number(f.balance) > 0 ? '#ef4444' : '#10b981' }}>
                        Rp {Number(f.balance).toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {f.status === 'open' ? (
                          <span className="chip chip-warning" style={{ fontSize: 11 }}>Open</span>
                        ) : (
                          <span className="chip chip-success" style={{ fontSize: 11 }}>Settled</span>
                        )}
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {f.opened_at ? f.opened_at.substring(0, 10) : '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="erp-btn erp-btn-secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            loadFolioDetail(f.id);
                          }}
                          style={{ padding: '4px 10px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <span>Rincian</span>
                          <ChevronRight size={12} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Total Saldo Keseluruhan</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Rp {filteredFolios.reduce((acc, f) => acc + Number(f.total_charges || 0), 0).toLocaleString('id-ID')}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: '#10b981' }}>
                    Rp {filteredFolios.reduce((acc, f) => acc + Number(f.total_payments || 0), 0).toLocaleString('id-ID')}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: '#ef4444' }}>
                    Rp {filteredFolios.reduce((acc, f) => acc + Number(f.balance || 0), 0).toLocaleString('id-ID')}
                  </td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="erp-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Klik baris folio untuk melihat mutasi transaksi buku rekening
            </span>
          </div>
        </div>
      </main>

      {/* ── RIGHT SLIDE-OVER DRAWER: FOLIO DETAIL & MUTATION LEDGER ──── */}
      {selectedFolio && (
        <div className="erp-overlay" onClick={() => setSelectedFolio(null)}>
          <div className="erp-drawer erp-drawer-half" onClick={(e) => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Receipt size={20} style={{ color: '#10b981' }} />
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                    Folio #{selectedFolio.folio_no}
                  </h3>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {selectedFolio.guest_name} • {selectedFolio.room_number ? `Kamar ${selectedFolio.room_number}` : 'Kamar Belum Dialokasi'}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedFolio(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--text-secondary)' }}
              >
                ✕
              </button>
            </div>

            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {/* Financial Status Banner */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 12,
                padding: 14,
                borderRadius: 10,
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)'
              }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total Biaya</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                    Rp {Number(selectedFolio.total_charges).toLocaleString('id-ID')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total Pembayaran</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#10b981' }}>
                    Rp {Number(selectedFolio.total_payments).toLocaleString('id-ID')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Sisa Saldo</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: Number(selectedFolio.balance) > 0 ? '#ef4444' : '#10b981' }}>
                    Rp {Number(selectedFolio.balance).toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              {/* Action Buttons: Post Charge & Settle Payment */}
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  className="erp-btn erp-btn-secondary"
                  onClick={handleOpenCharge}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  <Plus size={14} />
                  <span>Tambah Biaya (Resto/Laundry)</span>
                </button>
                <button
                  className="erp-btn erp-btn-primary"
                  onClick={handleOpenPayment}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  <CreditCard size={14} />
                  <span>Posting Pembayaran</span>
                </button>
              </div>

              {/* Transaction Ledger Table */}
              <div>
                <h4 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Mutasi Ledger Folio
                </h4>

                <div className="erp-table-container">
                  <table className="erp-table" style={{ fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th>Waktu</th>
                        <th>Keterangan / Kategori</th>
                        <th>Tipe</th>
                        <th style={{ textAlign: 'right' }}>Jumlah</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingDetail ? (
                        <tr>
                          <td colSpan={4} style={{ textAlign: 'center', padding: '24px 0' }}>
                            <RefreshCw size={16} className="animate-spin" style={{ margin: '0 auto' }} />
                          </td>
                        </tr>
                      ) : !selectedFolio.transactions || selectedFolio.transactions.length === 0 ? (
                        <tr>
                          <td colSpan={4} style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>
                            Belum ada mutasi transaksi tambahan
                          </td>
                        </tr>
                      ) : (
                        selectedFolio.transactions.map((tx) => (
                          <tr key={tx.id}>
                            <td style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                              {tx.transaction_date ? tx.transaction_date.substring(0, 16).replace('T', ' ') : '-'}
                            </td>
                            <td>
                              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{tx.description}</div>
                              <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                                Kategori: {tx.category} {tx.payment_method ? `• Via ${tx.payment_method.toUpperCase()}` : ''}
                              </div>
                            </td>
                            <td>
                              {tx.transaction_type === 'charge' ? (
                                <span className="chip chip-warning" style={{ fontSize: 10, padding: '1px 6px' }}>Biaya</span>
                              ) : (
                                <span className="chip chip-success" style={{ fontSize: 10, padding: '1px 6px' }}>Bayar</span>
                              )}
                            </td>
                            <td style={{ 
                              textAlign: 'right', 
                              fontWeight: 600, 
                              color: tx.transaction_type === 'charge' ? 'var(--text-primary)' : '#10b981' 
                            }}>
                              {tx.transaction_type === 'payment' ? '-' : '+'} Rp {Number(tx.amount).toLocaleString('id-ID')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="erp-drawer-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => window.print()}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Printer size={14} />
                <span>Cetak Tagihan</span>
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setSelectedFolio(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL POST CHARGE (TAMBAH BIAYA INCIDENTAL) ───────────────── */}
      {showChargeModal && (
        <div className="erp-overlay">
          <div className="erp-modal" style={{ maxWidth: 440 }}>
            <div className="erp-modal-header">
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                Tambah Biaya Incidental
              </h3>
              <button 
                onClick={() => setShowChargeModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePostCharge}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-field">
                  <label className="erp-label">Kategori Biaya *</label>
                  <select
                    className="erp-select"
                    value={chargeCategory}
                    onChange={(e) => setChargeCategory(e.target.value)}
                  >
                    <option value="restaurant">Restoran & F&B (Room Service)</option>
                    <option value="minibar">Minibar Konsumsi</option>
                    <option value="laundry">Laundry & Dry Cleaning</option>
                    <option value="spa">Spa & Wellness</option>
                    <option value="transport">Antar-Jemput Bandara / Transport</option>
                    <option value="damage">Kompensasi Kerusakan / Kehilangan</option>
                    <option value="other">Lain-lain</option>
                  </select>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan Tagihan</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Contoh: Dinner Nasi Goreng Kampung + Es Teh (2 porsi)"
                    value={chargeDescription}
                    onChange={(e) => setChargeDescription(e.target.value)}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Jumlah Biaya (Rp) *</label>
                  <input
                    type="number"
                    className="erp-input"
                    placeholder="0"
                    value={chargeAmount || ''}
                    onChange={(e) => setChargeAmount(Number(e.target.value))}
                    required
                    min={1000}
                  />
                </div>
              </div>

              <div className="erp-modal-footer">
                <button
                  type="button"
                  className="erp-btn erp-btn-secondary"
                  onClick={() => setShowChargeModal(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={postingCharge || chargeAmount <= 0}
                >
                  {postingCharge ? 'Menyimpan...' : 'Posting Biaya'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL POST PAYMENT (SETTLEMENT / PEMBAYARAN) ──────────────── */}
      {showPaymentModal && (
        <div className="erp-overlay">
          <div className="erp-modal" style={{ maxWidth: 440 }}>
            <div className="erp-modal-header">
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                Pembayaran Tagihan Folio
              </h3>
              <button 
                onClick={() => setShowPaymentModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePostPayment}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-field">
                  <label className="erp-label">Metode Pembayaran *</label>
                  <select
                    className="erp-select"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="qris">QRIS Dinamis (BCA / Mandiri / GoPay)</option>
                    <option value="credit_card">Kartu Kredit (EDC Visa/Mastercard)</option>
                    <option value="debit_card">Kartu Debit</option>
                    <option value="cash">Tunai (Cash Front Desk)</option>
                    <option value="transfer">Bank Transfer (BCA / Mandiri / BNI)</option>
                  </select>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nominal Pembayaran (Rp) *</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={paymentAmount || ''}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    required
                    min={1000}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nomor Referensi / Approval Code EDC</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Contoh: REF-928374 / TRACE-0012"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                  />
                </div>
              </div>

              <div className="erp-modal-footer">
                <button
                  type="button"
                  className="erp-btn erp-btn-secondary"
                  onClick={() => setShowPaymentModal(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={postingPayment || paymentAmount <= 0}
                >
                  {postingPayment ? 'Memproses...' : 'Konfirmasi Bayar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

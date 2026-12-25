'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileCheck, Calendar, DollarSign, ArrowUpRight, CheckCircle2,
  AlertTriangle, RefreshCw, Send, Check, ShieldCheck,
  CreditCard, QrCode, Coins, Building, ArrowRight, Printer
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface TenderSummary {
  method: string;
  category: 'cash' | 'edc' | 'qris' | 'room_charge' | 'compliment';
  transaction_count: number;
  total_amount: number;
}

interface DenominationCount {
  value: number;
  label: string;
  count: number;
}

export default function DailyFinancePage() {
  const [selectedDate, setSelectedDate] = useState('2026-11-24');
  const [activeTab, setActiveTab] = useState<'tender' | 'denominations' | 'journal'>('tender');
  const [isClosingApproved, setIsClosingApproved] = useState(false);
  const [journalPosted, setJournalPosted] = useState(false);

  // Denominations for cash handover to safe
  const [denominations, setDenominations] = useState<DenominationCount[]>([
    { value: 100000, label: 'Rp 100.000', count: 48 },
    { value: 50000, label: 'Rp 50.000', count: 32 },
    { value: 20000, label: 'Rp 20.000', count: 25 },
    { value: 10000, label: 'Rp 10.000', count: 40 },
    { value: 5000, label: 'Rp 5.000', count: 30 },
    { value: 2000, label: 'Rp 2.000', count: 20 },
    { value: 1000, label: 'Rp 1.000 (Koin/Kertas)', count: 15 },
  ]);

  const tenders: TenderSummary[] = [
    { method: 'Tunai Kasir (Cash Register)', category: 'cash', transaction_count: 54, total_amount: 7490000 },
    { method: 'EDC Mandiri (Debit/Credit)', category: 'edc', transaction_count: 32, total_amount: 5120000 },
    { method: 'EDC BCA (Debit/Credit)', category: 'edc', transaction_count: 28, total_amount: 4350000 },
    { method: 'QRIS Statis & Dinamis', category: 'qris', transaction_count: 41, total_amount: 3880000 },
    { method: 'Room Charge (Front Desk PMS)', category: 'room_charge', transaction_count: 14, total_amount: 2950000 },
    { method: 'Complimentary / Management VIP', category: 'compliment', transaction_count: 3, total_amount: 450000 }
  ];

  const totalGross = 24240000;
  const totalDiscount = 1200000;
  const subtotalNet = 23040000;
  const pb1Tax = 2304000; // 10%
  const serviceCharge = 1152000; // 5%
  const grandTotal = 26496000;

  const countedPhysicalCash = denominations.reduce((sum, item) => sum + (item.value * item.count), 0);
  const expectedCashSystem = 7490000;
  const cashDiscrepancy = countedPhysicalCash - expectedCashSystem;

  const handleDenominationChange = (index: number, val: number) => {
    const updated = [...denominations];
    updated[index].count = Math.max(0, val);
    setDenominations(updated);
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
                <FileCheck size={22} />
              </div>
              <div>
                <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Tutup Kasir Harian &amp; Rekonsiliasi EOD
                </h1>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-sub, #64748b)' }}>
                  End of Day (EOD) audit, serah terima brankas fisik, dan bridge jurnal akuntansi otomatis ke Anvieo Finance ERP.
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface, #ffffff)', padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border, #e2e8f0)' }}>
              <Calendar size={15} color="#64748b" />
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                style={{ border: 'none', background: 'transparent', fontSize: 13, fontWeight: 600, color: 'var(--text-main, #0f172a)', outline: 'none' }}
              />
            </div>

            <button
              onClick={() => alert('Mencetak struk rekapitulasi audit Z-Report harian...')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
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
              <span>Cetak Z-Report</span>
            </button>

            {!isClosingApproved ? (
              <button
                onClick={() => setIsClosingApproved(true)}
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
                <Check size={16} />
                <span>Kunci &amp; Setujui EOD</span>
              </button>
            ) : (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, background: 'rgba(16, 185, 129, 0.1)', color: '#059669', fontSize: 13, fontWeight: 700 }}>
                <CheckCircle2 size={16} />
                <span>EOD Terkunci (Closed)</span>
              </div>
            )}
          </div>
        </div>

        {/* Integration Callout Banner */}
        <div style={{
          background: 'linear-gradient(90deg, #eff6ff 0%, #f0fdf4 100%)',
          border: '1px solid #bfdbfe',
          borderRadius: 12,
          padding: '14px 18px',
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff' }}>
              <Building size={18} />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#1e3a8a' }}>
                Integrasi Otomatis Buku Besar Anvieo Finance ERP
              </div>
              <div style={{ fontSize: 12, color: '#3b82f6' }}>
                Seluruh transaksi F&amp;B, PB1 (10%), Service Charge (5%), dan transfer Room Charge siap dijurnal otomatis tanpa entri ulang manual.
              </div>
            </div>
          </div>
          <Link
            href="/finance/journal"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 700,
              padding: '7px 14px',
              borderRadius: 8,
              background: '#0284c7',
              color: '#ffffff',
              textDecoration: 'none'
            }}
          >
            <span>Buka Jurnal Umum Finance</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>

        {/* Financial KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
          <div style={{ background: 'var(--surface, #ffffff)', padding: '16px', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #64748b)', textTransform: 'uppercase' }}>Penjualan Kotor (Gross)</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-main, #0f172a)', marginTop: 4 }}>
              Rp {totalGross.toLocaleString('id-ID')}
            </div>
            <div style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>Diskon: -Rp {totalDiscount.toLocaleString('id-ID')}</div>
          </div>

          <div style={{ background: 'var(--surface, #ffffff)', padding: '16px', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #64748b)', textTransform: 'uppercase' }}>Pajak PB1 Resto (10%)</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#0284c7', marginTop: 4 }}>
              Rp {pb1Tax.toLocaleString('id-ID')}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub, #64748b)', marginTop: 4 }}>Hutang Pajak Daerah Bapenda</div>
          </div>

          <div style={{ background: 'var(--surface, #ffffff)', padding: '16px', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #64748b)', textTransform: 'uppercase' }}>Service Charge (5%)</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#7c3aed', marginTop: 4 }}>
              Rp {serviceCharge.toLocaleString('id-ID')}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub, #64748b)', marginTop: 4 }}>Alokasi Tip &amp; Service Staf</div>
          </div>

          <div style={{ background: 'var(--surface, #ffffff)', padding: '16px', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub, #64748b)', textTransform: 'uppercase' }}>Total Bersih (Grand Total)</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#059669', marginTop: 4 }}>
              Rp {grandTotal.toLocaleString('id-ID')}
            </div>
            <div style={{ fontSize: 11, color: '#059669', marginTop: 4 }}>172 transaksi terselesaikan</div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border, #e2e8f0)', marginBottom: 20 }}>
          <button
            onClick={() => setActiveTab('tender')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'tender' ? '2px solid #0284c7' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              fontSize: 13,
              fontWeight: activeTab === 'tender' ? 700 : 500,
              color: activeTab === 'tender' ? '#0284c7' : '#64748b',
              cursor: 'pointer'
            }}
          >
            1. Rekapitulasi Metode Bayar (Tenders)
          </button>
          <button
            onClick={() => setActiveTab('denominations')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'denominations' ? '2px solid #0284c7' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              fontSize: 13,
              fontWeight: activeTab === 'denominations' ? 700 : 500,
              color: activeTab === 'denominations' ? '#0284c7' : '#64748b',
              cursor: 'pointer'
            }}
          >
            2. Hitung Fisik Kas Brankas (Safe Handover)
          </button>
          <button
            onClick={() => setActiveTab('journal')}
            style={{
              padding: '10px 16px',
              borderBottom: activeTab === 'journal' ? '2px solid #0284c7' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              fontSize: 13,
              fontWeight: activeTab === 'journal' ? 700 : 500,
              color: activeTab === 'journal' ? '#0284c7' : '#64748b',
              cursor: 'pointer'
            }}
          >
            3. Bridge Jurnal Akuntansi (Double-Entry)
          </button>
        </div>

        {/* Tab 1: Tender Summary */}
        {activeTab === 'tender' && (
          <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Rincian Penerimaan Kasir per Metode Pembayaran
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-sub, #64748b)' }}>
                  Total setoran yang harus diverifikasi dari mesin EDC, QRIS Gateway, dan Front Desk Room Charge.
                </p>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', textAlign: 'left' }}>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Kanal / Metode Bayar</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Kategori Akun</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Jml Transaksi</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'right' }}>Total Penerimaan</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Status Rekonsiliasi</th>
                  </tr>
                </thead>
                <tbody>
                  {tenders.map((tender, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                      <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {tender.category === 'cash' && <Coins size={16} color="#059669" />}
                          {tender.category === 'edc' && <CreditCard size={16} color="#0284c7" />}
                          {tender.category === 'qris' && <QrCode size={16} color="#7c3aed" />}
                          {tender.category === 'room_charge' && <Building size={16} color="#ea580c" />}
                          {tender.category === 'compliment' && <ShieldCheck size={16} color="#64748b" />}
                          <span>{tender.method}</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px', color: 'var(--text-sub, #64748b)' }}>
                        {tender.category === 'cash' ? '1111 - Kas Operasional Resto' :
                         tender.category === 'edc' ? '1112 - Rekening Penampung EDC' :
                         tender.category === 'qris' ? '1114 - QRIS Settlement Gateway' :
                         tender.category === 'room_charge' ? '1130 - Piutang Tamu Kamar (Front Desk)' : '5310 - Biaya Promosi / Entertainment'}
                      </td>
                      <td style={{ padding: '14px 20px', textAlign: 'center', fontWeight: 600 }}>
                        {tender.transaction_count} tx
                      </td>
                      <td style={{ padding: '14px 20px', textAlign: 'right', fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                        Rp {tender.total_amount.toLocaleString('id-ID')}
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
                          background: 'rgba(16, 185, 129, 0.1)',
                          color: '#059669'
                        }}>
                          <CheckCircle2 size={12} />
                          Cocok (Matched)
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ background: 'var(--bg-app, #f8fafc)', fontWeight: 800 }}>
                    <td colSpan={2} style={{ padding: '14px 20px', color: 'var(--text-main, #0f172a)' }}>
                      Total Penerimaan Bersih Semua Metode
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'center' }}>172 tx</td>
                    <td style={{ padding: '14px 20px', textAlign: 'right', color: '#0284c7', fontSize: 15 }}>
                      Rp {grandTotal.toLocaleString('id-ID')}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Physical Cash Denominations */}
        {activeTab === 'denominations' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
            <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', padding: '20px' }}>
              <div style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Perhitungan Fisik Uang Brankas (Cash Denominations)
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-sub, #64748b)' }}>
                  Masukkan jumlah lembar / keping uang fisik saat penutupan kasir untuk diserahkan ke General Cashier / Brankas Hotel.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {denominations.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-app, #f8fafc)', border: '1px solid var(--border, #e2e8f0)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Coins size={16} color="#0284c7" />
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>{item.label}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input
                          type="number"
                          min="0"
                          value={item.count}
                          onChange={e => handleDenominationChange(idx, parseInt(e.target.value) || 0)}
                          style={{
                            width: 70,
                            padding: '6px 10px',
                            textAlign: 'center',
                            borderRadius: 6,
                            border: '1px solid var(--border, #cbd5e1)',
                            fontSize: 13,
                            fontWeight: 700
                          }}
                        />
                        <span style={{ fontSize: 12, color: 'var(--text-sub, #64748b)' }}>lembar</span>
                      </div>

                      <div style={{ width: 130, textAlign: 'right', fontSize: 13, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                        Rp {(item.value * item.count).toLocaleString('id-ID')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reconciliation Card */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', padding: '20px' }}>
                <h4 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 14px', color: 'var(--text-main, #0f172a)' }}>
                  Hasil Rekonsiliasi Kas Fisik
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-sub, #64748b)' }}>Kas Harapan Sistem POS:</span>
                    <span style={{ fontWeight: 600 }}>Rp {expectedCashSystem.toLocaleString('id-ID')}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-sub, #64748b)' }}>Kas Fisik Terhitung:</span>
                    <span style={{ fontWeight: 700, color: '#0284c7' }}>Rp {countedPhysicalCash.toLocaleString('id-ID')}</span>
                  </div>

                  <div style={{ borderTop: '1px dashed var(--border, #e2e8f0)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600 }}>Selisih (Variance):</span>
                    <span style={{
                      fontWeight: 800,
                      color: cashDiscrepancy === 0 ? '#059669' : cashDiscrepancy > 0 ? '#0284c7' : '#dc2626'
                    }}>
                      {cashDiscrepancy === 0 ? 'Rp 0 (Sempurna)' : `${cashDiscrepancy > 0 ? '+' : ''}Rp ${cashDiscrepancy.toLocaleString('id-ID')}`}
                    </span>
                  </div>
                </div>

                <div style={{ marginTop: 20 }}>
                  <button
                    onClick={() => alert('Data serah terima brankas hotel tersimpan!')}
                    style={{
                      width: '100%',
                      padding: '10px',
                      borderRadius: 8,
                      border: 'none',
                      background: '#059669',
                      color: '#ffffff',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Simpan Serah Terima Kas
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Double-Entry Journal Bridge */}
        {activeTab === 'journal' && (
          <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border, #e2e8f0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Draft Jurnal Akuntansi Resto (Double-Entry General Ledger)
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-sub, #64748b)' }}>
                  Data staging otomatis yang akan di-posting langsung ke Modul Finance Anvieo ERP.
                </p>
              </div>

              {!journalPosted ? (
                <button
                  onClick={() => setJournalPosted(true)}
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
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <Send size={15} />
                  <span>Posting ke Jurnal Anvieo Finance</span>
                </button>
              ) : (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, background: 'rgba(16, 185, 129, 0.1)', color: '#059669', fontSize: 12, fontWeight: 700 }}>
                  <CheckCircle2 size={15} />
                  <span>Jurnal Ter-posting: #JV-20261124-RMS01</span>
                </div>
              )}
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', textAlign: 'left' }}>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Kode Akun (CoA)</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Nama Rekening Akuntansi</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'right' }}>Debit (IDR)</th>
                    <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'right' }}>Kredit (IDR)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '12px 20px', fontFamily: 'monospace', fontWeight: 700 }}>1111-01</td>
                    <td style={{ padding: '12px 20px' }}>Kas Operasional Restoran (Cash in Safe)</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>Rp 7.490.000</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', color: '#94a3b8' }}>-</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '12px 20px', fontFamily: 'monospace', fontWeight: 700 }}>1112-05</td>
                    <td style={{ padding: '12px 20px' }}>Kliring Bank EDC Mandiri &amp; BCA</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>Rp 9.470.000</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', color: '#94a3b8' }}>-</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '12px 20px', fontFamily: 'monospace', fontWeight: 700 }}>1114-02</td>
                    <td style={{ padding: '12px 20px' }}>Penampung QRIS Settlement</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>Rp 3.880.000</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', color: '#94a3b8' }}>-</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '12px 20px', fontFamily: 'monospace', fontWeight: 700 }}>1130-01</td>
                    <td style={{ padding: '12px 20px' }}>Piutang Tamu Menginap (Front Desk Room Charge)</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>Rp 2.950.000</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', color: '#94a3b8' }}>-</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '12px 20px', fontFamily: 'monospace', fontWeight: 700 }}>5310-09</td>
                    <td style={{ padding: '12px 20px' }}>Biaya Complimentary &amp; Promo VIP</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>Rp 450.000</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', color: '#94a3b8' }}>-</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '12px 20px', fontFamily: 'monospace', fontWeight: 700 }}>4110-01</td>
                    <td style={{ padding: '12px 20px', paddingLeft: 40, fontStyle: 'italic' }}>Pendapatan Makanan (Food Sales)</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', color: '#94a3b8' }}>-</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 700, color: '#059669' }}>Rp 16.128.000</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '12px 20px', fontFamily: 'monospace', fontWeight: 700 }}>4120-01</td>
                    <td style={{ padding: '12px 20px', paddingLeft: 40, fontStyle: 'italic' }}>Pendapatan Minuman (Beverage Sales)</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', color: '#94a3b8' }}>-</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 700, color: '#059669' }}>Rp 6.912.000</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '12px 20px', fontFamily: 'monospace', fontWeight: 700 }}>2130-01</td>
                    <td style={{ padding: '12px 20px', paddingLeft: 40, fontStyle: 'italic' }}>Hutang Pajak Restoran (PB1 10%)</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', color: '#94a3b8' }}>-</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 700, color: '#0284c7' }}>Rp 2.304.000</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                    <td style={{ padding: '12px 20px', fontFamily: 'monospace', fontWeight: 700 }}>2140-01</td>
                    <td style={{ padding: '12px 20px', paddingLeft: 40, fontStyle: 'italic' }}>Hutang Service Charge Karyawan (5%)</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', color: '#94a3b8' }}>-</td>
                    <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 700, color: '#7c3aed' }}>Rp 1.152.000</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr style={{ background: 'var(--bg-app, #f8fafc)', fontWeight: 800 }}>
                    <td colSpan={2} style={{ padding: '14px 20px', color: 'var(--text-main, #0f172a)' }}>
                      Total Seimbang (Balanced)
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'right', color: '#0284c7', fontSize: 14 }}>
                      Rp 24.240.000
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'right', color: '#0284c7', fontSize: 14 }}>
                      Rp 24.240.000
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

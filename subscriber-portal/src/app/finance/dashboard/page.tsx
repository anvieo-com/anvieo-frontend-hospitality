"use client";

import React, { useState, useEffect } from "react";
import {
  Building2, Wallet, TrendingUp, TrendingDown, ShieldCheck,
  ArrowRight, BookOpen, PlusCircle, CheckCircle2, Clock, RefreshCw, Sparkles, Check
} from "lucide-react";
import { api, getStoredTenantId } from "@/lib/accountingApi";
import DashboardSliderDrawer from "@/components/dashboard/DashboardSliderDrawer";

export default function DashboardPage() {
  const [activeCompany, setActiveCompany] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<'today' | 'mtd' | 'qtd' | 'ytd' | 'custom'>('mtd');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    try {
      const companies = await api.listCompanies();
      const currentId = getStoredTenantId();
      if (currentId) {
        const found = companies.find((c) => c.id === currentId);
        if (found) setActiveCompany(found);
        else if (companies.length > 0) setActiveCompany(companies[0]);
      } else if (companies.length > 0) {
        setActiveCompany(companies[0]);
      }
    } catch (e) {
      // not logged in or offline
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="erp-page">
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Accounting & Finance Dashboard</div>
          <div className="erp-topbar-sub">Ringkasan Finansial & Status Entitas</div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {/* Time View Filter Buttons */}
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'today' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('today'); loadDashboard(); }}
            >
              Hari Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('mtd'); loadDashboard(); }}
            >
              Bulan Ini (MTD)
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'qtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('qtd'); loadDashboard(); }}
            >
              Kuartal (QTD)
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'ytd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('ytd'); notify('Filter waktu: Tahun Ini (YTD)'); loadDashboard(); }}
            >
              Tahun Ini (YTD)
            </button>
          </div>

          <div className="erp-filter-separator" />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              className="erp-input"
              type="date"
              value={customStartDate}
              onChange={e => setCustomStartDate(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Mulai"
            />
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>–</span>
            <input
              className="erp-input"
              type="date"
              value={customEndDate}
              onChange={e => setCustomEndDate(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Akhir"
            />
            <button
              type="button"
              className="erp-btn-icon-apply"
              style={{ height: 28, width: 28 }}
              onClick={() => {
                setTimeFilter('custom');
                loadDashboard();
                notify(`Filter rentang diterapkan: ${customStartDate} s/d ${customEndDate}`);
              }}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>

          {activeCompany && (
            <div className="chip chip-info" style={{ padding: "4px 10px", fontSize: 11 }}>
              {activeCompany.name} ({activeCompany.code})
            </div>
          )}
          <button type="button" className="erp-btn erp-btn-secondary" onClick={loadDashboard} title="Refresh">
            <span>Refresh</span>
          </button>
          <a href="/finance/coa" className="erp-btn erp-btn-secondary">
            <span>Bagan Akun (COA)</span>
          </a>
          <a href="/settings/profile?tab=accounting" className="erp-btn erp-btn-secondary">
            <span>Konfigurasi Finansial</span>
          </a>
          <a href="/finance/journals" className="erp-btn erp-btn-primary">
            <span>Jurnal Umum</span>
          </a>
        </div>
      </div>

      {/* Main Content */}
      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Welcome Banner Card */}
          <div
            className="erp-card"
            style={{
              padding: "20px 24px",
              background: "linear-gradient(135deg, rgba(37,99,235,0.08) 0%, rgba(14,165,233,0.04) 100%)",
              border: "1px solid rgba(37,99,235,0.2)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16
            }}
          >
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <span className="chip chip-info">
                  <ShieldCheck size={12} style={{ marginRight: 4 }} />
                  The Accounting Guards: Integrity Verified
                </span>
                <span className="chip chip-success">SAK EMKM / ETAP</span>
              </div>
              <h1 style={{ fontSize: 20, fontWeight: 800, margin: "4px 0", color: "var(--text-main)" }}>
                Portal Akuntansi & Manajemen Keuangan Enterprise
              </h1>
              <p style={{ fontSize: 12, color: "var(--text-sub)", margin: 0, maxWidth: 640 }}>
                Sistem akuntansi multi-perusahaan dan multi-cabang berbasis standar SAK Indonesia dengan penjagaan saldo double-entry mutlak, kliring otomatis, dan isolasi tenant aman.
              </p>
            </div>
            {activeCompany && (
              <div
                className="erp-card"
                style={{
                  padding: "10px 16px",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  background: "var(--surface)"
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: "var(--brand-light)",
                    color: "var(--brand)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Building2 size={18} />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-main)" }}>{activeCompany.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                    Kode: <strong className="font-mono">{activeCompany.code}</strong> • {activeCompany.role || "INDUK"}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* KPI Financial Overview Cards */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-sub)" }}>RINGKASAN POSISI KEUANGAN</span>
            <button
              type="button"
              className="erp-btn"
              onClick={() => setExpandedSection('kpi')}
              style={{ height: 24, fontSize: 11, padding: "0 8px", fontWeight: 600 }}
              title="Perbesar Posisi Keuangan (Slider 95%)"
            >
              Perbesar 95%
            </button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div className="erp-card" style={{ padding: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", letterSpacing: 0.5, margin: 0 }}>
                  Kas & Setara Kas
                </p>
                <p style={{ fontSize: 22, fontWeight: 800, margin: "6px 0 2px", fontFamily: "monospace", color: "var(--text-main)" }}>
                  Rp 0,00
                </p>
                <p style={{ fontSize: 11, color: "var(--success)", fontWeight: 600, display: "flex", alignItems: "center", gap: 4, margin: 0 }}>
                  <TrendingUp size={12} />
                  <span>Likuiditas Sehat</span>
                </p>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: "rgba(14,165,233,0.12)",
                  color: "#0284c7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <Wallet size={22} />
              </div>
            </div>

            <div className="erp-card" style={{ padding: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", letterSpacing: 0.5, margin: 0 }}>
                  Piutang Usaha (AR)
                </p>
                <p style={{ fontSize: 22, fontWeight: 800, margin: "6px 0 2px", fontFamily: "monospace", color: "var(--text-main)" }}>
                  Rp 0,00
                </p>
                <p style={{ fontSize: 11, color: "var(--text-sub)", fontWeight: 500, margin: 0 }}>
                  Jatuh Tempo: 0 Faktur
                </p>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: "rgba(37,99,235,0.12)",
                  color: "#2563eb",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <TrendingUp size={22} />
              </div>
            </div>

            <div className="erp-card" style={{ padding: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", letterSpacing: 0.5, margin: 0 }}>
                  Hutang Usaha (AP)
                </p>
                <p style={{ fontSize: 22, fontWeight: 800, margin: "6px 0 2px", fontFamily: "monospace", color: "var(--text-main)" }}>
                  Rp 0,00
                </p>
                <p style={{ fontSize: 11, color: "var(--text-sub)", fontWeight: 500, margin: 0 }}>
                  Unbilled AP: Terkendali
                </p>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: "rgba(245,158,11,0.12)",
                  color: "#d97706",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <TrendingDown size={22} />
              </div>
            </div>

            <div className="erp-card" style={{ padding: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", letterSpacing: 0.5, margin: 0 }}>
                  Status Tutup Buku
                </p>
                <p style={{ fontSize: 18, fontWeight: 800, margin: "6px 0 2px", color: "var(--success)" }}>
                  Periode Terbuka
                </p>
                <p style={{ fontSize: 11, color: "var(--text-sub)", fontWeight: 500, display: "flex", alignItems: "center", gap: 4, margin: 0 }}>
                  <Clock size={12} />
                  <span>Bulan Berjalan 2026</span>
                </p>
              </div>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: "rgba(34,197,94,0.12)",
                  color: "#16a34a",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                <CheckCircle2 size={22} />
              </div>
            </div>
          </div>

          {/* Quick Action Tiles & Integrity Guard */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            <a
              href="/finance/coa"
              className="erp-card"
              style={{
                padding: 20,
                textDecoration: "none",
                color: "inherit",
                transition: "all 0.2s ease-in-out",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between"
              }}
            >
              <div>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 8,
                    background: "rgba(37,99,235,0.1)",
                    color: "var(--brand)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 12
                  }}
                >
                  <BookOpen size={18} />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: "var(--text-main)" }}>
                    Bagan Akun (COA 3-Level)
                  </h3>
                  <ArrowRight size={14} style={{ color: "var(--text-sub)" }} />
                </div>
                <p style={{ fontSize: 12, color: "var(--text-sub)", margin: 0, lineHeight: 1.5 }}>
                  Lihat hierarki akun 3-level standar SAK, kelola akun induk, dan konfigurasikan akun terhubung (linked accounts) untuk posting otomatis.
                </p>
              </div>
              <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid var(--border)", display: "flex", gap: 6 }}>
                <span className="chip chip-info">3-Level Tree</span>
                <span className="chip chip-purple">Auto-Posting</span>
              </div>
            </a>

            <a
              href="/finance/onboarding"
              className="erp-card"
              style={{
                padding: 20,
                textDecoration: "none",
                color: "inherit",
                transition: "all 0.2s ease-in-out",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between"
              }}
            >
              <div>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 8,
                    background: "rgba(34,197,94,0.1)",
                    color: "#16a34a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 12
                  }}
                >
                  <PlusCircle size={18} />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: "var(--text-main)" }}>
                    Onboarding Wizard Entitas Baru
                  </h3>
                  <ArrowRight size={14} style={{ color: "var(--text-sub)" }} />
                </div>
                <p style={{ fontSize: 12, color: "var(--text-sub)", margin: 0, lineHeight: 1.5 }}>
                  Panduan langkah demi langkah inisialisasi entitas anak cabang baru, generate otomatis COA SAK, penentuan mata uang, dan tanggal mulai buku.
                </p>
              </div>
              <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid var(--border)", display: "flex", gap: 6 }}>
                <span className="chip chip-success">Multi-Company</span>
                <span className="chip chip-warning">Wizard Setup</span>
              </div>
            </a>

            <div
              className="erp-card"
              style={{
                padding: 20,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between"
              }}
            >
              <div>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 8,
                    background: "rgba(245,158,11,0.1)",
                    color: "#d97706",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 12
                  }}
                >
                  <ShieldCheck size={18} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: "var(--text-main)" }}>
                    Integritas Akuntansi Aktif
                  </h3>
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => setExpandedSection('integrity')}
                    style={{ height: 24, fontSize: 11, padding: "0 8px", fontWeight: 600 }}
                    title="Perbesar Integritas Akuntansi (Slider 95%)"
                  >
                    Perbesar 95%
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--text-main)" }}>
                    <CheckCircle2 size={14} style={{ color: "var(--success)", flexShrink: 0 }} />
                    <span><strong>DoubleEntryGuard:</strong> Debit == Kredit Mutlak</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--text-main)" }}>
                    <CheckCircle2 size={14} style={{ color: "var(--success)", flexShrink: 0 }} />
                    <span><strong>PeriodLockGuard:</strong> Proteksi Anti-Backdating</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--success)", flexShrink: 0 }}>
                    <CheckCircle2 size={14} style={{ color: "var(--success)", flexShrink: 0 }} />
                    <span style={{ color: "var(--text-main)" }}><strong>TenantIsolationGuard:</strong> Row-level Multi-Tenant</span>
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid var(--border)", display: "flex", gap: 6 }}>
                <span className="chip chip-success">100% Locked</span>
                <span className="chip chip-info">Row Level Security</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 95% Slider Drawer for Finance Dashboard */}
      <DashboardSliderDrawer
        isOpen={Boolean(expandedSection)}
        onClose={() => setExpandedSection(null)}
        title={
          expandedSection === 'kpi'
            ? 'Ringkasan Posisi Keuangan & Neraca'
            : expandedSection === 'integrity'
            ? 'Integritas Akuntansi & Sistem Keamanan Finansial'
            : 'Detail Modul Keuangan'
        }
        subtitle="Analisis finansial diperbesar pada slider kanan 95%"
      >
        {expandedSection === 'kpi' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
            <div className="erp-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)' }}>KAS & SETARA KAS</div>
              <div style={{ fontSize: 36, fontWeight: 900, fontFamily: 'monospace', color: '#0284c7', marginTop: 10 }}>Rp 0,00</div>
              <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 8 }}>Total saldo tersedia di seluruh rekening kas induk, petty cash, dan bank operasional.</div>
            </div>
            <div className="erp-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)' }}>PIUTANG USAHA (ACCOUNTS RECEIVABLE)</div>
              <div style={{ fontSize: 36, fontWeight: 900, fontFamily: 'monospace', color: '#2563eb', marginTop: 10 }}>Rp 0,00</div>
              <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 8 }}>Total tagihan belum terbayar oleh tamu korporat, travel agent, dan instansi.</div>
            </div>
            <div className="erp-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)' }}>HUTANG USAHA (ACCOUNTS PAYABLE)</div>
              <div style={{ fontSize: 36, fontWeight: 900, fontFamily: 'monospace', color: '#d97706', marginTop: 10 }}>Rp 0,00</div>
              <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 8 }}>Kewajiban pembayaran kepada vendor pengadaan logistik, linen, amenitas, dan maintenance.</div>
            </div>
            <div className="erp-card" style={{ padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)' }}>STATUS PERIODE AKUNTANSI</div>
              <div style={{ fontSize: 28, fontWeight: 900, color: '#16a34a', marginTop: 10 }}>Periode Aktif Terbuka</div>
              <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 8 }}>Buku transaksi terbuka normal untuk posting jurnal harian tahun berjalan 2026.</div>
            </div>
          </div>
        )}

        {expandedSection === 'integrity' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)', marginBottom: 10 }}>
                Prinsip Kepatuhan & Integritas SAK ETAP / EMKM
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.6 }}>
                Setiap transaksi jurnal keuangan divalidasi oleh layer pertahanan akuntansi bertingkat sebelum dapat diposting ke Buku Besar (General Ledger).
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginTop: 16 }}>
                <div style={{ padding: 16, borderRadius: 8, background: 'var(--surface-hover)', border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, color: 'var(--brand)', marginBottom: 6 }}>1. DoubleEntryGuard</div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Memastikan total mutasi debit dan kredit wajib seimbang (selisih = 0,00). Transaksi dengan selisih 1 rupiah pun akan ditolak otomatis.</div>
                </div>
                <div style={{ padding: 16, borderRadius: 8, background: 'var(--surface-hover)', border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, color: 'var(--brand)', marginBottom: 6 }}>2. PeriodLockGuard</div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Mencegah perubahan (backdating) pada periode buku yang telah ditutup atau diaudit tanpa wewenang otorisasi khusus direktur keuangan.</div>
                </div>
                <div style={{ padding: 16, borderRadius: 8, background: 'var(--surface-hover)', border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, color: 'var(--brand)', marginBottom: 6 }}>3. TenantIsolationGuard</div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Isolasi data akuntansi multi-tenant dan multi-cabang terjamin aman pada tingkat row-level policy database.</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </DashboardSliderDrawer>
    </div>
  );
}

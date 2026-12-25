"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import {
  TrendingUp, Truck, FileCheck, DollarSign, Clock, RotateCcw,
  Plus, RefreshCw, Search, X, CheckCircle2, ArrowRight
} from "lucide-react";
import { api } from "@/lib/accountingApi";

function SalesContent() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [agingData, setAgingData] = useState<any[]>([]);
  const [recentJournals, setRecentJournals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadOverviewData();
  }, []);

  async function loadOverviewData() {
    try {
      setLoading(true);
      const [cList, pList, wList, bList, aging, journals] = await Promise.all([
        api.listPartners("CUSTOMER").catch(() => []),
        api.listProducts().catch(() => []),
        api.listWarehouses().catch(() => []),
        api.getCashBankAccounts().catch(() => []),
        api.getAgingAR().catch(() => []),
        api.listJournals().catch(() => []),
      ]);
      setCustomers(cList || []);
      setProducts(pList || []);
      setWarehouses(wList || []);
      setBankAccounts(bList || []);
      setAgingData(
        (aging || []).map((r: any) => ({
          ...r,
          total: Number(r.total_outstanding ?? r.total ?? 0),
          current: Number(r.current_amount ?? r.current ?? 0),
          d1_30: Number(r.overdue_1_30 ?? r.d1_30 ?? 0),
          d31_60: Number(r.overdue_31_60 ?? r.d31_60 ?? 0),
          d61_90: Number(r.overdue_61_90 ?? r.d61_90 ?? 0),
          d90_plus: Number(r.overdue_over_60 ?? r.overdue_90_plus ?? r.d90_plus ?? 0),
        }))
      );

      const salesRelated = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("SO") ||
        j.voucher_number?.startsWith("DO") ||
        j.voucher_number?.startsWith("SI") ||
        j.voucher_number?.startsWith("REC") ||
        j.voucher_number?.startsWith("SL-RET") ||
        j.description?.toLowerCase().includes("jual") ||
        j.description?.toLowerCase().includes("piutang")
      );
      setRecentJournals(salesRelated);
    } catch (e: any) {
      console.error("Gagal memuat ringkasan penjualan:", e);
    } finally {
      setLoading(false);
    }
  }

  const totalAR = useMemo(() => {
    return (agingData || []).reduce((sum, r) => sum + (parseFloat(r.total_outstanding ?? r.total ?? 0) || 0), 0);
  }, [agingData]);

  const filteredJournals = useMemo(() => {
    if (!searchQuery.trim()) return recentJournals;
    const q = searchQuery.toLowerCase();
    return recentJournals.filter(
      (j) =>
        (j.voucher_number || "").toLowerCase().includes(q) ||
        (j.description || "").toLowerCase().includes(q)
    );
  }, [recentJournals, searchQuery]);

  return (
    <div className="erp-page">
      {/* Topbar: Fixed Header without tabs, using direct navigation to standalone subpages */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Penjualan & Piutang Usaha (AR Hub)</div>
          <div className="erp-topbar-sub">
            Siklus Penjualan: SO (Plafon Kredit) &rarr; Surat Jalan DO &rarr; Faktur SI &rarr; Penerimaan Piutang &rarr; Retur RMA &rarr; Aging AR
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button
            onClick={loadOverviewData}
            disabled={loading}
            className="erp-btn erp-btn-secondary"
            title="Refresh Data"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>

          <Link
            href="/finance/sales/aging"
            className="erp-btn erp-btn-secondary"
            title="Buka Analisa Umur Piutang"
          >
            <Clock size={13} style={{ color: "#8b5cf6" }} />
            <span>Aging AR</span>
          </Link>

          <Link
            href="/finance/sales/penerimaan"
            className="erp-btn erp-btn-secondary"
            title="Buka Halaman Penerimaan Piutang"
          >
            <DollarSign size={13} style={{ color: "var(--success)" }} />
            <span>Penerimaan AR</span>
          </Link>

          <Link
            href="/finance/sales/faktur"
            className="erp-btn erp-btn-secondary"
            title="Buka Halaman Faktur Penjualan"
          >
            <FileCheck size={13} style={{ color: "var(--warning)" }} />
            <span>Faktur (SI)</span>
          </Link>

          <Link
            href="/finance/sales/surat-jalan"
            className="erp-btn erp-btn-secondary"
            title="Buka Halaman Surat Jalan"
          >
            <Truck size={13} style={{ color: "var(--brand)" }} />
            <span>Surat Jalan (DO)</span>
          </Link>

          <Link
            href="/finance/sales/order"
            className="erp-btn erp-btn-primary"
            title="Buka Halaman Sales Order"
          >
            <TrendingUp size={13} />
            <span>+ Sales Order</span>
          </Link>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* KPI Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL PIUTANG USAHA (AR)</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                Rp {totalAR.toLocaleString("id-ID")}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Tagihan berjalan kepada pelanggan</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>PELANGGAN AKTIF</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                {customers.length} Klien
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Terdaftar dengan limit kredit</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>KATALOG PRODUK</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--warning)" }}>
                {products.length} SKU
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Item siap jual & distribusikan</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TRANSAKSI PENJUALAN</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                {recentJournals.length} Voucher
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>SO, DO, SI, Penerimaan & Retur</div>
            </div>
          </div>

          {/* Quick Subpage Cards Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            <Link href="/finance/sales/order" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(14, 165, 233, 0.12)", color: "var(--brand)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <TrendingUp size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Sales Order & Plafon Kredit</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Order penjualan & Credit Guard</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Kelola surat pesanan penjualan resmi dengan verifikasi otomatis plafon kredit dan komisi salesman.
              </p>
            </Link>

            <Link href="/finance/sales/surat-jalan" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(16, 185, 129, 0.12)", color: "var(--success)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Truck size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Surat Jalan (Delivery Order)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Ekspedisi & Goods in Transit</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Penerbitan surat jalan fisik dengan auto-jurnal: (D) Goods in Transit / (K) Persediaan FIFO.
              </p>
            </Link>

            <Link href="/finance/sales/faktur" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(245, 158, 11, 0.12)", color: "var(--warning)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <FileCheck size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Faktur Penjualan (SI)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Pengakuan piutang & PPN 11%</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Membukukan tagihan resmi klien, mengakui pendapatan, PPN Keluaran dan kliring In-Transit ke HPP.
              </p>
            </Link>

            <Link href="/finance/sales/penerimaan" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(139, 92, 246, 0.12)", color: "#8b5cf6", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <DollarSign size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Penerimaan Piutang (Receipt)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Kliring kas/bank & diskon</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Penerimaan kas masuk dari pelanggan via kas/bank dengan dukungan potongan penjualan resmi.
              </p>
            </Link>

            <Link href="/finance/sales/retur" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(239, 68, 68, 0.12)", color: "var(--danger)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <RotateCcw size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Retur Penjualan (RMA)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Klaim garansi & nota kredit</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Penerbitan Credit Note untuk klaim garansi cacat pabrik atau pembatalan dengan pemotongan piutang AR.
              </p>
            </Link>

            <Link href="/finance/sales/aging" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(99, 102, 241, 0.12)", color: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Clock size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Analisa Umur Piutang (Aging)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Jadwal jatuh tempo AR</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Matriks umur piutang komprehensif: Lancar, 1-30 hari, 31-60 hari, 61-90 hari, dan &gt;90 hari.
              </p>
            </Link>
          </div>

          {/* Recent Sales Transactions Table */}
          <div className="erp-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)" }}>
                Mutasi Terkini Siklus Penjualan ({filteredJournals.length})
              </span>
              <div style={{ position: "relative", width: 220 }}>
                <Search size={13} style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <input
                  type="text"
                  placeholder="Cari transaksi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="erp-input font-mono"
                  style={{ paddingLeft: 26, fontSize: 12, height: 32 }}
                />
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. VOUCHER</th>
                    <th>TANGGAL</th>
                    <th>DESKRIPSI / KETERANGAN</th>
                    <th style={{ textAlign: "right" }}>DEBIT (RP)</th>
                    <th style={{ textAlign: "right" }}>KREDIT (RP)</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat riwayat transaksi penjualan...
                      </td>
                    </tr>
                  ) : filteredJournals.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada riwayat transaksi penjualan. Gunakan menu di atas untuk menerbitkan SO atau faktur.
                      </td>
                    </tr>
                  ) : (
                    filteredJournals.slice(0, 15).map((j: any) => (
                      <tr key={j.id || j.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{j.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{j.voucher_date}</td>
                        <td>{j.description || j.memo || "Transaksi Penjualan"}</td>
                        <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                          Rp {Number(j.total_debit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                          Rp {Number(j.total_credit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-success">POSTED</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SalesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--text-muted)]">Memuat Modul Penjualan...</div>}>
      <SalesContent />
    </Suspense>
  );
}

"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import {
  ShoppingCart, PackageCheck, FileText, CreditCard, RotateCcw, Clock,
  Plus, RefreshCw, Search, X, CheckCircle2, ArrowRight, ArrowUpRight
} from "lucide-react";
import { api } from "@/lib/accountingApi";

function PurchasesContent() {
  const [vendors, setVendors] = useState<any[]>([]);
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
      const [vList, pList, wList, bList, aging, journals] = await Promise.all([
        api.listPartners("VENDOR").catch(() => []),
        api.listProducts().catch(() => []),
        api.listWarehouses().catch(() => []),
        api.getCashBankAccounts().catch(() => []),
        api.getAgingAP().catch(() => []),
        api.listJournals().catch(() => []),
      ]);
      setVendors(vList || []);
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

      const purchaseRelated = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("PO") ||
        j.voucher_number?.startsWith("RI") ||
        j.voucher_number?.startsWith("PI") ||
        j.voucher_number?.startsWith("PAY") ||
        j.voucher_number?.startsWith("PR-RET") ||
        j.description?.toLowerCase().includes("beli") ||
        j.description?.toLowerCase().includes("hutang")
      );
      setRecentJournals(purchaseRelated);
    } catch (e: any) {
      console.error("Gagal memuat ringkasan pembelian:", e);
    } finally {
      setLoading(false);
    }
  }

  const totalAP = useMemo(() => {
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
          <div className="erp-topbar-title">Pengadaan & Hutang Usaha (AP Hub)</div>
          <div className="erp-topbar-sub">
            Siklus Pembelian: PO &rarr; Penerimaan Barang &rarr; Faktur PI &rarr; Pelunasan &rarr; Retur &rarr; Aging AP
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
            href="/finance/purchases/aging"
            className="erp-btn erp-btn-secondary"
            title="Buka Analisa Umur Hutang"
          >
            <Clock size={13} style={{ color: "#8b5cf6" }} />
            <span>Aging AP</span>
          </Link>

          <Link
            href="/finance/purchases/pelunasan"
            className="erp-btn erp-btn-secondary"
            title="Buka Halaman Pelunasan Hutang"
          >
            <CreditCard size={13} style={{ color: "var(--brand)" }} />
            <span>Pelunasan AP</span>
          </Link>

          <Link
            href="/finance/purchases/faktur"
            className="erp-btn erp-btn-secondary"
            title="Buka Halaman Faktur Pembelian"
          >
            <FileText size={13} style={{ color: "var(--warning)" }} />
            <span>Faktur (PI)</span>
          </Link>

          <Link
            href="/finance/purchases/penerimaan"
            className="erp-btn erp-btn-secondary"
            title="Buka Halaman Penerimaan Barang"
          >
            <PackageCheck size={13} style={{ color: "var(--success)" }} />
            <span>Penerimaan (RI)</span>
          </Link>

          <Link
            href="/finance/purchases/order"
            className="erp-btn erp-btn-primary"
            title="Buka Halaman Purchase Order"
          >
            <ShoppingCart size={13} />
            <span>+ Purchase Order</span>
          </Link>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* KPI Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL HUTANG USAHA (AP)</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                Rp {totalAP.toLocaleString("id-ID")}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Kewajiban berjalan kepada vendor</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>VENDOR PEMASOK AKTIF</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                {vendors.length} Rekanan
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Pemasok terdaftar dalam sistem</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>LOKASI GUDANG</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--warning)" }}>
                {warehouses.length} Gudang
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Titik logistik penerimaan barang</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TRANSAKSI PENGADAAN</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                {recentJournals.length} Voucher
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>PO, RI, PI, Pelunasan & Retur</div>
            </div>
          </div>

          {/* Quick Subpage Cards Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            <Link href="/finance/purchases/order" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(14, 165, 233, 0.12)", color: "var(--brand)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ShoppingCart size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Purchase Order (PO)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Penerbitan pesanan resmi</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Kelola surat pesanan resmi kepada vendor, tanggal estimasi pengiriman, kuantitas dan harga satuan.
              </p>
            </Link>

            <Link href="/finance/purchases/penerimaan" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(16, 185, 129, 0.12)", color: "var(--success)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <PackageCheck size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Penerimaan Barang (RI)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Penerimaan fisik & Unbilled AP</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Pencatatan fisik gudang dengan auto-jurnal: (D) Persediaan FIFO / (K) Unbilled AP sementara.
              </p>
            </Link>

            <Link href="/finance/purchases/faktur" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(245, 158, 11, 0.12)", color: "var(--warning)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <FileText size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Faktur Pembelian (PI)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Pengakuan hutang & PPN 11%</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Membukukan tagihan resmi vendor, menutup Unbilled AP, mengakui PPN Masukan dan Hutang Usaha resmi.
              </p>
            </Link>

            <Link href="/finance/purchases/pelunasan" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(139, 92, 246, 0.12)", color: "#8b5cf6", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Pelunasan Hutang (Payment)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Kliring kas/bank & diskon</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Pembayaran via kas/bank dengan dukungan potongan termin dipercepat (Early Payment Discount).
              </p>
            </Link>

            <Link href="/finance/purchases/retur" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(239, 68, 68, 0.12)", color: "var(--danger)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <RotateCcw size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Retur Pembelian (Voucher)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Pengembalian barang rusak</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Return Voucher pintu gudang untuk barang cacat/salah spesifikasi dengan potongan hutang AP otomatis.
              </p>
            </Link>

            <Link href="/finance/purchases/aging" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(99, 102, 241, 0.12)", color: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Clock size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Analisa Umur Hutang (Aging)</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Jadwal jatuh tempo AP</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Matriks umur hutang komprehensif: Lancar, 1-30 hari, 31-60 hari, 61-90 hari, dan &gt;90 hari.
              </p>
            </Link>
          </div>

          {/* Recent Purchasing Transactions Table */}
          <div className="erp-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)" }}>
                Mutasi Terkini Siklus Pengadaan ({filteredJournals.length})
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
                        Memuat riwayat transaksi pengadaan...
                      </td>
                    </tr>
                  ) : filteredJournals.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada riwayat transaksi pengadaan. Gunakan menu di atas untuk menerbitkan PO atau mencatat barang.
                      </td>
                    </tr>
                  ) : (
                    filteredJournals.slice(0, 15).map((j: any) => (
                      <tr key={j.id || j.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{j.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{j.voucher_date}</td>
                        <td>{j.description || j.memo || "Transaksi Pengadaan"}</td>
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

export default function PurchasesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--text-muted)]">Memuat Modul Pengadaan...</div>}>
      <PurchasesContent />
    </Suspense>
  );
}

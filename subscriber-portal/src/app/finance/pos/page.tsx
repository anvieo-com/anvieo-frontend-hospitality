"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Store, ShoppingBag, ArrowRightLeft, Tag, Receipt, ChevronRight, CheckCircle2, TrendingUp, AlertCircle, RefreshCw } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function POSOverviewPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [pList, wList] = await Promise.all([
        api.listProducts(),
        api.listWarehouses(),
      ]);
      setProducts(pList);
      setWarehouses(wList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const storeWarehouses = warehouses.filter(w => w.code.includes("TOKO") || w.code.includes("STORE") || w.code.includes("RETAIL"));

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Store className="w-4 h-4 text-primary" />
            <span>Kasir Ritel POS & Manajemen Distribusi Toko</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Integrasi multi-toko kasir ritel, alokasi in-transit HO-to-Store, dan otomasi diskon markdown harga terencana
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/finance/pos/kasir" className="erp-btn erp-btn-primary text-xs">
            <ShoppingBag className="w-3.5 h-3.5 mr-1" />
            Buka Kasir POS
          </Link>
          <button onClick={loadData} className="erp-btn erp-btn-secondary text-xs" title="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="erp-scroll p-6 space-y-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Total Produk Aktif</span>
            <div className="text-xl font-bold font-mono text-[var(--text-main)] mt-1">
              {products.length} SKU
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block">
              Siap ditransaksikan di kasir
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Gerai / Gudang Ritel</span>
            <div className="text-xl font-bold font-mono text-primary mt-1">
              {storeWarehouses.length || warehouses.length} Lokasi
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Terhubung ke HO Inventory
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Metode Pembayaran</span>
            <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
              CASH / QRIS / DEBIT
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Auto-Journal ke Kas Kasir
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Standar Harga</span>
            <div className="text-xl font-bold font-mono text-[var(--text-main)] mt-1">
              PPN 11% Included
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block">
              Coretax compliant receipts
            </span>
          </div>
        </div>

        {/* Feature Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/finance/pos/kasir"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Terminal Kasir POS</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Transaksi kasir penjualan langsung, pemilihan gerai toko, keranjang belanja cepat, perhitungan kembalian, dan cetak struk POS.
            </p>
          </Link>

          <Link
            href="/finance/pos/distribusi"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center mb-3">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Transfer HO-to-Store (In-Transit)</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Alokasi pasokan barang dari gudang pusat HO ke gerai toko dengan tracking status Barang Dalam Perjalanan (In-Transit) dan auto clearing.
            </p>
          </Link>

          <Link
            href="/finance/pos/markdown"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center mb-3">
              <Tag className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Markdown Pricing Engine</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Manajemen aturan diskon terencana (Planned), cuci gudang (Clearance), dan penyesuaian harga barang cacat/kadaluarsa dengan reason code.
            </p>
          </Link>
        </div>

        {/* Catalog Preview */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                Katalog Produk Kasir Ritel Aktif
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Daftar SKU produk yang aktif dan siap dijual melalui mesin POS
              </p>
            </div>
            <Link href="/finance/pos/kasir" className="erp-btn erp-btn-secondary text-xs">
              Mulai Penjualan
            </Link>
          </div>

          <div className="erp-table-container">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>KODE / SKU</th>
                  <th>NAMA PRODUK</th>
                  <th>KATEGORI</th>
                  <th className="text-right">HARGA JUAL</th>
                  <th className="text-center">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-6 text-xs text-[var(--text-muted)]">
                      Belum ada katalog produk kasir terdaftar.
                    </td>
                  </tr>
                ) : (
                  products.slice(0, 8).map((p) => (
                    <tr key={p.id}>
                      <td className="font-mono text-xs font-bold text-primary">{p.sku}</td>
                      <td className="text-xs font-medium text-[var(--text-main)]">{p.name}</td>
                      <td className="text-xs text-[var(--text-muted)]">{p.category || "General"}</td>
                      <td className="text-xs font-mono font-bold text-right text-emerald-600 dark:text-emerald-400">
                        Rp {Number(p.sale_price).toLocaleString("id-ID")}
                      </td>
                      <td className="text-center">
                        <span className="chip chip-success text-[10px]">Aktif</span>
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
  );
}

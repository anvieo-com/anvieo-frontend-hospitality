"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Store, ShoppingBag, ArrowRightLeft, Tag, Receipt, ChevronRight, CheckCircle2, TrendingUp, AlertCircle, RefreshCw } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function POSOverviewPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const pList = await api.listProducts();
      setProducts(pList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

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

          <div className="erp-grid-scroll" role="region" aria-label="Tabel pos" tabIndex={0}>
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

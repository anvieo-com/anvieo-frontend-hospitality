"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import {
  Boxes, Plus, ArrowRightLeft, ClipboardCheck, History, Search,
  RefreshCw, CheckCircle2, X, ArrowRight, Layers, DollarSign
} from "lucide-react";
import { api } from "@/lib/accountingApi";

function InventoryContent() {
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // New Product Modal
  const [showProductModal, setShowProductModal] = useState(false);
  const [submittingProd, setSubmittingProd] = useState(false);
  const [newProd, setNewProd] = useState({
    sku: "",
    name: "",
    item_type: "INVENTORY",
    item_group: "ELEKTRONIK",
    item_brand: "STANDAR",
    item_category: "BARANG JADI",
    item_class: "REGULER",
    unit: "PCS",
    sale_price: "0",
    cost_price: "0",
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setErrorMessage(null);
      const [pList, wList] = await Promise.all([
        api.listProducts(),
        api.listWarehouses(),
      ]);
      setProducts(pList || []);
      setWarehouses(wList || []);
    } catch (e: any) {
      setErrorMessage("Gagal memuat data persediaan: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!newProd.name || !newProd.sku) {
      setErrorMessage("Nama produk dan SKU wajib diisi.");
      return;
    }

    setSubmittingProd(true);
    setErrorMessage(null);
    try {
      await api.createProduct({
        ...newProd,
        sale_price: parseFloat(newProd.sale_price) || 0,
        cost_price: parseFloat(newProd.cost_price) || 0,
      });
      setSuccessMessage(`Produk ${newProd.sku} - ${newProd.name} berhasil ditambahkan!`);
      setShowProductModal(false);
      setNewProd({
        sku: "",
        name: "",
        item_type: "INVENTORY",
        item_group: "ELEKTRONIK",
        item_brand: "STANDAR",
        item_category: "BARANG JADI",
        item_class: "REGULER",
        unit: "PCS",
        sale_price: "0",
        cost_price: "0",
      });
      loadData();
    } catch (e: any) {
      setErrorMessage("Gagal menambahkan produk: " + e.message);
    } finally {
      setSubmittingProd(false);
    }
  }

  // Inventory Totals
  const totalValuation = useMemo(() => {
    return (products || []).reduce(
      (sum, p) => sum + (Number(p.stock || 0) * Number(p.cost_price || 0)),
      0
    );
  }, [products]);

  const totalStockUnits = useMemo(() => {
    return (products || []).reduce((sum, p) => sum + Number(p.stock || 0), 0);
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const q = searchQuery.toLowerCase();
    return products.filter(
      (p) =>
        (p.name || "").toLowerCase().includes(q) ||
        (p.sku || p.code || "").toLowerCase().includes(q) ||
        (p.item_group || "").toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  return (
    <div className="erp-page">
      {/* Topbar: Fixed Header without tabs, using direct navigation to standalone subpages */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Persediaan Multi-Gudang (Inventory Hub)</div>
          <div className="erp-topbar-sub">
            Katalog 5 Matriks AutoCount, Penilaian HPP FIFO, Mutasi Antar Gudang & Stock Opname
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button
            onClick={loadData}
            disabled={loading}
            className="erp-btn erp-btn-secondary"
            title="Refresh Data"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>

          <Link
            href="/finance/inventory/opname"
            className="erp-btn erp-btn-secondary"
            title="Buka Halaman Stock Opname"
          >
            <ClipboardCheck size={13} style={{ color: "#8b5cf6" }} />
            <span>Stock Opname</span>
          </Link>

          <Link
            href="/finance/inventory/transfer"
            className="erp-btn erp-btn-secondary"
            title="Buka Halaman Transfer Antar Gudang"
          >
            <ArrowRightLeft size={13} style={{ color: "var(--brand)" }} />
            <span>Transfer Gudang</span>
          </Link>

          <Link
            href="/finance/inventory/kartu-stok"
            className="erp-btn erp-btn-secondary"
            title="Buka Kartu Stok FIFO"
          >
            <History size={13} style={{ color: "var(--success)" }} />
            <span>Kartu Stok FIFO</span>
          </Link>

          <button
            onClick={() => { setShowProductModal(true); setSuccessMessage(null); setErrorMessage(null); }}
            className="erp-btn erp-btn-primary"
          >
            <Plus size={13} />
            <span>+ Tambah Produk</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Notifications */}
          {successMessage && (
            <div className="erp-card" style={{ padding: "12px 16px", borderLeft: "4px solid var(--success)", color: "var(--success)", background: "var(--success-light)", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <CheckCircle2 size={16} />
                <span>{successMessage}</span>
              </div>
              <button onClick={() => setSuccessMessage(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}><X size={14} /></button>
            </div>
          )}

          {errorMessage && (
            <div className="erp-card" style={{ padding: "12px 16px", borderLeft: "4px solid var(--danger)", color: "var(--danger)", background: "var(--danger-light)", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <X size={16} />
                <span>{errorMessage}</span>
              </div>
              <button onClick={() => setErrorMessage(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}><X size={14} /></button>
            </div>
          )}

          {/* KPI Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL VALUASI PERSEDIAAN</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                Rp {totalValuation.toLocaleString("id-ID")}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Total nilai aset FIFO di neraca</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL KUANTITAS FISIK</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                {totalStockUnits.toLocaleString("id-ID")} Unit
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Stok tersimpan di multi-gudang</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>KATALOG SKU AKTIF</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                {products.length} SKU
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Barang jadi & bahan baku</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>LOKASI GUDANG</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--warning)" }}>
                {warehouses.length} Gudang
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Titik logistik aktif</div>
            </div>
          </div>

          {/* Quick Subpage Cards Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            <Link href="/finance/inventory/kartu-stok" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(16, 185, 129, 0.12)", color: "var(--success)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <History size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Kartu Stok Elektronik FIFO</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Mutasi masuk, keluar & saldo</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Buku pembantu persediaan barang lengkap dengan filter SKU & gudang via Select2, running balance dan HPP FIFO.
              </p>
            </Link>

            <Link href="/finance/inventory/transfer" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(14, 165, 233, 0.12)", color: "var(--brand)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ArrowRightLeft size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Transfer Antar Gudang Fisik</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Mutasi fisik antar lokasi</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Perpindahan stok barang antar gudang cabang secara fisik tanpa mempengaruhi laporan laba/rugi.
              </p>
            </Link>

            <Link href="/finance/inventory/opname" className="erp-card hover:border-[var(--brand)] transition-all cursor-pointer" style={{ padding: 16, textDecoration: "none" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(139, 92, 246, 0.12)", color: "#8b5cf6", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ClipboardCheck size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: 14 }}>Stock Opname & Jurnal Selisih</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Kalibrasi fisik vs buku stok</div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-muted)" }} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: 0 }}>
                Penyesuaian stok riil dengan pencatatan selisih otomatis ke COGS atau akun Beban Selisih Stok.
              </p>
            </Link>
          </div>

          {/* Master Product Catalog Table */}
          <div className="erp-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)" }}>
                Katalog Produk & 5 Matriks AutoCount ({filteredProducts.length})
              </span>
              <div style={{ position: "relative", width: 240 }}>
                <Search size={13} style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <input
                  type="text"
                  placeholder="Cari SKU atau nama produk..."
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
                    <th>SKU / KODE</th>
                    <th>NAMA PRODUK</th>
                    <th>GROUP / BRAND</th>
                    <th>KATEGORI</th>
                    <th style={{ textAlign: "right" }}>STOK</th>
                    <th style={{ textAlign: "right" }}>HPP FIFO</th>
                    <th style={{ textAlign: "right" }}>HARGA JUAL</th>
                    <th style={{ textAlign: "right" }}>NILAI ASET</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat katalog produk...
                      </td>
                    </tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada data produk. Klik "+ Tambah Produk" untuk mendaftarkan barang baru.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const stock = Number(p.stock || 0);
                      const cost = Number(p.cost_price || 0);
                      const val = stock * cost;
                      return (
                        <tr key={p.id || p.sku}>
                          <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{p.sku || p.code}</td>
                          <td style={{ fontWeight: 500 }}>{p.name}</td>
                          <td>
                            <span className="chip chip-purple" style={{ marginRight: 4 }}>{p.item_group || "Umum"}</span>
                            <span className="chip chip-secondary">{p.item_brand || "Standar"}</span>
                          </td>
                          <td>
                            <span className="chip chip-info">{p.item_category || "Barang Jadi"}</span>
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700, color: stock > 0 ? "var(--success)" : "var(--danger)" }}>
                            {stock} {p.unit || "PCS"}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--text-muted)" }}>
                            Rp {cost.toLocaleString("id-ID")}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600, color: "var(--brand)" }}>
                            Rp {Number(p.sale_price || 0).toLocaleString("id-ID")}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700 }}>
                            Rp {val.toLocaleString("id-ID")}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Tambah Produk Baru */}
      {showProductModal && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Boxes size={18} style={{ color: "var(--brand)" }} />
                <span className="erp-modal-title">Tambah Produk Baru (5 Matriks AutoCount)</span>
              </div>
              <button onClick={() => setShowProductModal(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleCreateProduct}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 12 }}>
                  <div>
                    <label className="erp-label">SKU / Kode Barang</label>
                    <input
                      type="text"
                      value={newProd.sku}
                      onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                      className="erp-input font-mono"
                      placeholder="Contoh: PRD-001"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Nama Barang Lengkap</label>
                    <input
                      type="text"
                      value={newProd.name}
                      onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                      className="erp-input"
                      placeholder="Nama produk..."
                      required
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div>
                    <label className="erp-label">Group</label>
                    <input
                      type="text"
                      value={newProd.item_group}
                      onChange={(e) => setNewProd({ ...newProd, item_group: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Brand</label>
                    <input
                      type="text"
                      value={newProd.item_brand}
                      onChange={(e) => setNewProd({ ...newProd, item_brand: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Satuan (Unit)</label>
                    <input
                      type="text"
                      value={newProd.unit}
                      onChange={(e) => setNewProd({ ...newProd, unit: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label className="erp-label">Biaya Pokok / HPP Satuan (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={newProd.cost_price}
                      onChange={(e) => setNewProd({ ...newProd, cost_price: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Harga Jual Satuan (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={newProd.sale_price}
                      onChange={(e) => setNewProd({ ...newProd, sale_price: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" onClick={() => setShowProductModal(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submittingProd} className="erp-btn erp-btn-primary">
                  {submittingProd ? "Menyimpan..." : "Simpan Produk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function InventoryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--text-muted)]">Memuat Modul Persediaan...</div>}>
      <InventoryContent />
    </Suspense>
  );
}

"use client";

import FinanceGrid from "../../FinanceGrid";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  History, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, Boxes, Layers
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function KartuStokPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>("");
  const [stockCardRows, setStockCardRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cardLoading, setCardLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [pList, wList] = await Promise.all([
        api.listProducts(),
        api.listWarehouses(),
      ]);
      setProducts(pList || []);
      setWarehouses(wList || []);

      if (pList && pList.length > 0) {
        setSelectedProduct(pList[0].id);
        fetchStockCard(pList[0].id, "");
      }
    } catch (err: any) {
      setErrorMessage("Gagal memuat data produk & gudang: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchStockCard(prodId: string, whId?: string) {
    if (!prodId) return;
    setCardLoading(true);
    setErrorMessage(null);
    try {
      const rows = await api.getStockCard(prodId, whId || undefined);
      setStockCardRows(rows || []);
    } catch (err: any) {
      setErrorMessage("Gagal memuat mutasi kartu stok: " + err.message);
    } finally {
      setCardLoading(false);
    }
  }

  const productOptions: Select2Option[] = useMemo(() => {
    return products.map((p) => ({
      value: p.id,
      label: `${p.sku || p.code || ""} - ${p.name}`,
      subLabel: `Stok: ${p.stock ?? 0} • Biaya: Rp ${Number(p.cost_price || 0).toLocaleString("id-ID")}`,
    }));
  }, [products]);

  const warehouseOptions: Select2Option[] = useMemo(() => {
    return [
      { value: "", label: "Semua Lokasi Gudang", badge: "SEMUA", badgeClass: "chip chip-info" },
      ...warehouses.map((w) => ({
        value: w.id,
        label: `${w.code} - ${w.name}`,
        badge: "GUDANG",
        badgeClass: "chip chip-warning",
      })),
    ];
  }, [warehouses]);

  const currentProduct = useMemo(() => {
    return products.find((p) => p.id === selectedProduct) || null;
  }, [products, selectedProduct]);

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link
            href="/finance/inventory"
            className="erp-btn erp-btn-secondary"
            style={{ padding: "6px 10px" }}
            title="Kembali ke Katalog Persediaan"
          >
            <ArrowLeft size={14} />
          </Link>
          <div>
            <div className="erp-topbar-title">Kartu Stok Elektronik FIFO</div>
            <div className="erp-topbar-sub">
              Buku pembantu persediaan barang: mutasi kuantitas masuk, keluar, saldo berjalan, dan penilaian HPP FIFO
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            onClick={() => fetchStockCard(selectedProduct, selectedWarehouse)}
            disabled={cardLoading || !selectedProduct}
            className="erp-btn erp-btn-secondary"
            title="Refresh Kartu Stok"
          >
            <RefreshCw size={13} className={cardLoading ? "animate-spin" : ""} />
            <span>Muat ulang</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Notifications */}
          {errorMessage && (
            <div className="erp-card" style={{ padding: "12px 16px", borderLeft: "4px solid var(--danger)", color: "var(--danger)", background: "var(--danger-light)", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <X size={16} />
                <span>{errorMessage}</span>
              </div>
              <button onClick={() => setErrorMessage(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}><X size={14} /></button>
            </div>
          )}

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <label className="erp-label">Pilih Produk / SKU</label>
              <Select2
                value={selectedProduct}
                onChange={(val) => {
                  setSelectedProduct(val);
                  fetchStockCard(val, selectedWarehouse);
                }}
                options={productOptions}
                placeholder="Pilih Produk..."
              />
            </div>

            <div style={{ flex: 1, minWidth: 220 }}>
              <label className="erp-label">Lokasi Gudang</label>
              <Select2
                value={selectedWarehouse}
                onChange={(val) => {
                  setSelectedWarehouse(val);
                  fetchStockCard(selectedProduct, val);
                }}
                options={warehouseOptions}
                placeholder="Semua Lokasi Gudang"
              />
            </div>

            <button
              onClick={() => fetchStockCard(selectedProduct, selectedWarehouse)}
              disabled={cardLoading || !selectedProduct}
              className="erp-btn erp-btn-primary"
              style={{ height: 38, padding: "0 16px" }}
            >
              <RefreshCw size={13} className={cardLoading ? "animate-spin" : ""} />
              <span>Muat Kartu Stok</span>
            </button>
          </div>

          {/* Product Info KPI Bar */}
          {currentProduct && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>SKU & NAMA BARANG</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: "var(--brand)" }}>
                  {currentProduct.sku || currentProduct.code}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-main)", marginTop: 2 }}>{currentProduct.name}</div>
              </div>

              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>SALDO STOK FISIK</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "var(--success)" }}>
                  {currentProduct.stock ?? 0} {currentProduct.unit || "PCS"}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Tersedia di gudang</div>
              </div>

              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>BIAYA POKOK (HPP FIFO)</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#8b5cf6" }}>
                  Rp {Number(currentProduct.cost_price || 0).toLocaleString("id-ID")}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Harga per unit</div>
              </div>

              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL NILAI PERSEDIAAN</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "var(--warning)" }}>
                  Rp {(Number(currentProduct.stock || 0) * Number(currentProduct.cost_price || 0)).toLocaleString("id-ID")}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Valuasi aset neraca</div>
              </div>
            </div>
          )}

          {/* Stock Card Table */}
          <div className="erp-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)" }}>
                Mutasi Kartu Stok FIFO ({stockCardRows.length} Baris)
              </span>
            </div>

            <FinanceGrid rows={stockCardRows} label="Kartu Stok" filterKey={JSON.stringify([selectedProduct, selectedWarehouse])}>
              {pageRows => (
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>TANGGAL</th>
                      <th>JENIS TRANSAKSI / VOUCHER</th>
                      <th style={{ textAlign: "right" }}>MASUK (+)</th>
                      <th style={{ textAlign: "right" }}>KELUAR (-)</th>
                      <th style={{ textAlign: "right" }}>SALDO AKHIR</th>
                      <th style={{ textAlign: "right" }}>HPP SATUAN</th>
                      <th style={{ textAlign: "right" }}>TOTAL NILAI STOK</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cardLoading ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                          <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                          Memuat mutasi kartu stok FIFO...
                        </td>
                      </tr>
                    ) : stockCardRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                          Belum ada mutasi transaksi untuk produk ini pada gudang yang dipilih.
                        </td>
                      </tr>
                    ) : (
                      pageRows.map((r, idx) => (
                        <tr key={r.id || idx}>
                          <td style={{ fontFamily: "monospace", fontSize: 12 }}>{r.transaction_date}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{r.voucher_type}</div>
                            {r.batch_ref && (
                              <div style={{ fontSize: 10, color: "var(--text-muted)", fontFamily: "monospace" }}>{r.batch_ref}</div>
                            )}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600, color: "var(--success)" }}>
                            {Number(r.qty_in) > 0 ? `+${Number(r.qty_in)}` : "-"}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600, color: "var(--danger)" }}>
                            {Number(r.qty_out) > 0 ? `-${Number(r.qty_out)}` : "-"}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700, color: "var(--text-main)" }}>
                            {Number(r.running_balance)}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--text-muted)" }}>
                            Rp {Number(r.unit_cost || 0).toLocaleString("id-ID")}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600, color: "var(--brand)" }}>
                            Rp {Number(r.total_cost || 0).toLocaleString("id-ID")}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </FinanceGrid>
          </div>
        </div>
      </div>
    </div>
  );
}

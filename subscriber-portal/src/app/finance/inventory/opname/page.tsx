"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ClipboardCheck, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, Boxes, AlertCircle, Scale
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function StockOpnamePage() {
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [opnameList, setOpnameList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [opnameForm, setOpnameForm] = useState({
    warehouse_id: "",
    adjustment_date: new Date().toISOString().split("T")[0],
    reason: "Stock Opname Rutin",
    product_id: "",
    actual_qty: "0",
  });

  // Detail Modal
  const [selectedOpn, setSelectedOpn] = useState<any | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [pList, wList, journals] = await Promise.all([
        api.listProducts(),
        api.listWarehouses(),
        api.listJournals(),
      ]);
      setProducts(pList || []);
      setWarehouses(wList || []);

      if (wList && wList.length > 0 && !opnameForm.warehouse_id) {
        setOpnameForm((p) => ({ ...p, warehouse_id: wList[0].id }));
      }
      if (pList && pList.length > 0 && !opnameForm.product_id) {
        setOpnameForm((p) => ({
          ...p,
          product_id: pList[0].id,
          actual_qty: String(pList[0].stock ?? 0),
        }));
      }

      // Filter Stock Adjustment journals
      const adjustments = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("ADJ") ||
        j.reference_type === "STOCK_ADJUSTMENT" ||
        j.description?.toLowerCase().includes("opname") ||
        j.description?.toLowerCase().includes("penyesuaian stok")
      );
      setOpnameList(adjustments);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Stock Opname: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const warehouseOptions: Select2Option[] = useMemo(() => {
    return warehouses.map((w) => ({
      value: w.id,
      label: `${w.code} - ${w.name}`,
      badge: "GUDANG",
      badgeClass: "chip chip-warning",
    }));
  }, [warehouses]);

  const productOptions: Select2Option[] = useMemo(() => {
    return products.map((p) => ({
      value: p.id,
      label: `${p.sku || p.code || ""} - ${p.name}`,
      subLabel: `Buku: ${p.stock ?? 0} • Biaya: Rp ${Number(p.cost_price || 0).toLocaleString("id-ID")}`,
    }));
  }, [products]);

  const activeProduct = useMemo(() => {
    return products.find((p) => p.id === opnameForm.product_id) || null;
  }, [products, opnameForm.product_id]);

  async function handleOpname(e: React.FormEvent) {
    e.preventDefault();
    if (!opnameForm.warehouse_id || !opnameForm.product_id) {
      setErrorMessage("Mohon lengkapi lokasi gudang dan produk yang dihitung.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createStockAdjustment({
        warehouse_id: opnameForm.warehouse_id,
        adjustment_date: opnameForm.adjustment_date,
        reason: opnameForm.reason,
        items: [{ product_id: opnameForm.product_id, actual_qty: opnameForm.actual_qty }],
      });
      setSuccessMessage(`Stock Opname #${res.adjustment_number || "ADJ-" + Date.now().toString().slice(-6)} berhasil disinkronkan & selisih diakui!`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal membukukan penyesuaian stock opname.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayList = useMemo(() => {
    return opnameList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [opnameList, searchQuery]);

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
            <div className="erp-topbar-title">Stock Opname Fisik & Jurnal Selisih</div>
            <div className="erp-topbar-sub">
              Penyesuaian kuantitas fisik riil terhadap buku stok dengan pencatatan selisih otomatis ke COGS / Biaya Kerusakan
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            onClick={loadData}
            disabled={loading}
            className="erp-btn erp-btn-secondary"
            title="Refresh Data"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => { setIsModalOpen(true); setSuccessMessage(null); setErrorMessage(null); }}
            className="erp-btn erp-btn-primary"
          >
            <Plus size={13} />
            <span>+ Catat Opname</span>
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

          {/* KPI Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL VOUCHER OPNAME</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                {opnameList.length} Penyesuaian
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Opname fisik terverifikasi</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>METODE PENYESUAIAN</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                Auto-Variance
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Otomatis posting selisih fisik vs buku</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>STATUS BUKU BESAR</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                Sinkron FIFO
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Nilai aset neraca terkalibrasi</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, maxWidth: 360 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Cari No. Opname atau Catatan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="erp-input font-mono"
                style={{ paddingLeft: 30, fontSize: 13, height: 38 }}
              />
            </div>
          </div>

          {/* Table */}
          <div className="erp-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)" }}>
                Daftar Penyesuaian Stock Opname ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. VOUCHER OPNAME</th>
                    <th>TANGGAL OPNAME</th>
                    <th>KETERANGAN / ALASAN</th>
                    <th style={{ textAlign: "right" }}>NILAI PENYESUAIAN</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Stock Opname...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada riwayat stock opname. Klik "+ Catat Opname" untuk menyesuaikan stok fisik.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((opn) => (
                      <tr key={opn.id || opn.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{opn.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{opn.voucher_date}</td>
                        <td>{opn.description || opn.memo || "Stock Opname Fisik"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          Rp {Number(opn.total_debit || opn.total_credit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-success">ADJUSTED</span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => setSelectedOpn(opn)}
                            className="erp-btn erp-btn-secondary"
                            style={{ padding: "4px 8px", fontSize: 11 }}
                          >
                            Detail
                          </button>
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

      {/* Modal Input Stock Opname */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ClipboardCheck size={18} style={{ color: "var(--brand)" }} />
                <span className="erp-modal-title">Wizard Stock Opname Fisik & Jurnal Selisih</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleOpname}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Lokasi Gudang</label>
                    <Select2
                      value={opnameForm.warehouse_id}
                      onChange={(val) => setOpnameForm({ ...opnameForm, warehouse_id: val })}
                      options={warehouseOptions}
                      placeholder="Pilih Gudang..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Tanggal Opname</label>
                    <input
                      type="date"
                      value={opnameForm.adjustment_date}
                      onChange={(e) => setOpnameForm({ ...opnameForm, adjustment_date: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <label className="erp-label">Produk yang Dihitung Fisik</label>
                  <Select2
                    value={opnameForm.product_id}
                    onChange={(val) => {
                      const p = products.find((x) => x.id === val);
                      setOpnameForm({
                        ...opnameForm,
                        product_id: val,
                        actual_qty: String(p?.stock ?? 0),
                      });
                    }}
                    options={productOptions}
                    placeholder="Pilih Produk..."
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Kuantitas Fisik Riil (Hasil Hitung)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={opnameForm.actual_qty}
                      onChange={(e) => setOpnameForm({ ...opnameForm, actual_qty: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Alasan / Jenis Penyesuaian</label>
                    <input
                      type="text"
                      value={opnameForm.reason}
                      onChange={(e) => setOpnameForm({ ...opnameForm, reason: e.target.value })}
                      className="erp-input"
                      placeholder="Contoh: Selisih susut fisik gudang..."
                      required
                    />
                  </div>
                </div>

                {activeProduct && (() => {
                  const bookQty = activeProduct.stock ?? 0;
                  const actualQty = parseFloat(opnameForm.actual_qty) || 0;
                  const diff = actualQty - bookQty;
                  const unitCost = Number(activeProduct.cost_price || 0);
                  const diffValue = diff * unitCost;

                  return (
                    <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", flexDirection: "column", gap: 4 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "var(--text-muted)" }}>Saldo Buku Saat Ini:</span>
                        <span className="font-mono">{bookQty} {activeProduct.unit || "PCS"}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "var(--text-muted)" }}>Selisih Kuantitas:</span>
                        <span className="font-mono" style={{ fontWeight: 600, color: diff >= 0 ? "var(--success)" : "var(--danger)" }}>
                          {diff > 0 ? `+${diff}` : diff} {activeProduct.unit || "PCS"}
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 4, fontWeight: 700 }}>
                        <span style={{ color: "var(--text-muted)" }}>Jurnal Otomatis Diakui:</span>
                        <span style={{ color: diff >= 0 ? "var(--success)" : "var(--danger)" }}>
                          {diff >= 0
                            ? `(D) Persediaan: +Rp ${diffValue.toLocaleString("id-ID")} / (K) Pendapatan Lain`
                            : `(D) Beban Selisih Stok: Rp ${Math.abs(diffValue).toLocaleString("id-ID")} / (K) Persediaan`}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="erp-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? "Memproses..." : "Bukukan Stock Opname"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail Opname */}
      {selectedOpn && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(600px, 92vw)" }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Stock Opname #{selectedOpn.voucher_number}</span>
              <button onClick={() => setSelectedOpn(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal Opname:</strong> {selectedOpn.voucher_date}</div>
                <div><strong>Status:</strong> <span className="chip chip-success">ADJUSTED</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Alasan:</strong> {selectedOpn.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Nilai Penyesuaian:</strong> Rp {Number(selectedOpn.total_debit || selectedOpn.total_credit || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button onClick={() => setSelectedOpn(null)} className="erp-btn erp-btn-secondary">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

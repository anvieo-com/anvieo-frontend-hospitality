"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  PackageCheck, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, Boxes, Layers
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function PenerimaanBarangPage() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [riList, setRiList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [riForm, setRiForm] = useState({
    vendor_id: "",
    warehouse_id: "",
    receipt_date: new Date().toISOString().split("T")[0],
    product_id: "",
    qty: "10",
    unit_cost: "100000",
    notes: "Penerimaan barang fisik dari vendor",
  });

  // Detail Modal
  const [selectedRi, setSelectedRi] = useState<any | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [vList, pList, wList, journals] = await Promise.all([
        api.listPartners("VENDOR").catch(() => []),
        api.listProducts().catch(() => []),
        api.listWarehouses().catch(() => []),
        api.listJournals().catch(() => []),
      ]);
      setVendors(vList || []);
      setProducts(pList || []);
      setWarehouses(wList || []);

      if (vList.length > 0 && !riForm.vendor_id) {
        setRiForm((p) => ({ ...p, vendor_id: vList[0].id }));
      }
      if (wList.length > 0 && !riForm.warehouse_id) {
        setRiForm((p) => ({ ...p, warehouse_id: wList[0].id }));
      }
      if (pList.length > 0 && !riForm.product_id) {
        setRiForm((p) => ({
          ...p,
          product_id: pList[0].id,
          unit_cost: String(pList[0].cost_price || 100000),
        }));
      }

      // Filter Receive Item journals
      const receipts = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("RI") ||
        j.reference_type === "RECEIVE_ITEM" ||
        j.reference_type === "PURCHASE_RECEIPT" ||
        j.description?.toLowerCase().includes("penerimaan barang")
      );
      setRiList(receipts);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Penerimaan Barang: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const vendorOptions: Select2Option[] = useMemo(() => {
    return vendors.map((v) => ({
      value: v.id,
      label: `${v.code} - ${v.name}`,
      badge: "VENDOR",
      badgeClass: "chip chip-purple",
    }));
  }, [vendors]);

  const warehouseOptions: Select2Option[] = useMemo(() => {
    return warehouses.map((w) => ({
      value: w.id,
      label: `${w.code} - ${w.name}`,
      badge: "GUDANG",
      badgeClass: "chip chip-warning",
    }));
  }, [warehouses]);

  const allWarehouseOptions: Select2Option[] = useMemo(() => {
    return [
      { value: "", label: "Semua Gudang Penerima", badge: "SEMUA", badgeClass: "chip chip-info" },
      ...warehouseOptions,
    ];
  }, [warehouseOptions]);

  const productOptions: Select2Option[] = useMemo(() => {
    return products.map((p) => ({
      value: p.id,
      label: `${p.sku || p.code || ""} - ${p.name}`,
      subLabel: `Biaya: Rp ${Number(p.cost_price || 0).toLocaleString("id-ID")}`,
    }));
  }, [products]);

  async function handleCreateRI(e: React.FormEvent) {
    e.preventDefault();
    if (!riForm.vendor_id || !riForm.warehouse_id || !riForm.product_id || parseFloat(riForm.qty) <= 0) {
      setErrorMessage("Mohon lengkapi seluruh field dengan data yang valid.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createPurchaseReceipt({
        vendor_id: riForm.vendor_id,
        warehouse_id: riForm.warehouse_id,
        receipt_date: riForm.receipt_date,
        notes: riForm.notes,
        items: [{ product_id: riForm.product_id, qty: riForm.qty, unit_cost: riForm.unit_cost }],
      });
      setSuccessMessage(`Penerimaan Barang #${res.receipt_number || "RI-" + Date.now().toString().slice(-6)} berhasil dicatat & stok bertambah!`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal mencatat penerimaan barang.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayList = useMemo(() => {
    return riList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [riList, searchQuery]);

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link
            href="/finance/purchases"
            className="erp-btn erp-btn-secondary"
            style={{ padding: "6px 10px" }}
            title="Kembali ke Ringkasan Pembelian"
          >
            <ArrowLeft size={14} />
          </Link>
          <div>
            <div className="erp-topbar-title">Penerimaan Barang (Receive Item)</div>
            <div className="erp-topbar-sub">
              Penerimaan fisik gudang & pengakuan Unbilled AP otomatis: (D) Persediaan / (K) Unbilled AP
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
            <span>+ Penerimaan Baru</span>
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
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL PENERIMAAN (RI)</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                {riList.length} Penerimaan
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Tercatat di gudang logistik</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>GUDANG AKTIF</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                {warehouses.length} Lokasi
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Siap menampung stok masuk</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>JURNAL UNBILLED AP</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                Otomatis
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Sinkronisasi stok FIFO real-time</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Cari No. Penerimaan atau Memo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="erp-input font-mono"
                style={{ paddingLeft: 30, fontSize: 13, height: 38 }}
              />
            </div>

            <div style={{ minWidth: 260 }}>
              <Select2
                value={warehouseFilter}
                onChange={(val) => setWarehouseFilter(val)}
                options={allWarehouseOptions}
                placeholder="Filter Berdasarkan Gudang..."
              />
            </div>
          </div>

          {/* Table */}
          <div className="erp-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)" }}>
                Daftar Penerimaan Barang ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. VOUCHER RI</th>
                    <th>TANGGAL MASUK</th>
                    <th>KETERANGAN / VENDOR</th>
                    <th style={{ textAlign: "right" }}>NILAI PERSEDIAAN</th>
                    <th style={{ textAlign: "center" }}>STATUS JURNAL</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Penerimaan Barang...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada penerimaan barang. Klik "+ Penerimaan Baru" untuk mencatat barang tiba.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((ri) => (
                      <tr key={ri.id || ri.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{ri.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{ri.voucher_date}</td>
                        <td>{ri.description || ri.memo || "Penerimaan Barang Fisik"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          Rp {Number(ri.total_debit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-success">POSTED</span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => setSelectedRi(ri)}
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

      {/* Modal Input Penerimaan Barang */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <PackageCheck size={18} style={{ color: "var(--brand)" }} />
                <span className="erp-modal-title">Formulir Penerimaan Barang (Receive Item)</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleCreateRI}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Vendor Pemasok</label>
                    <Select2
                      value={riForm.vendor_id}
                      onChange={(val) => setRiForm({ ...riForm, vendor_id: val })}
                      options={vendorOptions}
                      placeholder="Pilih Vendor..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Gudang Penerima</label>
                    <Select2
                      value={riForm.warehouse_id}
                      onChange={(val) => setRiForm({ ...riForm, warehouse_id: val })}
                      options={warehouseOptions}
                      placeholder="Pilih Gudang..."
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Tanggal Penerimaan</label>
                    <input
                      type="date"
                      value={riForm.receipt_date}
                      onChange={(e) => setRiForm({ ...riForm, receipt_date: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Catatan Penerimaan</label>
                    <input
                      type="text"
                      value={riForm.notes}
                      onChange={(e) => setRiForm({ ...riForm, notes: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                </div>

                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <label className="erp-label">Item Produk Diterima</label>
                  <Select2
                    value={riForm.product_id}
                    onChange={(val) => {
                      const p = products.find((x) => x.id === val);
                      setRiForm({
                        ...riForm,
                        product_id: val,
                        unit_cost: p ? String(p.cost_price || 100000) : riForm.unit_cost,
                      });
                    }}
                    options={productOptions}
                    placeholder="Pilih Produk..."
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Kuantitas Masuk</label>
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      value={riForm.qty}
                      onChange={(e) => setRiForm({ ...riForm, qty: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Harga Pokok Satuan (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      value={riForm.unit_cost}
                      onChange={(e) => setRiForm({ ...riForm, unit_cost: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Jurnal Otomatis Diakui:</span>
                  <span style={{ fontWeight: 600, color: "var(--success)" }}>
                    (D) Persediaan: Rp {(parseFloat(riForm.qty || "0") * parseFloat(riForm.unit_cost || "0")).toLocaleString("id-ID")} / (K) Unbilled AP
                  </span>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? "Memproses..." : "Catat Penerimaan Barang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail RI */}
      {selectedRi && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(600px, 92vw)" }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Penerimaan Barang #{selectedRi.voucher_number}</span>
              <button onClick={() => setSelectedRi(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal Masuk:</strong> {selectedRi.voucher_date}</div>
                <div><strong>Status Jurnal:</strong> <span className="chip chip-success">POSTED</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Memo:</strong> {selectedRi.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Nilai Persediaan:</strong> Rp {Number(selectedRi.total_debit || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button onClick={() => setSelectedRi(null)} className="erp-btn erp-btn-secondary">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

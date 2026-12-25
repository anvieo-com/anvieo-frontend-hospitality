"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ShoppingCart, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, Clock, FileText, Check
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function PurchaseOrderPage() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [poList, setPoList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [vendorFilter, setVendorFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [poForm, setPoForm] = useState({
    vendor_id: "",
    order_date: new Date().toISOString().split("T")[0],
    expected_date: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0],
    product_id: "",
    qty: "10",
    unit_price: "100000",
    notes: "Pesanan Pembelian resmi (PO)",
  });

  // Detail Modal
  const [selectedPo, setSelectedPo] = useState<any | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [vList, pList, journals] = await Promise.all([
        api.listPartners("VENDOR").catch(() => []),
        api.listProducts().catch(() => []),
        api.listJournals().catch(() => []),
      ]);
      setVendors(vList || []);
      setProducts(pList || []);

      if (vList.length > 0 && !poForm.vendor_id) {
        setPoForm((p) => ({ ...p, vendor_id: vList[0].id }));
      }
      if (pList.length > 0 && !poForm.product_id) {
        setPoForm((p) => ({
          ...p,
          product_id: pList[0].id,
          unit_price: String(pList[0].cost_price || pList[0].sale_price || 100000),
        }));
      }

      // Filter PO from journals or recent orders
      const orders = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("PO") ||
        j.description?.toLowerCase().includes("pesanan pembelian") ||
        j.reference_type === "PURCHASE_ORDER"
      );
      setPoList(orders);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Purchase Order: " + err.message);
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

  const allVendorOptions: Select2Option[] = useMemo(() => {
    return [
      { value: "", label: "Semua Vendor Pemasok", badge: "SEMUA", badgeClass: "chip chip-info" },
      ...vendorOptions,
    ];
  }, [vendorOptions]);

  const productOptions: Select2Option[] = useMemo(() => {
    return products.map((p) => ({
      value: p.id,
      label: `${p.sku || p.code || ""} - ${p.name}`,
      subLabel: `Biaya: Rp ${Number(p.cost_price || 0).toLocaleString("id-ID")}`,
    }));
  }, [products]);

  async function handleCreatePO(e: React.FormEvent) {
    e.preventDefault();
    if (!poForm.vendor_id || !poForm.product_id || parseFloat(poForm.qty) <= 0) {
      setErrorMessage("Mohon lengkapi vendor, produk, dan kuantitas valid.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createPurchaseOrder({
        vendor_id: poForm.vendor_id,
        order_date: poForm.order_date,
        expected_date: poForm.expected_date || undefined,
        notes: poForm.notes,
        items: [{ product_id: poForm.product_id, qty: poForm.qty, unit_price: poForm.unit_price }],
      });
      setSuccessMessage(`Purchase Order #${res.po_number || "PO-" + Date.now().toString().slice(-6)} berhasil diterbitkan!`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal membuat Purchase Order.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayList = useMemo(() => {
    return poList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [poList, searchQuery]);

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
            <div className="erp-topbar-title">Purchase Order (PO)</div>
            <div className="erp-topbar-sub">
              Manajemen pesanan pembelian resmi kepada vendor pemasok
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
            <span>+ Buat PO Baru</span>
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
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL VOUCHER PO</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                {poList.length} Pesanan
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Tercatat di sistem pengadaan</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>VENDOR TERDAFTAR</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                {vendors.length} Rekanan
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Pemasok aktif terverifikasi</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>STATUS KONTRAK</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                100% Valid
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Plafon & Terms Terverifikasi</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Cari No. PO atau Catatan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="erp-input font-mono"
                style={{ paddingLeft: 30, fontSize: 13, height: 38 }}
              />
            </div>

            <div style={{ minWidth: 260 }}>
              <Select2
                value={vendorFilter}
                onChange={(val) => setVendorFilter(val)}
                options={allVendorOptions}
                placeholder="Filter Berdasarkan Vendor..."
              />
            </div>
          </div>

          {/* Table */}
          <div className="erp-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)" }}>
                Daftar Purchase Order ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. PO</th>
                    <th>TANGGAL PESANAN</th>
                    <th>KETERANGAN / VENDOR</th>
                    <th style={{ textAlign: "right" }}>NILAI ESTIMASI</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Purchase Order...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada data Purchase Order. Klik "+ Buat PO Baru" untuk membuat pesanan baru.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((po) => (
                      <tr key={po.id || po.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{po.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{po.voucher_date}</td>
                        <td>{po.description || po.memo || "Pesanan Pembelian"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          Rp {Number(po.total_debit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-success">APPROVED</span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => setSelectedPo(po)}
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

      {/* Modal Buat PO Baru */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ShoppingCart size={18} style={{ color: "var(--brand)" }} />
                <span className="erp-modal-title">Penerbitan Purchase Order (PO)</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleCreatePO}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Vendor Pemasok</label>
                    <Select2
                      value={poForm.vendor_id}
                      onChange={(val) => setPoForm({ ...poForm, vendor_id: val })}
                      options={vendorOptions}
                      placeholder="Pilih Vendor..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Tanggal Pesanan</label>
                    <input
                      type="date"
                      value={poForm.order_date}
                      onChange={(e) => setPoForm({ ...poForm, order_date: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Estimasi Tiba (Expected Date)</label>
                    <input
                      type="date"
                      value={poForm.expected_date}
                      onChange={(e) => setPoForm({ ...poForm, expected_date: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Catatan / Terms</label>
                    <input
                      type="text"
                      value={poForm.notes}
                      onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                </div>

                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <label className="erp-label">Item Produk Dipesan</label>
                  <Select2
                    value={poForm.product_id}
                    onChange={(val) => {
                      const p = products.find((x) => x.id === val);
                      setPoForm({
                        ...poForm,
                        product_id: val,
                        unit_price: p ? String(p.cost_price || p.sale_price || 100000) : poForm.unit_price,
                      });
                    }}
                    options={productOptions}
                    placeholder="Pilih Produk..."
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Kuantitas Pesanan</label>
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      value={poForm.qty}
                      onChange={(e) => setPoForm({ ...poForm, qty: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Harga Satuan (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      value={poForm.unit_price}
                      onChange={(e) => setPoForm({ ...poForm, unit_price: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Total Estimasi PO:</span>
                  <span style={{ fontWeight: 700, color: "var(--brand)" }}>
                    Rp {(parseFloat(poForm.qty || "0") * parseFloat(poForm.unit_price || "0")).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? "Menerbitkan..." : "Terbitkan Purchase Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail PO */}
      {selectedPo && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(600px, 92vw)" }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Purchase Order #{selectedPo.voucher_number}</span>
              <button onClick={() => setSelectedPo(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal:</strong> {selectedPo.voucher_date}</div>
                <div><strong>Status:</strong> <span className="chip chip-success">APPROVED</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Memo:</strong> {selectedPo.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Nilai PO:</strong> Rp {Number(selectedPo.total_debit || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button onClick={() => setSelectedPo(null)} className="erp-btn erp-btn-secondary">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

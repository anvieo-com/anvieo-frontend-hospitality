"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  RotateCcw, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, AlertCircle, ShieldAlert
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function ReturPembelianPage() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [returnList, setReturnList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [vendorFilter, setVendorFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [returnForm, setReturnForm] = useState({
    vendor_id: "",
    warehouse_id: "",
    return_date: new Date().toISOString().split("T")[0],
    reason_code: "RC-01 Segel Rusak",
    product_id: "",
    qty: "1",
    unit_cost: "100000",
    notes: "Retur fisik saat pemeriksaan pintu gudang",
  });

  // Detail Modal
  const [selectedRet, setSelectedRet] = useState<any | null>(null);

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

      if (vList.length > 0 && !returnForm.vendor_id) {
        setReturnForm((p) => ({ ...p, vendor_id: vList[0].id }));
      }
      if (wList.length > 0 && !returnForm.warehouse_id) {
        setReturnForm((p) => ({ ...p, warehouse_id: wList[0].id }));
      }
      if (pList.length > 0 && !returnForm.product_id) {
        setReturnForm((p) => ({
          ...p,
          product_id: pList[0].id,
          unit_cost: String(pList[0].cost_price || 100000),
        }));
      }

      // Filter Return journals
      const returns = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("PR-RET") ||
        j.reference_type === "PURCHASE_RETURN" ||
        j.description?.toLowerCase().includes("retur pembelian")
      );
      setReturnList(returns);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Retur Pembelian: " + err.message);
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
      subLabel: `Biaya: Rp ${Number(p.cost_price || 0).toLocaleString("id-ID")}`,
    }));
  }, [products]);

  async function handleReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!returnForm.vendor_id || !returnForm.warehouse_id || !returnForm.product_id || parseFloat(returnForm.qty) <= 0) {
      setErrorMessage("Mohon lengkapi seluruh field dengan data yang valid.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createPurchaseReturn({
        vendor_id: returnForm.vendor_id,
        warehouse_id: returnForm.warehouse_id,
        return_date: returnForm.return_date,
        reason_code: returnForm.reason_code,
        notes: returnForm.notes,
        items: [{ product_id: returnForm.product_id, qty: returnForm.qty, unit_cost: returnForm.unit_cost }],
      });
      setSuccessMessage(`Retur Pembelian #${res.return_number || "RET-" + Date.now().toString().slice(-6)} berhasil diterbitkan & saldo hutang terpotong!`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menerbitkan retur pembelian.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayList = useMemo(() => {
    return returnList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [returnList, searchQuery]);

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
            <div className="erp-topbar-title">Retur Pembelian (Return Voucher)</div>
            <div className="erp-topbar-sub">
              Penerbitan Return Voucher di pintu gudang untuk barang cacat/rusak pengiriman vendor dengan Reason Code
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
            className="erp-btn erp-btn-danger"
          >
            <Plus size={13} />
            <span>+ Buat Retur</span>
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
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL RETUR GUDANG</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--danger)" }}>
                {returnList.length} Voucher
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Klaim barang cacat/rusak</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>REASON CODE GUARD</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                ISO Standar
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Segel rusak, cacat fisik, salah spek</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>POTONGAN AP OTOMATIS</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                Aktif
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>(D) Hutang Usaha / (K) Persediaan</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Cari No. Retur atau Memo..."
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
                Daftar Retur Pembelian ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. VOUCHER RETUR</th>
                    <th>TANGGAL RETUR</th>
                    <th>KETERANGAN / REASON</th>
                    <th style={{ textAlign: "right" }}>NILAI POTONGAN AP</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Retur Pembelian...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada retur pembelian. Klik "+ Buat Retur" untuk mencatat pengembalian barang cacat.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((ret) => (
                      <tr key={ret.id || ret.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{ret.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{ret.voucher_date}</td>
                        <td>{ret.description || ret.memo || "Retur Pembelian Barang"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600, color: "var(--danger)" }}>
                          -Rp {Number(ret.total_debit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-danger">RETURNED</span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => setSelectedRet(ret)}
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

      {/* Modal Input Retur Pembelian */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <RotateCcw size={18} style={{ color: "var(--danger)" }} />
                <span className="erp-modal-title">Return Voucher di Pintu Gudang (Damaged Goods)</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleReturn}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Vendor Pemasok</label>
                    <Select2
                      value={returnForm.vendor_id}
                      onChange={(val) => setReturnForm({ ...returnForm, vendor_id: val })}
                      options={vendorOptions}
                      placeholder="Pilih Vendor..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Reason Code</label>
                    <select
                      value={returnForm.reason_code}
                      onChange={(e) => setReturnForm({ ...returnForm, reason_code: e.target.value })}
                      className="erp-select font-mono"
                      required
                    >
                      <option value="RC-01 Segel Rusak">RC-01 Segel Rusak</option>
                      <option value="RC-02 Layar Pecah">RC-02 Layar Pecah</option>
                      <option value="RC-03 Komponen Hilang">RC-03 Komponen Hilang</option>
                      <option value="RC-04 Salah Spesifikasi">RC-04 Salah Spesifikasi</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Gudang Pengembalian</label>
                    <Select2
                      value={returnForm.warehouse_id}
                      onChange={(val) => setReturnForm({ ...returnForm, warehouse_id: val })}
                      options={warehouseOptions}
                      placeholder="Pilih Gudang..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Tanggal Retur</label>
                    <input
                      type="date"
                      value={returnForm.return_date}
                      onChange={(e) => setReturnForm({ ...returnForm, return_date: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <label className="erp-label">Produk Rusak yang Diretur</label>
                  <Select2
                    value={returnForm.product_id}
                    onChange={(val) => {
                      const p = products.find((x) => x.id === val);
                      setReturnForm({
                        ...returnForm,
                        product_id: val,
                        unit_cost: p ? String(p.cost_price || 100000) : returnForm.unit_cost,
                      });
                    }}
                    options={productOptions}
                    placeholder="Pilih Produk..."
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Kuantitas Rusak</label>
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      value={returnForm.qty}
                      onChange={(e) => setReturnForm({ ...returnForm, qty: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Harga Pokok Satuan (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      value={returnForm.unit_cost}
                      onChange={(e) => setReturnForm({ ...returnForm, unit_cost: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="erp-label">Catatan Kerusakan Fisik</label>
                  <input
                    type="text"
                    value={returnForm.notes}
                    onChange={(e) => setReturnForm({ ...returnForm, notes: e.target.value })}
                    className="erp-input"
                  />
                </div>

                <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Total Nilai Potongan Hutang:</span>
                  <span style={{ fontWeight: 700, color: "var(--danger)" }}>
                    -Rp {(parseFloat(returnForm.qty || "0") * parseFloat(returnForm.unit_cost || "0")).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-danger">
                  {submitting ? "Memproses..." : "Terbitkan Return Voucher"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail Retur */}
      {selectedRet && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(600px, 92vw)" }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Retur Pembelian #{selectedRet.voucher_number}</span>
              <button onClick={() => setSelectedRet(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal Retur:</strong> {selectedRet.voucher_date}</div>
                <div><strong>Status:</strong> <span className="chip chip-danger">RETURNED</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Memo:</strong> {selectedRet.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Potongan Hutang:</strong> Rp {Number(selectedRet.total_debit || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button onClick={() => setSelectedRet(null)} className="erp-btn erp-btn-secondary">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

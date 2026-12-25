"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  RotateCcw, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, ShieldAlert, AlertTriangle
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function ReturPenjualanPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [returnList, setReturnList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [returnForm, setReturnForm] = useState({
    customer_id: "",
    warehouse_id: "",
    return_date: new Date().toISOString().split("T")[0],
    reason_code: "RMA-01 Cacat Pabrik",
    product_id: "",
    qty: "1",
    unit_price: "25000000",
    notes: "Klaim Garansi & Retur Penjualan (RMA)",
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
      const [cList, pList, wList, journals] = await Promise.all([
        api.listPartners("CUSTOMER").catch(() => []),
        api.listProducts().catch(() => []),
        api.listWarehouses().catch(() => []),
        api.listJournals().catch(() => []),
      ]);
      setCustomers(cList || []);
      setProducts(pList || []);
      setWarehouses(wList || []);

      if (cList.length > 0 && !returnForm.customer_id) {
        setReturnForm((p) => ({ ...p, customer_id: cList[0].id }));
      }
      if (wList.length > 0 && !returnForm.warehouse_id) {
        setReturnForm((p) => ({ ...p, warehouse_id: wList[0].id }));
      }
      if (pList.length > 0 && !returnForm.product_id) {
        setReturnForm((p) => ({
          ...p,
          product_id: pList[0].id,
          unit_price: String(pList[0].sale_price || 25000000),
        }));
      }

      // Filter Return journals
      const returns = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("SL-RET") ||
        j.reference_type === "SALES_RETURN" ||
        j.description?.toLowerCase().includes("retur penjualan")
      );
      setReturnList(returns);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Retur Penjualan: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const customerOptions: Select2Option[] = useMemo(() => {
    return customers.map((c) => ({
      value: c.id,
      label: `${c.code} - ${c.name}`,
      badge: "CUSTOMER",
      badgeClass: "chip chip-purple",
    }));
  }, [customers]);

  const allCustomerOptions: Select2Option[] = useMemo(() => {
    return [
      { value: "", label: "Semua Pelanggan", badge: "SEMUA", badgeClass: "chip chip-info" },
      ...customerOptions,
    ];
  }, [customerOptions]);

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
      subLabel: `Harga: Rp ${Number(p.sale_price || 0).toLocaleString("id-ID")}`,
    }));
  }, [products]);

  async function handleCreateReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!returnForm.customer_id || !returnForm.product_id || parseFloat(returnForm.qty) <= 0) {
      setErrorMessage("Mohon lengkapi seluruh field dengan data yang valid.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createSalesReturn({
        customer_id: returnForm.customer_id,
        return_date: returnForm.return_date,
        reason_code: returnForm.reason_code,
        notes: returnForm.notes,
        items: [{ product_id: returnForm.product_id, qty: returnForm.qty, unit_price: returnForm.unit_price }],
      });
      setSuccessMessage(`Retur Penjualan #${res.return_number || "RET-" + Date.now().toString().slice(-6)} berhasil dicatat & piutang dipotong!`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal mencatat retur penjualan.");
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
            href="/finance/sales"
            className="erp-btn erp-btn-secondary"
            style={{ padding: "6px 10px" }}
            title="Kembali ke Ringkasan Penjualan"
          >
            <ArrowLeft size={14} />
          </Link>
          <div>
            <div className="erp-topbar-title">Retur Penjualan (RMA & Garansi)</div>
            <div className="erp-topbar-sub">
              Penerbitan nota kredit retur penjualan dan pemotongan saldo piutang pelanggan dengan reason code resmi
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
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL RETUR (RMA)</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--danger)" }}>
                {returnList.length} Nota Kredit
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Klaim pengembalian dari pelanggan</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>REASON CODE RMA</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                Terstandar
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Cacat pabrik, salah kirim, rusak transit</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>PENGURANGAN PIUTANG</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                Otomatis
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Saldo AR berkurang seketika</div>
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
                value={customerFilter}
                onChange={(val) => setCustomerFilter(val)}
                options={allCustomerOptions}
                placeholder="Filter Berdasarkan Pelanggan..."
              />
            </div>
          </div>

          {/* Table */}
          <div className="erp-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)" }}>
                Daftar Retur Penjualan ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. NOTA KREDIT</th>
                    <th>TANGGAL RETUR</th>
                    <th>KETERANGAN / REASON</th>
                    <th style={{ textAlign: "right" }}>NILAI PEMOTONGAN AR</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Retur Penjualan...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada retur penjualan. Klik "+ Buat Retur" untuk mencatat klaim retur pelanggan.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((ret) => (
                      <tr key={ret.id || ret.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{ret.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{ret.voucher_date}</td>
                        <td>{ret.description || ret.memo || "Retur Penjualan Barang"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600, color: "var(--danger)" }}>
                          -Rp {Number(ret.total_debit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-danger">CREDIT NOTE</span>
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

      {/* Modal Input Retur Penjualan */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <RotateCcw size={18} style={{ color: "var(--danger)" }} />
                <span className="erp-modal-title">Klaim Garansi & Retur Penjualan (RMA)</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleCreateReturn}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Pelanggan</label>
                    <Select2
                      value={returnForm.customer_id}
                      onChange={(val) => setReturnForm({ ...returnForm, customer_id: val })}
                      options={customerOptions}
                      placeholder="Pilih Pelanggan..."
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
                      <option value="RMA-01 Cacat Pabrik">RMA-01 Cacat Pabrik</option>
                      <option value="RMA-02 Salah Kirim Barang">RMA-02 Salah Kirim Barang</option>
                      <option value="RMA-03 Rusak Saat Pengiriman">RMA-03 Rusak Saat Pengiriman</option>
                      <option value="RMA-04 Batal Pesanan Pelanggan">RMA-04 Batal Pesanan Pelanggan</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Gudang Penerima Retur</label>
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
                  <label className="erp-label">Produk yang Diretur</label>
                  <Select2
                    value={returnForm.product_id}
                    onChange={(val) => {
                      const p = products.find((x) => x.id === val);
                      setReturnForm({
                        ...returnForm,
                        product_id: val,
                        unit_price: p ? String(p.sale_price || 25000000) : returnForm.unit_price,
                      });
                    }}
                    options={productOptions}
                    placeholder="Pilih Produk..."
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Kuantitas Retur</label>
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
                    <label className="erp-label">Harga Satuan (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      value={returnForm.unit_price}
                      onChange={(e) => setReturnForm({ ...returnForm, unit_price: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="erp-label">Catatan Kerusakan / Alasan Klaim</label>
                  <input
                    type="text"
                    value={returnForm.notes}
                    onChange={(e) => setReturnForm({ ...returnForm, notes: e.target.value })}
                    className="erp-input"
                  />
                </div>

                <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Total Pengurangan Piutang Pelanggan:</span>
                  <span style={{ fontWeight: 700, color: "var(--danger)" }}>
                    -Rp {(parseFloat(returnForm.qty || "0") * parseFloat(returnForm.unit_price || "0")).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-danger">
                  {submitting ? "Memproses..." : "Terbitkan Nota Kredit Retur"}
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
              <span className="erp-modal-title">Detail Retur Penjualan #{selectedRet.voucher_number}</span>
              <button onClick={() => setSelectedRet(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal Retur:</strong> {selectedRet.voucher_date}</div>
                <div><strong>Status:</strong> <span className="chip chip-danger">CREDIT NOTE</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Memo:</strong> {selectedRet.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Nilai Nota Kredit:</strong> Rp {Number(selectedRet.total_debit || 0).toLocaleString("id-ID")}</div>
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

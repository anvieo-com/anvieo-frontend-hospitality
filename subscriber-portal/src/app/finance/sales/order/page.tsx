"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  TrendingUp, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, ShieldAlert, DollarSign
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function SalesOrderPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [soList, setSoList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [soForm, setSoForm] = useState({
    customer_id: "",
    order_date: new Date().toISOString().split("T")[0],
    salesman_name: "Budi Salesman",
    commission_rate: "2.5",
    allow_credit_override: false,
    product_id: "",
    qty: "2",
    unit_price: "25000000",
    notes: "Order penjualan enterprise",
  });

  // Detail Modal
  const [selectedSo, setSelectedSo] = useState<any | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [cList, pList, journals] = await Promise.all([
        api.listPartners("CUSTOMER").catch(() => []),
        api.listProducts().catch(() => []),
        api.listJournals().catch(() => []),
      ]);
      setCustomers(cList || []);
      setProducts(pList || []);

      if (cList.length > 0 && !soForm.customer_id) {
        setSoForm((p) => ({ ...p, customer_id: cList[0].id }));
      }
      if (pList.length > 0 && !soForm.product_id) {
        setSoForm((p) => ({
          ...p,
          product_id: pList[0].id,
          unit_price: String(pList[0].sale_price || 25000000),
        }));
      }

      // Filter Sales Orders from journals
      const orders = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("SO") ||
        j.reference_type === "SALES_ORDER" ||
        j.description?.toLowerCase().includes("pesanan penjualan")
      );
      setSoList(orders);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Sales Order: " + err.message);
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

  const productOptions: Select2Option[] = useMemo(() => {
    return products.map((p) => ({
      value: p.id,
      label: `${p.sku || p.code || ""} - ${p.name}`,
      subLabel: `Harga: Rp ${Number(p.sale_price || 0).toLocaleString("id-ID")}`,
    }));
  }, [products]);

  async function handleCreateSO(e: React.FormEvent) {
    e.preventDefault();
    if (!soForm.customer_id || !soForm.product_id || parseFloat(soForm.qty) <= 0) {
      setErrorMessage("Mohon lengkapi data pelanggan, produk, dan kuantitas pesanan.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createSalesOrder({
        customer_id: soForm.customer_id,
        order_date: soForm.order_date,
        salesman_name: soForm.salesman_name,
        commission_rate: soForm.commission_rate,
        allow_credit_override: soForm.allow_credit_override,
        notes: soForm.notes,
        items: [{ product_id: soForm.product_id, qty: soForm.qty, unit_price: soForm.unit_price }],
      });
      setSuccessMessage(`Sales Order #${res.so_number || "SO-" + Date.now().toString().slice(-6)} berhasil diterbitkan! Plafon Kredit Aman.`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal membuat Sales Order.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayList = useMemo(() => {
    return soList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [soList, searchQuery]);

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
            <div className="erp-topbar-title">Sales Order & Plafon Kredit</div>
            <div className="erp-topbar-sub">
              Penerbitan surat pesanan penjualan dengan verifikasi plafon kredit (Credit Limit Guard) & komisi salesman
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
            <span>+ Buat SO Baru</span>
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
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL VOUCHER SO</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                {soList.length} Pesanan
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Order pesanan terverifikasi</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>PELANGGAN TERDAFTAR</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                {customers.length} Klien
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Pelanggan aktif terverifikasi</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>CREDIT GUARD</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                Active
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Plafon kredit otomatis dicek</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Cari No. SO atau Catatan..."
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
                Daftar Sales Order ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. SO</th>
                    <th>TANGGAL PESANAN</th>
                    <th>KETERANGAN / PELANGGAN</th>
                    <th style={{ textAlign: "right" }}>NILAI ORDER</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Sales Order...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada data Sales Order. Klik "+ Buat SO Baru" untuk menerbitkan order penjualan.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((so) => (
                      <tr key={so.id || so.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{so.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{so.voucher_date}</td>
                        <td>{so.description || so.memo || "Order Penjualan"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          Rp {Number(so.total_debit || so.total_credit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-success">APPROVED</span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => setSelectedSo(so)}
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

      {/* Modal Buat SO Baru */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <TrendingUp size={18} style={{ color: "var(--brand)" }} />
                <span className="erp-modal-title">Penerbitan Sales Order & Plafon Kredit</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleCreateSO}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Pelanggan</label>
                    <Select2
                      value={soForm.customer_id}
                      onChange={(val) => setSoForm({ ...soForm, customer_id: val })}
                      options={customerOptions}
                      placeholder="Pilih Pelanggan..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Tanggal Pesanan</label>
                    <input
                      type="date"
                      value={soForm.order_date}
                      onChange={(e) => setSoForm({ ...soForm, order_date: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Nama Salesman</label>
                    <input
                      type="text"
                      value={soForm.salesman_name}
                      onChange={(e) => setSoForm({ ...soForm, salesman_name: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Komisi Salesman (%)</label>
                    <input
                      type="number"
                      step="any"
                      value={soForm.commission_rate}
                      onChange={(e) => setSoForm({ ...soForm, commission_rate: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>
                </div>

                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <label className="erp-label">Item Produk Dipesan</label>
                  <Select2
                    value={soForm.product_id}
                    onChange={(val) => {
                      const p = products.find((x) => x.id === val);
                      setSoForm({
                        ...soForm,
                        product_id: val,
                        unit_price: p ? String(p.sale_price || 25000000) : soForm.unit_price,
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
                      value={soForm.qty}
                      onChange={(e) => setSoForm({ ...soForm, qty: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Harga Satuan (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      value={soForm.unit_price}
                      onChange={(e) => setSoForm({ ...soForm, unit_price: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="erp-label">Catatan Pesanan</label>
                  <input
                    type="text"
                    value={soForm.notes}
                    onChange={(e) => setSoForm({ ...soForm, notes: e.target.value })}
                    className="erp-input"
                  />
                </div>

                <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Total Nilai Sales Order:</span>
                  <span style={{ fontWeight: 700, color: "var(--brand)" }}>
                    Rp {(parseFloat(soForm.qty || "0") * parseFloat(soForm.unit_price || "0")).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? "Menerbitkan..." : "Terbitkan Sales Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail SO */}
      {selectedSo && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(600px, 92vw)" }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Sales Order #{selectedSo.voucher_number}</span>
              <button onClick={() => setSelectedSo(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal:</strong> {selectedSo.voucher_date}</div>
                <div><strong>Status:</strong> <span className="chip chip-success">APPROVED</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Memo:</strong> {selectedSo.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Nilai Order:</strong> Rp {Number(selectedSo.total_debit || selectedSo.total_credit || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button onClick={() => setSelectedSo(null)} className="erp-btn erp-btn-secondary">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

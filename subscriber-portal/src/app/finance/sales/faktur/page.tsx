"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  FileCheck, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, DollarSign, Percent
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function FakturPenjualanPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [siList, setSiList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [customerFilter, setCustomerFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [siForm, setSiForm] = useState({
    customer_id: "",
    invoice_date: new Date().toISOString().split("T")[0],
    tax_rate: "11.0",
    salesman_name: "Budi Salesman",
    product_id: "",
    qty: "2",
    unit_price: "25000000",
    notes: "Faktur penjualan resmi",
  });

  // Detail Modal
  const [selectedSi, setSelectedSi] = useState<any | null>(null);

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

      if (cList.length > 0 && !siForm.customer_id) {
        setSiForm((p) => ({ ...p, customer_id: cList[0].id }));
      }
      if (pList.length > 0 && !siForm.product_id) {
        setSiForm((p) => ({
          ...p,
          product_id: pList[0].id,
          unit_price: String(pList[0].sale_price || 25000000),
        }));
      }

      // Filter Sales Invoice journals
      const invoices = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("SI") ||
        j.reference_type === "SALES_INVOICE" ||
        j.description?.toLowerCase().includes("faktur penjualan")
      );
      setSiList(invoices);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Faktur Penjualan: " + err.message);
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

  async function handleCreateSI(e: React.FormEvent) {
    e.preventDefault();
    if (!siForm.customer_id || !siForm.product_id || parseFloat(siForm.qty) <= 0) {
      setErrorMessage("Mohon lengkapi pelanggan, produk, dan kuantitas valid.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createSalesInvoice({
        customer_id: siForm.customer_id,
        invoice_date: siForm.invoice_date,
        tax_rate: parseFloat(siForm.tax_rate) || 11.0,
        salesman_name: siForm.salesman_name,
        notes: siForm.notes,
        items: [{ product_id: siForm.product_id, qty: siForm.qty, unit_price: siForm.unit_price }],
      });
      setSuccessMessage(`Faktur Penjualan #${res.invoice_number || "SI-" + Date.now().toString().slice(-6)} berhasil dibukukan!`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal membukukan Faktur Penjualan.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayList = useMemo(() => {
    return siList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [siList, searchQuery]);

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
            <div className="erp-topbar-title">Faktur Penjualan (Sales Invoice)</div>
            <div className="erp-topbar-sub">
              Pengakuan Piutang, Pendapatan, PPN 11%, dan Kliring Goods in Transit ke HPP secara otomatis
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
            <span>+ Buat Faktur (SI)</span>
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
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL FAKTUR (SI)</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                {siList.length} Faktur
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Tagihan resmi kepada klien</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>PPN KELUARAN 11%</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                Otomatis
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Sinkron ke modul Coretax DJP</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>KLIRING GOODS IN TRANSIT</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                Real-time
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Otomatis menjadi Beban Pokok HPP</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Cari No. Faktur atau Memo..."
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
                Daftar Faktur Penjualan ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. FAKTUR SI</th>
                    <th>TANGGAL FAKTUR</th>
                    <th>KETERANGAN / PELANGGAN</th>
                    <th style={{ textAlign: "right" }}>NILAI PIUTANG (INC. PPN)</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Faktur Penjualan...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada Faktur Penjualan. Klik "+ Buat Faktur (SI)" untuk membukukan penjualan.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((si) => (
                      <tr key={si.id || si.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{si.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{si.voucher_date}</td>
                        <td>{si.description || si.memo || "Faktur Penjualan Resmi"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          Rp {Number(si.total_debit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-info">UNPAID</span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => setSelectedSi(si)}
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

      {/* Modal Buat Faktur Penjualan */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <FileCheck size={18} style={{ color: "var(--brand)" }} />
                <span className="erp-modal-title">Formulir Faktur Penjualan (Sales Invoice)</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleCreateSI}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Pelanggan Tertagih</label>
                    <Select2
                      value={siForm.customer_id}
                      onChange={(val) => setSiForm({ ...siForm, customer_id: val })}
                      options={customerOptions}
                      placeholder="Pilih Pelanggan..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Tarif Pajak PPN (%)</label>
                    <input
                      type="number"
                      step="any"
                      value={siForm.tax_rate}
                      onChange={(e) => setSiForm({ ...siForm, tax_rate: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Tanggal Faktur</label>
                    <input
                      type="date"
                      value={siForm.invoice_date}
                      onChange={(e) => setSiForm({ ...siForm, invoice_date: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Salesman</label>
                    <input
                      type="text"
                      value={siForm.salesman_name}
                      onChange={(e) => setSiForm({ ...siForm, salesman_name: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                </div>

                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <label className="erp-label">Produk Ditagih</label>
                  <Select2
                    value={siForm.product_id}
                    onChange={(val) => {
                      const p = products.find((x) => x.id === val);
                      setSiForm({
                        ...siForm,
                        product_id: val,
                        unit_price: p ? String(p.sale_price || 25000000) : siForm.unit_price,
                      });
                    }}
                    options={productOptions}
                    placeholder="Pilih Produk..."
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Kuantitas</label>
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      value={siForm.qty}
                      onChange={(e) => setSiForm({ ...siForm, qty: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Harga Satuan (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      value={siForm.unit_price}
                      onChange={(e) => setSiForm({ ...siForm, unit_price: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                {(() => {
                  const subtotal = (parseFloat(siForm.qty || "0") * parseFloat(siForm.unit_price || "0")) || 0;
                  const tax = subtotal * (parseFloat(siForm.tax_rate || "0") / 100);
                  const total = subtotal + tax;
                  return (
                    <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", flexDirection: "column", gap: 4 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "var(--text-muted)" }}>Subtotal Pendapatan Penjualan:</span>
                        <span>Rp {subtotal.toLocaleString("id-ID")}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "var(--text-muted)" }}>PPN Keluaran ({siForm.tax_rate}%):</span>
                        <span>Rp {tax.toLocaleString("id-ID")}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 4, fontWeight: 700, color: "var(--brand)" }}>
                        <span>Total Piutang Usaha (AR):</span>
                        <span>Rp {total.toLocaleString("id-ID")}</span>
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
                  {submitting ? "Membukukan..." : "Terbitkan Faktur Penjualan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail SI */}
      {selectedSi && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(600px, 92vw)" }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Faktur Penjualan #{selectedSi.voucher_number}</span>
              <button onClick={() => setSelectedSi(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal:</strong> {selectedSi.voucher_date}</div>
                <div><strong>Status:</strong> <span className="chip chip-info">UNPAID</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Memo:</strong> {selectedSi.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Total Piutang:</strong> Rp {Number(selectedSi.total_debit || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button onClick={() => setSelectedSi(null)} className="erp-btn erp-btn-secondary">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

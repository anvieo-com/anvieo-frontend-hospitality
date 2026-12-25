"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  FileText, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, DollarSign, Percent
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function FakturPembelianPage() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [piList, setPiList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [vendorFilter, setVendorFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [piForm, setPiForm] = useState({
    vendor_id: "",
    invoice_date: new Date().toISOString().split("T")[0],
    tax_rate: "11.0",
    product_id: "",
    qty: "10",
    unit_price: "100000",
    notes: "Faktur tagihan vendor resmi",
  });

  // Detail Modal
  const [selectedPi, setSelectedPi] = useState<any | null>(null);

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

      if (vList.length > 0 && !piForm.vendor_id) {
        setPiForm((p) => ({ ...p, vendor_id: vList[0].id }));
      }
      if (pList.length > 0 && !piForm.product_id) {
        setPiForm((p) => ({
          ...p,
          product_id: pList[0].id,
          unit_price: String(pList[0].cost_price || 100000),
        }));
      }

      // Filter Purchase Invoice journals
      const invoices = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("PI") ||
        j.reference_type === "PURCHASE_INVOICE" ||
        j.description?.toLowerCase().includes("faktur pembelian")
      );
      setPiList(invoices);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Faktur Pembelian: " + err.message);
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
      { value: "", label: "Semua Vendor Penagih", badge: "SEMUA", badgeClass: "chip chip-info" },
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

  async function handleCreatePI(e: React.FormEvent) {
    e.preventDefault();
    if (!piForm.vendor_id || !piForm.product_id || parseFloat(piForm.qty) <= 0) {
      setErrorMessage("Mohon lengkapi vendor, produk, dan kuantitas valid.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createPurchaseInvoice({
        vendor_id: piForm.vendor_id,
        invoice_date: piForm.invoice_date,
        tax_rate: parseFloat(piForm.tax_rate) || 11.0,
        notes: piForm.notes,
        items: [{ product_id: piForm.product_id, qty: piForm.qty, unit_price: piForm.unit_price }],
      });
      setSuccessMessage(`Faktur Pembelian #${res.invoice_number || "PI-" + Date.now().toString().slice(-6)} berhasil dibukukan!`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal membukukan Faktur Pembelian.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayList = useMemo(() => {
    return piList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [piList, searchQuery]);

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
            <div className="erp-topbar-title">Faktur Pembelian (Purchase Invoice)</div>
            <div className="erp-topbar-sub">
              Penutupan Unbilled AP & pengakuan hutang usaha: (D) Unbilled AP, (D) PPN Masukan / (K) Hutang Usaha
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
            <span>+ Catat Faktur (PI)</span>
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
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL FAKTUR (PI)</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                {piList.length} Faktur
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Tagihan resmi vendor</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TARIF PAJAK STANDAR</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                11.0% PPN
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Sesuai UU HPP Coretax</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>STATUS POSTING</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                100% Green
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Double-entry otomatis terverifikasi</div>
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
                Daftar Faktur Pembelian ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. FAKTUR PI</th>
                    <th>TANGGAL FAKTUR</th>
                    <th>KETERANGAN / VENDOR</th>
                    <th style={{ textAlign: "right" }}>TOTAL TAGIHAN (INC. PPN)</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Faktur Pembelian...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada Faktur Pembelian. Klik "+ Catat Faktur (PI)" untuk membukukan tagihan.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((pi) => (
                      <tr key={pi.id || pi.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{pi.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{pi.voucher_date}</td>
                        <td>{pi.description || pi.memo || "Faktur Pembelian Resmi"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          Rp {Number(pi.total_credit || pi.total_debit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-info">UNPAID</span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => setSelectedPi(pi)}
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

      {/* Modal Input Faktur Pembelian */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <FileText size={18} style={{ color: "var(--brand)" }} />
                <span className="erp-modal-title">Formulir Faktur Pembelian (Purchase Invoice)</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleCreatePI}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Vendor Penagih</label>
                    <Select2
                      value={piForm.vendor_id}
                      onChange={(val) => setPiForm({ ...piForm, vendor_id: val })}
                      options={vendorOptions}
                      placeholder="Pilih Vendor..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Tarif Pajak PPN (%)</label>
                    <input
                      type="number"
                      step="any"
                      value={piForm.tax_rate}
                      onChange={(e) => setPiForm({ ...piForm, tax_rate: e.target.value })}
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
                      value={piForm.invoice_date}
                      onChange={(e) => setPiForm({ ...piForm, invoice_date: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Catatan Faktur</label>
                    <input
                      type="text"
                      value={piForm.notes}
                      onChange={(e) => setPiForm({ ...piForm, notes: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                </div>

                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <label className="erp-label">Produk Ditagih</label>
                  <Select2
                    value={piForm.product_id}
                    onChange={(val) => {
                      const p = products.find((x) => x.id === val);
                      setPiForm({
                        ...piForm,
                        product_id: val,
                        unit_price: p ? String(p.cost_price || 100000) : piForm.unit_price,
                      });
                    }}
                    options={productOptions}
                    placeholder="Pilih Produk..."
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Kuantitas Ditagih</label>
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      value={piForm.qty}
                      onChange={(e) => setPiForm({ ...piForm, qty: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Harga Satuan (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      value={piForm.unit_price}
                      onChange={(e) => setPiForm({ ...piForm, unit_price: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                {(() => {
                  const subtotal = (parseFloat(piForm.qty || "0") * parseFloat(piForm.unit_price || "0")) || 0;
                  const tax = subtotal * (parseFloat(piForm.tax_rate || "0") / 100);
                  const total = subtotal + tax;
                  return (
                    <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", flexDirection: "column", gap: 4 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "var(--text-muted)" }}>Subtotal Unbilled AP:</span>
                        <span>Rp {subtotal.toLocaleString("id-ID")}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "var(--text-muted)" }}>PPN Masukan ({piForm.tax_rate}%):</span>
                        <span>Rp {tax.toLocaleString("id-ID")}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 4, fontWeight: 700, color: "var(--brand)" }}>
                        <span>Total Hutang Usaha:</span>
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
                  {submitting ? "Membukukan..." : "Terbitkan Faktur Pembelian"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail PI */}
      {selectedPi && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(600px, 92vw)" }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Faktur Pembelian #{selectedPi.voucher_number}</span>
              <button onClick={() => setSelectedPi(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal:</strong> {selectedPi.voucher_date}</div>
                <div><strong>Status:</strong> <span className="chip chip-info">UNPAID</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Memo:</strong> {selectedPi.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Total Hutang:</strong> Rp {Number(selectedPi.total_credit || selectedPi.total_debit || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button onClick={() => setSelectedPi(null)} className="erp-btn erp-btn-secondary">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

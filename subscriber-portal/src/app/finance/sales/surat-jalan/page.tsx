"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Truck, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, Boxes, Layers
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function SuratJalanPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [doList, setDoList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [doForm, setDoForm] = useState({
    customer_id: "",
    warehouse_id: "",
    delivery_date: new Date().toISOString().split("T")[0],
    product_id: "",
    qty: "2",
    notes: "Pengiriman barang ekspedisi / Surat Jalan",
  });

  // Detail Modal
  const [selectedDo, setSelectedDo] = useState<any | null>(null);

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

      if (cList.length > 0 && !doForm.customer_id) {
        setDoForm((p) => ({ ...p, customer_id: cList[0].id }));
      }
      if (wList.length > 0 && !doForm.warehouse_id) {
        setDoForm((p) => ({ ...p, warehouse_id: wList[0].id }));
      }
      if (pList.length > 0 && !doForm.product_id) {
        setDoForm((p) => ({ ...p, product_id: pList[0].id }));
      }

      // Filter Delivery Order journals
      const deliveries = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("DO") ||
        j.reference_type === "DELIVERY_ORDER" ||
        j.description?.toLowerCase().includes("surat jalan") ||
        j.description?.toLowerCase().includes("pengiriman")
      );
      setDoList(deliveries);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Surat Jalan: " + err.message);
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
      { value: "", label: "Semua Gudang Pengirim", badge: "SEMUA", badgeClass: "chip chip-info" },
      ...warehouseOptions,
    ];
  }, [warehouseOptions]);

  const productOptions: Select2Option[] = useMemo(() => {
    return products.map((p) => ({
      value: p.id,
      label: `${p.sku || p.code || ""} - ${p.name}`,
      subLabel: `Harga: Rp ${Number(p.sale_price || 0).toLocaleString("id-ID")}`,
    }));
  }, [products]);

  async function handleCreateDO(e: React.FormEvent) {
    e.preventDefault();
    if (!doForm.customer_id || !doForm.warehouse_id || !doForm.product_id || parseFloat(doForm.qty) <= 0) {
      setErrorMessage("Mohon lengkapi seluruh field dengan data yang valid.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createDeliveryOrder({
        customer_id: doForm.customer_id,
        warehouse_id: doForm.warehouse_id,
        delivery_date: doForm.delivery_date,
        notes: doForm.notes,
        items: [{ product_id: doForm.product_id, qty: doForm.qty }],
      });
      setSuccessMessage(`Surat Jalan #${res.delivery_number || "DO-" + Date.now().toString().slice(-6)} berhasil diterbitkan & stok bergerak ke Goods in Transit!`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal membuat Surat Jalan.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayList = useMemo(() => {
    return doList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [doList, searchQuery]);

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
            <div className="erp-topbar-title">Surat Jalan (Delivery Order)</div>
            <div className="erp-topbar-sub">
              Penerbitan surat jalan fisik ekspedisi: (D) Goods in Transit / (K) Persediaan FIFO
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
            <span>+ Buat Surat Jalan</span>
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
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL SURAT JALAN (DO)</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                {doList.length} Pengiriman
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Ekspedisi logistik terbit</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>GUDANG PENGIRIM</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                {warehouses.length} Lokasi
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Titik distribusi terverifikasi</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>INTEGRITAS BARANG</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                In-Transit FIFO
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Kliring otomatis saat faktur terbit</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Cari No. Surat Jalan atau Catatan..."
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
                Daftar Surat Jalan / DO ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. SURAT JALAN</th>
                    <th>TANGGAL KIRIM</th>
                    <th>KETERANGAN / PELANGGAN</th>
                    <th style={{ textAlign: "right" }}>NILAI BARANG (HPP)</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Surat Jalan...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada Surat Jalan. Klik "+ Buat Surat Jalan" untuk menerbitkan dokumen pengiriman.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((d) => (
                      <tr key={d.id || d.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{d.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{d.voucher_date}</td>
                        <td>{d.description || d.memo || "Pengiriman Barang"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          Rp {Number(d.total_debit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-info">IN-TRANSIT</span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => setSelectedDo(d)}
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

      {/* Modal Buat DO Baru */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Truck size={18} style={{ color: "var(--brand)" }} />
                <span className="erp-modal-title">Formulir Surat Jalan / Pengiriman (Delivery Order)</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleCreateDO}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Pelanggan Penerima</label>
                    <Select2
                      value={doForm.customer_id}
                      onChange={(val) => setDoForm({ ...doForm, customer_id: val })}
                      options={customerOptions}
                      placeholder="Pilih Pelanggan..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Gudang Pengirim</label>
                    <Select2
                      value={doForm.warehouse_id}
                      onChange={(val) => setDoForm({ ...doForm, warehouse_id: val })}
                      options={warehouseOptions}
                      placeholder="Pilih Gudang..."
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Tanggal Pengiriman</label>
                    <input
                      type="date"
                      value={doForm.delivery_date}
                      onChange={(e) => setDoForm({ ...doForm, delivery_date: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Catatan Pengiriman / Ekspedisi</label>
                    <input
                      type="text"
                      value={doForm.notes}
                      onChange={(e) => setDoForm({ ...doForm, notes: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                </div>

                <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                  <label className="erp-label">Item Produk Dikirim</label>
                  <Select2
                    value={doForm.product_id}
                    onChange={(val) => setDoForm({ ...doForm, product_id: val })}
                    options={productOptions}
                    placeholder="Pilih Produk..."
                  />
                </div>

                <div>
                  <label className="erp-label">Kuantitas Kirim</label>
                  <input
                    type="number"
                    step="any"
                    min="0.001"
                    value={doForm.qty}
                    onChange={(e) => setDoForm({ ...doForm, qty: e.target.value })}
                    className="erp-input font-mono"
                    required
                  />
                </div>

                <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Jurnal Otomatis Diakui:</span>
                  <span style={{ fontWeight: 600, color: "var(--brand)" }}>
                    (D) Goods in Transit / (K) Persediaan Barang
                  </span>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? "Memproses..." : "Terbitkan Surat Jalan (DO)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail DO */}
      {selectedDo && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(600px, 92vw)" }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Surat Jalan #{selectedDo.voucher_number}</span>
              <button onClick={() => setSelectedDo(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal Kirim:</strong> {selectedDo.voucher_date}</div>
                <div><strong>Status:</strong> <span className="chip chip-info">IN-TRANSIT</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Memo:</strong> {selectedDo.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Nilai Barang:</strong> Rp {Number(selectedDo.total_debit || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button onClick={() => setSelectedDo(null)} className="erp-btn erp-btn-secondary">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

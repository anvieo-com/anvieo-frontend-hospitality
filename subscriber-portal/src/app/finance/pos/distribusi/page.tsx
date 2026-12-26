"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRightLeft, Plus, CheckCircle2, AlertCircle, RefreshCw, Truck, PackageCheck, FileText } from "lucide-react";
import { api } from "@/lib/accountingApi";
import Select2 from "@/components/Select2";

export default function POSDistribusiPage() {
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Transfer Order Wizard State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toForm, setToForm] = useState({
    from_warehouse_id: "",
    to_warehouse_id: "",
    order_date: new Date().toISOString().split("T")[0],
    product_id: "",
    qty: "20",
    notes: "Alokasi mingguan stok gerai ritel",
  });
  const [activeTOId, setActiveTOId] = useState("");
  const [activeTONumber, setActiveTONumber] = useState("");
  const [toStatus, setToStatus] = useState<string | null>(null);

  useEffect(() => {
    loadMasterData();
  }, []);

  async function loadMasterData() {
    setLoading(true);
    try {
      const [wList, pList] = await Promise.all([
        api.listWarehouses(),
        api.listProducts(),
      ]);
      setWarehouses(wList);
      setProducts(pList);

      if (wList.length > 0) {
        setToForm((prev) => ({
          ...prev,
          from_warehouse_id: wList[0].id,
          to_warehouse_id: wList[1]?.id || wList[0].id,
        }));
      }
      if (pList.length > 0) {
        setToForm((prev) => ({ ...prev, product_id: pList[0].id }));
      }
    } catch (e: any) {
      setAlert({ type: "error", message: e.message || "Gagal memuat data gudang & produk" });
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateTO(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.createTransferOrder({
        from_warehouse_id: toForm.from_warehouse_id,
        to_warehouse_id: toForm.to_warehouse_id,
        order_date: toForm.order_date,
        notes: toForm.notes,
        items: [{ product_id: toForm.product_id, qty: toForm.qty }],
      });
      setActiveTOId(res.id);
      setActiveTONumber(res.to_number);
      setToStatus("DRAFT");
      setIsModalOpen(false);
      setAlert({
        type: "success",
        message: `Transfer Order #${res.to_number} (DRAFT) berhasil dibuat! Lanjutkan ke Out Slip.`,
      });
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal membuat Transfer Order" });
    }
  }

  async function handleIssueOutSlip() {
    if (!activeTOId) return;
    try {
      const res = await api.issueOutSlip({
        transfer_order_id: activeTOId,
        out_date: new Date().toISOString().split("T")[0],
        notes: "Barang keluar dari HO menuju gerai toko ritel",
      });
      setToStatus("IN_TRANSIT");
      setAlert({
        type: "success",
        message: `Out Slip #${res.out_slip_number} berhasil terbit! Status: IN-TRANSIT (Barang dalam perjalanan).`,
      });
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal menerbitkan Out Slip" });
    }
  }

  async function handleConfirmInSlip() {
    if (!activeTOId) return;
    try {
      const res = await api.confirmInSlip({
        transfer_order_id: activeTOId,
        in_date: new Date().toISOString().split("T")[0],
        received_by: "Store Manager",
      });
      setToStatus("RECEIVED");
      setAlert({
        type: "success",
        message: `In Slip #${res.in_slip_number} berhasil dikonfirmasi! Stok resmi masuk ke gudang toko.`,
      });
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal konfirmasi In Slip" });
    }
  }

  const warehouseOptions = warehouses.map(w => ({
    value: w.id,
    label: `${w.code} - ${w.name}`,
    description: `Lokasi: ${w.location || "Pusat"}`
  }));

  const productOptions = products.map(p => ({
    value: p.id,
    label: `${p.sku} - ${p.name}`,
    description: `Harga: Rp ${Number(p.sale_price).toLocaleString("id-ID")}`
  }));

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/pos" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <ArrowRightLeft className="w-4 h-4 text-blue-600" />
            <span>Transfer Distribusi HO-to-Store (In-Transit)</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Workflow pemindahan stok dari Gudang Pusat (HO) ke Gerai Ritel dengan tracking status In-Transit
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsModalOpen(true)} className="erp-btn erp-btn-primary text-xs">
            <Plus className="w-3.5 h-3.5 mr-1" />
            Buat Transfer Order (TO)
          </button>
          <button onClick={loadMasterData} className="erp-btn erp-btn-secondary text-xs" title="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="erp-scroll p-6 space-y-6">
        {alert && (
          <div className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            alert.type === "success" 
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400" 
              : "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
          }`}>
            {alert.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{alert.message}</span>
          </div>
        )}

        {/* 3-Step Lifecycle Visualizer */}
        <div className="erp-card p-5">
          <h3 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider mb-4 pb-2 border-b border-[var(--border)]">
            Alur Dokumen Distribusi Barang Ritel
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={`p-4 rounded-lg border transition ${
              toStatus === "DRAFT" || toStatus === "IN_TRANSIT" || toStatus === "RECEIVED"
                ? "border-primary bg-primary/5"
                : "border-[var(--border)] bg-[var(--surface-sunken)] opacity-70"
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold font-mono">
                  1
                </span>
                <span className="font-bold text-xs text-[var(--text-main)]">1. Transfer Order (TO)</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Pengajuan alokasi barang dari gudang HO menuju gerai toko pemohon.
              </p>
              <div className="mt-3">
                {activeTOId ? (
                  <span className="chip chip-info text-[10px]">{activeTONumber || "TO Active"}</span>
                ) : (
                  <button onClick={() => setIsModalOpen(true)} className="erp-btn erp-btn-secondary text-[11px] py-1 w-full justify-center">
                    Buat Draft TO Baru
                  </button>
                )}
              </div>
            </div>

            <div className={`p-4 rounded-lg border transition ${
              toStatus === "IN_TRANSIT" || toStatus === "RECEIVED"
                ? "border-amber-500 bg-amber-500/5"
                : "border-[var(--border)] bg-[var(--surface-sunken)] opacity-70"
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-bold font-mono">
                  2
                </span>
                <span className="font-bold text-xs text-[var(--text-main)]">2. Out Slip (In-Transit)</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Barang dikirim kurir. Stok berpindah ke akun persediaan Barang Dalam Perjalanan.
              </p>
              <div className="mt-3">
                <button
                  onClick={handleIssueOutSlip}
                  disabled={!activeTOId || toStatus !== "DRAFT"}
                  className="erp-btn erp-btn-secondary text-[11px] py-1 w-full justify-center"
                >
                  <Truck className="w-3.5 h-3.5 mr-1" />
                  Kirim & Terbitkan Out Slip
                </button>
              </div>
            </div>

            <div className={`p-4 rounded-lg border transition ${
              toStatus === "RECEIVED"
                ? "border-emerald-500 bg-emerald-500/5"
                : "border-[var(--border)] bg-[var(--surface-sunken)] opacity-70"
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold font-mono">
                  3
                </span>
                <span className="font-bold text-xs text-[var(--text-main)]">3. In Slip (Penerimaan Toko)</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Gerai toko memeriksa fisik barang dan mengonfirmasi penerimaan resmi ke stok toko.
              </p>
              <div className="mt-3">
                <button
                  onClick={handleConfirmInSlip}
                  disabled={!activeTOId || toStatus !== "IN_TRANSIT"}
                  className="erp-btn erp-btn-primary text-[11px] py-1 w-full justify-center"
                >
                  <PackageCheck className="w-3.5 h-3.5 mr-1" />
                  Konfirmasi Terima di Toko
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Buat TO */}
        {isModalOpen && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(680px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-primary" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Formulir Transfer Order (HO to Store)
                  </span>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <form onSubmit={handleCreateTO} className="erp-modal-body flex flex-col gap-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="erp-label">Gudang Asal (HO Pusat)</label>
                    <Select2
                      value={toForm.from_warehouse_id}
                      onChange={(val) => setToForm({ ...toForm, from_warehouse_id: val })}
                      options={warehouseOptions}
                      placeholder="Pilih gudang asal..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Gudang Tujuan (Gerai Ritel)</label>
                    <Select2
                      value={toForm.to_warehouse_id}
                      onChange={(val) => setToForm({ ...toForm, to_warehouse_id: val })}
                      options={warehouseOptions}
                      placeholder="Pilih gudang toko..."
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="erp-label">Tanggal Order</label>
                    <input
                      type="date"
                      value={toForm.order_date}
                      onChange={(e) => setToForm({ ...toForm, order_date: e.target.value })}
                      className="erp-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Jumlah Kuantitas (Qty)</label>
                    <input
                      type="number"
                      step="any"
                      value={toForm.qty}
                      onChange={(e) => setToForm({ ...toForm, qty: e.target.value })}
                      className="erp-input text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="erp-label">Produk / Item SKU</label>
                  <Select2
                    value={toForm.product_id}
                    onChange={(val) => setToForm({ ...toForm, product_id: val })}
                    options={productOptions}
                    placeholder="Pilih produk..."
                  />
                </div>

                <div>
                  <label className="erp-label">Catatan Distribusi</label>
                  <input
                    type="text"
                    value={toForm.notes}
                    onChange={(e) => setToForm({ ...toForm, notes: e.target.value })}
                    className="erp-input text-xs"
                    placeholder="Keterangan alokasi barang..."
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary text-xs">
                    Simpan Transfer Order
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

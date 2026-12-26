"use client";

import React, { useState, useEffect } from "react";
import { Layers, Plus, Cpu, ArrowRight, CheckCircle2, Factory, Hammer, PackageCheck, X, AlertCircle, RefreshCw } from "lucide-react";
import { api } from "@/lib/accountingApi";
import { usePerm } from "@/components/PermissionGate";
import FinanceGrid from "../FinanceGrid";

export default function ManufacturingPage() {
  const permission = usePerm("/finance/manufacturing");
  const [query, setQuery] = useState("");
  const [boms, setBoms] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Create BOM modal states
  const [showBOMModal, setShowBOMModal] = useState(false);
  const [bomForm, setBomForm] = useState({
    bom_code: "",
    name: "",
    finished_product_id: "",
    target_qty: "1.0000",
    standard_labor_cost: "0",
    standard_overhead_cost: "0",
    notes: "",
  });
  const [bomItems, setBomItems] = useState<{ raw_product_id: string; required_qty: string }[]>([
    { raw_product_id: "", required_qty: "1.0000" },
  ]);

  // Assembly modal states
  const [showAssemblyModal, setShowAssemblyModal] = useState(false);
  const [selectedBOMForAssembly, setSelectedBOMForAssembly] = useState<any>(null);
  const [assemblyForm, setAssemblyForm] = useState({
    warehouse_id: "",
    order_date: new Date().toISOString().split("T")[0],
    qty_to_build: "1.0000",
    actual_labor_cost: "0",
    actual_overhead_cost: "0",
    notes: "",
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resB, resP, resW] = await Promise.all([
        api.listBOMs(),
        api.listProducts(),
        api.listWarehouses(),
      ]);
      setBoms(resB);
      setProducts(resP);
      setWarehouses(resW);
      if (resW.length > 0 && !assemblyForm.warehouse_id) {
        setAssemblyForm((prev) => ({ ...prev, warehouse_id: resW[0].id }));
      }
    } catch (e: any) {
      setAlert({ type: "error", message: e.message || "Gagal memuat data manufaktur" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateBOM = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...bomForm,
        target_qty: Number(bomForm.target_qty),
        standard_labor_cost: Number(bomForm.standard_labor_cost),
        standard_overhead_cost: Number(bomForm.standard_overhead_cost),
        items: bomItems.map((item) => ({
          raw_product_id: item.raw_product_id,
          required_qty: Number(item.required_qty),
          unit_cost_estimate: 0,
        })),
      };

      await api.createBOM(payload);
      setShowBOMModal(false);
      setAlert({
        type: "success",
        message: `Formula BOM "${bomForm.name}" (${bomForm.bom_code}) berhasil disimpan!`,
      });
      fetchData();
    } catch (e: any) {
      setAlert({ type: "error", message: e.message || "Gagal menyimpan BOM" });
    }
  };

  const handleExecuteAssembly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBOMForAssembly) return;

    try {
      const payload = {
        bom_id: selectedBOMForAssembly.id,
        warehouse_id: assemblyForm.warehouse_id,
        order_date: assemblyForm.order_date,
        qty_to_build: Number(assemblyForm.qty_to_build),
        actual_labor_cost: Number(assemblyForm.actual_labor_cost),
        actual_overhead_cost: Number(assemblyForm.actual_overhead_cost),
        notes: assemblyForm.notes,
      };

      const data = await api.buildAssembly(payload);
      setShowAssemblyModal(false);
      setAlert({
        type: "success",
        message: `Perakitan Selesai! Voucher #${data.order_number || "WO"} | Total HPP: Rp ${Number(data.total_production_cost || 0).toLocaleString("id-ID")} (Unit: Rp ${Number(data.unit_cost || 0).toLocaleString("id-ID")})`,
      });
      fetchData();
    } catch (e: any) {
      setAlert({ type: "error", message: e.message || "Gagal mengeksekusi perakitan" });
    }
  };

  return (
    <div className="erp-page">
      {/* Topbar Header */}
      <header className="erp-topbar">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
            <Factory className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[var(--text-main)] leading-tight">Manufaktur Sederhana & Formula BOM</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Bill of Materials, Alokasi BTKL & FOH Pabrik, serta Eksekusi Work Order (WO) Berbasis FIFO
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={fetchData} className="erp-btn erp-btn-secondary erp-btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setShowBOMModal(true)}
            disabled={!permission.canCreate}
            className="erp-btn erp-btn-primary erp-btn-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Desain Formula BOM Baru</span>
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="erp-scroll">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Alert */}
          {alert && (
            <div
              className={`p-4 rounded-xl text-xs flex items-center justify-between border ${
                alert.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                  : "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300"
              }`}
            >
              <div className="flex items-center gap-2">
                {alert.type === "success" ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
                <span className="font-medium">{alert.message}</span>
              </div>
              <button onClick={() => setAlert(null)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">✕</button>
            </div>
          )}

          <label className="erp-field max-w-sm">
            <span className="erp-label">Cari formula</span>
            <input type="search" className="erp-input" placeholder="Kode atau nama formula" value={query}
              onChange={event => setQuery(event.target.value)} />
          </label>
          <div className="erp-card">
            <FinanceGrid rows={boms.filter(bom => [bom.bom_code, bom.name].some(
              value => value.toLowerCase().includes(query.trim().toLowerCase())
            ))} filterKey={query} label="Formula Perakitan">
              {rows => <table className="erp-table">
                <thead><tr><th>Kode</th><th>Formula / Produk Jadi</th><th>Target</th><th>Komponen</th><th>Biaya Standar</th><th>Aksi</th></tr></thead>
                <tbody>
                  {!rows.length && <tr><td colSpan={6}>{loading ? "Memuat formula…" : "Tidak ada formula yang sesuai."}</td></tr>}
                  {rows.map(bom => <tr key={bom.id}>
                    <td>{bom.bom_code}</td>
                    <td><strong>{bom.name}</strong><p className="erp-hint">{products.find(product => product.id === bom.finished_product_id)?.name ?? "—"}</p></td>
                    <td>{Number(bom.target_qty)}</td>
                    <td><details>
                      <summary className="cursor-pointer">{bom.items?.length ?? 0} bahan</summary>
                      <ul>{bom.items?.map((item: any) => <li key={item.id}>
                        {products.find(product => product.id === item.raw_product_id)?.name ?? item.raw_product_id} · {Number(item.required_qty)}
                      </li>)}</ul>
                    </details></td>
                    <td>Tenaga kerja Rp {Number(bom.standard_labor_cost).toLocaleString("id-ID")}<br />
                      Overhead Rp {Number(bom.standard_overhead_cost).toLocaleString("id-ID")}</td>
                    <td>{permission.canCreate && <button type="button" className="erp-btn erp-btn-sm" onClick={() => {
                      setSelectedBOMForAssembly(bom);
                      setAssemblyForm(current => ({
                        ...current,
                        actual_labor_cost: String(bom.standard_labor_cost),
                        actual_overhead_cost: String(bom.standard_overhead_cost),
                      }));
                      setShowAssemblyModal(true);
                    }}>Rakit</button>}</td>
                  </tr>)}
                </tbody>
              </table>}
            </FinanceGrid>
          </div>
        </div>
      </div>

      {/* Modal Desain BOM */}
      {showBOMModal && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                <Factory className="w-5 h-5 text-primary" />
                <span>Desain Formula Bill of Materials (BOM)</span>
              </h3>
              <button onClick={() => setShowBOMModal(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBOM} className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="erp-label">Kode BOM</label>
                  <input
                    type="text"
                    value={bomForm.bom_code}
                    onChange={(e) => setBomForm({ ...bomForm, bom_code: e.target.value })}
                    placeholder="Contoh: BOM-LAPTOP-01"
                    required
                    className="erp-input font-mono"
                  />
                </div>
                <div>
                  <label className="erp-label">Nama Formula Perakitan</label>
                  <input
                    type="text"
                    value={bomForm.name}
                    onChange={(e) => setBomForm({ ...bomForm, name: e.target.value })}
                    placeholder="Contoh: Rakit Laptop Core i7"
                    required
                    className="erp-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="erp-label">Produk Jadi yang Dihasilkan</label>
                  <select
                    value={bomForm.finished_product_id}
                    onChange={(e) => setBomForm({ ...bomForm, finished_product_id: e.target.value })}
                    required
                    className="erp-select"
                  >
                    <option value="">Pilih Produk Jadi...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="erp-label">Target Kuantitas Output</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={bomForm.target_qty}
                    onChange={(e) => setBomForm({ ...bomForm, target_qty: e.target.value })}
                    required
                    className="erp-input font-mono"
                  />
                </div>
              </div>

              <div className="border border-[var(--border)] p-4 rounded-xl bg-[var(--surface-sunken)] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-primary uppercase">Daftar Bahan Baku / Komponen</span>
                  <button
                    type="button"
                    onClick={() => setBomItems([...bomItems, { raw_product_id: "", required_qty: "1.0000" }])}
                    className="erp-btn erp-btn-secondary erp-btn-sm"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah Komponen
                  </button>
                </div>
                {bomItems.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <select
                      value={item.raw_product_id}
                      onChange={(e) => {
                        const copy = [...bomItems];
                        copy[idx].raw_product_id = e.target.value;
                        setBomItems(copy);
                      }}
                      required
                      className="erp-select flex-1"
                    >
                      <option value="">Pilih Bahan Baku...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} - {p.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.0001"
                      value={item.required_qty}
                      onChange={(e) => {
                        const copy = [...bomItems];
                        copy[idx].required_qty = e.target.value;
                        setBomItems(copy);
                      }}
                      placeholder="Qty"
                      required
                      className="erp-input font-mono w-24"
                    />
                    {bomItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setBomItems(bomItems.filter((_, i) => i !== idx))}
                        className="text-rose-500 hover:text-rose-700 p-1"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="erp-label">Estimasi BTKL Standar (Rp)</label>
                  <input
                    type="number"
                    value={bomForm.standard_labor_cost}
                    onChange={(e) => setBomForm({ ...bomForm, standard_labor_cost: e.target.value })}
                    className="erp-input font-mono"
                  />
                </div>
                <div>
                  <label className="erp-label">Estimasi FOH Standar (Rp)</label>
                  <input
                    type="number"
                    value={bomForm.standard_overhead_cost}
                    onChange={(e) => setBomForm({ ...bomForm, standard_overhead_cost: e.target.value })}
                    className="erp-input font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowBOMModal(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Formula BOM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Eksekusi Perakitan (Work Order) */}
      {showAssemblyModal && selectedBOMForAssembly && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-lg">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                <Hammer className="w-5 h-5 text-primary" />
                <span>Eksekusi Perintah Perakitan (Assembly WO)</span>
              </h3>
              <button onClick={() => setShowAssemblyModal(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteAssembly} className="space-y-4 pt-2">
              <div className="bg-primary/10 border border-primary/20 p-3 rounded-xl text-xs space-y-1">
                <div className="text-primary font-bold">{selectedBOMForAssembly.name} ({selectedBOMForAssembly.bom_code})</div>
                <div className="text-[var(--text-muted)]">
                  Konsumsi bahan baku akan dipotong otomatis dari batch FIFO terlama dan diakui sebagai HPP produk jadi.
                </div>
              </div>

              <div>
                <label className="erp-label">Gudang Perakitan & Lokasi Simpan</label>
                <select
                  value={assemblyForm.warehouse_id}
                  onChange={(e) => setAssemblyForm({ ...assemblyForm, warehouse_id: e.target.value })}
                  required
                  className="erp-select"
                >
                  <option value="">Pilih Gudang...</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.code} - {w.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="erp-label">Tanggal Perakitan</label>
                  <input
                    type="date"
                    value={assemblyForm.order_date}
                    onChange={(e) => setAssemblyForm({ ...assemblyForm, order_date: e.target.value })}
                    required
                    className="erp-input font-mono"
                  />
                </div>
                <div>
                  <label className="erp-label">Kuantitas Dibuat (Qty)</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={assemblyForm.qty_to_build}
                    onChange={(e) => setAssemblyForm({ ...assemblyForm, qty_to_build: e.target.value })}
                    required
                    className="erp-input font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="erp-label">Biaya Tenaga Kerja Riil (BTKL)</label>
                  <input
                    type="number"
                    value={assemblyForm.actual_labor_cost}
                    onChange={(e) => setAssemblyForm({ ...assemblyForm, actual_labor_cost: e.target.value })}
                    className="erp-input font-mono"
                  />
                </div>
                <div>
                  <label className="erp-label">Biaya Overhead Riil (FOH)</label>
                  <input
                    type="number"
                    value={assemblyForm.actual_overhead_cost}
                    onChange={(e) => setAssemblyForm({ ...assemblyForm, actual_overhead_cost: e.target.value })}
                    className="erp-input font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowAssemblyModal(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <Hammer className="w-4 h-4" /> Mulai Perakitan & Rekam FIFO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

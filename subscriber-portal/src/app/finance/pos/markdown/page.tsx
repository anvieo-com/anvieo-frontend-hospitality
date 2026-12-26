"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Tag, Plus, CheckCircle2, AlertCircle, RefreshCw, Percent, Calendar, ShieldCheck } from "lucide-react";
import { api } from "@/lib/accountingApi";
import Select2 from "@/components/Select2";

export default function POSMarkdownPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Markdown Form State
  const [mdForm, setMdForm] = useState({
    product_id: "",
    markdown_type: "PLANNED",
    discount_percent: "20.00",
    promo_price: "",
    start_datetime: new Date().toISOString().slice(0, 16),
    end_datetime: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    reason_code: "PROMO-WEEKEND-20",
  });

  // Demo active markdown rules
  const [activeRules, setActiveRules] = useState<any[]>([
    {
      id: "md-1",
      sku: "SKU-HOTEL-01",
      product_name: "Deluxe Linen Bed Sheet",
      markdown_type: "PLANNED",
      discount_percent: "15.00",
      promo_price: "255000",
      start_datetime: "2026-11-20T00:00",
      end_datetime: "2026-11-30T23:59",
      reason_code: "YEAR-END-PROMO",
      status: "ACTIVE"
    },
    {
      id: "md-2",
      sku: "SKU-BEV-04",
      product_name: "Artisan Ground Coffee 500g",
      markdown_type: "CLEARANCE",
      discount_percent: "30.00",
      promo_price: "70000",
      start_datetime: "2026-11-15T00:00",
      end_datetime: "2026-11-25T23:59",
      reason_code: "EXPIRY-CLEARANCE",
      status: "ACTIVE"
    }
  ]);

  useEffect(() => {
    loadMasterData();
  }, []);

  async function loadMasterData() {
    setLoading(true);
    try {
      const pList = await api.listProducts();
      setProducts(pList);
      if (pList.length > 0) {
        setMdForm((prev) => ({ ...prev, product_id: pList[0].id }));
      }
    } catch (e: any) {
      setAlert({ type: "error", message: e.message || "Gagal memuat master data produk" });
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateMarkdown(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.createMarkdown({
        product_id: mdForm.product_id,
        markdown_type: mdForm.markdown_type,
        discount_percent: mdForm.discount_percent,
        promo_price: mdForm.promo_price || undefined,
        start_datetime: new Date(mdForm.start_datetime).toISOString(),
        end_datetime: new Date(mdForm.end_datetime).toISOString(),
        reason_code: mdForm.reason_code,
      });
      const selectedP = products.find(p => p.id === mdForm.product_id);
      setActiveRules(prev => [
        {
          id: res?.id || `md-${Date.now()}`,
          sku: selectedP?.sku || "SKU-NEW",
          product_name: selectedP?.name || "Produk Diskon",
          markdown_type: mdForm.markdown_type,
          discount_percent: mdForm.discount_percent,
          promo_price: mdForm.promo_price || (selectedP ? String(Number(selectedP.sale_price) * (1 - Number(mdForm.discount_percent)/100)) : "0"),
          start_datetime: mdForm.start_datetime,
          end_datetime: mdForm.end_datetime,
          reason_code: mdForm.reason_code,
          status: "ACTIVE"
        },
        ...prev
      ]);
      setIsModalOpen(false);
      setAlert({
        type: "success",
        message: `Aturan Markdown untuk ${selectedP?.name || "produk"} berhasil diterapkan ke mesin kasir!`,
      });
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal membuat aturan markdown" });
    }
  }

  const productOptions = products.map(p => ({
    value: p.id,
    label: `${p.sku} - ${p.name}`,
    description: `Harga Normal: Rp ${Number(p.sale_price).toLocaleString("id-ID")}`
  }));

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/pos" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Tag className="w-4 h-4 text-amber-500" />
            <span>Markdown Pricing Engine</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Konfigurasi diskon harga terencana (Planned), cuci gudang (Clearance), dan penyesuaian reason code
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsModalOpen(true)} className="erp-btn erp-btn-primary text-xs">
            <Plus className="w-3.5 h-3.5 mr-1" />
            Buat Aturan Markdown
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

        {/* KPI Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Aturan Diskon Aktif</span>
            <div className="text-xl font-bold font-mono text-amber-500 mt-1">
              {activeRules.length} Aturan
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block">
              Tersinkronisasi ke seluruh terminal POS
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Tipe Markdown</span>
            <div className="text-xl font-bold font-mono text-primary mt-1">
              PLANNED / CLEARANCE
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Otomasi tanggal mulai & selesai
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Audit Reason Code</span>
            <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Mandatory</span>
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Mencegah fraud diskon kasir
            </span>
          </div>
        </div>

        {/* Table Active Rules */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                Daftar Aturan Markdown Aktif
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Produk dengan potongan harga otomatis di mesin kasir POS
              </p>
            </div>
          </div>

          <div className="erp-grid-scroll" role="region" aria-label="Tabel markdown" tabIndex={0}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>NAMA PRODUK</th>
                  <th>TIPE MARKDOWN</th>
                  <th className="text-center">DISKON</th>
                  <th className="text-right">HARGA PROMO</th>
                  <th>PERIODE BERLAKU</th>
                  <th>REASON CODE</th>
                  <th className="text-center">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {activeRules.map((r) => (
                  <tr key={r.id}>
                    <td className="font-mono text-xs font-bold text-primary">{r.sku}</td>
                    <td className="text-xs font-medium text-[var(--text-main)]">{r.product_name}</td>
                    <td>
                      <span className={`chip text-[10px] ${r.markdown_type === "CLEARANCE" ? "chip-warning" : "chip-info"}`}>
                        {r.markdown_type}
                      </span>
                    </td>
                    <td className="text-center font-mono font-bold text-xs text-amber-500">
                      {r.discount_percent}%
                    </td>
                    <td className="text-right font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">
                      Rp {Number(r.promo_price).toLocaleString("id-ID")}
                    </td>
                    <td className="text-[11px] text-[var(--text-muted)] font-mono">
                      {r.start_datetime.slice(0, 10)} s/d {r.end_datetime.slice(0, 10)}
                    </td>
                    <td>
                      <span className="chip chip-default font-mono text-[10px]">{r.reason_code}</span>
                    </td>
                    <td className="text-center">
                      <span className="chip chip-success text-[10px]">Aktif</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Buat Aturan Markdown */}
        {isModalOpen && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(680px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-primary" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Buat Aturan Diskon Markdown Baru
                  </span>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <form onSubmit={handleCreateMarkdown} className="erp-modal-body flex flex-col gap-4 text-xs">
                <div>
                  <label className="erp-label">Target Produk / SKU</label>
                  <Select2
                    value={mdForm.product_id}
                    onChange={(val) => setMdForm({ ...mdForm, product_id: val })}
                    options={productOptions}
                    placeholder="Pilih produk..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="erp-label">Tipe Markdown</label>
                    <select
                      value={mdForm.markdown_type}
                      onChange={(e) => setMdForm({ ...mdForm, markdown_type: e.target.value })}
                      className="erp-input text-xs"
                    >
                      <option value="PLANNED">PLANNED (Diskon Terencana / Musiman)</option>
                      <option value="CLEARANCE">CLEARANCE (Cuci Gudang)</option>
                      <option value="DAMAGED">DAMAGED (Barang Cacat Minor)</option>
                    </select>
                  </div>
                  <div>
                    <label className="erp-label">Persentase Diskon (%)</label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.01"
                        value={mdForm.discount_percent}
                        onChange={(e) => setMdForm({ ...mdForm, discount_percent: e.target.value })}
                        className="erp-input text-xs font-mono font-bold pr-8"
                      />
                      <Percent className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-[var(--text-muted)]" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="erp-label">Waktu Mulai Berlaku</label>
                    <input
                      type="datetime-local"
                      value={mdForm.start_datetime}
                      onChange={(e) => setMdForm({ ...mdForm, start_datetime: e.target.value })}
                      className="erp-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Waktu Berakhir</label>
                    <input
                      type="datetime-local"
                      value={mdForm.end_datetime}
                      onChange={(e) => setMdForm({ ...mdForm, end_datetime: e.target.value })}
                      className="erp-input text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="erp-label">Reason Code (Wajib Audit)</label>
                  <input
                    type="text"
                    value={mdForm.reason_code}
                    onChange={(e) => setMdForm({ ...mdForm, reason_code: e.target.value })}
                    className="erp-input text-xs font-mono uppercase"
                    placeholder="Mis. PROMO-WEEKEND-20, CLEARANCE-Q4"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary text-xs">
                    Terapkan Aturan Diskon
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

"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Briefcase, Plus, Play, Calendar, DollarSign, Trash2, Eye, RefreshCw, CheckCircle2, AlertCircle, X } from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function AssetsPage() {
  const [assets, setAssets] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [isDisposalOpen, setIsDisposalOpen] = useState(false);
  const [isDeprecModalOpen, setIsDeprecModalOpen] = useState(false);
  const [deprecDate, setDeprecDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedAsset, setSelectedAsset] = useState<any | null>(null);
  const [scheduleData, setScheduleData] = useState<any[]>([]);

  // Create Form State
  const [form, setForm] = useState({
    code: "",
    name: "",
    fiscal_group: "GOLONGAN_1",
    depreciation_method: "STRAIGHT_LINE",
    acquisition_date: new Date().toISOString().split("T")[0],
    acquisition_cost: 0,
    salvage_value: 0,
    useful_life_years: 4,
    asset_account_id: "",
    accumulated_deprec_account_id: "",
    deprec_expense_account_id: "",
    notes: "",
  });

  // Disposal Form State
  const [disposalForm, setDisposalForm] = useState({
    disposal_date: new Date().toISOString().split("T")[0],
    disposal_price: 0,
    bank_account_id: "",
    notes: "",
  });

  const accountOptions: Select2Option[] = useMemo(() => {
    return accounts.map((a: any) => ({
      value: a.id,
      label: `${a.account_code} - ${a.account_name}`,
      subLabel: a.classification,
      badge: a.normal_balance,
      badgeClass: (a.normal_balance || "").toUpperCase() === "CREDIT" ? "chip chip-purple" : "chip chip-info"
    }));
  }, [accounts]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [assetList, accList] = await Promise.all([
        api.listAssets(),
        api.listAccounts(),
      ]);
      setAssets(assetList);
      setAccounts(accList);

      const assetAcc = accList.find((a: any) => a.account_code === "1-23000" || a.account_code === "1-24000");
      const accumAcc = accList.find((a: any) => a.account_code === "1-23090" || a.account_code === "1-24090");
      const expAcc = accList.find((a: any) => a.account_code === "6-60000");
      const bankAcc = accList.find((a: any) => a.account_code === "1-11002" || a.account_code === "1-11001");

      setForm((prev) => ({
        ...prev,
        asset_account_id: assetAcc?.id || accList[0]?.id || "",
        accumulated_deprec_account_id: accumAcc?.id || accList[0]?.id || "",
        deprec_expense_account_id: expAcc?.id || accList[0]?.id || "",
      }));

      setDisposalForm((prev) => ({
        ...prev,
        bank_account_id: bankAcc?.id || accList[0]?.id || "",
      }));
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat data aset tetap." });
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateAsset(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createAsset(form);
      setAlert({ type: "success", message: "Aktiva tetap baru berhasil didaftarkan ke buku aset!" });
      setIsCreateOpen(false);
      loadData();
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal mendaftarkan aset: " + err.message });
    }
  }

  async function handleRunMonthlyDepreciation(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.depreciateAllAssets(deprecDate);
      setAlert({ type: "success", message: res.message || "Penyusutan bulanan berhasil diproses!" });
      setIsDeprecModalOpen(false);
      loadData();
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal memproses depresiasi: " + err.message });
    }
  }

  async function handleViewSchedule(asset: any) {
    setSelectedAsset(asset);
    try {
      const sched = await api.getAssetSchedule(asset.id);
      setScheduleData(sched);
      setIsScheduleOpen(true);
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal memuat jadwal depresiasi: " + err.message });
    }
  }

  function handleOpenDisposal(asset: any) {
    setSelectedAsset(asset);
    setIsDisposalOpen(true);
  }

  async function handleDisposalSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAsset) return;
    try {
      const res = await api.disposeAsset(selectedAsset.id, disposalForm);
      setAlert({
        type: "success",
        message: `Aset berhasil dilepaskan! Laba/Rugi Pelepasan: Rp ${parseFloat(res.gain_or_loss || 0).toLocaleString("id-ID")}`,
      });
      setIsDisposalOpen(false);
      loadData();
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal memproses pelepasan aset: " + err.message });
    }
  }

  return (
    <div className="erp-page">
      {/* Topbar Header */}
      <header className="erp-topbar">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[var(--text-main)] leading-tight">Manajemen Aktiva Tetap & Depresiasi</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Register Aktiva Golongan I - IV, Garis Lurus & Saldo Menurun, Wizard Depresiasi & Pelepasan
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={loadData} className="erp-btn erp-btn-secondary erp-btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setIsDeprecModalOpen(true)}
            className="erp-btn erp-btn-secondary erp-btn-sm text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Jalankan Depresiasi Bulanan</span>
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="erp-btn erp-btn-primary erp-btn-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Aset Tetap</span>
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

          {/* Asset Table Card */}
          <div className="erp-card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <div className="erp-grid-scroll" role="region" aria-label="Tabel assets" tabIndex={0}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Kode & Nama Aset</th>
                      <th>Golongan & Metode</th>
                      <th>Tgl Perolehan</th>
                      <th className="text-right">Nilai Perolehan (Rp)</th>
                      <th className="text-right">Akum. Penyusutan (Rp)</th>
                      <th className="text-right">Nilai Buku (Rp)</th>
                      <th className="text-center">Status</th>
                      <th className="text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-[var(--text-muted)]">
                          {loading ? "Memuat buku aset tetap..." : "Belum ada aset tetap yang terdaftar. Klik tombol Tambah Aset Tetap untuk memulai."}
                        </td>
                      </tr>
                    ) : (
                      assets.map((asset) => (
                        <tr key={asset.id}>
                          <td>
                            <p className="font-mono font-bold text-primary">{asset.code}</p>
                            <p className="font-semibold text-[var(--text-main)]">{asset.name}</p>
                          </td>
                          <td>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="chip chip-default text-[10px] font-mono">
                                {asset.fiscal_group}
                              </span>
                              <span className="text-[11px] text-[var(--text-muted)]">
                                {asset.depreciation_method === "STRAIGHT_LINE" ? "Garis Lurus" : "Saldo Menurun"} ({asset.useful_life_years} Thn)
                              </span>
                            </div>
                          </td>
                          <td className="font-mono text-xs">{asset.acquisition_date}</td>
                          <td className="text-right font-mono font-bold text-[var(--text-main)]">
                            {parseFloat(asset.acquisition_cost).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="text-right font-mono text-rose-600 dark:text-rose-400 font-bold">
                            {parseFloat(asset.accumulated_depreciation).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="text-right font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                            {parseFloat(asset.book_value).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="text-center">
                            <span className={`chip ${asset.status === "ACTIVE" ? "chip-success" : "chip-default"}`}>
                              {asset.status === "ACTIVE" ? "AKTIF" : "DILEPASKAN"}
                            </span>
                          </td>
                          <td className="text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => handleViewSchedule(asset)}
                                title="Lihat Jadwal Depresiasi"
                                className="erp-btn erp-btn-secondary erp-btn-icon erp-btn-sm"
                              >
                                <Eye className="w-3.5 h-3.5 text-primary" />
                              </button>
                              {asset.status === "ACTIVE" && (
                                <button
                                  onClick={() => handleOpenDisposal(asset)}
                                  title="Pelepasan / Penjualan Aset"
                                  className="erp-btn erp-btn-secondary erp-btn-icon erp-btn-sm"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                </button>
                              )}
                            </div>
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
      </div>

      {/* Modal Depresiasi Bulanan */}
      {isDeprecModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-md">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                <Play className="w-4 h-4 text-emerald-600" />
                <span>Wizard Eksekusi Depresiasi Bulanan</span>
              </h3>
              <button onClick={() => setIsDeprecModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRunMonthlyDepreciation} className="space-y-4 pt-2">
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Sistem akan menghitung penyusutan bulanan seluruh aktiva tetap aktif hingga tanggal cut-off yang dipilih dan memposting ayat jurnal otomatis ke Buku Besar.
              </p>

              <div>
                <label className="erp-label">Tanggal Cut-Off Depresiasi</label>
                <input
                  type="date"
                  value={deprecDate}
                  onChange={(e) => setDeprecDate(e.target.value)}
                  className="erp-input font-mono"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setIsDeprecModalOpen(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Proses & Posting Jurnal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 1: REGISTRASI ASET BARU */}
      {isCreateOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-primary" />
                <span>Registrasi Aktiva Tetap Baru</span>
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAsset} className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="erp-label">Kode Aset</label>
                  <input
                    type="text"
                    required
                    placeholder="FA-001"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className="erp-input font-mono"
                  />
                </div>
                <div>
                  <label className="erp-label">Nama Aset</label>
                  <input
                    type="text"
                    required
                    placeholder="Laptop Mac Studio / Truk Box"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="erp-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="erp-label">Golongan Fiskal Pajak</label>
                  <select
                    value={form.fiscal_group}
                    onChange={(e) => {
                      const grp = e.target.value;
                      let life = 4;
                      if (grp === "GOLONGAN_2") life = 8;
                      else if (grp === "GOLONGAN_3") life = 16;
                      else if (grp === "GOLONGAN_4" || grp === "BANGUNAN_PERMANEN") life = 20;
                      setForm({ ...form, fiscal_group: grp, useful_life_years: life });
                    }}
                    className="erp-select"
                  >
                    <option value="GOLONGAN_1">Golongan I (4 Tahun - Komputer, Motor)</option>
                    <option value="GOLONGAN_2">Golongan II (8 Tahun - Mobil, Truk Ringan)</option>
                    <option value="GOLONGAN_3">Golongan III (16 Tahun - Mesin Pabrik)</option>
                    <option value="GOLONGAN_4">Golongan IV (20 Tahun - Alat Berat)</option>
                    <option value="BANGUNAN_PERMANEN">Bangunan Permanen (20 Tahun)</option>
                  </select>
                </div>
                <div>
                  <label className="erp-label">Metode Penyusutan</label>
                  <select
                    value={form.depreciation_method}
                    onChange={(e) => setForm({ ...form, depreciation_method: e.target.value })}
                    className="erp-select"
                  >
                    <option value="STRAIGHT_LINE">Garis Lurus (Straight Line)</option>
                    <option value="DECLINING_BALANCE">Saldo Menurun (Declining Balance)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="erp-label">Tgl Perolehan</label>
                  <input
                    type="date"
                    required
                    value={form.acquisition_date}
                    onChange={(e) => setForm({ ...form, acquisition_date: e.target.value })}
                    className="erp-input font-mono"
                  />
                </div>
                <div>
                  <label className="erp-label">Harga Perolehan (Rp)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.acquisition_cost}
                    onChange={(e) => setForm({ ...form, acquisition_cost: parseFloat(e.target.value) || 0 })}
                    className="erp-input font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="erp-label">Nilai Residu (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.salvage_value}
                    onChange={(e) => setForm({ ...form, salvage_value: parseFloat(e.target.value) || 0 })}
                    className="erp-input font-mono"
                  />
                </div>
              </div>

              {/* COA Linkage */}
              <div className="space-y-3 pt-3 border-t border-[var(--border)]">
                <p className="font-bold text-xs text-[var(--text-main)] uppercase tracking-wider">Pemetaan Akun Jurnal (COA):</p>
                <div>
                  <label className="erp-label">Akun Aset (Neraca - Aktiva Tetap)</label>
                  <Select2
                    value={form.asset_account_id}
                    onChange={(val) => setForm({ ...form, asset_account_id: val })}
                    options={accountOptions}
                    placeholder="-- Pilih Akun Aset Tetap --"
                    searchPlaceholder="Cari kode atau nama akun..."
                    size="sm"
                  />
                </div>

                <div>
                  <label className="erp-label">Akun Akumulasi Penyusutan (Kontra Aset)</label>
                  <Select2
                    value={form.accumulated_deprec_account_id}
                    onChange={(val) => setForm({ ...form, accumulated_deprec_account_id: val })}
                    options={accountOptions}
                    placeholder="-- Pilih Akun Akumulasi Penyusutan --"
                    searchPlaceholder="Cari kode atau nama akun..."
                    size="sm"
                  />
                </div>

                <div>
                  <label className="erp-label">Akun Beban Penyusutan (Laba Rugi - Biaya)</label>
                  <Select2
                    value={form.deprec_expense_account_id}
                    onChange={(val) => setForm({ ...form, deprec_expense_account_id: val })}
                    options={accountOptions}
                    placeholder="-- Pilih Akun Beban Penyusutan --"
                    searchPlaceholder="Cari kode atau nama akun..."
                    size="sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Aset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: JADWAL DEPRESIASI BULANAN */}
      {isScheduleOpen && selectedAsset && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div>
                <h3 className="text-base font-bold text-[var(--text-main)]">Jadwal Proyeksi Depresiasi</h3>
                <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                  {selectedAsset.code} - {selectedAsset.name} ({scheduleData.length} Bulan Amortisasi)
                </p>
              </div>
              <button onClick={() => setIsScheduleOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 my-3 border border-[var(--border)] rounded-xl">
              <table className="erp-table">
                <thead className="sticky top-0 bg-[var(--surface)]">
                  <tr>
                    <th>Bulan Ke-</th>
                    <th>Periode</th>
                    <th className="text-right">Depresiasi (Rp)</th>
                    <th className="text-right">Akumulasi (Rp)</th>
                    <th className="text-right">Nilai Buku Akhir (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  {scheduleData.map((row) => (
                    <tr key={row.month_number}>
                      <td className="font-bold text-[var(--text-main)]">#{row.month_number}</td>
                      <td className="font-mono text-xs">{row.period_date}</td>
                      <td className="text-right font-mono font-bold text-primary">
                        {parseFloat(row.depreciation_amount).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="text-right font-mono text-rose-600 dark:text-rose-400">
                        {parseFloat(row.accumulated_depreciation).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="text-right font-mono font-bold text-[var(--text-main)]">
                        {parseFloat(row.ending_book_value).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2 border-t border-[var(--border)]">
              <button
                onClick={() => setIsScheduleOpen(false)}
                className="erp-btn erp-btn-secondary"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: PELEPASAN / PENJUALAN ASET (DISPOSAL) */}
      {isDisposalOpen && selectedAsset && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-md">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div>
                <h3 className="text-base font-bold text-[var(--text-main)]">Pelepasan / Penjualan Aktiva</h3>
                <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">{selectedAsset.code} - {selectedAsset.name}</p>
              </div>
              <button onClick={() => setIsDisposalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[var(--surface-sunken)] p-3 rounded-xl space-y-1 text-xs font-mono border border-[var(--border)] my-3">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Nilai Perolehan:</span>
                <span className="font-bold text-[var(--text-main)]">Rp {parseFloat(selectedAsset.acquisition_cost).toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Akumulasi Depresiasi:</span>
                <span className="text-rose-600 dark:text-rose-400 font-bold">- Rp {parseFloat(selectedAsset.accumulated_depreciation).toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-[var(--border)]">
                <span className="font-bold text-[var(--text-main)]">Nilai Buku Saat Ini:</span>
                <span className="font-bold text-primary">Rp {parseFloat(selectedAsset.book_value).toLocaleString("id-ID")}</span>
              </div>
            </div>

            <form onSubmit={handleDisposalSubmit} className="space-y-3 pt-1">
              <div>
                <label className="erp-label">Tanggal Pelepasan / Penjualan</label>
                <input
                  type="date"
                  required
                  value={disposalForm.disposal_date}
                  onChange={(e) => setDisposalForm({ ...disposalForm, disposal_date: e.target.value })}
                  className="erp-input font-mono"
                />
              </div>

              <div>
                <label className="erp-label">Harga Jual / Pelepasan (Rp)</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={disposalForm.disposal_price}
                  onChange={(e) => setDisposalForm({ ...disposalForm, disposal_price: parseFloat(e.target.value) || 0 })}
                  className="erp-input font-mono font-bold"
                />
              </div>

              <div>
                <label className="erp-label">Rekening Kas/Bank Penampung</label>
                <Select2
                  value={disposalForm.bank_account_id}
                  onChange={(val) => setDisposalForm({ ...disposalForm, bank_account_id: val })}
                  options={accountOptions}
                  placeholder="-- Pilih Rekening Penampung --"
                  searchPlaceholder="Cari rekening kas atau bank..."
                  size="sm"
                />
              </div>

              <div>
                <label className="erp-label">Catatan / Alasan Pelepasan</label>
                <input
                  type="text"
                  placeholder="Dijual kepada vendor / rusak total"
                  value={disposalForm.notes}
                  onChange={(e) => setDisposalForm({ ...disposalForm, notes: e.target.value })}
                  className="erp-input"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setIsDisposalOpen(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-danger">
                  Konfirmasi Pelepasan Aset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import FinanceGrid from "../FinanceGrid";

import React, { useState, useEffect, useMemo } from "react";
import { Wallet, Plus, ArrowUpRight, ArrowDownLeft, CheckCircle2, Clock, Check, RefreshCw, X, AlertCircle } from "lucide-react";
import { api, type FinanceDocument } from "@/lib/accountingApi";
import { apiErrorMessage } from "@/lib/api";
import { fmtCurrency } from "@/lib/styles";
import { orderStatusLabel } from "../orderStatus";
import { Select2, Select2Option } from "@/components/Select2";

export default function DownPaymentsPage() {
  const [dpList, setDpList] = useState<any[]>([]);
  const [filterType, setFilterType] = useState<string>("ALL");
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [selectedDp, setSelectedDp] = useState<any>(null);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    dp_type: "CUSTOMER",
    partner_id: "",
    account_id: "",
    payment_date: new Date().toISOString().split("T")[0],
    total_amount: "",
    notes: "",
  });
  const [applyAmount, setApplyAmount] = useState("");
  const [targetInvoiceId, setTargetInvoiceId] = useState("");
  const [invoices, setInvoices] = useState<FinanceDocument[]>([]);
  const [applyError, setApplyError] = useState("");

  const [partners, setPartners] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);

  const partnerOptions: Select2Option[] = useMemo(() => {
    return partners.filter((p) => [formData.dp_type, "BOTH"].includes(p.partner_type)).map((p) => ({
      value: p.id,
      label: p.name,
      badge: p.partner_type,
    }));
  }, [partners, formData.dp_type]);

  const accountOptions: Select2Option[] = useMemo(() => {
    return accounts
      .map((a) => ({
        value: a.id,
        label: `${a.account_code} - ${a.account_name}`,
        subLabel: a.classification,
      }));
  }, [accounts]);

  const fetchDownPayments = async () => {
    setLoading(true);
    try {
      const data = await api.listDownPayments(filterType);
      setDpList(data);
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat data uang muka" });
    } finally {
      setLoading(false);
    }
  };

  const fetchAuxData = async () => {
    try {
      const [pList, aList] = await Promise.all([
        api.listPartners(),
        api.listCashBankAccounts(),
      ]);
      setPartners(pList);
      setAccounts(aList);
    } catch (e: any) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchDownPayments();
    fetchAuxData();
  }, [filterType]);

  const handleCreateDP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.partner_id || !formData.account_id) {
      setAlert({ type: "error", message: "Pilih mitra dan akun kas atau bank lebih dulu." });
      return;
    }
    try {
      const res = await api.createDownPayment({
        ...formData,
        total_amount: Number(formData.total_amount),
      });
      setShowCreateModal(false);
      setAlert({
        type: "success",
        message: `Uang Muka #${res.dp_number || "Baru"} berhasil dicatat dan diposting ke buku besar!`,
      });
      fetchDownPayments();
    } catch (e: any) {
      setAlert({ type: "error", message: e.message || "Gagal membuat Down Payment" });
    }
  };

  const openApply = async (dp: any) => {
    setApplyError("");
    setTargetInvoiceId("");
    setApplyAmount("");
    try {
      setInvoices(await api.listDocuments(
        dp.dp_type === "CUSTOMER" ? "/sales/invoices" : "/purchases/invoices", { open_only: true, partner_id: dp.partner_id },
      ));
      setSelectedDp(dp);
      setShowApplyModal(true);
    } catch (e) {
      setAlert({ type: "error", message: apiErrorMessage(e, "Daftar faktur gagal dimuat.") });
    }
  };

  const handleApplyDP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDp) return;
    if (!targetInvoiceId) {
      setApplyError("Pilih faktur lebih dulu.");
      return;
    }
    try {
      await api.applyDownPayment(selectedDp.id, {
        invoice_id: targetInvoiceId,
        amount_to_apply: Number(applyAmount),
      });
      setShowApplyModal(false);
      setAlert({
        type: "success",
        message: `Uang Muka ${selectedDp.dp_number} berhasil dialokasikan untuk pemotongan faktur!`,
      });
      fetchDownPayments();
    } catch (e: any) {
      setApplyError(apiErrorMessage(e, "Uang muka gagal dipotongkan ke faktur."));
    }
  };

  return (
    <div className="erp-page">
      {/* Topbar Header */}
      <header className="erp-topbar">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[var(--text-main)] leading-tight">Uang Muka (Down Payment Hub)</h1>
            <p className="text-xs text-[var(--text-muted)]">
              DP Penjualan (Customer Deposit Akun 2-13000) & DP Pembelian (Vendor Deposit Akun 1-14000)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={fetchDownPayments} className="erp-btn erp-btn-secondary erp-btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="erp-btn erp-btn-primary erp-btn-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Uang Muka</span>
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

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 p-1.5 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border)] w-fit">
            {[
              { key: "ALL", label: "Semua Transaksi" },
              { key: "CUSTOMER", label: "Uang Muka Pelanggan (DP Masuk)" },
              { key: "VENDOR", label: "Uang Muka Pemasok (DP Keluar)" },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setFilterType(t.key)}
                className={`erp-btn erp-btn-sm ${filterType === t.key ? "erp-btn-primary" : "erp-btn-secondary"}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Table Container */}
          <div className="erp-card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <FinanceGrid rows={dpList} label="Uang Muka">
                {pageRows => (
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>No. Bukti DP</th>
                        <th>Tipe DP</th>
                        <th>Tanggal</th>
                        <th>Mitra / Partner</th>
                        <th className="text-right">Nilai Total (Rp)</th>
                        <th className="text-right">Sisa Saldo DP (Rp)</th>
                        <th className="text-center">Status</th>
                        <th className="text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dpList.length > 0 ? (
                        pageRows.map((dp) => (
                          <tr key={dp.id}>
                            <td className="font-bold font-mono text-primary">{dp.dp_number}</td>
                            <td>
                              {dp.dp_type === "CUSTOMER" ? (
                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium text-xs">
                                  <ArrowDownLeft className="w-3.5 h-3.5" /> Pelanggan
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-medium text-xs">
                                  <ArrowUpRight className="w-3.5 h-3.5" /> Pemasok
                                </span>
                              )}
                            </td>
                            <td className="font-mono text-xs text-[var(--text-muted)]">{dp.payment_date}</td>
                            <td className="font-medium text-[var(--text-main)]">
                              {partners.find((p) => p.id === dp.partner_id)?.name || "Partner"}
                            </td>
                            <td className="text-right font-mono text-[var(--text-muted)]">
                              {Number(dp.total_amount).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="text-right font-mono font-bold text-[var(--text-main)]">
                              {Number(dp.remaining_amount).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="text-center">
                              <span
                                className={`chip ${
                                  dp.status === "ACTIVE"
                                    ? "chip-success"
                                    : dp.status === "PARTIALLY_APPLIED"
                                    ? "chip-warning"
                                    : "chip-default"
                                }`}
                              >
                                {orderStatusLabel(dp.status)}
                              </span>
                            </td>
                            <td className="text-center">
                              {Number(dp.remaining_amount) > 0 && (
                                <button
                                  onClick={() => void openApply(dp)}
                                  className="erp-btn erp-btn-secondary erp-btn-sm"
                                >
                                  Potong Faktur
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-[var(--text-muted)]">
                            {loading ? "Memuat transaksi uang muka..." : "Belum ada transaksi uang muka yang tercatat."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
              </FinanceGrid>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Catat DP */}
      {showCreateModal && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-lg" style={{ padding: 20, overflowY: "auto" }}>
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                <Wallet className="w-5 h-5 text-primary" />
                <span>Pencatatan Uang Muka Baru</span>
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDP} className="flex flex-col gap-4" style={{ paddingTop: 12 }}>
              <div>
                <label className="erp-label">Jenis Uang Muka</label>
                <select
                  value={formData.dp_type}
                  onChange={(e) => setFormData({ ...formData, dp_type: e.target.value, partner_id: "" })}
                  className="erp-select"
                >
                  <option value="CUSTOMER">Uang Muka Penjualan (Diterima dari Pelanggan)</option>
                  <option value="VENDOR">Uang Muka Pembelian (Dibayarkan ke Pemasok)</option>
                </select>
              </div>

              <div>
                <label className="erp-label">Mitra / Partner *</label>
                <Select2
                  value={formData.partner_id}
                  onChange={(val) => setFormData({ ...formData, partner_id: val })}
                  options={partnerOptions}
                  placeholder="-- Pilih Mitra Pelanggan / Pemasok --"
                  searchPlaceholder="Cari nama mitra..."
                />
              </div>

              <div>
                <label className="erp-label">Akun Kas / Bank Pembayaran *</label>
                <Select2
                  value={formData.account_id}
                  onChange={(val) => setFormData({ ...formData, account_id: val })}
                  options={accountOptions}
                  placeholder="-- Pilih Rekening Kas / Bank --"
                  searchPlaceholder="Cari kode atau nama rekening..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="erp-label">Tanggal Bayar</label>
                  <input
                    type="date"
                    value={formData.payment_date}
                    onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                    required
                    className="erp-input font-mono"
                  />
                </div>
                <div>
                  <label className="erp-label">Nominal (Rp)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.total_amount}
                    onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })}
                    placeholder="Contoh: 15000000"
                    required
                    className="erp-input font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="erp-label">Keterangan / Memo</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2}
                  className="erp-input"
                  placeholder="Catatan transaksi..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan & Terbitkan Jurnal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Potong Faktur */}
      {showApplyModal && selectedDp && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-md" style={{ padding: 20, overflowY: "auto" }}>
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)]">Alokasi Pemotongan Uang Muka</h3>
              <button onClick={() => setShowApplyModal(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplyDP} className="flex flex-col gap-4" style={{ paddingTop: 12 }}>
              <div className="p-3 bg-[var(--surface-sunken)] rounded-xl border border-[var(--border)] space-y-1">
                <div className="text-xs text-[var(--text-muted)]">Voucher Uang Muka</div>
                <div className="font-bold text-primary font-mono">{selectedDp.dp_number}</div>
                <div className="text-xs text-[var(--text-main)]">
                  Sisa Saldo Tersedia:{" "}
                  <span className="font-bold font-mono">
                    Rp {Number(selectedDp.remaining_amount).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div>
                <label className="erp-label">Faktur {selectedDp.dp_type === "CUSTOMER" ? "penjualan" : "pembelian"} mitra ini</label>
                <Select2
                  value={targetInvoiceId}
                  onChange={(id) => {
                    setTargetInvoiceId(id);
                    const invoice = invoices.find((item) => item.id === id);
                    if (invoice) setApplyAmount(String(Math.min(Number(selectedDp.remaining_amount), Number(invoice.remaining_amount))));
                  }}
                  options={invoices.map((invoice) => ({
                    value: invoice.id,
                    label: `${invoice.number} · ${invoice.date}`,
                    subLabel: `Sisa ${fmtCurrency(invoice.remaining_amount ?? 0)}`,
                  }))}
                  placeholder={invoices.length ? "Pilih faktur" : "Tidak ada faktur yang belum lunas"}
                />
                {applyError && <p role="alert" className="erp-hint mt-2">{applyError}</p>}
              </div>

              <div>
                <label className="erp-label">Nominal Pemotongan (Rp)</label>
                <input
                  type="number"
                  step="0.01"
                  max={Number(selectedDp.remaining_amount)}
                  value={applyAmount}
                  onChange={(e) => setApplyAmount(e.target.value)}
                  required
                  className="erp-input font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Terapkan & Offset Faktur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

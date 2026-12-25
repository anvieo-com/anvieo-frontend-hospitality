"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  DollarSign, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, Wallet, Percent, CreditCard
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function PenerimaanPiutangPage() {
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [receiptList, setReceiptList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [bankFilter, setBankFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receiptForm, setReceiptForm] = useState({
    invoice_id: "",
    bank_account_id: "",
    receipt_date: new Date().toISOString().split("T")[0],
    amount_received: "27750000",
    discount_amount: "0",
    notes: "Penerimaan pelunasan piutang pelanggan",
  });

  // Detail Modal
  const [selectedRec, setSelectedRec] = useState<any | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [bList, journals] = await Promise.all([
        api.getCashBankAccounts().catch(() => []),
        api.listJournals().catch(() => []),
      ]);
      setBankAccounts(bList || []);

      if (bList.length > 0 && !receiptForm.bank_account_id) {
        setReceiptForm((p) => ({ ...p, bank_account_id: bList[0].id }));
      }

      // Filter Sales Receipt journals
      const receipts = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("REC") ||
        j.reference_type === "SALES_RECEIPT" ||
        j.description?.toLowerCase().includes("penerimaan piutang")
      );
      setReceiptList(receipts);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Penerimaan Piutang: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const bankAccountOptions: Select2Option[] = useMemo(() => {
    return bankAccounts.map((b) => ({
      value: b.id,
      label: `${b.account_code} - ${b.account_name}`,
      badge: "KAS/BANK",
      badgeClass: "chip chip-info",
    }));
  }, [bankAccounts]);

  const allBankOptions: Select2Option[] = useMemo(() => {
    return [
      { value: "", label: "Semua Rekening Kas/Bank", badge: "SEMUA", badgeClass: "chip chip-info" },
      ...bankAccountOptions,
    ];
  }, [bankAccountOptions]);

  async function handleCreateReceipt(e: React.FormEvent) {
    e.preventDefault();
    if (!receiptForm.invoice_id.trim() || !receiptForm.bank_account_id || parseFloat(receiptForm.amount_received) <= 0) {
      setErrorMessage("Mohon lengkapi ID Faktur, Rekening Kas/Bank, dan nominal penerimaan.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createSalesReceipt({
        invoice_id: receiptForm.invoice_id.trim(),
        bank_account_id: receiptForm.bank_account_id,
        receipt_date: receiptForm.receipt_date,
        amount_received: parseFloat(receiptForm.amount_received) || 0,
        discount_amount: parseFloat(receiptForm.discount_amount) || 0,
        notes: receiptForm.notes,
      });
      setSuccessMessage(`Penerimaan Piutang #${res.receipt_number || "REC-" + Date.now().toString().slice(-6)} berhasil dicatat & piutang terpotong!`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal mencatat penerimaan piutang.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayList = useMemo(() => {
    return receiptList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [receiptList, searchQuery]);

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
            <div className="erp-topbar-title">Penerimaan Piutang (AR Receipt)</div>
            <div className="erp-topbar-sub">
              Pencatatan kas masuk dan kliring piutang pelanggan ke rekening kas/bank: (D) Kas/Bank / (K) Piutang Usaha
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
            <span>+ Catat Penerimaan</span>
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
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL VOUCHER TERIMA</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                {receiptList.length} Penerimaan
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Pelunasan piutang terekam</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>REKENING PENAMPUNG</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                {bankAccounts.length} Akun Kas/Bank
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Tersedia untuk kliring penerimaan</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>STATUS KLIRING</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                100% Settled
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Piutang terpotong seketika</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Cari No. Voucher atau Catatan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="erp-input font-mono"
                style={{ paddingLeft: 30, fontSize: 13, height: 38 }}
              />
            </div>

            <div style={{ minWidth: 260 }}>
              <Select2
                value={bankFilter}
                onChange={(val) => setBankFilter(val)}
                options={allBankOptions}
                placeholder="Filter Berdasarkan Rekening..."
              />
            </div>
          </div>

          {/* Table */}
          <div className="erp-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)" }}>
                Daftar Penerimaan Piutang ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. VOUCHER PENERIMAAN</th>
                    <th>TANGGAL TERIMA</th>
                    <th>KETERANGAN / PELANGGAN</th>
                    <th style={{ textAlign: "right" }}>NOMINAL DITERIMA</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Penerimaan Piutang...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada riwayat penerimaan piutang. Klik "+ Catat Penerimaan" untuk melunasi faktur.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((rec) => (
                      <tr key={rec.id || rec.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{rec.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{rec.voucher_date}</td>
                        <td>{rec.description || rec.memo || "Penerimaan Piutang Pelanggan"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600, color: "var(--success)" }}>
                          Rp {Number(rec.total_debit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-success">SETTLED</span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => setSelectedRec(rec)}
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

      {/* Modal Input Penerimaan Piutang */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <DollarSign size={18} style={{ color: "var(--brand)" }} />
                <span className="erp-modal-title">Pencatatan Penerimaan Piutang Pelanggan</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handleCreateReceipt}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label className="erp-label">ID / No. Faktur Penjualan (UUID / Ref)</label>
                  <input
                    type="text"
                    value={receiptForm.invoice_id}
                    onChange={(e) => setReceiptForm({ ...receiptForm, invoice_id: e.target.value })}
                    className="erp-input font-mono"
                    placeholder="Masukkan ID Faktur atau Kode Referensi SI..."
                    required
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Rekening Kas/Bank Penerima</label>
                    <Select2
                      value={receiptForm.bank_account_id}
                      onChange={(val) => setReceiptForm({ ...receiptForm, bank_account_id: val })}
                      options={bankAccountOptions}
                      placeholder="Pilih Rekening Kas/Bank..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Tanggal Terima</label>
                    <input
                      type="date"
                      value={receiptForm.receipt_date}
                      onChange={(e) => setReceiptForm({ ...receiptForm, receipt_date: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Nominal Masuk Kas/Bank (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      min="1"
                      value={receiptForm.amount_received}
                      onChange={(e) => setReceiptForm({ ...receiptForm, amount_received: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Potongan Penjualan / Diskon (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={receiptForm.discount_amount}
                      onChange={(e) => setReceiptForm({ ...receiptForm, discount_amount: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="erp-label">Catatan Penerimaan</label>
                  <input
                    type="text"
                    value={receiptForm.notes}
                    onChange={(e) => setReceiptForm({ ...receiptForm, notes: e.target.value })}
                    className="erp-input"
                  />
                </div>

                <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Total Pengurangan Piutang AR:</span>
                  <span style={{ fontWeight: 700, color: "var(--brand)" }}>
                    Rp {(parseFloat(receiptForm.amount_received || "0") + parseFloat(receiptForm.discount_amount || "0")).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? "Mengeksekusi..." : "Catat Penerimaan & Jurnal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail Penerimaan */}
      {selectedRec && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(600px, 92vw)" }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Penerimaan Piutang #{selectedRec.voucher_number}</span>
              <button onClick={() => setSelectedRec(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal Terima:</strong> {selectedRec.voucher_date}</div>
                <div><strong>Status:</strong> <span className="chip chip-success">SETTLED</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Memo:</strong> {selectedRec.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Nominal:</strong> Rp {Number(selectedRec.total_debit || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button onClick={() => setSelectedRec(null)} className="erp-btn erp-btn-secondary">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  CreditCard, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, Wallet, Percent, DollarSign
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function PelunasanHutangPage() {
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [paymentList, setPaymentList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [bankFilter, setBankFilter] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    invoice_id: "",
    bank_account_id: "",
    payment_date: new Date().toISOString().split("T")[0],
    amount_paid: "1110000",
    discount_amount: "0",
    notes: "Pelunasan hutang pembelian vendor",
  });

  // Detail Modal
  const [selectedPay, setSelectedPay] = useState<any | null>(null);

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

      if (bList.length > 0 && !paymentForm.bank_account_id) {
        setPaymentForm((p) => ({ ...p, bank_account_id: bList[0].id }));
      }

      // Filter Purchase Payment journals
      const payments = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("PAY") ||
        j.reference_type === "PURCHASE_PAYMENT" ||
        j.description?.toLowerCase().includes("pelunasan hutang")
      );
      setPaymentList(payments);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Pelunasan Hutang: " + err.message);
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

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentForm.invoice_id.trim() || !paymentForm.bank_account_id || parseFloat(paymentForm.amount_paid) <= 0) {
      setErrorMessage("Mohon lengkapi ID Faktur, Rekening Kas/Bank, dan nominal pembayaran.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await api.createPurchasePayment({
        invoice_id: paymentForm.invoice_id.trim(),
        bank_account_id: paymentForm.bank_account_id,
        payment_date: paymentForm.payment_date,
        amount_paid: parseFloat(paymentForm.amount_paid) || 0,
        discount_amount: parseFloat(paymentForm.discount_amount) || 0,
        notes: paymentForm.notes,
      });
      setSuccessMessage(`Pelunasan Faktur #${res.payment_number || "PAY-" + Date.now().toString().slice(-6)} berhasil dicatat & jurnal diposting!`);
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal mencatat pelunasan hutang.");
    } finally {
      setSubmitting(false);
    }
  }

  const displayList = useMemo(() => {
    return paymentList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [paymentList, searchQuery]);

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
            <div className="erp-topbar-title">Pelunasan Hutang Pembelian (AP Payment)</div>
            <div className="erp-topbar-sub">
              Pencatatan pembayaran hutang vendor & potongan termin dipercepat (Early Payment Discount)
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
            <span>+ Catat Pembayaran</span>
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
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL VOUCHER BAYAR</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--brand)" }}>
                {paymentList.length} Transaksi
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Pelunasan tagihan terverifikasi</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>REKENING SUMBER</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
                {bankAccounts.length} Akun Kas/Bank
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Tersedia untuk kliring pembayaran</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>DISCOUNT TERMS</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--success)" }}>
                2/10 n/30
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Auto-deduct potongan pembayaran</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Cari No. Voucher Bayar atau Catatan..."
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
                Daftar Pelunasan Hutang ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>NO. VOUCHER BAYAR</th>
                    <th>TANGGAL BAYAR</th>
                    <th>KETERANGAN / VENDOR</th>
                    <th style={{ textAlign: "right" }}>NOMINAL DIBAYAR</th>
                    <th style={{ textAlign: "center" }}>STATUS</th>
                    <th style={{ textAlign: "center" }}>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Memuat data Pelunasan Hutang...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Belum ada riwayat pelunasan hutang. Klik "+ Catat Pembayaran" untuk melunasi faktur.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((pay) => (
                      <tr key={pay.id || pay.voucher_number}>
                        <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{pay.voucher_number}</td>
                        <td style={{ color: "var(--text-muted)" }}>{pay.voucher_date}</td>
                        <td>{pay.description || pay.memo || "Pelunasan Hutang Pembelian"}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          Rp {Number(pay.total_debit || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="chip chip-success">SETTLED</span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            onClick={() => setSelectedPay(pay)}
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

      {/* Modal Input Pembayaran Pelunasan */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <CreditCard size={18} style={{ color: "var(--brand)" }} />
                <span className="erp-modal-title">Pembayaran Pelunasan Hutang Vendor</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="erp-modal-close"><X size={16} /></button>
            </div>

            <form onSubmit={handlePayment}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label className="erp-label">ID / No. Faktur Pembelian (UUID / Ref)</label>
                  <input
                    type="text"
                    value={paymentForm.invoice_id}
                    onChange={(e) => setPaymentForm({ ...paymentForm, invoice_id: e.target.value })}
                    className="erp-input font-mono"
                    placeholder="Masukkan ID Faktur atau Kode Referensi PI..."
                    required
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Rekening Kas/Bank Pembayar</label>
                    <Select2
                      value={paymentForm.bank_account_id}
                      onChange={(val) => setPaymentForm({ ...paymentForm, bank_account_id: val })}
                      options={bankAccountOptions}
                      placeholder="Pilih Rekening Kas/Bank..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Tanggal Bayar</label>
                    <input
                      type="date"
                      value={paymentForm.payment_date}
                      onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div>
                    <label className="erp-label">Nominal Bayar Kas/Bank (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      min="1"
                      value={paymentForm.amount_paid}
                      onChange={(e) => setPaymentForm({ ...paymentForm, amount_paid: e.target.value })}
                      className="erp-input font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Potongan Termin Dipercepat (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={paymentForm.discount_amount}
                      onChange={(e) => setPaymentForm({ ...paymentForm, discount_amount: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="erp-label">Catatan Pembayaran</label>
                  <input
                    type="text"
                    value={paymentForm.notes}
                    onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                    className="erp-input"
                  />
                </div>

                <div className="erp-card" style={{ padding: 12, background: "var(--bg-subtle)", fontSize: 13, display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-muted)" }}>Total Pengurangan Hutang AP:</span>
                  <span style={{ fontWeight: 700, color: "var(--brand)" }}>
                    Rp {(parseFloat(paymentForm.amount_paid || "0") + parseFloat(paymentForm.discount_amount || "0")).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? "Mengeksekusi..." : "Eksekusi Pembayaran & Jurnal Pelunasan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail Pelunasan */}
      {selectedPay && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: "min(600px, 92vw)" }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Detail Pembayaran #{selectedPay.voucher_number}</span>
              <button onClick={() => setSelectedPay(null)} className="erp-modal-close"><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
                <div><strong>Tanggal Bayar:</strong> {selectedPay.voucher_date}</div>
                <div><strong>Status:</strong> <span className="chip chip-success">SETTLED</span></div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Memo:</strong> {selectedPay.description || "-"}</div>
                <div style={{ gridColumn: "1 / -1" }}><strong>Nominal:</strong> Rp {Number(selectedPay.total_debit || 0).toLocaleString("id-ID")}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button onClick={() => setSelectedPay(null)} className="erp-btn erp-btn-secondary">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

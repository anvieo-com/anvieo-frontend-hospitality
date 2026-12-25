"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowUpRight, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, Wallet, FileText, ArrowLeft, Hash
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

interface PaymentItem {
  id: string;
  account_id: string;
  amount: string;
  description: string;
}

export default function KasKeluarPage() {
  const [bkkList, setBkkList] = useState<any[]>([]);
  const [liquidAccounts, setLiquidAccounts] = useState<any[]>([]);
  const [allAccounts, setAllAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [accountFilter, setAccountFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    payment_account_id: "",
    voucher_date: new Date().toISOString().split("T")[0],
    payee: "",
    memo: "",
    items: [
      { id: "item_1", account_id: "", amount: "", description: "" }
    ],
  });

  // Detail Modal
  const [selectedBkk, setSelectedBkk] = useState<any | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [liquid, all, journals] = await Promise.all([
        api.listCashBankAccounts(),
        api.listAccounts(),
        api.listJournals(startDate || undefined, endDate || undefined),
      ]);
      setLiquidAccounts(liquid);
      setAllAccounts(all);

      if (liquid.length > 0 && !paymentForm.payment_account_id) {
        setPaymentForm((p) => ({ ...p, payment_account_id: liquid[0].id }));
      }

      // Filter only BKK (Bukti Kas Keluar) journals
      const filtered = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("BKK") ||
        j.reference_type === "CASH_PAYMENT" ||
        j.reference_type === "BKK"
      );
      setBkkList(filtered);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Kas Keluar: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  // Select2 Options
  const liquidOptions: Select2Option[] = useMemo(() => {
    return liquidAccounts.map((a) => ({
      value: a.id,
      label: `${a.account_code} - ${a.account_name}`,
      badge: "KAS/BANK",
      badgeClass: "chip chip-info",
    }));
  }, [liquidAccounts]);

  const allAccountOptions: Select2Option[] = useMemo(() => {
    return allAccounts
      .filter((a) => !a.is_header)
      .map((a) => {
        const isCredit = (a.normal_balance || "").toUpperCase() === "CREDIT";
        return {
          value: a.id,
          label: `${a.account_code} - ${a.account_name}`,
          subLabel: `${a.classification || "Umum"} • Normal: ${isCredit ? "KREDIT" : "DEBIT"}`,
          badge: a.classification || (isCredit ? "KREDIT" : "DEBIT"),
          badgeClass: isCredit ? "chip chip-purple" : "chip chip-info",
        };
      });
  }, [allAccounts]);

  // Filtered List
  const displayList = useMemo(() => {
    return bkkList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.memo || "").toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchAccount = !accountFilter ||
        (item.lines || []).some((l: any) => l.account_id === accountFilter);

      return matchSearch && matchAccount;
    });
  }, [bkkList, searchQuery, accountFilter]);

  // Statistics
  const totalNominal = useMemo(() => {
    return displayList.reduce((acc, curr) => {
      const creditTotal = (curr.lines || []).reduce((sum: number, l: any) => sum + (parseFloat(l.credit) || 0), 0);
      return acc + creditTotal;
    }, 0);
  }, [displayList]);

  // Form total calculation
  const formTotal = useMemo(() => {
    return paymentForm.items.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  }, [paymentForm.items]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentForm.payment_account_id) {
      alert("Pilih akun rekening kas/bank sumber terlebih dahulu!");
      return;
    }
    if (paymentForm.items.some((i) => !i.account_id || parseFloat(i.amount) <= 0)) {
      alert("Pastikan seluruh baris pos beban terisi akun dan nominalnya valid!");
      return;
    }

    setSubmitting(true);
    try {
      await api.createCashPayment({
        payment_account_id: paymentForm.payment_account_id,
        voucher_date: paymentForm.voucher_date,
        payee: paymentForm.payee,
        memo: paymentForm.memo,
        items: paymentForm.items.map((i) => ({
          account_id: i.account_id,
          amount: parseFloat(i.amount),
          description: i.description || paymentForm.memo,
        })),
      });

      alert("Bukti Kas Keluar (BKK) berhasil dibukukan!");
      setIsModalOpen(false);
      setPaymentForm({
        payment_account_id: liquidAccounts[0]?.id || "",
        voucher_date: new Date().toISOString().split("T")[0],
        payee: "",
        memo: "",
        items: [{ id: "item_1", account_id: "", amount: "", description: "" }],
      });
      loadData();
    } catch (err: any) {
      alert("Gagal membukukan BKK: " + err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/finance/cash-bank" className="erp-btn erp-btn-secondary erp-btn-sm" title="Kembali ke Rekening Kas & Bank">
            <ArrowLeft size={13} />
            <span>Kembali</span>
          </Link>
          <div>
            <div className="erp-topbar-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 28, height: 28, borderRadius: 6, background: "var(--danger-light)", color: "var(--danger)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <ArrowUpRight size={16} />
              </div>
              Bukti Kas Keluar (BKK / Cash Out)
            </div>
            <div className="erp-topbar-sub">Pengeluaran Kas & Bank Operasional, Beban Harian, & Pembayaran Tunai</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="erp-btn erp-btn-secondary" onClick={loadData} disabled={loading}>
            <RefreshCw size={13} className={loading ? "erp-spin" : ""} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={() => setIsModalOpen(true)}>
            <Plus size={13} />
            <span>+ Input Kas Keluar (BKK)</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {errorMessage && (
            <div className="erp-card" style={{ padding: "12px 16px", borderLeft: "4px solid var(--danger)", color: "var(--danger)", background: "var(--danger-light)", fontSize: 13 }}>
              {errorMessage}
            </div>
          )}

          {/* KPI Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            <div className="erp-card" style={{ padding: "14px 18px", borderLeft: "4px solid var(--danger)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-sub)", textTransform: "uppercase" }}>Total Pengeluaran (BKK)</div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", color: "var(--danger)", marginTop: 4 }}>
                Rp {totalNominal.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Total akumulasi Kas Keluar sesuai filter</div>
            </div>

            <div className="erp-card" style={{ padding: "14px 18px", borderLeft: "4px solid var(--brand)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-sub)", textTransform: "uppercase" }}>Total Voucher BKK</div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", color: "var(--brand)", marginTop: 4 }}>
                {displayList.length} <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-sub)" }}>Voucher</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Transaksi pengeluaran terverifikasi</div>
            </div>

            <div className="erp-card" style={{ padding: "14px 18px", borderLeft: "4px solid #7c3aed" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-sub)", textTransform: "uppercase" }}>Rekening Kas & Bank Tersedia</div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", color: "#7c3aed", marginTop: 4 }}>
                {liquidAccounts.length} <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-sub)" }}>Rekening</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Akun kas & bank sumber dana</div>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="erp-card" style={{ padding: "12px 16px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-sub)" }}>Dari:</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="erp-input font-mono"
                    style={{ width: 135 }}
                  />
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-sub)" }}>Sampai:</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="erp-input font-mono"
                    style={{ width: 135 }}
                  />
                </div>

                <div style={{ minWidth: 200, flex: 1, maxWidth: 300 }}>
                  <Select2
                    value={accountFilter}
                    onChange={(val) => setAccountFilter(val)}
                    options={liquidOptions}
                    placeholder="Semua Rekening Kas/Bank"
                    searchPlaceholder="Filter rekening..."
                    allowClear
                    size="sm"
                  />
                </div>

                <button className="erp-btn erp-btn-secondary erp-btn-sm" onClick={loadData}>
                  <Search size={13} />
                  <span>Terapkan</span>
                </button>
              </div>

              <div style={{ minWidth: 220 }}>
                <input
                  type="text"
                  placeholder="Cari No. BKK, Keterangan, Payee..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="erp-input"
                  style={{ height: 32, fontSize: 12 }}
                />
              </div>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="erp-card" style={{ overflow: "hidden" }}>
            <div className="erp-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div className="erp-card-label" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <FileText size={16} style={{ color: "var(--danger)" }} />
                <span>Buku Daftar Pengeluaran Kas (BKK)</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text-sub)" }}>
                Menampilkan <strong>{displayList.length}</strong> transaksi
              </div>
            </div>

            {loading ? (
              <div style={{ padding: 48, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                <RefreshCw size={24} className="erp-spin" style={{ color: "var(--brand)" }} />
                <span style={{ fontSize: 13, color: "var(--text-sub)" }}>Memuat data voucher Kas Keluar...</span>
              </div>
            ) : displayList.length === 0 ? (
              <div style={{ padding: 48, textAlign: "center", color: "var(--text-sub)", fontSize: 13 }}>
                Belum ada transaksi Bukti Kas Keluar (BKK) pada rentang tanggal ini.
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 150 }}>No. Voucher & Tanggal</th>
                      <th style={{ minWidth: 220 }}>Keterangan / Memo</th>
                      <th style={{ minWidth: 200 }}>Alokasi Pos Beban / Hutang</th>
                      <th style={{ width: 160, textAlign: "right" }}>Nominal Keluar (Rp)</th>
                      <th style={{ width: 120, textAlign: "center" }}>Status Jurnal</th>
                      <th style={{ width: 80, textAlign: "center" }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayList.map((item) => {
                      const creditLine = (item.lines || []).find((l: any) => parseFloat(l.credit) > 0);
                      const debitLines = (item.lines || []).filter((l: any) => parseFloat(l.debit) > 0);
                      const totalKeluar = (item.lines || []).reduce((acc: number, l: any) => acc + (parseFloat(l.credit) || 0), 0);

                      return (
                        <tr
                          key={item.id}
                          onClick={() => { setSelectedBkk(item); setIsDetailOpen(true); }}
                          style={{ cursor: "pointer" }}
                        >
                          <td>
                            <div style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--danger)" }}>
                              {item.voucher_number}
                            </div>
                            <div style={{ fontSize: 11, color: "var(--text-sub)", fontFamily: "monospace" }}>
                              {item.voucher_date}
                            </div>
                          </td>

                          <td>
                            <div style={{ fontWeight: 500, color: "var(--text-main)" }}>
                              {item.memo || "-"}
                            </div>
                            {creditLine && (
                              <div style={{ fontSize: 11, color: "var(--text-sub)", marginTop: 2 }}>
                                Rekening Sumber: <strong>{creditLine.account_code} - {creditLine.account_name}</strong>
                              </div>
                            )}
                          </td>

                          <td>
                            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                              {debitLines.slice(0, 2).map((dl: any, idx: number) => (
                                <div key={idx} style={{ fontSize: 11, color: "var(--text-sub)" }}>
                                  • {dl.account_code} - {dl.account_name} ({parseFloat(dl.debit).toLocaleString("id-ID")})
                                </div>
                              ))}
                              {debitLines.length > 2 && (
                                <div style={{ fontSize: 10, color: "var(--brand)", fontStyle: "italic" }}>
                                  +{debitLines.length - 2} pos alokasi beban lainnya...
                                </div>
                              )}
                            </div>
                          </td>

                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700, color: "var(--danger)" }}>
                            Rp {totalKeluar.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                          </td>

                          <td style={{ textAlign: "center" }}>
                            <span className="chip chip-success">
                              <CheckCircle2 size={11} style={{ marginRight: 3 }} />
                              TERPOSTING
                            </span>
                          </td>

                          <td style={{ textAlign: "center" }}>
                            <button
                              type="button"
                              className="erp-btn erp-btn-sm erp-btn-secondary"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedBkk(item);
                                setIsDetailOpen(true);
                              }}
                            >
                              Detail
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL: Input Bukti Kas Keluar (BKK) */}
      {isModalOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 960, width: "min(960px, 95vw)", maxHeight: "90vh" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 6, background: "var(--danger-light)", color: "var(--danger)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <ArrowUpRight size={18} />
                </div>
                <div>
                  <div className="erp-modal-title">Formulir Bukti Kas Keluar (BKK)</div>
                  <div style={{ fontSize: 11, color: "var(--text-sub)" }}>Pengeluaran kas/bank dengan multi-pos alokasi beban atau hutang</div>
                </div>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
              <div className="erp-modal-body" style={{ maxHeight: "72vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}>
                
                {/* Header Inputs */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Bayar dari Rekening Kas/Bank *</label>
                    <Select2
                      value={paymentForm.payment_account_id}
                      onChange={(val) => setPaymentForm({ ...paymentForm, payment_account_id: val })}
                      options={liquidOptions}
                      placeholder="-- Pilih Rekening Kas / Bank --"
                      searchPlaceholder="Cari rekening..."
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Tanggal Transaksi *</label>
                    <input
                      type="date"
                      required
                      value={paymentForm.voucher_date}
                      onChange={(e) => setPaymentForm({ ...paymentForm, voucher_date: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Dibayarkan Kepada (Payee)</label>
                    <input
                      type="text"
                      placeholder="Nama Vendor / Rekanan / Pihak Ketiga"
                      value={paymentForm.payee}
                      onChange={(e) => setPaymentForm({ ...paymentForm, payee: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan / Memo Pembayaran *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pembayaran tagihan listrik, internet kantor, atau biaya operasional"
                    value={paymentForm.memo}
                    onChange={(e) => setPaymentForm({ ...paymentForm, memo: e.target.value })}
                    className="erp-input"
                  />
                </div>

                {/* Dynamic Items Sub-table */}
                <div style={{ paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <div>
                      <div className="erp-card-label" style={{ margin: 0 }}>Pos Beban / Kewajiban yang Dibayar (Debit)</div>
                      <div style={{ fontSize: 11, color: "var(--text-sub)" }}>Alokasi pembayaran ke satu atau beberapa akun beban operasional</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPaymentForm({
                        ...paymentForm,
                        items: [...paymentForm.items, { id: `item_${Date.now()}`, account_id: "", amount: "", description: "" }]
                      })}
                      className="erp-btn erp-btn-sm erp-btn-secondary"
                    >
                      <Plus size={13} />
                      <span>Tambah Pos Beban</span>
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {paymentForm.items.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="erp-card"
                        style={{
                          padding: "10px 12px",
                          display: "grid",
                          gridTemplateColumns: "2.4fr 1.3fr 1.6fr auto",
                          alignItems: "center",
                          gap: 10,
                          background: "var(--surface)",
                        }}
                      >
                        <div>
                          <Select2
                            value={item.account_id}
                            onChange={(val) => {
                              const updated = [...paymentForm.items];
                              updated[idx].account_id = val;
                              setPaymentForm({ ...paymentForm, items: updated });
                            }}
                            options={allAccountOptions}
                            placeholder="-- Pilih Akun Beban / Kewajiban --"
                            searchPlaceholder="Cari kode atau nama akun..."
                            size="sm"
                          />
                        </div>

                        <div>
                          <input
                            type="number"
                            step="0.01"
                            required
                            placeholder="Nominal (Rp)"
                            value={item.amount}
                            onChange={(e) => {
                              const updated = [...paymentForm.items];
                              updated[idx].amount = e.target.value;
                              setPaymentForm({ ...paymentForm, items: updated });
                            }}
                            className="erp-input font-mono"
                            style={{ height: 28, fontSize: 12, textAlign: "right" }}
                          />
                        </div>

                        <div>
                          <input
                            type="text"
                            placeholder={paymentForm.memo || "Uraian baris pengeluaran"}
                            value={item.description}
                            onChange={(e) => {
                              const updated = [...paymentForm.items];
                              updated[idx].description = e.target.value;
                              setPaymentForm({ ...paymentForm, items: updated });
                            }}
                            className="erp-input"
                            style={{ height: 28, fontSize: 12 }}
                          />
                        </div>

                        <div>
                          {paymentForm.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = paymentForm.items.filter((_, i) => i !== idx);
                                setPaymentForm({ ...paymentForm, items: updated });
                              }}
                              className="erp-btn-icon erp-btn-icon-danger"
                              style={{ width: 26, height: 26 }}
                              title="Hapus baris"
                            >
                              <X size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total Bar */}
                <div
                  className="erp-card"
                  style={{
                    padding: "12px 16px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    background: "var(--danger-light)",
                    borderColor: "var(--danger)",
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-main)" }}>
                    TOTAL PENGELUARAN KAS / BANK (BKK):
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "monospace", color: "var(--danger)" }}>
                    Rp {formTotal.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting || formTotal <= 0}
                  className="erp-btn erp-btn-primary"
                >
                  {submitting ? "Membukukan..." : "Simpan & Bukukan BKK"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Detail BKK */}
      {isDetailOpen && selectedBkk && (
        <div className="erp-modal-overlay" onClick={() => setIsDetailOpen(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div className="erp-modal-header">
              <div>
                <div className="erp-modal-title font-mono" style={{ color: "var(--danger)" }}>
                  {selectedBkk.voucher_number}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                  Tanggal: {selectedBkk.voucher_date} • Ref: {selectedBkk.reference_type}
                </div>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsDetailOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ maxHeight: "60vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 13, color: "var(--text-main)" }}>
                <strong>Keterangan / Memo:</strong> {selectedBkk.memo || "-"}
              </div>

              {selectedBkk.entry_hash && (
                <div className="erp-card" style={{ padding: "8px 12px", fontFamily: "monospace", fontSize: 11, color: "var(--text-sub)", wordBreak: "break-all", background: "var(--surface-hover)" }}>
                  SHA-256 Hash: {selectedBkk.entry_hash}
                </div>
              )}

              <div className="erp-card" style={{ overflow: "hidden" }}>
                <table className="erp-table erp-table-compact">
                  <thead>
                    <tr>
                      <th>Akun Rekening</th>
                      <th>Keterangan</th>
                      <th style={{ textAlign: "right" }}>Debit (Rp)</th>
                      <th style={{ textAlign: "right" }}>Kredit (Rp)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedBkk.lines || []).map((l: any) => (
                      <tr key={l.id}>
                        <td style={{ fontFamily: "monospace", fontWeight: 700 }}>{l.account_code} - {l.account_name}</td>
                        <td style={{ color: "var(--text-sub)" }}>{l.description || "-"}</td>
                        <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                          {parseFloat(l.debit) > 0 ? parseFloat(l.debit).toLocaleString("id-ID", { minimumFractionDigits: 2 }) : "-"}
                        </td>
                        <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                          {parseFloat(l.credit) > 0 ? parseFloat(l.credit).toLocaleString("id-ID", { minimumFractionDigits: 2 }) : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="erp-modal-footer">
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setIsDetailOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeftRight, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, Wallet, FileText, ArrowLeft, ArrowRight
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function TransferPage() {
  const [trfList, setTrfList] = useState<any[]>([]);
  const [liquidAccounts, setLiquidAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [transferForm, setTransferForm] = useState({
    from_account_id: "",
    to_account_id: "",
    amount: "",
    voucher_date: new Date().toISOString().split("T")[0],
    memo: "Transfer Dana Kas/Bank Antar Rekening",
  });

  // Detail Modal
  const [selectedTrf, setSelectedTrf] = useState<any | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [liquid, journals] = await Promise.all([
        api.listCashBankAccounts(),
        api.listJournals(startDate || undefined, endDate || undefined),
      ]);
      setLiquidAccounts(liquid);

      if (liquid.length >= 2 && !transferForm.from_account_id) {
        setTransferForm((p) => ({
          ...p,
          from_account_id: liquid[0].id,
          to_account_id: liquid[1].id,
        }));
      }

      // Filter only TRF (Transfer) journals
      const filtered = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("TRF") ||
        j.reference_type === "CASH_TRANSFER" ||
        j.reference_type === "TRANSFER"
      );
      setTrfList(filtered);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Transfer Kas/Bank: " + err.message);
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

  // Filtered List
  const displayList = useMemo(() => {
    return trfList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.memo || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchSearch;
    });
  }, [trfList, searchQuery]);

  // Statistics
  const totalVolume = useMemo(() => {
    return displayList.reduce((acc, curr) => {
      const debitTotal = (curr.lines || []).reduce((sum: number, l: any) => sum + (parseFloat(l.debit) || 0), 0);
      return acc + debitTotal;
    }, 0);
  }, [displayList]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!transferForm.from_account_id || !transferForm.to_account_id) {
      alert("Pilih rekening asal dan rekening tujuan!");
      return;
    }
    if (transferForm.from_account_id === transferForm.to_account_id) {
      alert("Rekening asal dan rekening tujuan tidak boleh sama!");
      return;
    }
    const amountVal = parseFloat(transferForm.amount);
    if (!amountVal || amountVal <= 0) {
      alert("Nominal transfer harus lebih besar dari 0!");
      return;
    }

    setSubmitting(true);
    try {
      await api.createCashTransfer({
        from_account_id: transferForm.from_account_id,
        to_account_id: transferForm.to_account_id,
        amount: amountVal,
        voucher_date: transferForm.voucher_date,
        memo: transferForm.memo,
      });

      alert("Transfer dana antar rekening berhasil dibukukan!");
      setIsModalOpen(false);
      setTransferForm((p) => ({
        ...p,
        amount: "",
        memo: "Transfer Dana Kas/Bank Antar Rekening",
      }));
      loadData();
    } catch (err: any) {
      alert("Gagal melakukan transfer: " + err.message);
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
              <div style={{ width: 28, height: 28, borderRadius: 6, background: "var(--brand-light)", color: "var(--brand)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <ArrowLeftRight size={16} />
              </div>
              Transfer Antar Rekening Kas & Bank
            </div>
            <div className="erp-topbar-sub">Mutasi Likuiditas Internal & Pengisian Kas Kecil (Petty Cash)</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="erp-btn erp-btn-secondary" onClick={loadData} disabled={loading}>
            <RefreshCw size={13} className={loading ? "erp-spin" : ""} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={() => setIsModalOpen(true)}>
            <Plus size={13} />
            <span>+ Transfer Dana Antar Rekening</span>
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
            <div className="erp-card" style={{ padding: "14px 18px", borderLeft: "4px solid var(--brand)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-sub)", textTransform: "uppercase" }}>Total Volume Mutasi Transfer</div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", color: "var(--brand)", marginTop: 4 }}>
                Rp {totalVolume.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Volume mutasi likuiditas internal</div>
            </div>

            <div className="erp-card" style={{ padding: "14px 18px", borderLeft: "4px solid #7c3aed" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-sub)", textTransform: "uppercase" }}>Total Transaksi Transfer</div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", color: "#7c3aed", marginTop: 4 }}>
                {displayList.length} <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-sub)" }}>Voucher TRF</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Mutasi kas antar rekening terbukukan</div>
            </div>

            <div className="erp-card" style={{ padding: "14px 18px", borderLeft: "4px solid var(--success)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-sub)", textTransform: "uppercase" }}>Integritas Saldo Antar Bank</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "var(--success)", marginTop: 6, display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={16} />
                <span>Zero Suspense (100% Balanced)</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Tanpa akun perantara menggantung</div>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="erp-card" style={{ padding: "12px 16px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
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

                <button className="erp-btn erp-btn-secondary erp-btn-sm" onClick={loadData}>
                  <Search size={13} />
                  <span>Terapkan</span>
                </button>
              </div>

              <div style={{ minWidth: 240 }}>
                <input
                  type="text"
                  placeholder="Cari No. TRF, Keterangan..."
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
                <FileText size={16} style={{ color: "var(--brand)" }} />
                <span>Buku Daftar Mutasi Transfer Antar Rekening</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text-sub)" }}>
                Menampilkan <strong>{displayList.length}</strong> transaksi
              </div>
            </div>

            {loading ? (
              <div style={{ padding: 48, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                <RefreshCw size={24} className="erp-spin" style={{ color: "var(--brand)" }} />
                <span style={{ fontSize: 13, color: "var(--text-sub)" }}>Memuat data mutasi transfer...</span>
              </div>
            ) : displayList.length === 0 ? (
              <div style={{ padding: 48, textAlign: "center", color: "var(--text-sub)", fontSize: 13 }}>
                Belum ada transaksi Transfer Kas/Bank pada rentang tanggal ini.
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 150 }}>No. Voucher & Tanggal</th>
                      <th style={{ minWidth: 200 }}>Dari Rekening (Sumber)</th>
                      <th style={{ minWidth: 200 }}>Ke Rekening (Tujuan)</th>
                      <th style={{ minWidth: 220 }}>Keterangan / Memo</th>
                      <th style={{ width: 160, textAlign: "right" }}>Nominal Transfer (Rp)</th>
                      <th style={{ width: 120, textAlign: "center" }}>Status Jurnal</th>
                      <th style={{ width: 80, textAlign: "center" }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayList.map((item) => {
                      const creditLine = (item.lines || []).find((l: any) => parseFloat(l.credit) > 0);
                      const debitLine = (item.lines || []).find((l: any) => parseFloat(l.debit) > 0);
                      const nominal = debitLine ? parseFloat(debitLine.debit) : 0;

                      return (
                        <tr
                          key={item.id}
                          onClick={() => { setSelectedTrf(item); setIsDetailOpen(true); }}
                          style={{ cursor: "pointer" }}
                        >
                          <td>
                            <div style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--brand)" }}>
                              {item.voucher_number}
                            </div>
                            <div style={{ fontSize: 11, color: "var(--text-sub)", fontFamily: "monospace" }}>
                              {item.voucher_date}
                            </div>
                          </td>

                          <td>
                            {creditLine ? (
                              <div>
                                <strong style={{ color: "var(--danger)" }}>{creditLine.account_code}</strong>
                                <div style={{ fontSize: 11, color: "var(--text-sub)" }}>{creditLine.account_name}</div>
                              </div>
                            ) : "-"}
                          </td>

                          <td>
                            {debitLine ? (
                              <div>
                                <strong style={{ color: "var(--success)" }}>{debitLine.account_code}</strong>
                                <div style={{ fontSize: 11, color: "var(--text-sub)" }}>{debitLine.account_name}</div>
                              </div>
                            ) : "-"}
                          </td>

                          <td>
                            <div style={{ fontWeight: 500, color: "var(--text-main)" }}>
                              {item.memo || "-"}
                            </div>
                          </td>

                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700, color: "var(--brand)" }}>
                            Rp {nominal.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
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
                                setSelectedTrf(item);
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

      {/* MODAL: Input Transfer */}
      {isModalOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680, width: "min(680px, 95vw)" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 6, background: "var(--brand-light)", color: "var(--brand)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <ArrowLeftRight size={18} />
                </div>
                <div>
                  <div className="erp-modal-title">Formulir Transfer Kas & Bank Antar Rekening</div>
                  <div style={{ fontSize: 11, color: "var(--text-sub)" }}>Mutasi pemindahan dana antar akun likuid internal tanpa akun perantara</div>
                </div>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Dari Rekening Asal *</label>
                    <Select2
                      value={transferForm.from_account_id}
                      onChange={(val) => setTransferForm({ ...transferForm, from_account_id: val })}
                      options={liquidOptions}
                      placeholder="-- Pilih Rekening Pengirim --"
                      searchPlaceholder="Cari rekening sumber..."
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Ke Rekening Tujuan *</label>
                    <Select2
                      value={transferForm.to_account_id}
                      onChange={(val) => setTransferForm({ ...transferForm, to_account_id: val })}
                      options={liquidOptions}
                      placeholder="-- Pilih Rekening Tujuan --"
                      searchPlaceholder="Cari rekening penerima..."
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nominal Transfer (Rp) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={transferForm.amount}
                      onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                      className="erp-input font-mono font-bold"
                      style={{ fontSize: 14 }}
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Tanggal Transaksi *</label>
                    <input
                      type="date"
                      required
                      value={transferForm.voucher_date}
                      onChange={(e) => setTransferForm({ ...transferForm, voucher_date: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan / Memo Transfer</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pengisian petty cash operasional hotel / setor tunai ke bank"
                    value={transferForm.memo}
                    onChange={(e) => setTransferForm({ ...transferForm, memo: e.target.value })}
                    className="erp-input"
                  />
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting || !transferForm.amount || parseFloat(transferForm.amount) <= 0}
                  className="erp-btn erp-btn-primary"
                >
                  {submitting ? "Memproses Transfer..." : "Simpan & Bukukan Transfer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Detail TRF */}
      {isDetailOpen && selectedTrf && (
        <div className="erp-modal-overlay" onClick={() => setIsDetailOpen(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div className="erp-modal-header">
              <div>
                <div className="erp-modal-title font-mono" style={{ color: "var(--brand)" }}>
                  {selectedTrf.voucher_number}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                  Tanggal: {selectedTrf.voucher_date} • Ref: {selectedTrf.reference_type}
                </div>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsDetailOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ maxHeight: "60vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 13, color: "var(--text-main)" }}>
                <strong>Keterangan / Memo:</strong> {selectedTrf.memo || "-"}
              </div>

              {selectedTrf.entry_hash && (
                <div className="erp-card" style={{ padding: "8px 12px", fontFamily: "monospace", fontSize: 11, color: "var(--text-sub)", wordBreak: "break-all", background: "var(--surface-hover)" }}>
                  SHA-256 Hash: {selectedTrf.entry_hash}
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
                    {(selectedTrf.lines || []).map((l: any) => (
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

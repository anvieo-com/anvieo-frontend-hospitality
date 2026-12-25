"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowDownRight, Plus, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, Wallet, FileText, ArrowLeft, Hash
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

interface DepositItem {
  id: string;
  account_id: string;
  amount: string;
  description: string;
}

export default function KasMasukPage() {
  const [bkmList, setBkmList] = useState<any[]>([]);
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
  const [depositForm, setDepositForm] = useState({
    deposit_account_id: "",
    voucher_date: new Date().toISOString().split("T")[0],
    payer: "",
    memo: "",
    items: [
      { id: "item_1", account_id: "", amount: "", description: "" }
    ],
  });

  // Detail Modal
  const [selectedBkm, setSelectedBkm] = useState<any | null>(null);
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

      if (liquid.length > 0 && !depositForm.deposit_account_id) {
        setDepositForm((p) => ({ ...p, deposit_account_id: liquid[0].id }));
      }

      // Filter only BKM (Bukti Kas Masuk) journals
      const filtered = (journals || []).filter((j: any) =>
        j.voucher_number?.startsWith("BKM") ||
        j.reference_type === "CASH_DEPOSIT" ||
        j.reference_type === "BKM"
      );
      setBkmList(filtered);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Kas Masuk: " + err.message);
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
    return bkmList.filter((item) => {
      const matchSearch = !searchQuery.trim() ||
        (item.voucher_number || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.memo || "").toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchAccount = !accountFilter ||
        (item.lines || []).some((l: any) => l.account_id === accountFilter);

      return matchSearch && matchAccount;
    });
  }, [bkmList, searchQuery, accountFilter]);

  // Statistics
  const totalNominal = useMemo(() => {
    return displayList.reduce((acc, curr) => {
      const debitTotal = (curr.lines || []).reduce((sum: number, l: any) => sum + (parseFloat(l.debit) || 0), 0);
      return acc + debitTotal;
    }, 0);
  }, [displayList]);

  // Form total calculation
  const formTotal = useMemo(() => {
    return depositForm.items.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  }, [depositForm.items]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!depositForm.deposit_account_id) {
      alert("Pilih akun rekening kas/bank tujuan terlebih dahulu!");
      return;
    }
    if (depositForm.items.some((i) => !i.account_id || parseFloat(i.amount) <= 0)) {
      alert("Pastikan seluruh baris rincian akun lawan telah terisi akun dan nominalnya valid!");
      return;
    }

    setSubmitting(true);
    try {
      await api.createCashDeposit({
        deposit_account_id: depositForm.deposit_account_id,
        voucher_date: depositForm.voucher_date,
        payer: depositForm.payer,
        memo: depositForm.memo,
        items: depositForm.items.map((i) => ({
          account_id: i.account_id,
          amount: parseFloat(i.amount),
          description: i.description || depositForm.memo,
        })),
      });

      alert("Bukti Kas Masuk (BKM) berhasil dibukukan!");
      setIsModalOpen(false);
      setDepositForm({
        deposit_account_id: liquidAccounts[0]?.id || "",
        voucher_date: new Date().toISOString().split("T")[0],
        payer: "",
        memo: "",
        items: [{ id: "item_1", account_id: "", amount: "", description: "" }],
      });
      loadData();
    } catch (err: any) {
      alert("Gagal membukukan BKM: " + err.message);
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
              <div style={{ width: 28, height: 28, borderRadius: 6, background: "var(--success-light)", color: "var(--success)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <ArrowDownRight size={16} />
              </div>
              Bukti Kas Masuk (BKM / Cash In)
            </div>
            <div className="erp-topbar-sub">Penerimaan Kas & Bank Operasional, Pendapatan Non-Invoice, & Setoran Modal</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="erp-btn erp-btn-secondary" onClick={loadData} disabled={loading}>
            <RefreshCw size={13} className={loading ? "erp-spin" : ""} />
            <span>Refresh</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={() => setIsModalOpen(true)}>
            <Plus size={13} />
            <span>+ Input Kas Masuk (BKM)</span>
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
            <div className="erp-card" style={{ padding: "14px 18px", borderLeft: "4px solid var(--success)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-sub)", textTransform: "uppercase" }}>Total Penerimaan (BKM)</div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", color: "var(--success)", marginTop: 4 }}>
                Rp {totalNominal.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Total akumulasi Kas Masuk sesuai filter</div>
            </div>

            <div className="erp-card" style={{ padding: "14px 18px", borderLeft: "4px solid var(--brand)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-sub)", textTransform: "uppercase" }}>Total Voucher BKM</div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", color: "var(--brand)", marginTop: 4 }}>
                {displayList.length} <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-sub)" }}>Voucher</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Transaksi penerimaan terverifikasi</div>
            </div>

            <div className="erp-card" style={{ padding: "14px 18px", borderLeft: "4px solid #7c3aed" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-sub)", textTransform: "uppercase" }}>Rekening Kas & Bank Tersedia</div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", color: "#7c3aed", marginTop: 4 }}>
                {liquidAccounts.length} <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-sub)" }}>Rekening</span>
              </div>
              <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Akun kas & bank aktif dapat dipilih</div>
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
                  placeholder="Cari No. BKM, Keterangan, Payer..."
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
                <FileText size={16} style={{ color: "var(--success)" }} />
                <span>Buku Daftar Penerimaan Kas (BKM)</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text-sub)" }}>
                Menampilkan <strong>{displayList.length}</strong> transaksi
              </div>
            </div>

            {loading ? (
              <div style={{ padding: 48, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                <RefreshCw size={24} className="erp-spin" style={{ color: "var(--brand)" }} />
                <span style={{ fontSize: 13, color: "var(--text-sub)" }}>Memuat data voucher Kas Masuk...</span>
              </div>
            ) : displayList.length === 0 ? (
              <div style={{ padding: 48, textAlign: "center", color: "var(--text-sub)", fontSize: 13 }}>
                Belum ada transaksi Bukti Kas Masuk (BKM) pada rentang tanggal ini.
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 150 }}>No. Voucher & Tanggal</th>
                      <th style={{ minWidth: 220 }}>Keterangan / Memo</th>
                      <th style={{ minWidth: 200 }}>Akun Lawan / Sumber Dana</th>
                      <th style={{ width: 160, textAlign: "right" }}>Nominal Masuk (Rp)</th>
                      <th style={{ width: 120, textAlign: "center" }}>Status Jurnal</th>
                      <th style={{ width: 80, textAlign: "center" }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayList.map((item) => {
                      const debitLine = (item.lines || []).find((l: any) => parseFloat(l.debit) > 0);
                      const creditLines = (item.lines || []).filter((l: any) => parseFloat(l.credit) > 0);
                      const totalMasuk = (item.lines || []).reduce((acc: number, l: any) => acc + (parseFloat(l.debit) || 0), 0);

                      return (
                        <tr
                          key={item.id}
                          onClick={() => { setSelectedBkm(item); setIsDetailOpen(true); }}
                          style={{ cursor: "pointer" }}
                        >
                          <td>
                            <div style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--success)" }}>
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
                            {debitLine && (
                              <div style={{ fontSize: 11, color: "var(--text-sub)", marginTop: 2 }}>
                                Rekening: <strong>{debitLine.account_code} - {debitLine.account_name}</strong>
                              </div>
                            )}
                          </td>

                          <td>
                            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                              {creditLines.slice(0, 2).map((cl: any, idx: number) => (
                                <div key={idx} style={{ fontSize: 11, color: "var(--text-sub)" }}>
                                  • {cl.account_code} - {cl.account_name} ({parseFloat(cl.credit).toLocaleString("id-ID")})
                                </div>
                              ))}
                              {creditLines.length > 2 && (
                                <div style={{ fontSize: 10, color: "var(--brand)", fontStyle: "italic" }}>
                                  +{creditLines.length - 2} pos alokasi lainnya...
                                </div>
                              )}
                            </div>
                          </td>

                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700, color: "var(--success)" }}>
                            Rp {totalMasuk.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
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
                                setSelectedBkm(item);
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

      {/* MODAL: Input Bukti Kas Masuk (BKM) */}
      {isModalOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 960, width: "min(960px, 95vw)", maxHeight: "90vh" }}>
            <div className="erp-modal-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 6, background: "var(--success-light)", color: "var(--success)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <ArrowDownRight size={18} />
                </div>
                <div>
                  <div className="erp-modal-title">Formulir Bukti Kas Masuk (BKM)</div>
                  <div style={{ fontSize: 11, color: "var(--text-sub)" }}>Penerimaan kas/bank dengan multi-pos akun lawan (Pendapatan/Piutang/Modal)</div>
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
                    <label className="erp-label">Setor ke Rekening Kas/Bank *</label>
                    <Select2
                      value={depositForm.deposit_account_id}
                      onChange={(val) => setDepositForm({ ...depositForm, deposit_account_id: val })}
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
                      value={depositForm.voucher_date}
                      onChange={(e) => setDepositForm({ ...depositForm, voucher_date: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Diterima Dari (Payer)</label>
                    <input
                      type="text"
                      placeholder="Nama Pelanggan / Rekanan / Pihak Ketiga"
                      value={depositForm.payer}
                      onChange={(e) => setDepositForm({ ...depositForm, payer: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan / Memo Penerimaan *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Penerimaan pembayaran sewa fasilitas / setoran modal pemegang saham"
                    value={depositForm.memo}
                    onChange={(e) => setDepositForm({ ...depositForm, memo: e.target.value })}
                    className="erp-input"
                  />
                </div>

                {/* Dynamic Items Sub-table */}
                <div style={{ paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <div>
                      <div className="erp-card-label" style={{ margin: 0 }}>Pos Akun Sumber Penerimaan (Kredit)</div>
                      <div style={{ fontSize: 11, color: "var(--text-sub)" }}>Alokasi penerimaan ke pos pendapatan, modal, atau piutang</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDepositForm({
                        ...depositForm,
                        items: [...depositForm.items, { id: `item_${Date.now()}`, account_id: "", amount: "", description: "" }]
                      })}
                      className="erp-btn erp-btn-sm erp-btn-secondary"
                    >
                      <Plus size={13} />
                      <span>Tambah Pos Akun</span>
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {depositForm.items.map((item, idx) => (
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
                              const updated = [...depositForm.items];
                              updated[idx].account_id = val;
                              setDepositForm({ ...depositForm, items: updated });
                            }}
                            options={allAccountOptions}
                            placeholder="-- Pilih Akun Sumber Dana --"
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
                              const updated = [...depositForm.items];
                              updated[idx].amount = e.target.value;
                              setDepositForm({ ...depositForm, items: updated });
                            }}
                            className="erp-input font-mono"
                            style={{ height: 28, fontSize: 12, textAlign: "right" }}
                          />
                        </div>

                        <div>
                          <input
                            type="text"
                            placeholder={depositForm.memo || "Uraian baris penerimaan"}
                            value={item.description}
                            onChange={(e) => {
                              const updated = [...depositForm.items];
                              updated[idx].description = e.target.value;
                              setDepositForm({ ...depositForm, items: updated });
                            }}
                            className="erp-input"
                            style={{ height: 28, fontSize: 12 }}
                          />
                        </div>

                        <div>
                          {depositForm.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = depositForm.items.filter((_, i) => i !== idx);
                                setDepositForm({ ...depositForm, items: updated });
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
                    background: "var(--success-light)",
                    borderColor: "var(--success)",
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-main)" }}>
                    TOTAL PENERIMAAN KAS / BANK (BKM):
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "monospace", color: "var(--success)" }}>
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
                  {submitting ? "Membukukan..." : "Simpan & Bukukan BKM"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Detail BKM */}
      {isDetailOpen && selectedBkm && (
        <div className="erp-modal-overlay" onClick={() => setIsDetailOpen(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div className="erp-modal-header">
              <div>
                <div className="erp-modal-title font-mono" style={{ color: "var(--success)" }}>
                  {selectedBkm.voucher_number}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                  Tanggal: {selectedBkm.voucher_date} • Ref: {selectedBkm.reference_type}
                </div>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsDetailOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ maxHeight: "60vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 13, color: "var(--text-main)" }}>
                <strong>Keterangan / Memo:</strong> {selectedBkm.memo || "-"}
              </div>

              {selectedBkm.entry_hash && (
                <div className="erp-card" style={{ padding: "8px 12px", fontFamily: "monospace", fontSize: 11, color: "var(--text-sub)", wordBreak: "break-all", background: "var(--surface-hover)" }}>
                  SHA-256 Hash: {selectedBkm.entry_hash}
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
                    {(selectedBkm.lines || []).map((l: any) => (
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

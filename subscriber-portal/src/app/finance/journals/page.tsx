"use client";

import FinanceGrid from "../FinanceGrid";

import Link from "next/link";
import React, { useState, useEffect, useMemo } from "react";
import {
  FileText, Plus, Calendar, ShieldCheck, ArrowRightLeft,
  RefreshCw, CheckCircle2, AlertCircle, X, Hash, Search,
  Scale, ArrowLeftRight, Sparkles, Trash2, SlidersHorizontal, BookOpen
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { apiErrorMessage } from "@/lib/api";
import { usePerm } from "@/components/PermissionGate";
import { Select2, Select2Option } from "@/components/Select2";
import BranchField, { useBranches } from "@/components/BranchField";

interface JournalLineItem {
  id: string;
  account_id: string;
  description: string;
  position: "debit" | "credit";
  debit: string;
  credit: string;
}

export default function JournalsPage() {
  const access = usePerm("/finance/journals");
  const legacyAccess = usePerm("/finance/journal");
  const { canRead: canReadRecurring } = usePerm("/finance/recurring-journals");
  const { canRead: canReadPostings } = usePerm("/finance/source-postings");
  const branches = useBranches();
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [journals, setJournals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modal: Manual Voucher Input
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [allAccounts, setAllAccounts] = useState<any[]>([]);
  const [manualForm, setManualForm] = useState<{
    voucher_date: string;
    memo: string;
    branch_id: string;
    lines: JournalLineItem[];
  }>({
    voucher_date: new Date().toISOString().split("T")[0],
    memo: "",
    branch_id: "",
    lines: [
      { id: "line_1", account_id: "", description: "", position: "debit", debit: "", credit: "" },
      { id: "line_2", account_id: "", description: "", position: "credit", debit: "", credit: "" },
    ],
  });

  // Modal: Journal Detail & Reversal
  const [selectedJournal, setSelectedJournal] = useState<any | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [reversalLoading, setReversalLoading] = useState(false);

  useEffect(() => {
    loadJournals();
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("entry");
    if (!id) return;
    let active = true;
    api.getJournalById(id).then(entry => {
      if (active) {
        setSelectedJournal(entry);
        setIsDetailOpen(true);
      }
    }).catch(err => {
      if (active) setFormError(apiErrorMessage(err, "Rincian jurnal gagal dimuat."));
    });
    return () => { active = false; };
  }, []);

  async function loadJournals() {
    if (startDate && endDate && startDate > endDate) {
      setError("Tanggal awal harus sebelum atau sama dengan tanggal akhir.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await api.listJournals(startDate || undefined, endDate || undefined);
      setJournals(data);
    } catch (err) {
      setError(apiErrorMessage(err, "Gagal memuat daftar jurnal."));
    } finally {
      setLoading(false);
    }
  }

  // Memoized Select2 options for Chart of Accounts
  const accountOptions: Select2Option[] = useMemo(() => {
    return allAccounts
      .filter((a) => !a.is_header)
      .map((a) => {
        const isCredit = (a.normal_balance || "").toUpperCase() === "CREDIT";
        return {
          value: a.id,
          label: `${a.account_code} - ${a.account_name}`,
          subLabel: `${a.classification || "Umum"} • Saldo Normal: ${isCredit ? "KREDIT" : "DEBIT"}`,
          badge: isCredit ? "KREDIT" : "DEBIT",
          badgeClass: isCredit ? "chip chip-purple" : "chip chip-info",
        };
      });
  }, [allAccounts]);

  // Calculate Real-time Balance in Manual Modal
  const totalDebit = manualForm.lines.reduce((acc, curr) => acc + (parseFloat(curr.debit) || 0), 0);
  const totalCredit = manualForm.lines.reduce((acc, curr) => acc + (parseFloat(curr.credit) || 0), 0);
  const balanceDiff = totalDebit - totalCredit;
  const diffAbs = Math.abs(balanceDiff);
  const isBalanced = totalDebit > 0 && diffAbs < 0.0001;

  // Set position (debit vs credit) and move amount
  const setLinePosition = (idx: number, pos: "debit" | "credit") => {
    const updated = [...manualForm.lines];
    const current = updated[idx];
    if (current.position === pos) return;

    if (pos === "debit") {
      updated[idx] = {
        ...current,
        position: "debit",
        debit: current.credit || current.debit || "",
        credit: "",
      };
    } else {
      updated[idx] = {
        ...current,
        position: "credit",
        credit: current.debit || current.credit || "",
        debit: "",
      };
    }
    setManualForm({ ...manualForm, lines: updated });
  };

  // Flip position between Debit and Kredit
  const flipLinePosition = (idx: number) => {
    const current = manualForm.lines[idx];
    setLinePosition(idx, current.position === "debit" ? "credit" : "debit");
  };

  // When account is picked via Select2
  const handleAccountChange = (idx: number, accountId: string) => {
    const updated = [...manualForm.lines];
    const targetAcc = allAccounts.find((a) => a.id === accountId);
    updated[idx].account_id = accountId;

    // Auto-infer position if no amount has been typed yet
    if (!updated[idx].debit && !updated[idx].credit && targetAcc) {
      const isCredit = (targetAcc.normal_balance || "").toUpperCase() === "CREDIT";
      updated[idx].position = isCredit ? "credit" : "debit";
    }

    setManualForm({ ...manualForm, lines: updated });
  };

  // Auto-Balance Helper: fills empty line or adds balancing line to reach 100% balance
  const handleAutoBalance = () => {
    if (diffAbs < 0.0001) return;
    const targetPos: "debit" | "credit" = balanceDiff > 0 ? "credit" : "debit";
    const amountStr = diffAbs.toFixed(2);

    // If an empty line exists (no debit or credit amount)
    const emptyIdx = manualForm.lines.findIndex((l) => !l.debit && !l.credit);
    if (emptyIdx >= 0) {
      const updated = [...manualForm.lines];
      updated[emptyIdx] = {
        ...updated[emptyIdx],
        position: targetPos,
        debit: targetPos === "debit" ? amountStr : "",
        credit: targetPos === "credit" ? amountStr : "",
      };
      setManualForm({ ...manualForm, lines: updated });
    } else {
      // Append a new balancing line
      setManualForm({
        ...manualForm,
        lines: [
          ...manualForm.lines,
          {
            id: `line_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            account_id: "",
            description: manualForm.memo || "Penyeimbang Jurnal",
            position: targetPos,
            debit: targetPos === "debit" ? amountStr : "",
            credit: targetPos === "credit" ? amountStr : "",
          },
        ],
      });
    }
  };

  // Apply Quick Template
  const applyTemplate = (templateName: string) => {
    let memoText = "";
    let desc1 = "";
    let desc2 = "";

    if (templateName === "penyusutan") {
      memoText = "Penyusutan Aset Tetap Periode Berjalan";
      desc1 = "Beban Penyusutan Aset Tetap";
      desc2 = "Akumulasi Penyusutan Aset Tetap";
    } else if (templateName === "sewa") {
      memoText = "Amortisasi Beban Sewa Kantor / Dibayar Dimuka";
      desc1 = "Beban Sewa Kantor";
      desc2 = "Sewa Dibayar di Muka";
    } else if (templateName === "gaji") {
      memoText = "Akrual Beban Gaji & Tunjangan Karyawan";
      desc1 = "Beban Gaji Karyawan";
      desc2 = "Hutang Gaji / Beban Akrual";
    } else if (templateName === "selisih_kas") {
      memoText = "Penyesuaian Selisih Opname Kas Fisik";
      desc1 = "Beban Selisih Kas";
      desc2 = "Kas & Bank Operasional";
    }

    setManualForm({
      ...manualForm,
      memo: memoText,
      lines: [
        { id: `line_${Date.now()}_1`, account_id: "", description: desc1, position: "debit", debit: "", credit: "" },
        { id: `line_${Date.now()}_2`, account_id: "", description: desc2, position: "credit", debit: "", credit: "" },
      ],
    });
  };

  async function openManualJournal() {
    setFormError("");
    setLoading(true);
    try {
      setAllAccounts(await api.listAccounts());
      setIsManualModalOpen(true);
    } catch (err) {
      setFormError(apiErrorMessage(err, "Bagan akun gagal dimuat."));
    } finally {
      setLoading(false);
    }
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setFormError("");
    if (!isBalanced) {
      setFormError("Total debit dan kredit harus seimbang.");
      return;
    }

    // Validation: Ensure all lines have account selected
    for (let i = 0; i < manualForm.lines.length; i++) {
      const l = manualForm.lines[i];
      if (!l.account_id) {
        setFormError(`Baris ${i + 1} belum memilih Akun Buku Besar!`);
        return;
      }
      const debitVal = parseFloat(l.debit) || 0;
      const creditVal = parseFloat(l.credit) || 0;
      if (debitVal === 0 && creditVal === 0) {
        setFormError(`Baris ${i + 1} harus memiliki nominal Debit atau Kredit!`);
        return;
      }
    }

    setSaving(true);
    try {
      const payloadLines = manualForm.lines.map((l, idx) => ({
        account_id: l.account_id,
        line_number: idx + 1,
        description: l.description || manualForm.memo,
        debit: parseFloat(l.debit) || 0,
        credit: parseFloat(l.credit) || 0,
      }));

      await api.createManualJournal({
        voucher_date: manualForm.voucher_date,
        memo: manualForm.memo,
        branch_id: manualForm.branch_id || null,
        lines: payloadLines,
      });

      setNotice("Jurnal berhasil dibukukan.");
      setIsManualModalOpen(false);
      // Reset form
      setManualForm({
        voucher_date: new Date().toISOString().split("T")[0],
        memo: "",
        branch_id: "",
        lines: [
          { id: "line_1", account_id: "", description: "", position: "debit", debit: "", credit: "" },
          { id: "line_2", account_id: "", description: "", position: "credit", debit: "", credit: "" },
        ],
      });
      loadJournals();
    } catch (err) {
      setFormError(apiErrorMessage(err, "Gagal menyimpan jurnal."));
    } finally {
      setSaving(false);
    }
  }

  async function handleReverseJournal() {
    if (!selectedJournal || reversalLoading) return;
    if (!confirm(`Yakin ingin membuat Jurnal Pembalik untuk voucher ${selectedJournal.voucher_number}?`)) return;

    setFormError("");
    setReversalLoading(true);
    try {
      const rev = await api.reverseJournal(selectedJournal.id, {
        memo: `Jurnal Pembalik untuk ${selectedJournal.voucher_number}`,
      });
      setNotice(`Jurnal pembalik ${rev.voucher_number} berhasil diterbitkan.`);
      setIsDetailOpen(false);
      loadJournals();
    } catch (err) {
      setFormError(apiErrorMessage(err, "Gagal membalikkan jurnal."));
    } finally {
      setReversalLoading(false);
    }
  }

  const query = search.trim().toLowerCase();
  const filteredJournals = journals.filter(entry =>
    [entry.voucher_number, entry.memo ?? "", entry.reference_type].some(value => value.toLowerCase().includes(query))
  );

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Jurnal Umum</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="erp-btn erp-btn-secondary" onClick={loadJournals} disabled={loading}>
            <RefreshCw size={13} className={loading ? "erp-spin" : ""} />
            <span>Muat ulang</span>
          </button>
          {canReadRecurring && <Link href="/finance/recurring-journals" className="erp-btn">Jurnal Berulang</Link>}
          {canReadPostings && <Link href="/finance/source-postings" className="erp-btn">Jurnal Operasional</Link>}
          {(access.canCreate || legacyAccess.canCreate) && (
            <button type="button" className="erp-btn erp-btn-primary" onClick={() => void openManualJournal()} disabled={loading}>
              <Plus size={13} />
              Buat jurnal
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {error && (
            <div className="erp-card" style={{ padding: "12px 16px", borderLeft: "4px solid var(--danger)", color: "var(--danger)", background: "var(--danger-light)", fontSize: 13 }}>
              {error}
            </div>
          )}

          {notice && <p className="erp-hint" role="status">{notice}</p>}
          {formError && !isManualModalOpen && !isDetailOpen && <p className="erp-hint" role="alert">{formError}</p>}
          {/* Date Range Filter Card */}
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-sub)" }}>Dari Tanggal:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="erp-input font-mono"
                  style={{ width: 140 }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-sub)" }}>Sampai Tanggal:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="erp-input font-mono"
                  style={{ width: 140 }}
                />
              </div>

              <input type="search" className="erp-input" aria-label="Cari jurnal" placeholder="No. voucher atau memo" value={search}
                onChange={event => setSearch(event.target.value)} style={{ width: 220 }} />
              <button type="button" className="erp-btn erp-btn-secondary" disabled={loading} onClick={loadJournals}>Terapkan periode</button>
            </div>
          </div>

          {/* Journal Ledger Table */}
          <div className="erp-card" style={{ overflow: "hidden" }}>
            <div className="erp-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div className="erp-card-label">
                <FileText size={16} style={{ color: "var(--brand)" }} />
                Daftar Jurnal
              </div>
              <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                {filteredJournals.length} voucher
              </div>
            </div>

            {loading ? (
              <div style={{ padding: 48, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <RefreshCw size={24} className="erp-spin" style={{ color: "var(--brand)" }} />
                <span style={{ fontSize: 13, color: "var(--text-sub)" }}>Memuat buku besar jurnal...</span>
              </div>
            ) : filteredJournals.length === 0 ? (
              <div style={{ padding: 48, textAlign: "center", fontSize: 13, color: "var(--text-sub)" }}>
                Tidak ada jurnal yang sesuai dengan filter.
              </div>
            ) : (
              <FinanceGrid rows={filteredJournals} label="Daftar Jurnal" filterKey={JSON.stringify([search, startDate, endDate])}>
                {pageRows => (
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>No. Voucher & Tanggal</th>
                        <th>Modul / Ref</th>
                        <th>Keterangan / Memo</th>
                        <th style={{ textAlign: "right" }}>Total Debit (Rp)</th>
                        <th style={{ textAlign: "right" }}>Total Kredit (Rp)</th>
                        <th style={{ textAlign: "center" }}>Status</th>
                        <th style={{ textAlign: "center" }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((entry) => {
                        const totalDebitVal = entry.lines.reduce((acc: number, l: any) => acc + (parseFloat(l.debit) || 0), 0);
                        const totalCreditVal = entry.lines.reduce((acc: number, l: any) => acc + (parseFloat(l.credit) || 0), 0);
                        return (
                          <tr
                            key={entry.id}
                            onClick={() => { setSelectedJournal(entry); setIsDetailOpen(true); }}
                            style={{ cursor: "pointer" }}
                          >
                            <td>
                              <div style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--brand)" }}>
                                {entry.voucher_number}
                              </div>
                              <div style={{ fontSize: 11, color: "var(--text-sub)", fontFamily: "monospace" }}>
                                {entry.voucher_date}
                              </div>
                            </td>

                            <td>
                              <span className="chip chip-info font-mono">
                                {entry.reference_type}
                              </span>
                            </td>

                            <td style={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              <div style={{ fontWeight: 500, color: "var(--text-main)" }}>{entry.memo || "-"}</div>
                              {entry.entry_hash && (
                                <div style={{ fontSize: 10, color: "var(--text-faint)", fontFamily: "monospace", display: "flex", alignItems: "center", gap: 3 }}>
                                  <Hash size={10} />
                                  <span>{entry.entry_hash.slice(0, 16)}...</span>
                                </div>
                              )}
                            </td>

                            <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700 }}>
                              Rp {totalDebitVal.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                            </td>

                            <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700 }}>
                              Rp {totalCreditVal.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                            </td>

                            <td style={{ textAlign: "center" }}>
                              <span className={`chip ${entry.is_posted ? "chip-success" : "chip-warning"}`}>
                                {entry.is_posted ? "Terposting" : "Draf"}
                              </span>
                            </td>

                            <td style={{ textAlign: "center" }}>
                              <button
                                type="button"
                                className="erp-btn erp-btn-sm erp-btn-secondary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedJournal(entry);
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
                )}
              </FinanceGrid>
            )}
          </div>
        </div>
      </div>

      {/* MODAL: Input Jurnal Memorial Manual */}
      {isManualModalOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsManualModalOpen(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 1040, width: "min(1040px, 96vw)", maxHeight: "90vh" }}>
            <div className="erp-modal-header">
              <div>
                <div className="erp-modal-title">Formulir Jurnal Umum</div>
                <div style={{ fontSize: 11, color: "var(--text-sub)", marginTop: 2 }}>
                  Sistem Double-Entry Balancing & Verifikasi Posisi Akun Rekening
                </div>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsManualModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
              <div className="erp-modal-body" style={{ maxHeight: "72vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}>

                {/* Quick Templates Bar */}
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "8px 12px", background: "var(--surface-hover)", borderRadius: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 700, color: "var(--text-sub)", textTransform: "uppercase" }}>
                    <Sparkles size={13} style={{ color: "var(--brand)" }} />
                    Template Cepat:
                  </div>
                  <button
                    type="button"
                    onClick={() => applyTemplate("penyusutan")}
                    className="erp-btn erp-btn-sm"
                    style={{ fontSize: 11, padding: "3px 8px" }}
                  >
                    ⚡ Penyusutan Aset Tetap
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate("sewa")}
                    className="erp-btn erp-btn-sm"
                    style={{ fontSize: 11, padding: "3px 8px" }}
                  >
                    ⚡ Amortisasi Sewa Dimuka
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate("gaji")}
                    className="erp-btn erp-btn-sm"
                    style={{ fontSize: 11, padding: "3px 8px" }}
                  >
                    ⚡ Akrual Beban Gaji
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate("selisih_kas")}
                    className="erp-btn erp-btn-sm"
                    style={{ fontSize: 11, padding: "3px 8px" }}
                  >
                    ⚡ Koreksi Selisih Kas
                  </button>
                </div>

                {/* Voucher Meta Info */}
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Tanggal Transaksi *</label>
                    <input
                      type="date"
                      required
                      value={manualForm.voucher_date}
                      onChange={(e) => setManualForm({ ...manualForm, voucher_date: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>

                  <div className="erp-field" style={{ gridColumn: "span 2" }}>
                    <label className="erp-label">Keterangan / Memo Transaksi *</label>
                    <input
                      type="text"
                      required
                      placeholder="cth. Penyesuaian Beban Sewa Kantor Periode Bulan Ini"
                      value={manualForm.memo}
                      onChange={(e) => setManualForm({ ...manualForm, memo: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                </div>

                <BranchField value={manualForm.branch_id} onChange={branch_id => setManualForm({ ...manualForm, branch_id })} />

                {/* Spreadsheet Grid Lines */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span className="erp-card-label" style={{ margin: 0 }}>Rincian Baris Jurnal</span>
                      <span style={{ fontSize: 11, color: "var(--text-sub)" }}>
                        ({manualForm.lines.length} baris akun • Minimal 2 baris)
                      </span>
                    </div>

                    <div style={{ display: "flex", gap: 8 }}>
                      {diffAbs > 0.0001 && (
                        <button
                          type="button"
                          onClick={handleAutoBalance}
                          className="erp-btn erp-btn-sm"
                          style={{
                            background: "var(--brand-light)",
                            color: "var(--brand)",
                            borderColor: "var(--brand)",
                            fontWeight: 600,
                            display: "flex",
                            alignItems: "center",
                            gap: 5
                          }}
                          title="Seimbangkan otomatis selisih debit dan kredit"
                        >
                          <Scale size={13} />
                          <span>Auto-Balance (+Rp {diffAbs.toLocaleString("id-ID", { minimumFractionDigits: 2 })})</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setManualForm({
                          ...manualForm,
                          lines: [
                            ...manualForm.lines,
                            {
                              id: `line_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                              account_id: "",
                              description: "",
                              position: "debit",
                              debit: "",
                              credit: ""
                            }
                          ]
                        })}
                        className="erp-btn erp-btn-sm erp-btn-secondary"
                      >
                        <Plus size={13} />
                        <span>Tambah Baris</span>
                      </button>
                    </div>
                  </div>

                  {/* Spreadsheet Table */}
                  <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface)" }}>
                    <table className="erp-table erp-table-compact" style={{ margin: 0 }}>
                      <thead>
                        <tr style={{ background: "var(--surface-hover)" }}>
                          <th style={{ width: 36, textAlign: "center" }}>#</th>
                          <th style={{ minWidth: 280 }}>Akun Buku Besar (COA) *</th>
                          <th style={{ minWidth: 180 }}>Keterangan / Uraian Baris</th>
                          <th style={{ width: 130, textAlign: "center" }}>Posisi Akun</th>
                          <th style={{ width: 140, textAlign: "right" }}>Debit (Rp)</th>
                          <th style={{ width: 140, textAlign: "right" }}>Kredit (Rp)</th>
                          <th style={{ width: 70, textAlign: "center" }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {manualForm.lines.map((line, idx) => {
                          const isDebit = line.position === "debit";
                          const isCredit = line.position === "credit";
                          return (
                            <tr key={line.id || idx}>
                              <td style={{ textAlign: "center", fontWeight: 700, color: "var(--text-sub)", fontSize: 11 }}>
                                {idx + 1}
                              </td>

                              {/* Select2 Searchable Account */}
                              <td style={{ minWidth: 280 }}>
                                <Select2
                                  value={line.account_id}
                                  onChange={(val) => handleAccountChange(idx, val)}
                                  options={accountOptions}
                                  placeholder="-- Cari Akun (Kode / Nama) --"
                                  searchPlaceholder="Ketik kode (1110..) atau nama..."
                                  size="sm"
                                  allowClear
                                />
                              </td>

                              {/* Row Memo */}
                              <td>
                                <input
                                  type="text"
                                  placeholder={manualForm.memo || "Keterangan baris"}
                                  value={line.description}
                                  onChange={(e) => {
                                    const updated = [...manualForm.lines];
                                    updated[idx].description = e.target.value;
                                    setManualForm({ ...manualForm, lines: updated });
                                  }}
                                  className="erp-input"
                                  style={{ height: 28, fontSize: 12 }}
                                />
                              </td>

                              {/* Position Toggle: Debit vs Kredit */}
                              <td style={{ textAlign: "center" }}>
                                <div style={{ display: "inline-flex", borderRadius: 6, border: "1px solid var(--border)", overflow: "hidden", height: 28 }}>
                                  <button
                                    type="button"
                                    onClick={() => setLinePosition(idx, "debit")}
                                    title="Tetapkan posisi Debit (Kredit otomatis dinonaktifkan)"
                                    style={{
                                      padding: "0 8px",
                                      fontSize: 10,
                                      fontWeight: 700,
                                      border: "none",
                                      background: isDebit ? "var(--brand)" : "transparent",
                                      color: isDebit ? "#ffffff" : "var(--text-sub)",
                                      cursor: "pointer",
                                      transition: "background 0.15s"
                                    }}
                                  >
                                    Debit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setLinePosition(idx, "credit")}
                                    title="Tetapkan posisi Kredit (Debit otomatis dinonaktifkan)"
                                    style={{
                                      padding: "0 8px",
                                      fontSize: 10,
                                      fontWeight: 700,
                                      border: "none",
                                      borderLeft: "1px solid var(--border)",
                                      background: isCredit ? "#7c3aed" : "transparent",
                                      color: isCredit ? "#ffffff" : "var(--text-sub)",
                                      cursor: "pointer",
                                      transition: "background 0.15s"
                                    }}
                                  >
                                    Kredit
                                  </button>
                                </div>
                              </td>

                              {/* Debit Input (Disabled if Kredit active) */}
                              <td>
                                <input
                                  type="number"
                                  step="0.01"
                                  placeholder={isDebit ? "0.00" : "Non-aktif"}
                                  disabled={!isDebit}
                                  value={isDebit ? line.debit : ""}
                                  onChange={(e) => {
                                    const updated = [...manualForm.lines];
                                    updated[idx].debit = e.target.value;
                                    updated[idx].credit = "";
                                    setManualForm({ ...manualForm, lines: updated });
                                  }}
                                  className="erp-input font-mono"
                                  style={{
                                    height: 28,
                                    fontSize: 12,
                                    textAlign: "right",
                                    background: !isDebit ? "var(--surface-hover)" : "var(--surface)",
                                    opacity: !isDebit ? 0.45 : 1,
                                    cursor: !isDebit ? "not-allowed" : "text",
                                    borderColor: isDebit && parseFloat(line.debit) > 0 ? "var(--brand)" : undefined
                                  }}
                                />
                              </td>

                              {/* Credit Input (Disabled if Debit active) */}
                              <td>
                                <input
                                  type="number"
                                  step="0.01"
                                  placeholder={isCredit ? "0.00" : "Non-aktif"}
                                  disabled={!isCredit}
                                  value={isCredit ? line.credit : ""}
                                  onChange={(e) => {
                                    const updated = [...manualForm.lines];
                                    updated[idx].credit = e.target.value;
                                    updated[idx].debit = "";
                                    setManualForm({ ...manualForm, lines: updated });
                                  }}
                                  className="erp-input font-mono"
                                  style={{
                                    height: 28,
                                    fontSize: 12,
                                    textAlign: "right",
                                    background: !isCredit ? "var(--surface-hover)" : "var(--surface)",
                                    opacity: !isCredit ? 0.45 : 1,
                                    cursor: !isCredit ? "not-allowed" : "text",
                                    borderColor: isCredit && parseFloat(line.credit) > 0 ? "#7c3aed" : undefined
                                  }}
                                />
                              </td>

                              {/* Row Actions */}
                              <td style={{ textAlign: "center" }}>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
                                  <button
                                    type="button"
                                    onClick={() => flipLinePosition(idx)}
                                    title="Tukar Posisi (Debit ⇄ Kredit)"
                                    className="erp-btn-icon"
                                    style={{ width: 26, height: 26 }}
                                  >
                                    <ArrowLeftRight size={12} />
                                  </button>
                                  {manualForm.lines.length > 2 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = manualForm.lines.filter((_, i) => i !== idx);
                                        setManualForm({ ...manualForm, lines: updated });
                                      }}
                                      className="erp-btn-icon erp-btn-icon-danger"
                                      style={{ width: 26, height: 26 }}
                                      title="Hapus baris"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Double-Entry Balance Indicator */}
                <div
                  className="erp-card"
                  style={{
                    padding: "12px 16px",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    background: isBalanced ? "var(--success-light)" : "var(--danger-light)",
                    borderColor: isBalanced ? "var(--success)" : "var(--danger)"
                  }}
                >
                  <div style={{ display: "flex", gap: 20, fontSize: 12, fontFamily: "monospace" }}>
                    <div>
                      <span style={{ color: "var(--text-sub)" }}>Total Debit: </span>
                      <strong style={{ color: "var(--text-main)", fontSize: 13 }}>
                        Rp {totalDebit.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "var(--text-sub)" }}>Total Kredit: </span>
                      <strong style={{ color: "var(--text-main)", fontSize: 13 }}>
                        Rp {totalCredit.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "var(--text-sub)" }}>Selisih: </span>
                      <strong style={{ color: isBalanced ? "var(--success)" : "var(--danger)", fontSize: 13 }}>
                        Rp {diffAbs.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </strong>
                    </div>
                  </div>

                  <div>
                    {isBalanced ? (
                      <span className="chip chip-success" style={{ fontSize: 11, padding: "4px 8px" }}>
                        <CheckCircle2 size={13} style={{ marginRight: 5 }} />
                        Saldo Seimbang (Double-Entry Balance 100%)
                      </span>
                    ) : (
                      <span className="chip chip-danger" style={{ fontSize: 11, padding: "4px 8px" }}>
                        <AlertCircle size={13} style={{ marginRight: 5 }} />
                        Tidak Seimbang: Selisih Rp {diffAbs.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {formError && <p className="erp-hint" role="alert" style={{ padding: "0 16px" }}>{formError}</p>}
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn erp-btn-secondary" disabled={saving} onClick={() => setIsManualModalOpen(false)}>
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!isBalanced || saving}
                  className="erp-btn erp-btn-primary"
                  title={!isBalanced ? "Total Debit dan Kredit harus seimbang sebelum disimpan" : undefined}
                >
                  {saving ? "Menyimpan…" : "Simpan jurnal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Detail Journal & Reversal */}
      {isDetailOpen && selectedJournal && (
        <div className="erp-modal-overlay" onClick={() => setIsDetailOpen(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div className="erp-modal-header">
              <div>
                <div className="erp-modal-title font-mono">{selectedJournal.voucher_number}</div>
                <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                  Tanggal: {selectedJournal.voucher_date} • Ref: {selectedJournal.reference_type}
                </div>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsDetailOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ maxHeight: "60vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 13, color: "var(--text-main)" }}>
                <strong>Memo:</strong> {selectedJournal.memo || "-"}
              </div>
              {branches.length > 1 && (
                <div style={{ fontSize: 13, color: "var(--text-main)" }}>
                  <strong>Cabang:</strong> {branches.find(branch => branch.id === selectedJournal.branch_id)?.name
                    ?? (selectedJournal.lines.some((line: any) => line.branch_id) ? "Dibagi ke beberapa cabang" : "Belum ditentukan")}
                </div>
              )}

              {selectedJournal.entry_hash && (
                <div className="erp-card" style={{ padding: "8px 12px", fontFamily: "monospace", fontSize: 11, color: "var(--text-sub)", wordBreak: "break-all", background: "var(--surface-hover)" }}>
                  SHA-256 Hash: {selectedJournal.entry_hash}
                </div>
              )}

              <div className="erp-card" style={{ overflow: "hidden" }}>
                <table className="erp-table erp-table-compact">
                  <thead>
                    <tr>
                      <th>Akun</th>
                      <th>Keterangan</th>
                      <th style={{ textAlign: "right" }}>Debit (Rp)</th>
                      <th style={{ textAlign: "right" }}>Kredit (Rp)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedJournal.lines.map((l: any) => (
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

            {formError && <p className="erp-hint" role="alert" style={{ padding: "0 16px" }}>{formError}</p>}
            <div className="erp-modal-footer" style={{ display: "flex", justifyContent: "space-between" }}>
              {(access.canUpdate || legacyAccess.canUpdate || access.canCreate || legacyAccess.canCreate) &&
                selectedJournal.is_posted && selectedJournal.reference_type !== "REVERSAL" ? (
                <button
                  type="button"
                  disabled={reversalLoading}
                  onClick={handleReverseJournal}
                  className="erp-btn erp-btn-danger"
                >
                  <ArrowRightLeft size={13} />
                  <span>{reversalLoading ? "Memproses..." : "Terbitkan Jurnal Pembalik (Reverse)"}</span>
                </button>
              ) : <div />}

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

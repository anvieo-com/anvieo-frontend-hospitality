"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  CheckSquare, RefreshCw, CheckCircle2, AlertCircle, ArrowLeft,
  Calendar, Building, DollarSign, Scale, FileText, Check
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function RekonsiliasiPage() {
  const [liquidAccounts, setLiquidAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form State
  const [reconForm, setReconForm] = useState({
    bank_account_id: "",
    statement_date: new Date().toISOString().split("T")[0],
    statement_ending_balance: "",
  });

  const [reconResult, setReconResult] = useState<any | null>(null);

  useEffect(() => {
    loadAccounts();
  }, []);

  async function loadAccounts() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [liquid, journals, coaTree] = await Promise.all([
        api.listCashBankAccounts(),
        api.listJournals(),
        api.getCoaTree(),
      ]);

      // Calculate dynamic balances from ledger
      const balanceMap: Record<string, number> = {};
      (journals || []).forEach((j: any) => {
        (j.lines || []).forEach((l: any) => {
          if (!balanceMap[l.account_id]) balanceMap[l.account_id] = 0;
          balanceMap[l.account_id] += (parseFloat(l.debit) || 0) - (parseFloat(l.credit) || 0);
        });
      });

      const merged = liquid.map((acc: any) => ({
        ...acc,
        balance: balanceMap[acc.id] ?? 0,
      }));

      setLiquidAccounts(merged);
      if (merged.length > 0 && !reconForm.bank_account_id) {
        setReconForm((p) => ({ ...p, bank_account_id: merged[0].id }));
      }
    } catch (err: any) {
      setErrorMessage("Gagal memuat data akun bank: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  // Selected Bank Account
  const selectedAccount = useMemo(() => {
    return liquidAccounts.find((a) => a.id === reconForm.bank_account_id) || null;
  }, [liquidAccounts, reconForm.bank_account_id]);

  // Select2 Options
  const liquidOptions: Select2Option[] = useMemo(() => {
    return liquidAccounts.map((a) => ({
      value: a.id,
      label: `${a.account_code} - ${a.account_name}`,
      subLabel: `Saldo Buku: Rp ${(a.balance || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}`,
      badge: "KAS/BANK",
      badgeClass: "chip chip-info",
    }));
  }, [liquidAccounts]);

  // Calculations
  const bookBalance = selectedAccount?.balance || 0;
  const statementBalance = parseFloat(reconForm.statement_ending_balance) || 0;
  const diff = Math.abs(bookBalance - statementBalance);
  const isMatched = reconForm.statement_ending_balance !== "" && diff < 0.0001;

  async function handleReconcileSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reconForm.bank_account_id) {
      alert("Pilih rekening bank yang akan direkonsiliasi!");
      return;
    }
    if (reconForm.statement_ending_balance === "") {
      alert("Masukkan saldo akhir rekening koran bank!");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.reconcileBank({
        bank_account_id: reconForm.bank_account_id,
        statement_date: reconForm.statement_date,
        statement_ending_balance: statementBalance,
      });
      setReconResult(res);
      alert(res.message || "Rekonsiliasi bank berhasil diproses!");
      loadAccounts();
    } catch (err: any) {
      alert("Gagal memproses rekonsiliasi: " + err.message);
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
                <CheckSquare size={16} />
              </div>
              Rekonsiliasi Bank Otomatis
            </div>
            <div className="erp-topbar-sub">Pencocokan Saldo Buku Besar dengan Mutasi Rekening Koran Bank</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="erp-btn erp-btn-secondary" onClick={loadAccounts} disabled={loading}>
            <RefreshCw size={13} className={loading ? "erp-spin" : ""} />
            <span>Refresh</span>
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

          {/* Form Card */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-main)", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
              <Scale size={16} style={{ color: "var(--brand)" }} />
              Parameter Rekonsiliasi Rekening Koran
            </div>

            <form onSubmit={handleReconcileSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
                <div className="erp-field">
                  <label className="erp-label">Pilih Rekening Bank yang Direkonsiliasi *</label>
                  <Select2
                    value={reconForm.bank_account_id}
                    onChange={(val) => {
                      setReconForm({ ...reconForm, bank_account_id: val });
                      setReconResult(null);
                    }}
                    options={liquidOptions}
                    placeholder="-- Pilih Rekening Bank --"
                    searchPlaceholder="Cari akun bank..."
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Tanggal Cut-Off Rekening Koran *</label>
                  <input
                    type="date"
                    required
                    value={reconForm.statement_date}
                    onChange={(e) => setReconForm({ ...reconForm, statement_date: e.target.value })}
                    className="erp-input font-mono"
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Saldo Akhir Rekening Koran (Bank Statement) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={reconForm.statement_ending_balance}
                    onChange={(e) => setReconForm({ ...reconForm, statement_ending_balance: e.target.value })}
                    className="erp-input font-mono font-bold"
                    style={{ fontSize: 14 }}
                  />
                </div>
              </div>

              {/* Comparison Metric Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginTop: 4 }}>
                <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                  <div style={{ fontSize: 11, color: "var(--text-sub)", fontWeight: 600, textTransform: "uppercase" }}>Saldo Buku Besar (Book Balance)</div>
                  <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "monospace", color: "var(--text-main)", marginTop: 4 }}>
                    Rp {bookBalance.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Saldo tercatat pada pembukuan ANVIEO</div>
                </div>

                <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                  <div style={{ fontSize: 11, color: "var(--text-sub)", fontWeight: 600, textTransform: "uppercase" }}>Saldo Rekening Koran (Statement)</div>
                  <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "monospace", color: "var(--brand)", marginTop: 4 }}>
                    Rp {statementBalance.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 2 }}>Saldo menurut mutasi fisik pihak bank</div>
                </div>

                <div
                  className="erp-card"
                  style={{
                    padding: 14,
                    background: isMatched ? "var(--success-light)" : "var(--danger-light)",
                    borderColor: isMatched ? "var(--success)" : "var(--danger)",
                  }}
                >
                  <div style={{ fontSize: 11, color: "var(--text-sub)", fontWeight: 600, textTransform: "uppercase" }}>Selisih Rekonsiliasi (Variance)</div>
                  <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "monospace", color: isMatched ? "var(--success)" : "var(--danger)", marginTop: 4 }}>
                    Rp {diff.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                  </div>
                  <div style={{ fontSize: 11, marginTop: 2 }}>
                    {isMatched ? (
                      <span style={{ color: "var(--success)", fontWeight: 600 }}>✓ Saldo Kliring Seimbang 100%</span>
                    ) : (
                      <span style={{ color: "var(--danger)", fontWeight: 600 }}>⚠ Perlu Penyesuaian Selisih</span>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
                <button
                  type="submit"
                  disabled={submitting || reconForm.statement_ending_balance === ""}
                  className="erp-btn erp-btn-primary"
                  style={{ minWidth: 200, height: 38 }}
                >
                  {submitting ? "Memproses..." : "Eksekusi Rekonsiliasi Bank"}
                </button>
              </div>
            </form>
          </div>

          {/* Result or Outstanding Table */}
          {reconResult && (
            <div className="erp-card" style={{ padding: 18, borderLeft: "4px solid var(--success)", background: "var(--success-light)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 700, color: "var(--success)" }}>
                <CheckCircle2 size={18} />
                <span>Hasil Eksekusi Rekonsiliasi: {reconResult.status}</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text-main)", marginTop: 6 }}>
                {reconResult.message || "Seluruh mutasi telah dicocokkan dengan audit trail tercatat."}
              </div>
            </div>
          )}

          {/* Guide Card */}
          <div className="erp-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-main)", marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
              <FileText size={15} style={{ color: "var(--brand)" }} />
              Petunjuk Rekonsiliasi Bank SAK & Standar Keuangan
            </div>
            <div style={{ fontSize: 12, color: "var(--text-sub)", lineHeight: 1.6, display: "flex", flexDirection: "column", gap: 6 }}>
              <div>• <strong>Setoran Dalam Perjalanan (Deposit in Transit):</strong> Jika dana telah disetor ke bank namun belum tercetak di rekening koran, buat Bukti Kas Masuk (BKM) atau tunggu kliring perbankan.</div>
              <div>• <strong>Cek Beredar (Outstanding Checks):</strong> Pembayaran kas yang telah dibukukan via Bukti Kas Keluar (BKK) namun penerima belum mencairkannya di bank.</div>
              <div>• <strong>Jasa Giro & Biaya Administrasi:</strong> Jika bank mendebit biaya admin atau mengkredit bunga bank, catat transaksi penyesuaian melalui menu <strong>Kas Keluar (BKK)</strong> atau <strong>Kas Masuk (BKM)</strong>.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

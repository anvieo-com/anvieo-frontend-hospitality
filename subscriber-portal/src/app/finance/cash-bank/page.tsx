"use client";

import React, { useState, useEffect, Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Wallet, ArrowDownRight, ArrowUpRight, ArrowLeftRight, CheckCircle2,
  Plus, Trash2, CheckSquare, AlertCircle, ArrowRight, X, RefreshCw,
  Search, Building, CreditCard, DollarSign
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

interface LiquidAccount {
  id: string;
  account_code: string;
  account_name: string;
  normal_balance: string;
  balance?: number;
}

interface TransactionItem {
  id: string;
  voucher_number: string;
  voucher_date: string;
  description: string;
  total_debit: number;
  total_credit: number;
  is_posted: boolean;
}

function CashBankContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams ? searchParams.get("tab") || searchParams.get("action") : null;

  // Active Modals: null | "DEPOSIT" | "PAYMENT" | "TRANSFER" | "RECONCILE" | "CREATE_ACCOUNT"
  const [activeModal, setActiveModal] = useState<"DEPOSIT" | "PAYMENT" | "TRANSFER" | "RECONCILE" | "CREATE_ACCOUNT" | null>(null);

  useEffect(() => {
    if (tabParam) {
      const p = tabParam.toUpperCase();
      if (["DEPOSIT", "PAYMENT", "TRANSFER", "RECONCILE"].includes(p)) {
        setActiveModal(p as any);
      }
    }
  }, [tabParam]);

  const [liquidAccounts, setLiquidAccounts] = useState<LiquidAccount[]>([]);
  const [allAccounts, setAllAccounts] = useState<any[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Search & Filters for Transactions Table
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | "BKM" | "BKK" | "TRF">("ALL");

  // Deposit Form State (Kas Masuk)
  const [depositForm, setDepositForm] = useState({
    deposit_account_id: "",
    voucher_date: new Date().toISOString().split("T")[0],
    payer: "",
    memo: "Penerimaan Pendapatan / Kas Masuk",
    items: [{ id: "item_0", account_id: "", amount: "", description: "" }],
  });

  // Payment Form State (Kas Keluar)
  const [paymentForm, setPaymentForm] = useState({
    payment_account_id: "",
    voucher_date: new Date().toISOString().split("T")[0],
    payee: "",
    memo: "Pembayaran Beban Operasional",
    items: [{ id: "item_0", account_id: "", amount: "", description: "" }],
  });

  // Transfer Form State
  const [transferForm, setTransferForm] = useState({
    from_account_id: "",
    to_account_id: "",
    amount: "",
    voucher_date: new Date().toISOString().split("T")[0],
    memo: "Transfer Dana Kas/Bank Antar Rekening",
  });

  // Reconcile State
  const [reconForm, setReconForm] = useState({
    bank_account_id: "",
    statement_date: new Date().toISOString().split("T")[0],
    statement_ending_balance: "",
  });
  const [reconResult, setReconResult] = useState<any | null>(null);

  // Create Account State (CRUD Akun Kas/Bank Baru)
  const [accountForm, setAccountForm] = useState({
    account_code: "",
    account_name: "",
    account_type: "BANK", // "KAS" | "BANK"
  });

  const liquidOptions: Select2Option[] = useMemo(() => {
    return liquidAccounts.map((a) => ({
      value: a.id,
      label: `${a.account_code} - ${a.account_name}`,
      subLabel: `Saldo: Rp ${(a.balance || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}`,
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
          subLabel: `${a.classification || "Umum"} • Saldo Normal: ${isCredit ? "KREDIT" : "DEBIT"}`,
          badge: a.classification || (isCredit ? "KREDIT" : "DEBIT"),
          badgeClass: isCredit ? "chip chip-purple" : "chip chip-info",
        };
      });
  }, [allAccounts]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [liquid, all, jList, tb] = await Promise.all([
        api.getCashBankAccounts().catch(() => []),
        api.listAccounts().catch(() => []),
        api.listJournals().catch(() => []),
        api.getTrialBalance(new Date().toISOString().split("T")[0]).catch(() => ({ items: [] })),
      ]);

      // Merge ending balances from trial balance if available
      const balanceMap: Record<string, number> = {};
      if (tb && Array.isArray(tb.items)) {
        for (const it of tb.items) {
          balanceMap[it.account_id] = parseFloat(it.ending_balance) || 0;
        }
      }

      const mergedLiquid = (liquid || []).map((acc: any) => ({
        ...acc,
        balance: balanceMap[acc.id] ?? 0,
      }));

      setLiquidAccounts(mergedLiquid);
      setAllAccounts(all || []);

      if (mergedLiquid.length > 0) {
        setDepositForm((p) => ({ ...p, deposit_account_id: p.deposit_account_id || mergedLiquid[0].id }));
        setPaymentForm((p) => ({ ...p, payment_account_id: p.payment_account_id || mergedLiquid[0].id }));
        if (mergedLiquid.length > 1) {
          setTransferForm((p) => ({
            ...p,
            from_account_id: p.from_account_id || mergedLiquid[0].id,
            to_account_id: p.to_account_id || mergedLiquid[1].id,
          }));
        }
        setReconForm((p) => ({ ...p, bank_account_id: p.bank_account_id || mergedLiquid[0].id }));
      }

      // Filter recent transactions
      const filteredJournals = (jList || []).filter((j: any) =>
        j.voucher_number?.startsWith("BKM") ||
        j.voucher_number?.startsWith("BKK") ||
        j.voucher_number?.startsWith("TRF")
      );
      setRecentTransactions(filteredJournals);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data kas & bank: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  // Pre-fill and open modals from account cards
  function openDepositFor(accountId: string) {
    setDepositForm((p) => ({ ...p, deposit_account_id: accountId }));
    setActiveModal("DEPOSIT");
    setSuccessMessage(null);
    setErrorMessage(null);
  }

  function openPaymentFor(accountId: string) {
    setPaymentForm((p) => ({ ...p, payment_account_id: accountId }));
    setActiveModal("PAYMENT");
    setSuccessMessage(null);
    setErrorMessage(null);
  }

  function openTransferFor(fromAccountId: string) {
    const toAcc = liquidAccounts.find((a) => a.id !== fromAccountId);
    setTransferForm((p) => ({
      ...p,
      from_account_id: fromAccountId,
      to_account_id: toAcc ? toAcc.id : p.to_account_id,
    }));
    setActiveModal("TRANSFER");
    setSuccessMessage(null);
    setErrorMessage(null);
  }

  function openReconcileFor(accountId: string) {
    setReconForm((p) => ({ ...p, bank_account_id: accountId }));
    setReconResult(null);
    setActiveModal("RECONCILE");
    setSuccessMessage(null);
    setErrorMessage(null);
  }

  // Deposit Submit (Kas Masuk BKM)
  async function handleDepositSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setActionLoading(true);

    try {
      const payloadItems = depositForm.items.map((it) => ({
        account_id: it.account_id,
        amount: parseFloat(it.amount) || 0,
        description: it.description || depositForm.memo,
      }));

      const res = await api.createCashDeposit({
        deposit_account_id: depositForm.deposit_account_id,
        voucher_date: depositForm.voucher_date,
        payer: depositForm.payer || undefined,
        memo: depositForm.memo,
        items: payloadItems,
      });

      setSuccessMessage(`Bukti Kas Masuk #${res.voucher_number} berhasil dibukukan!`);
      setActiveModal(null);
      setDepositForm({
        deposit_account_id: liquidAccounts[0]?.id || "",
        voucher_date: new Date().toISOString().split("T")[0],
        payer: "",
        memo: "Penerimaan Pendapatan / Kas Masuk",
        items: [{ id: "item_0", account_id: "", amount: "", description: "" }],
      });
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyimpan voucher kas masuk.");
    } finally {
      setActionLoading(false);
    }
  }

  // Payment Submit (Kas Keluar BKK)
  async function handlePaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setActionLoading(true);

    try {
      const payloadItems = paymentForm.items.map((it) => ({
        account_id: it.account_id,
        amount: parseFloat(it.amount) || 0,
        description: it.description || paymentForm.memo,
      }));

      const res = await api.createCashPayment({
        payment_account_id: paymentForm.payment_account_id,
        voucher_date: paymentForm.voucher_date,
        payee: paymentForm.payee || undefined,
        memo: paymentForm.memo,
        items: payloadItems,
      });

      setSuccessMessage(`Bukti Kas Keluar #${res.voucher_number} berhasil dibukukan!`);
      setActiveModal(null);
      setPaymentForm({
        payment_account_id: liquidAccounts[0]?.id || "",
        voucher_date: new Date().toISOString().split("T")[0],
        payee: "",
        memo: "Pembayaran Beban Operasional",
        items: [{ id: "item_0", account_id: "", amount: "", description: "" }],
      });
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menyimpan voucher kas keluar.");
    } finally {
      setActionLoading(false);
    }
  }

  // Transfer Submit (Mutasi Antar Kas/Bank)
  async function handleTransferSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setActionLoading(true);

    if (transferForm.from_account_id === transferForm.to_account_id) {
      setErrorMessage("Rekening asal dan tujuan transfer tidak boleh sama.");
      setActionLoading(false);
      return;
    }

    try {
      const res = await api.createCashTransfer({
        from_account_id: transferForm.from_account_id,
        to_account_id: transferForm.to_account_id,
        amount: parseFloat(transferForm.amount) || 0,
        voucher_date: transferForm.voucher_date,
        memo: transferForm.memo,
      });

      setSuccessMessage(`Mutasi transfer kas #${res.voucher_number} berhasil dibukukan!`);
      setActiveModal(null);
      setTransferForm({
        from_account_id: liquidAccounts[0]?.id || "",
        to_account_id: liquidAccounts[1]?.id || "",
        amount: "",
        voucher_date: new Date().toISOString().split("T")[0],
        memo: "Transfer Dana Kas/Bank Antar Rekening",
      });
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal memproses transfer kas/bank.");
    } finally {
      setActionLoading(false);
    }
  }

  // Reconcile Submit
  async function handleReconcileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setActionLoading(true);

    try {
      const res = await api.reconcileBank({
        bank_account_id: reconForm.bank_account_id,
        statement_date: reconForm.statement_date,
        statement_ending_balance: parseFloat(reconForm.statement_ending_balance) || 0,
        cleared_line_ids: [],
      });
      setReconResult(res);
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menghitung rekonsiliasi.");
    } finally {
      setActionLoading(false);
    }
  }

  // Create Account Submit (CRUD Akun Baru)
  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setActionLoading(true);

    try {
      // Find parent 1-11000
      const parentAcc = allAccounts.find((a) => a.account_code === "1-11000");

      await api.createAccount({
        account_code: accountForm.account_code.trim(),
        account_name: accountForm.account_name.trim(),
        classification: "ASSET",
        parent_id: parentAcc?.id || undefined,
        is_header: false,
        normal_balance: "DEBIT",
        currency: "IDR",
      });

      setSuccessMessage(`Akun ${accountForm.account_code} - ${accountForm.account_name} berhasil ditambahkan!`);
      setActiveModal(null);
      setAccountForm({ account_code: "", account_name: "", account_type: "BANK" });
      loadData();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menambahkan akun kas/bank.");
    } finally {
      setActionLoading(false);
    }
  }

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return recentTransactions.filter((tx) => {
      const isBKM = tx.voucher_number?.startsWith("BKM");
      const isBKK = tx.voucher_number?.startsWith("BKK");
      const isTRF = tx.voucher_number?.startsWith("TRF");

      if (filterType === "BKM" && !isBKM) return false;
      if (filterType === "BKK" && !isBKK) return false;
      if (filterType === "TRF" && !isTRF) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNum = tx.voucher_number?.toLowerCase().includes(q);
        const matchDesc = tx.description?.toLowerCase().includes(q);
        const matchDate = tx.voucher_date?.toLowerCase().includes(q);
        return matchNum || matchDesc || matchDate;
      }
      return true;
    });
  }, [recentTransactions, filterType, searchQuery]);

  // Total balance summary
  const totalLiquidBalance = useMemo(() => {
    return liquidAccounts.reduce((sum, a) => sum + (a.balance || 0), 0);
  }, [liquidAccounts]);

  return (
    <div className="erp-page">
      {/* Topbar: Fixed Header without tabs, using direct CRUD & Operational Action Buttons */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Kas & Bank Operasional</div>
          <div className="erp-topbar-sub">
            Buku Pembantu Kas, Rekening Bank, Penerimaan (BKM), Pengeluaran (BKK), Transfer & Rekonsiliasi
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button
            onClick={() => { setActiveModal("CREATE_ACCOUNT"); setSuccessMessage(null); setErrorMessage(null); }}
            className="erp-btn erp-btn-secondary"
            title="Tambah Akun Kas/Bank Baru"
          >
            <Plus size={13} />
            <span>Tambah Akun</span>
          </button>

          <Link
            href="/finance/cash-bank/rekonsiliasi"
            className="erp-btn erp-btn-secondary"
            title="Buka Halaman Rekonsiliasi Bank"
          >
            <CheckSquare size={13} style={{ color: "#8b5cf6" }} />
            <span>Rekonsiliasi Bank</span>
          </Link>

          <Link
            href="/finance/cash-bank/transfer"
            className="erp-btn erp-btn-secondary"
            title="Buka Halaman Transfer Kas/Bank"
          >
            <ArrowLeftRight size={13} style={{ color: "var(--brand)" }} />
            <span>Transfer Dana</span>
          </Link>

          <Link
            href="/finance/cash-bank/kas-keluar"
            className="erp-btn erp-btn-danger"
            title="Buka Halaman Pengeluaran Kas (BKK)"
          >
            <ArrowUpRight size={13} />
            <span>+ Kas Keluar (BKK)</span>
          </Link>

          <Link
            href="/finance/cash-bank/kas-masuk"
            className="erp-btn erp-btn-primary"
            title="Buka Halaman Penerimaan Kas (BKM)"
          >
            <ArrowDownRight size={13} />
            <span>+ Kas Masuk (BKM)</span>
          </Link>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Notifications */}
          {successMessage && (
            <div className="erp-card" style={{ padding: "12px 16px", borderLeft: "4px solid var(--success)", color: "var(--success)", background: "var(--success-light)", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <CheckCircle2 size={16} />
                <span>{successMessage}</span>
              </div>
              <button className="erp-btn-icon-sm" onClick={() => setSuccessMessage(null)} aria-label="Tutup notifikasi">
                <X size={13} />
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="erp-card" style={{ padding: "12px 16px", borderLeft: "4px solid var(--danger)", color: "var(--danger)", background: "var(--danger-light)", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <AlertCircle size={16} />
                <span>{errorMessage}</span>
              </div>
              <button className="erp-btn-icon-sm" onClick={() => setErrorMessage(null)} aria-label="Tutup notifikasi">
                <X size={13} />
              </button>
            </div>
          )}

          {/* SECTION 1: DAFTAR REKENING KAS & BANK OPERASIONAL (GRID CARDS) */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <div className="erp-card-label">
                  <Wallet size={16} style={{ color: "var(--brand)" }} />
                  Daftar Rekening Kas & Bank Aktif
                </div>
                <p style={{ fontSize: 12, color: "var(--text-sub)", margin: "4px 0 0" }}>
                  Buku kas pembantu dan rekening giro/operasional yang digunakan dalam transaksi harian.
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 11, color: "var(--text-sub)", textTransform: "uppercase", fontWeight: 700 }}>
                    Total Saldo Likuid
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", color: "var(--text-main)" }}>
                    Rp {totalLiquidBalance.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                  </div>
                </div>

                <button className="erp-btn erp-btn-secondary erp-btn-sm" onClick={loadData} disabled={loading} title="Segarkan Data">
                  <RefreshCw size={12} className={loading ? "erp-spin" : ""} />
                </button>
              </div>
            </div>

            {liquidAccounts.length === 0 ? (
              <div style={{ padding: 28, textAlign: "center", fontSize: 13, color: "var(--text-sub)", background: "var(--surface-hover)", borderRadius: "var(--radius)" }}>
                Belum ada akun kas atau bank terdaftar. Silakan klik tombol <strong>"Tambah Akun"</strong> di atas.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
                {liquidAccounts.map((acc) => {
                  const isBank = acc.account_name.toLowerCase().includes("bank") || acc.account_code.startsWith("1-1101") || acc.account_code.startsWith("1-1102");
                  return (
                    <div
                      key={acc.id}
                      className="erp-card"
                      style={{
                        padding: 16,
                        background: "var(--surface)",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        border: "1px solid var(--border)",
                        transition: "border-color 0.15s ease",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 6,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: isBank ? "var(--brand-light)" : "var(--success-light)",
                                color: isBank ? "var(--brand)" : "var(--success)",
                              }}
                            >
                              {isBank ? <Building size={16} /> : <Wallet size={16} />}
                            </div>
                            <div>
                              <div style={{ fontFamily: "monospace", fontSize: 11, fontWeight: 700, color: "var(--text-sub)" }}>
                                {acc.account_code}
                              </div>
                              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-main)", lineHeight: 1.2 }}>
                                {acc.account_name}
                              </div>
                            </div>
                          </div>
                          <span className="chip chip-success" style={{ fontSize: 10, padding: "1px 6px" }}>AKTIF</span>
                        </div>

                        <div style={{ marginTop: 12, padding: "8px 10px", background: "var(--surface-sunken)", borderRadius: "var(--radius)" }}>
                          <div style={{ fontSize: 10, textTransform: "uppercase", color: "var(--text-sub)", fontWeight: 700 }}>
                            Saldo Berjalan
                          </div>
                          <div style={{ fontSize: 15, fontWeight: 800, fontFamily: "monospace", color: "var(--text-main)", marginTop: 2 }}>
                            Rp {(acc.balance || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                          </div>
                        </div>
                      </div>

                      {/* Row Action Buttons per Account */}
                      <div style={{ display: "flex", gap: 6, marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="erp-btn erp-btn-sm erp-btn-secondary"
                          style={{ flex: 1, minWidth: 70, justifyContent: "center", fontSize: 11, padding: "4px 8px" }}
                          onClick={() => openDepositFor(acc.id)}
                          title="Setor Dana ke Akun Ini"
                        >
                          <ArrowDownRight size={11} style={{ color: "var(--success)" }} />
                          <span>Setor</span>
                        </button>

                        <button
                          type="button"
                          className="erp-btn erp-btn-sm erp-btn-secondary"
                          style={{ flex: 1, minWidth: 70, justifyContent: "center", fontSize: 11, padding: "4px 8px" }}
                          onClick={() => openPaymentFor(acc.id)}
                          title="Tarik Dana dari Akun Ini"
                        >
                          <ArrowUpRight size={11} style={{ color: "var(--danger)" }} />
                          <span>Tarik</span>
                        </button>

                        <button
                          type="button"
                          className="erp-btn erp-btn-sm erp-btn-secondary"
                          style={{ flex: 1, minWidth: 70, justifyContent: "center", fontSize: 11, padding: "4px 8px" }}
                          onClick={() => openTransferFor(acc.id)}
                          title="Transfer dari Akun Ini"
                        >
                          <ArrowLeftRight size={11} style={{ color: "var(--brand)" }} />
                          <span>Transfer</span>
                        </button>

                        {isBank && (
                          <button
                            type="button"
                            className="erp-btn erp-btn-sm erp-btn-secondary"
                            style={{ flex: 1, minWidth: 70, justifyContent: "center", fontSize: 11, padding: "4px 8px" }}
                            onClick={() => openReconcileFor(acc.id)}
                            title="Rekonsiliasi Bank"
                          >
                            <CheckSquare size={11} style={{ color: "#8b5cf6" }} />
                            <span>Rekon</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* SECTION 2: TABEL RIWAYAT MUTASI TRANSAKSI KAS & BANK TERAKHIR */}
          <div className="erp-card" style={{ overflow: "hidden" }}>
            <div className="erp-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <div>
                <div className="erp-card-label">
                  <CreditCard size={16} style={{ color: "var(--brand)" }} />
                  Riwayat Mutasi Kas & Bank Terakhir
                </div>
                <div style={{ fontSize: 11, color: "var(--text-sub)", marginTop: 2 }}>
                  Daftar transaksi BKM, BKK, dan Transfer yang telah dibukukan secara otomatis
                </div>
              </div>

              {/* Filter and Search Bar */}
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ display: "flex", background: "var(--surface-sunken)", padding: 2, borderRadius: "var(--radius)", border: "1px solid var(--border)" }}>
                  <button
                    type="button"
                    onClick={() => setFilterType("ALL")}
                    className={`erp-btn erp-btn-sm ${filterType === "ALL" ? "erp-btn-primary" : "erp-btn-secondary"}`}
                    style={{ border: "none", boxShadow: "none", padding: "2px 8px", fontSize: 11 }}
                  >
                    Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterType("BKM")}
                    className={`erp-btn erp-btn-sm ${filterType === "BKM" ? "erp-btn-primary" : "erp-btn-secondary"}`}
                    style={{ border: "none", boxShadow: "none", padding: "2px 8px", fontSize: 11 }}
                  >
                    Kas Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterType("BKK")}
                    className={`erp-btn erp-btn-sm ${filterType === "BKK" ? "erp-btn-primary" : "erp-btn-secondary"}`}
                    style={{ border: "none", boxShadow: "none", padding: "2px 8px", fontSize: 11 }}
                  >
                    Kas Keluar
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterType("TRF")}
                    className={`erp-btn erp-btn-sm ${filterType === "TRF" ? "erp-btn-primary" : "erp-btn-secondary"}`}
                    style={{ border: "none", boxShadow: "none", padding: "2px 8px", fontSize: 11 }}
                  >
                    Transfer
                  </button>
                </div>

                <div style={{ position: "relative", minWidth: 200 }}>
                  <Search size={13} style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", color: "var(--text-sub)" }} />
                  <input
                    type="text"
                    placeholder="Cari voucher / memo..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="erp-input erp-input-sm"
                    style={{ paddingLeft: 26 }}
                  />
                </div>

                <a href="/finance/journals" className="erp-btn erp-btn-sm erp-btn-secondary">
                  <span>Jurnal Memorial</span>
                  <ArrowRight size={12} />
                </a>
              </div>
            </div>

            {filteredTransactions.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", fontSize: 13, color: "var(--text-sub)" }}>
                {searchQuery || filterType !== "ALL"
                  ? "Tidak ada mutasi yang sesuai dengan kriteria pencarian / filter."
                  : "Belum ada riwayat mutasi kas & bank. Gunakan tombol di atas untuk membuat Kas Masuk, Kas Keluar, atau Transfer."}
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 140 }}>No. Voucher</th>
                      <th style={{ width: 110 }}>Tanggal</th>
                      <th style={{ width: 120 }}>Tipe Mutasi</th>
                      <th>Keterangan / Memo</th>
                      <th style={{ textAlign: "right", width: 160 }}>Nominal (Rp)</th>
                      <th style={{ textAlign: "center", width: 120 }}>Status Jurnal</th>
                      <th style={{ textAlign: "center", width: 80 }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.map((tx) => {
                      const isBKM = tx.voucher_number?.startsWith("BKM");
                      const isBKK = tx.voucher_number?.startsWith("BKK");
                      const isTRF = tx.voucher_number?.startsWith("TRF");
                      return (
                        <tr key={tx.id}>
                          <td style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--brand)" }}>
                            {tx.voucher_number}
                          </td>
                          <td style={{ fontFamily: "monospace", fontSize: 12 }}>
                            {tx.voucher_date}
                          </td>
                          <td>
                            {isBKM && (
                              <span className="chip chip-success">
                                <ArrowDownRight size={11} style={{ marginRight: 3 }} />
                                Kas Masuk
                              </span>
                            )}
                            {isBKK && (
                              <span className="chip chip-danger">
                                <ArrowUpRight size={11} style={{ marginRight: 3 }} />
                                Kas Keluar
                              </span>
                            )}
                            {isTRF && (
                              <span className="chip chip-info">
                                <ArrowLeftRight size={11} style={{ marginRight: 3 }} />
                                Transfer
                              </span>
                            )}
                          </td>
                          <td style={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {tx.description}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700 }}>
                            Rp {parseFloat(String(tx.total_debit || 0)).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <span className="chip chip-success">
                              <CheckCircle2 size={11} style={{ marginRight: 3 }} />
                              BALANCED
                            </span>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <a href="/finance/journals" className="erp-btn erp-btn-sm erp-btn-secondary" style={{ padding: "0 8px" }}>
                              Lihat
                            </a>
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

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* MODAL 1: KAS MASUK (BKM / BUKTI KAS MASUK) - WIDE & RESPONSIVE */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {activeModal === "DEPOSIT" && (
        <div className="erp-modal-overlay" onClick={() => setActiveModal(null)}>
          <div
            className="erp-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(960px, 95vw)", maxHeight: "90vh", display: "flex", flexDirection: "column" }}
          >
            {/* Modal Header */}
            <div className="erp-modal-header" style={{ padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 6, background: "var(--success-light)", color: "var(--success)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <ArrowDownRight size={18} />
                </div>
                <div>
                  <div className="erp-modal-title" style={{ fontSize: 15, fontWeight: 700 }}>
                    Formulir Bukti Kas Masuk (BKM / Penerimaan Dana)
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                    Penerimaan kas/bank otomatis menjurnal (Debit) Kas & Bank, (Kredit) Pos Pendapatan/Modal/Piutang.
                  </div>
                </div>
              </div>
              <button className="erp-modal-close" onClick={() => setActiveModal(null)} aria-label="Tutup modal">
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleDepositSubmit} style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
              <div className="erp-modal-body" style={{ padding: "20px 24px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Header inputs grid */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Setor ke Akun Kas/Bank *</label>
                    <Select2
                      value={depositForm.deposit_account_id}
                      onChange={(val) => setDepositForm({ ...depositForm, deposit_account_id: val })}
                      options={liquidOptions}
                      placeholder="-- Pilih Rekening Kas / Bank --"
                      searchPlaceholder="Cari rekening kas atau bank..."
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
                      placeholder="Nama Pelanggan / Rekanan"
                      value={depositForm.payer}
                      onChange={(e) => setDepositForm({ ...depositForm, payer: e.target.value })}
                      className="erp-input"
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan / Memo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Penerimaan pelunasan invoice hotel / pendapatan operasional"
                    value={depositForm.memo}
                    onChange={(e) => setDepositForm({ ...depositForm, memo: e.target.value })}
                    className="erp-input"
                  />
                </div>

                {/* Dynamic Items Allocation Sub-table */}
                <div style={{ paddingTop: 14, borderTop: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", letterSpacing: 0.5 }}>
                        Rincian Pos Akun Pendapatan / Sumber Dana (Kredit)
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        Dapat mengalokasikan penerimaan kas ke beberapa akun pendapatan sekaligus.
                      </div>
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
                      <span>Tambah Baris</span>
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
                          gridTemplateColumns: "2.2fr 1.2fr 1.6fr auto",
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
                            placeholder="-- Pilih Akun Sumber (Pendapatan/Piutang) --"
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
                          />
                        </div>

                        <div>
                          <input
                            type="text"
                            placeholder="Keterangan rincian baris"
                            value={item.description}
                            onChange={(e) => {
                              const updated = [...depositForm.items];
                              updated[idx].description = e.target.value;
                              setDepositForm({ ...depositForm, items: updated });
                            }}
                            className="erp-input"
                          />
                        </div>

                        <div>
                          {depositForm.items.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = depositForm.items.filter((_, i) => i !== idx);
                                setDepositForm({ ...depositForm, items: updated });
                              }}
                              className="erp-btn-icon erp-btn-icon-danger"
                              title="Hapus baris"
                            >
                              <Trash2 size={14} />
                            </button>
                          ) : (
                            <div style={{ width: 28 }} />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="erp-modal-footer" style={{ padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", background: "var(--surface)" }}>
                <div style={{ fontSize: 13, fontWeight: 700, fontFamily: "monospace", color: "var(--text-main)" }}>
                  Total Kas Masuk: Rp {depositForm.items.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setActiveModal(null)} disabled={actionLoading}>
                    Batal
                  </button>
                  <button type="submit" disabled={actionLoading} className="erp-btn erp-btn-primary">
                    {actionLoading ? "Menyimpan..." : "Simpan Bukti Kas Masuk"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* MODAL 2: KAS KELUAR (BKK / BUKTI KAS KELUAR) - WIDE & RESPONSIVE */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {activeModal === "PAYMENT" && (
        <div className="erp-modal-overlay" onClick={() => setActiveModal(null)}>
          <div
            className="erp-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(960px, 95vw)", maxHeight: "90vh", display: "flex", flexDirection: "column" }}
          >
            {/* Modal Header */}
            <div className="erp-modal-header" style={{ padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 6, background: "var(--danger-light)", color: "var(--danger)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <ArrowUpRight size={18} />
                </div>
                <div>
                  <div className="erp-modal-title" style={{ fontSize: 15, fontWeight: 700 }}>
                    Formulir Bukti Kas Keluar (BKK / Pembayaran Biaya)
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                    Pengeluaran kas/bank otomatis menjurnal (Debit) Beban/Hutang, (Kredit) Kas & Bank Pembayar.
                  </div>
                </div>
              </div>
              <button className="erp-modal-close" onClick={() => setActiveModal(null)} aria-label="Tutup modal">
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handlePaymentSubmit} style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
              <div className="erp-modal-body" style={{ padding: "20px 24px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Header inputs grid */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Bayar dari Akun Kas/Bank *</label>
                    <Select2
                      value={paymentForm.payment_account_id}
                      onChange={(val) => setPaymentForm({ ...paymentForm, payment_account_id: val })}
                      options={liquidOptions}
                      placeholder="-- Pilih Rekening Kas / Bank --"
                      searchPlaceholder="Cari rekening kas atau bank..."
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
                  <label className="erp-label">Keterangan / Memo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pembayaran listrik, internet, supplies operasional"
                    value={paymentForm.memo}
                    onChange={(e) => setPaymentForm({ ...paymentForm, memo: e.target.value })}
                    className="erp-input"
                  />
                </div>

                {/* Dynamic Items Allocation Sub-table */}
                <div style={{ paddingTop: 14, borderTop: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", letterSpacing: 0.5 }}>
                        Rincian Pos Beban / Hutang Usaha (Debit)
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        Dapat mengalokasikan pengeluaran kas ke beberapa pos beban operasional sekaligus.
                      </div>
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
                      <span>Tambah Baris Beban</span>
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
                          gridTemplateColumns: "2.2fr 1.2fr 1.6fr auto",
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
                            placeholder="-- Pilih Pos Beban/Hutang (Expense) --"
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
                          />
                        </div>

                        <div>
                          <input
                            type="text"
                            placeholder="Keterangan rincian beban"
                            value={item.description}
                            onChange={(e) => {
                              const updated = [...paymentForm.items];
                              updated[idx].description = e.target.value;
                              setPaymentForm({ ...paymentForm, items: updated });
                            }}
                            className="erp-input"
                          />
                        </div>

                        <div>
                          {paymentForm.items.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = paymentForm.items.filter((_, i) => i !== idx);
                                setPaymentForm({ ...paymentForm, items: updated });
                              }}
                              className="erp-btn-icon erp-btn-icon-danger"
                              title="Hapus baris"
                            >
                              <Trash2 size={14} />
                            </button>
                          ) : (
                            <div style={{ width: 28 }} />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="erp-modal-footer" style={{ padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", background: "var(--surface)" }}>
                <div style={{ fontSize: 13, fontWeight: 700, fontFamily: "monospace", color: "var(--danger)" }}>
                  Total Kas Keluar: Rp {paymentForm.items.reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setActiveModal(null)} disabled={actionLoading}>
                    Batal
                  </button>
                  <button type="submit" disabled={actionLoading} className="erp-btn erp-btn-danger">
                    {actionLoading ? "Menyimpan..." : "Simpan Bukti Kas Keluar"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* MODAL 3: TRANSFER ANTAR REKENING KAS & BANK */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {activeModal === "TRANSFER" && (
        <div className="erp-modal-overlay" onClick={() => setActiveModal(null)}>
          <div
            className="erp-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(680px, 95vw)", maxHeight: "90vh", display: "flex", flexDirection: "column" }}
          >
            {/* Modal Header */}
            <div className="erp-modal-header" style={{ padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 6, background: "var(--brand-light)", color: "var(--brand)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <ArrowLeftRight size={18} />
                </div>
                <div>
                  <div className="erp-modal-title" style={{ fontSize: 15, fontWeight: 700 }}>
                    Formulir Transfer Kas & Bank Antar Rekening
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                    Mutasi perpindahan dana antar rekening internal tanpa mempengaruhi laporan laba rugi.
                  </div>
                </div>
              </div>
              <button className="erp-modal-close" onClick={() => setActiveModal(null)} aria-label="Tutup modal">
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleTransferSubmit} style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
              <div className="erp-modal-body" style={{ padding: "20px 24px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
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

                  <div className="erp-field">
                    <label className="erp-label">Nominal Transfer (Rp) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={transferForm.amount}
                      onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Tanggal Transfer *</label>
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
                  <label className="erp-label">Keterangan / Memo</label>
                  <input
                    type="text"
                    placeholder="Contoh: Pengisian petty cash dari rekening bank giro"
                    value={transferForm.memo}
                    onChange={(e) => setTransferForm({ ...transferForm, memo: e.target.value })}
                    className="erp-input"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="erp-modal-footer" style={{ padding: "14px 24px", display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", background: "var(--surface)" }}>
                <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setActiveModal(null)} disabled={actionLoading}>
                  Batal
                </button>
                <button type="submit" disabled={actionLoading} className="erp-btn erp-btn-primary">
                  {actionLoading ? "Memproses Transfer..." : "Eksekusi Transfer Rekening"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* MODAL 4: REKONSILIASI BANK (STATEMENT VS LEDGER) */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {activeModal === "RECONCILE" && (
        <div className="erp-modal-overlay" onClick={() => setActiveModal(null)}>
          <div
            className="erp-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(840px, 95vw)", maxHeight: "90vh", display: "flex", flexDirection: "column" }}
          >
            {/* Modal Header */}
            <div className="erp-modal-header" style={{ padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 6, background: "rgba(139, 92, 246, 0.15)", color: "#8b5cf6", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <CheckSquare size={18} />
                </div>
                <div>
                  <div className="erp-modal-title" style={{ fontSize: 15, fontWeight: 700 }}>
                    Pencocokan Rekonsiliasi Bank (Statement vs Ledger)
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                    Verifikasi saldo buku besar internal perusahaan dengan saldo akhir rekening koran bank.
                  </div>
                </div>
              </div>
              <button className="erp-modal-close" onClick={() => setActiveModal(null)} aria-label="Tutup modal">
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="erp-modal-body" style={{ padding: "20px 24px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
              <form onSubmit={handleReconcileSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1.2fr", gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Pilih Rekening Bank *</label>
                    <Select2
                      value={reconForm.bank_account_id}
                      onChange={(val) => setReconForm({ ...reconForm, bank_account_id: val })}
                      options={liquidOptions}
                      placeholder="-- Pilih Rekening Bank --"
                      searchPlaceholder="Cari rekening bank..."
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Tanggal Rekening Koran *</label>
                    <input
                      type="date"
                      required
                      value={reconForm.statement_date}
                      onChange={(e) => setReconForm({ ...reconForm, statement_date: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Saldo Akhir Rekening Koran (Rp) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={reconForm.statement_ending_balance}
                      onChange={(e) => setReconForm({ ...reconForm, statement_ending_balance: e.target.value })}
                      className="erp-input font-mono"
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button type="submit" disabled={actionLoading} className="erp-btn erp-btn-primary">
                    {actionLoading ? "Menghitung..." : "Hitung & Cocokkan Rekonsiliasi"}
                  </button>
                </div>
              </form>

              {/* Reconciliation Result Card */}
              {reconResult && (
                <div style={{ marginTop: 12, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
                  <h4 style={{ fontSize: 13, fontWeight: 700, margin: "0 0 12px", color: "var(--text-main)" }}>
                    Hasil Kalkulasi Rekonsiliasi Bank
                  </h4>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-sunken)" }}>
                      <p style={{ fontSize: 11, color: "var(--text-sub)", margin: 0, fontWeight: 700 }}>Saldo Buku Besar Sistem</p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "4px 0 0", color: "var(--text-main)" }}>
                        Rp {parseFloat(String(reconResult.book_balance || 0)).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </p>
                    </div>

                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-sunken)" }}>
                      <p style={{ fontSize: 11, color: "var(--text-sub)", margin: 0, fontWeight: 700 }}>Saldo Rekening Koran</p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "4px 0 0", color: "var(--text-main)" }}>
                        Rp {parseFloat(String(reconResult.statement_ending_balance || 0)).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </p>
                    </div>

                    <div
                      className="erp-card"
                      style={{
                        padding: 14,
                        background: reconResult.is_reconciled ? "var(--success-light)" : "var(--warning-light)",
                        border: reconResult.is_reconciled ? "1px solid var(--success)" : "1px solid var(--warning)"
                      }}
                    >
                      <p style={{ fontSize: 11, fontWeight: 700, margin: 0, color: reconResult.is_reconciled ? "var(--success)" : "var(--warning)" }}>
                        Status Selisih (Difference)
                      </p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "4px 0 0", color: reconResult.is_reconciled ? "var(--success)" : "var(--warning)" }}>
                        Rp {parseFloat(String(reconResult.difference || 0)).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </p>
                      <p style={{ fontSize: 11, fontWeight: 700, margin: "4px 0 0", color: reconResult.is_reconciled ? "var(--success)" : "var(--warning)" }}>
                        {reconResult.is_reconciled ? "✓ Rekonsiliasi Klop (Match 100%)" : "! Ada Selisih Mutasi"}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="erp-modal-footer" style={{ padding: "14px 24px", display: "flex", justifyContent: "flex-end", borderTop: "1px solid var(--border)", background: "var(--surface)" }}>
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setActiveModal(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* MODAL 5: TAMBAH AKUN KAS / BANK BARU (CRUD AKUN) */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {activeModal === "CREATE_ACCOUNT" && (
        <div className="erp-modal-overlay" onClick={() => setActiveModal(null)}>
          <div
            className="erp-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(560px, 95vw)", maxHeight: "90vh", display: "flex", flexDirection: "column" }}
          >
            {/* Modal Header */}
            <div className="erp-modal-header" style={{ padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 6, background: "var(--brand-light)", color: "var(--brand)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Plus size={18} />
                </div>
                <div>
                  <div className="erp-modal-title" style={{ fontSize: 15, fontWeight: 700 }}>
                    Tambah Akun Kas / Bank Baru
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                    Mendaftarkan buku kas pembantu atau rekening bank baru ke Bagan Akun (COA).
                  </div>
                </div>
              </div>
              <button className="erp-modal-close" onClick={() => setActiveModal(null)} aria-label="Tutup modal">
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateAccount} style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
              <div className="erp-modal-body" style={{ padding: "20px 24px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>
                <div className="erp-field">
                  <label className="erp-label">Kode Akun *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 1-11030 atau 1-11003"
                    value={accountForm.account_code}
                    onChange={(e) => setAccountForm({ ...accountForm, account_code: e.target.value })}
                    className="erp-input font-mono"
                  />
                  <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                    Gunakan awalan <strong>1-11</strong> untuk akun kas & bank likuid.
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Akun Kas / Bank *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Bank BRI Operasional, Kas Kecil Resto"
                    value={accountForm.account_name}
                    onChange={(e) => setAccountForm({ ...accountForm, account_name: e.target.value })}
                    className="erp-input"
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Akun Induk (Header)</label>
                    <input
                      type="text"
                      disabled
                      value="1-11000 - Kas & Bank"
                      className="erp-input font-mono"
                      style={{ opacity: 0.8 }}
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Mata Uang</label>
                    <input
                      type="text"
                      disabled
                      value="IDR (Rupiah)"
                      className="erp-input"
                      style={{ opacity: 0.8 }}
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="erp-modal-footer" style={{ padding: "14px 24px", display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", background: "var(--surface)" }}>
                <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setActiveModal(null)} disabled={actionLoading}>
                  Batal
                </button>
                <button type="submit" disabled={actionLoading} className="erp-btn erp-btn-primary">
                  {actionLoading ? "Menyimpan..." : "Simpan Akun Baru"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CashBankPage() {
  return (
    <Suspense fallback={<div className="erp-empty">Memuat modul Kas & Bank...</div>}>
      <CashBankContent />
    </Suspense>
  );
}

"use client";

import FinanceGrid from "../../FinanceGrid";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, Unlock, Calendar, CheckCircle2, AlertCircle, RefreshCw, DollarSign, ShieldAlert } from "lucide-react";
import { api } from "@/lib/accountingApi";
import { apiErrorMessage } from "@/lib/api";
import { usePerm } from "@/components/PermissionGate";
import Select2 from "@/components/Select2";

export default function ClosingBulananPage() {
  const perms = usePerm("/finance/closing/bulanan");
  const closingPerms = usePerm("/finance/closing");
  const canChange = perms.canCreate || perms.canUpdate || closingPerms.canCreate || closingPerms.canUpdate;
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [periods, setPeriods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Month closing modal
  const [isMonthModalOpen, setIsMonthModalOpen] = useState(false);
  const [monthForm, setMonthForm] = useState({
    period_id: "",
    closing_date: new Date().toISOString().split("T")[0],
    execute_depreciation: false,
    execute_forex_reval: false,
  });

  // Unlock modal
  const [selectedPeriod, setSelectedPeriod] = useState<any | null>(null);
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const pList = await api.listPeriods();
      setPeriods(pList);
      const firstOpen = pList.find((p: any) => !p.is_locked);
      if (firstOpen) {
        setMonthForm((prev) => ({
          ...prev,
          period_id: firstOpen.id,
          closing_date: firstOpen.end_date,
        }));
      }
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat data periode fiskal." });
    } finally {
      setLoading(false);
    }
  }

  async function handleCloseMonth(e: React.FormEvent) {
    e.preventDefault();
    if (!monthForm.period_id || submitting || !canChange) return;
    setSubmitting(true);
    setFormError("");
    try {
      const res = await api.closeMonth({
        period_id: monthForm.period_id,
        closing_date: monthForm.closing_date,
        execute_depreciation: monthForm.execute_depreciation,
        execute_forex_reval: monthForm.execute_forex_reval,
      });
      setAlert({
        type: "success",
        message: res?.message || "Tutup buku bulanan berhasil dan periode resmi dikunci!",
      });
      setIsMonthModalOpen(false);
      loadData();
    } catch (err: any) {
      setFormError(apiErrorMessage(err, "Periode gagal ditutup."));
    } finally {
      setSubmitting(false);
    }
  }

  function handleOpenUnlock(period: any) {
    setSelectedPeriod(period);
    setUnlockReason("");
    setFormError("");
    setIsUnlockModalOpen(true);
  }

  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPeriod || !unlockReason.trim() || submitting || !canChange) return;
    setSubmitting(true);
    setFormError("");
    try {
      const res = await api.unlockPeriod({
        period_id: selectedPeriod.id,
        reason: unlockReason.trim(),
      });
      setAlert({
        type: "success",
        message: res?.message || `Periode ${selectedPeriod.period_name || selectedPeriod.period_number} berhasil dibuka kembali (Unlocked).`,
      });
      setIsUnlockModalOpen(false);
      loadData();
    } catch (err: any) {
      setFormError(apiErrorMessage(err, "Kunci periode gagal dibuka."));
    } finally {
      setSubmitting(false);
    }
  }

  const periodOptions = periods
    .filter(p => !p.is_locked)
    .map(p => ({
      value: p.id,
      label: `${p.period_name || `Periode ${p.period_number}`} (${p.start_date} s/d ${p.end_date})`,
      description: `Status: Terbuka untuk posting`
    }));

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/closing" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Lock className="w-4 h-4 text-blue-600" />
            <span>Tutup Buku Bulanan</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Kelola status penguncian periode fiskal
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setFormError(""); setIsMonthModalOpen(true); }} disabled={!canChange || !periodOptions.length || loading} className="erp-btn erp-btn-primary text-xs">
            <Lock className="w-3.5 h-3.5 mr-1" />
            Proses Tutup Buku Bulan
          </button>
          <button onClick={loadData} className="erp-btn erp-btn-secondary text-xs" title="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="erp-scroll p-6 space-y-6">
        {alert && (
          <div className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            alert.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
              : "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
          }`}>
            {alert.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{alert.message}</span>
          </div>
        )}

        {/* Periods Table */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                Daftar Seluruh Periode Fiskal Bulanan
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Status penguncian dan aksi unlock audit trail
              </p>
            </div>
          </div>

          <FinanceGrid rows={periods} label="Periode Bulanan">
            {pageRows => (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>KODE</th>
                    <th>NAMA PERIODE</th>
                    <th>RENTANG TANGGAL</th>
                    <th className="text-center">STATUS</th>
                    <th className="text-right">AKSI KONTROL</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((p) => {
                    const isClosed = p.is_locked;
                    return (
                      <tr key={p.id}>
                        <td className="font-mono text-xs font-bold text-primary">{p.period_number || p.code || "P"}</td>
                        <td className="text-xs font-medium text-[var(--text-main)]">{p.period_name || `Bulan ${p.period_number}`}</td>
                        <td className="text-xs font-mono text-[var(--text-muted)]">{p.start_date} s/d {p.end_date}</td>
                        <td className="text-center">
                          <span className={`chip text-[10px] ${isClosed ? "chip-danger" : "chip-success"}`}>
                            {isClosed ? "TERKUNCI (LOCKED)" : "TERBUKA (OPEN)"}
                          </span>
                        </td>
                        <td className="text-right">
                          {isClosed && canChange ? (
                            <button
                              onClick={() => handleOpenUnlock(p)}
                              className="erp-btn erp-btn-secondary text-[11px] py-1 text-amber-500 hover:text-amber-600"
                            >
                              <Unlock className="w-3 h-3 mr-1" />
                              Buka Kunci
                            </button>
                          ) : (
                            <span className="text-[11px] text-[var(--text-muted)] italic">{isClosed ? "Terkunci" : "Siap ditutup"}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </FinanceGrid>
        </div>

        {/* Modal Tutup Buku Bulanan */}
        {isMonthModalOpen && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(680px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-primary" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Konfirmasi Tutup Buku Bulanan
                  </span>
                </div>
                <button onClick={() => setIsMonthModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <form onSubmit={handleCloseMonth} className="erp-modal-body flex flex-col gap-4 text-xs">
                <div>
                  <label className="erp-label">Periode yang Akan Ditutup</label>
                  <Select2
                    value={monthForm.period_id}
                    onChange={(val) => {
                      const selected = periods.find(period => period.id === val);
                      if (selected) setMonthForm({ ...monthForm, period_id: val, closing_date: selected.end_date });
                    }}
                    options={periodOptions}
                    placeholder="Pilih periode..."
                  />
                </div>

                <label className="erp-field">
                  <span className="erp-label">Tanggal efektif</span>
                  <input type="date" value={monthForm.closing_date} readOnly className="erp-input" />
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={monthForm.execute_depreciation}
                    onChange={e => setMonthForm({ ...monthForm, execute_depreciation: e.target.checked })} />
                  Jalankan penyusutan dari Aset Tetap Finance
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={monthForm.execute_forex_reval}
                    onChange={e => setMonthForm({ ...monthForm, execute_forex_reval: e.target.checked })} />
                  Jalankan revaluasi saldo valas
                </label>
                <p className="erp-hint">Kurs akhir bulan dicatat lebih dulu di <Link href="/finance/currencies">Kurs & Revaluasi Valas</Link>. Jurnal penyesuaian lain juga harus selesai sebelum periode dikunci.</p>
                {formError && <p role="alert">{formError}</p>}

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button type="button" onClick={() => setIsMonthModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Batal
                  </button>
                  <button type="submit" disabled={submitting || !monthForm.period_id} className="erp-btn erp-btn-primary text-xs">
                    Eksekusi Tutup Buku Bulan
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Buka Kunci */}
        {isUnlockModalOpen && selectedPeriod && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(560px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Audit Otorisasi: Buka Kunci Periode {selectedPeriod.period_name || selectedPeriod.period_number}
                  </span>
                </div>
                <button onClick={() => setIsUnlockModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <form onSubmit={handleUnlockSubmit} className="erp-modal-body flex flex-col gap-4 text-xs">
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-[11px]">
                  <p className="font-bold mb-1">Peringatan Kepatuhan Audit Finansial:</p>
                  <p>Membuka kunci periode yang telah ditutup dapat memicu ketidaksesuaian neraca saldo dan laporan perpajakan. Tindakan ini akan dicatat permanen dalam audit log.</p>
                </div>

                <div>
                  <label className="erp-label">Alasan Pembukaan Kunci (Wajib Diisi)</label>
                  <textarea
                    required
                    rows={3}
                    value={unlockReason}
                    onChange={(e) => setUnlockReason(e.target.value)}
                    className="erp-input text-xs"
                    placeholder="Jelaskan alasan pembukaan kunci (misal: koreksi jurnal audit auditor eksternal)..."
                  />
                </div>

                {formError && <p role="alert">{formError}</p>}
                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button type="button" disabled={submitting} onClick={() => setIsUnlockModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Batal
                  </button>
                  <button type="submit" disabled={submitting || !unlockReason.trim()} className="erp-btn erp-btn-primary text-xs bg-amber-500 hover:bg-amber-600 text-white">
                    Buka Kunci
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

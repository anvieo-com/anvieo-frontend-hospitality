"use client";

import FinanceGrid from "../../FinanceGrid";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, AlertCircle, RefreshCw, Lock, DollarSign, AlertTriangle } from "lucide-react";
import { api } from "@/lib/accountingApi";
import { apiErrorMessage } from "@/lib/api";
import { usePerm } from "@/components/PermissionGate";
import Select2 from "@/components/Select2";

export default function ClosingTahunanPage() {
  const perms = usePerm("/finance/closing/tahunan");
  const closingPerms = usePerm("/finance/closing");
  const canChange = perms.canCreate || perms.canUpdate || closingPerms.canCreate || closingPerms.canUpdate;
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [fiscalYears, setFiscalYears] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isYearModalOpen, setIsYearModalOpen] = useState(false);
  const [reopening, setReopening] = useState<any | null>(null);
  const [reason, setReason] = useState("");

  const [yearForm, setYearForm] = useState({
    fiscal_year_id: "",
    closing_date: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const yList = await api.listFiscalYears();
      setFiscalYears(yList);
      const openYear = yList.find((y: any) => !y.is_closed);
      if (openYear) {
        setYearForm((prev) => ({
          ...prev,
          fiscal_year_id: openYear.id,
          closing_date: openYear.end_date,
        }));
      }
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat tahun buku fiskal" });
    } finally {
      setLoading(false);
    }
  }

  async function handleCloseYear(e: React.FormEvent) {
    e.preventDefault();
    if (!yearForm.fiscal_year_id || submitting || !canChange) return;
    setSubmitting(true);
    setFormError("");
    try {
      const res = await api.closeYear(yearForm);
      setAlert({
        type: "success",
        message: res?.message || "Tutup buku tahunan berhasil dan laba/rugi bersih telah dipindahkan ke Laba Ditahan!",
      });
      setIsYearModalOpen(false);
      loadData();
    } catch (err: any) {
      setFormError(apiErrorMessage(err, "Tahun fiskal gagal ditutup."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReopen(e: React.FormEvent) {
    e.preventDefault();
    if (!reopening || submitting) return;
    setSubmitting(true);
    setFormError("");
    try {
      const res = await api.reopenYear({ fiscal_year_id: reopening.id, reason });
      setAlert({ type: "success", message: res?.message || `Tahun ${reopening.year_name} dibuka kembali.` });
      setReopening(null);
      loadData();
    } catch (err) {
      setFormError(apiErrorMessage(err, "Tahun fiskal gagal dibuka kembali."));
    } finally {
      setSubmitting(false);
    }
  }

  const yearOptions = fiscalYears.filter(y => !y.is_closed).map(y => ({
    value: y.id,
    label: `${y.year_name} (${y.start_date} s/d ${y.end_date})`,
    description: `Status: ${y.is_closed ? "Sudah Ditutup" : "Aktif (Terbuka)"}`
  }));

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/closing" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Calendar className="w-4 h-4 text-purple-600" />
            <span>Tutup Buku Akhir Tahun Fiskal</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Menutup seluruh akun nominal pendapatan & beban, dan mengalihkan saldo laba bersih ke Laba Ditahan (Retained Earnings)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setFormError(""); setIsYearModalOpen(true); }} disabled={!canChange || !yearOptions.length || loading} className="erp-btn erp-btn-primary text-xs">
            <Calendar className="w-3.5 h-3.5 mr-1" />
            Proses Tutup Buku Tahun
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

        {/* Fiscal Years Table */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                Daftar Tahun Buku Fiskal
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Riwayat tahun buku dan status penutupan
              </p>
            </div>
          </div>

          <FinanceGrid rows={fiscalYears} label="Tahun Fiskal">
            {pageRows => (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>TAHUN FISKAL</th>
                    <th>TANGGAL AWAL</th>
                    <th>TANGGAL AKHIR</th>
                    <th className="text-center">STATUS PENUTUPAN</th>
                    <th className="text-right">AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((y) => (
                    <tr key={y.id}>
                      <td className="font-mono text-xs font-bold text-primary">{y.year_name}</td>
                      <td className="text-xs font-mono text-[var(--text-muted)]">{y.start_date}</td>
                      <td className="text-xs font-mono text-[var(--text-muted)]">{y.end_date}</td>
                      <td className="text-center">
                        <span className={`chip text-[10px] ${y.is_closed ? "chip-danger" : "chip-success"}`}>
                          {y.is_closed ? "SUDAH DITUTUP (CLOSED)" : "TERBUKA (ACTIVE)"}
                        </span>
                      </td>
                      <td className="text-right">
                        {!y.is_closed && canChange ? (
                          <button
                            onClick={() => {
                              setYearForm((prev) => ({ ...prev, fiscal_year_id: y.id, closing_date: y.end_date }));
                              setFormError("");
                              setIsYearModalOpen(true);
                            }}
                            className="erp-btn erp-btn-secondary text-[11px] py-1 text-purple-600"
                          >
                            Tutup Tahun Ini
                          </button>
                        ) : (
                          y.is_closed && canChange
                            ? <button type="button" onClick={() => { setFormError(""); setReason(""); setReopening(y); }} className="erp-btn erp-btn-sm">Buka kembali</button>
                            : <span className="text-[11px] text-[var(--text-muted)] italic">{y.is_closed ? "Ditutup" : "Terbuka"}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </FinanceGrid>
        </div>

        {reopening && (
          <div className="erp-modal-overlay">
            <section className="erp-modal" role="dialog" aria-modal="true" aria-labelledby="reopen-year-title">
              <div className="erp-modal-header"><h2 id="reopen-year-title" className="erp-modal-title">Buka Kembali Tahun {reopening.year_name}</h2></div>
              <form onSubmit={handleReopen}>
                <div className="erp-modal-body flex flex-col gap-4">
                  <p>Jurnal penutup dibalik sehingga laba kembali ke tahun berjalan. Bulan terakhir dibuka untuk koreksi, bulan lain tetap terkunci dan bisa dibuka lewat Tutup Buku Bulanan. Setelah selesai, tutup tahun ini lagi.</p>
                  <label className="erp-field"><span className="erp-label">Alasan</span>
                    <textarea required minLength={3} className="erp-textarea" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
                  {formError && <p role="alert">{formError}</p>}
                </div>
                <div className="erp-modal-footer">
                  <button type="button" className="erp-btn" disabled={submitting} onClick={() => setReopening(null)}>Batal</button>
                  <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>Buka kembali</button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* Modal Tutup Buku Tahunan */}
        {isYearModalOpen && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(680px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-purple-600" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Konfirmasi Tutup Buku Akhir Tahun Fiskal
                  </span>
                </div>
                <button onClick={() => setIsYearModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <form onSubmit={handleCloseYear} className="erp-modal-body flex flex-col gap-4 text-xs">
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-[11px] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold mb-0.5">Periksa sebelum menutup:</p>
                    <p>Semua bulan pada tahun ini akan dikunci dan laba bersih dipindahkan ke Laba Ditahan. Pastikan penyesuaian akhir tahun sudah diposting. Bila perlu koreksi, tahun dapat dibuka kembali; jurnal penutupnya dibalik dan alasannya tercatat.</p>
                  </div>
                </div>

                <div>
                  <label className="erp-label">Tahun Fiskal yang Akan Ditutup</label>
                  <Select2
                    value={yearForm.fiscal_year_id}
                    onChange={(val) => {
                      const selected = fiscalYears.find(year => year.id === val);
                      if (selected) setYearForm({ ...yearForm, fiscal_year_id: val, closing_date: selected.end_date });
                    }}
                    options={yearOptions}
                    placeholder="Pilih tahun fiskal..."
                  />
                </div>

                <div>
                  <label className="erp-label">Tanggal Efektif Penutupan</label>
                  <input
                    type="date"
                    value={yearForm.closing_date}
                    readOnly
                    className="erp-input text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button type="button" onClick={() => setIsYearModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Batal
                  </button>
                  {formError && <p role="alert">{formError}</p>}
                  <button type="submit" disabled={submitting || !yearForm.fiscal_year_id} className="erp-btn erp-btn-primary text-xs bg-purple-600 hover:bg-purple-700 text-white">
                    Konfirmasi Tutup Buku Tahunan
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

"use client";

import React, { useState, useEffect } from "react";
import { PieChart, TrendingUp, AlertTriangle, CheckCircle2, Filter, Calendar, RefreshCw } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function BudgetsPage() {
  const [fiscalYear, setFiscalYear] = useState<number>(2026);
  const [selectedMonth, setSelectedMonth] = useState<number | "">("");
  const [varianceReport, setVarianceReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchVariance = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getBudgetVariance(fiscalYear, selectedMonth);
      setVarianceReport(data);
    } catch (err: any) {
      setError(err.message || "Gagal memuat laporan varians anggaran");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVariance();
  }, [fiscalYear, selectedMonth]);

  return (
    <div className="erp-page">
      {/* Topbar Header */}
      <header className="erp-topbar">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <PieChart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[var(--text-main)] leading-tight">Corporate Budgeting & Varians (RKAP)</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Monitoring Pagu Anggaran Belanja & Target Pendapatan Korporat terhadap Realisasi Buku Besar
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[var(--surface-sunken)] border border-[var(--border)] rounded-xl px-2.5 py-1 text-xs">
            <Calendar className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <select
              value={fiscalYear}
              onChange={(e) => setFiscalYear(Number(e.target.value))}
              className="bg-transparent font-semibold text-[var(--text-main)] outline-none cursor-pointer"
            >
              <option value={2025}>Tahun 2025</option>
              <option value={2026}>Tahun 2026</option>
              <option value={2027}>Tahun 2027</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-[var(--surface-sunken)] border border-[var(--border)] rounded-xl px-2.5 py-1 text-xs">
            <Filter className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value === "" ? "" : Number(e.target.value))}
              className="bg-transparent font-semibold text-[var(--text-main)] outline-none cursor-pointer"
            >
              <option value="">Semua Bulan (Tahunan)</option>
              <option value={1}>Januari</option>
              <option value={2}>Februari</option>
              <option value={3}>Maret</option>
              <option value={4}>April</option>
              <option value={5}>Mei</option>
              <option value={6}>Juni</option>
              <option value={7}>Juli</option>
              <option value={8}>Agustus</option>
              <option value={9}>September</option>
              <option value={10}>Oktober</option>
              <option value={11}>November</option>
              <option value={12}>Desember</option>
            </select>
          </div>

          <button onClick={fetchVariance} className="erp-btn erp-btn-secondary erp-btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="erp-scroll">
        <div className="max-w-7xl mx-auto space-y-6">
          {error && (
            <div className="p-4 rounded-xl text-xs bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-center justify-between">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">✕</button>
            </div>
          )}

          {/* Summary KPI Cards */}
          {varianceReport && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="erp-card p-5">
                <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Total Pagu Anggaran
                </div>
                <div className="text-2xl font-black text-[var(--text-main)] font-mono mt-2">
                  Rp {parseFloat(varianceReport.total_budget || "0").toLocaleString("id-ID")}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-1">Target biaya/pendapatan RKAP</div>
              </div>

              <div className="erp-card p-5">
                <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Total Realisasi Aktual
                </div>
                <div className="text-2xl font-black text-primary font-mono mt-2">
                  Rp {parseFloat(varianceReport.total_actual || "0").toLocaleString("id-ID")}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-1">Realisasi mutasi buku besar</div>
              </div>

              <div className="erp-card p-5">
                <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Selisih / Varians
                </div>
                <div
                  className={`text-2xl font-black font-mono mt-2 ${
                    parseFloat(varianceReport.total_variance || "0") > 0
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  Rp {parseFloat(varianceReport.total_variance || "0").toLocaleString("id-ID")}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-1">Actual - Budget (Realisasi vs Target)</div>
              </div>
            </div>
          )}

          {/* Variance Table */}
          <div className="erp-card overflow-hidden p-0">
            <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                  Rincian Perbandingan Akun Anggaran vs Realisasi
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">Evaluasi deviasi pagu akun laba rugi dan serapan dana operasional</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Kode & Nama Akun</th>
                    <th className="text-right">Anggaran (Budget)</th>
                    <th className="text-right">Realisasi (Actual)</th>
                    <th className="text-right">Selisih (Variance Rp)</th>
                    <th className="text-right">% Realisasi</th>
                    <th className="text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {varianceReport?.items?.map((item: any) => (
                    <tr key={item.account_id}>
                      <td>
                        <div className="font-semibold text-[var(--text-main)]">{item.account_name}</div>
                        <div className="text-[10px] text-[var(--text-muted)] font-mono">{item.account_code}</div>
                      </td>
                      <td className="text-right font-mono font-medium text-[var(--text-muted)]">
                        Rp {parseFloat(item.budget_amount).toLocaleString("id-ID")}
                      </td>
                      <td className="text-right font-mono font-bold text-primary">
                        Rp {parseFloat(item.actual_amount).toLocaleString("id-ID")}
                      </td>
                      <td className="text-right font-mono text-xs">
                        Rp {parseFloat(item.variance_amount).toLocaleString("id-ID")}
                      </td>
                      <td className="text-right font-mono font-bold text-xs text-[var(--text-main)]">
                        {parseFloat(item.variance_percentage).toFixed(1)}%
                      </td>
                      <td className="text-center">
                        {item.status === "FAVORABLE" ? (
                          <span className="chip chip-success">
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Favorable
                          </span>
                        ) : (
                          <span className="chip chip-danger">
                            <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Over Budget
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(!varianceReport || varianceReport.items?.length === 0) && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[var(--text-muted)]">
                        {loading ? "Memuat perbandingan anggaran..." : "Belum ada data anggaran yang disetujui untuk tahun fiskal ini."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

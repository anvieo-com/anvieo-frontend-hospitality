"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, FileSpreadsheet, RefreshCw, Download, FileText, Calendar, CheckCircle2, AlertCircle } from "lucide-react";
import { api } from "@/lib/accountingApi";
import { exportGenericTableToExcel, exportGenericTableToWord, exportElementToPdf } from "@/lib/reportExportHelper";

export default function ReportsTrialBalancePage() {
  const [asOfDate, setAsOfDate] = useState(new Date().toISOString().split("T")[0]);
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReport();
  }, []);

  async function loadReport() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getTrialBalance(asOfDate);
      setData(res);
    } catch (err: any) {
      setError(err.message || "Gagal memuat Neraca Saldo");
    } finally {
      setLoading(false);
    }
  }

  const isBalanced = data && Math.abs(Number(data.total_mutation_debit || 0) - Number(data.total_mutation_credit || 0)) < 0.01;

  const handleExportExcel = () => {
    if (!data?.items) return;
    const headers = ['Kode Akun', 'Nama Akun', 'Mutasi Debit (Rp)', 'Mutasi Kredit (Rp)', 'Saldo Akhir (Rp)'];
    const rows = data.items.map((i: any) => [
      i.account_code,
      i.account_name,
      parseFloat(i.debit_mutation || 0),
      parseFloat(i.credit_mutation || 0),
      parseFloat(i.ending_balance || 0)
    ]);
    const totals = ['TOTAL', '', parseFloat(data.total_mutation_debit || 0), parseFloat(data.total_mutation_credit || 0), ''];
    exportGenericTableToExcel({
      filename: `Neraca_Saldo_${asOfDate}`,
      title: 'NERACA SALDO (TRIAL BALANCE)',
      subtitle: `Posisi Per Tanggal: ${asOfDate} | Standar SAK EMKM`,
      headers,
      rows,
      totals
    });
  };

  const handleExportWord = () => {
    if (!data?.items) return;
    const headers = ['Kode Akun', 'Nama Akun', 'Mutasi Debit (Rp)', 'Mutasi Kredit (Rp)', 'Saldo Akhir (Rp)'];
    const rows = data.items.map((i: any) => [
      i.account_code,
      i.account_name,
      parseFloat(i.debit_mutation || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 }),
      parseFloat(i.credit_mutation || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 }),
      parseFloat(i.ending_balance || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })
    ]);
    const totals = ['TOTAL', '', parseFloat(data.total_mutation_debit || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 }), parseFloat(data.total_mutation_credit || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 }), ''];
    exportGenericTableToWord({
      filename: `Neraca_Saldo_${asOfDate}`,
      title: 'NERACA SALDO (TRIAL BALANCE)',
      subtitle: `Posisi Per Tanggal: ${asOfDate} | Standar SAK EMKM`,
      headers,
      rows,
      totals
    });
  };

  const handleExportPdf = () => {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `Neraca_Saldo_${asOfDate}`, 'portrait');
    }
  };

  return (
    <div className="erp-page">
      <div className="erp-topbar print:hidden">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/reports" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <FileSpreadsheet className="w-4 h-4 text-blue-600" />
            <span>Neraca Saldo (Trial Balance)</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Verifikasi integritas saldo seluruh akun buku besar per tanggal penutupan
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleExportPdf} className="erp-btn erp-btn-secondary text-xs" title="Unduh PDF">
            <Download className="w-3.5 h-3.5 mr-1" />
            Unduh PDF
          </button>
          <button onClick={handleExportWord} className="erp-btn erp-btn-secondary text-xs" title="Unduh Word (.doc)">
            <FileText className="w-3.5 h-3.5 mr-1" />
            Unduh Word
          </button>
          <button onClick={handleExportExcel} className="erp-btn erp-btn-secondary text-xs" title="Unduh Excel (.xlsx)">
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1" />
            Unduh Excel
          </button>
          <button onClick={loadReport} className="erp-btn erp-btn-secondary text-xs" title="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="erp-scroll p-6 space-y-6">
        {/* Filter bar */}
        <div className="erp-card p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <Calendar className="w-4 h-4 text-primary" />
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-muted)]">Posisi Per Tanggal:</span>
              <input
                type="date"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
                className="erp-input text-xs py-1"
              />
            </div>
          </div>
          <button onClick={loadReport} className="erp-btn erp-btn-primary text-xs">
            Terapkan Filter
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg border border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Report Canvas */}
        <div id="report-canvas" className="erp-card p-6">
          <div className="text-center pb-4 border-b border-[var(--border)] mb-4">
            <h2 className="text-base font-bold text-[var(--text-main)] uppercase tracking-wider">
              NERACA SALDO (TRIAL BALANCE)
            </h2>
            <p className="text-xs font-mono text-[var(--text-muted)] mt-1">
              Posisi Per Tanggal: {data?.as_of_date || asOfDate} | Standar SAK EMKM
            </p>
          </div>

          <div className="erp-table-container">
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th>KODE & NAMA AKUN</th>
                  <th className="text-right">MUTASI DEBIT (RP)</th>
                  <th className="text-right">MUTASI KREDIT (RP)</th>
                  <th className="text-right">SALDO AKHIR (RP)</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-xs text-[var(--text-muted)]">
                      Mengkalkulasi saldo neraca saldo...
                    </td>
                  </tr>
                ) : !data || (data.items || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-xs text-[var(--text-muted)]">
                      Tidak ada mutasi transaksi pada periode ini.
                    </td>
                  </tr>
                ) : (
                  (data.items || []).map((item: any) => (
                    <tr
                      key={item.account_id}
                      className={item.is_header ? "bg-[var(--surface-sunken)] font-bold" : ""}
                    >
                      <td>
                        <span className="font-mono font-bold text-primary mr-2">
                          {item.account_code}
                        </span>
                        <span className="text-[var(--text-main)]">{item.account_name}</span>
                      </td>
                      <td className="text-right font-mono text-xs">
                        {parseFloat(item.debit_mutation || 0) > 0
                          ? parseFloat(item.debit_mutation).toLocaleString("id-ID", { minimumFractionDigits: 2 })
                          : "-"}
                      </td>
                      <td className="text-right font-mono text-xs">
                        {parseFloat(item.credit_mutation || 0) > 0
                          ? parseFloat(item.credit_mutation).toLocaleString("id-ID", { minimumFractionDigits: 2 })
                          : "-"}
                      </td>
                      <td className="text-right font-mono text-xs font-bold">
                        {parseFloat(item.ending_balance || 0) !== 0
                          ? parseFloat(item.ending_balance).toLocaleString("id-ID", { minimumFractionDigits: 2 })
                          : "0,00"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {data && (
                <tfoot>
                  <tr className="font-bold border-t-2 border-primary bg-primary/5">
                    <td className="uppercase text-xs text-primary">TOTAL MUTASI SEIMBANG</td>
                    <td className="text-right font-mono text-xs text-primary">
                      Rp {parseFloat(data.total_mutation_debit || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="text-right font-mono text-xs text-primary">
                      Rp {parseFloat(data.total_mutation_credit || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="text-right font-mono text-xs">
                      {isBalanced ? (
                        <span className="text-emerald-600 dark:text-emerald-400 flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>BALANCED (0,00)</span>
                        </span>
                      ) : (
                        <span className="text-red-500">SELISIH TERCATAT</span>
                      )}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

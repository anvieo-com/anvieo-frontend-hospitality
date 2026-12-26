"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, TrendingUp, RefreshCw, Download, FileText, FileSpreadsheet, Calendar, AlertCircle } from "lucide-react";
import { api } from "@/lib/accountingApi";
import { apiErrorMessage } from "@/lib/api";
import { exportGenericTableToExcel, exportGenericTableToWord, exportElementToPdf } from "@/lib/reportExportHelper";

export default function ReportsLabaRugiPage() {
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReport();
  }, []);

  async function loadReport() {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await api.getIncomeStatement(startDate, endDate);
      setData(res);
    } catch (err) {
      setError(apiErrorMessage(err, "Gagal memuat Laporan Laba Rugi"));
    } finally {
      setLoading(false);
    }
  }

  const handleExportExcel = () => {
    if (!data) return;
    const headers = ['Kategori / Akun', 'Jumlah (Rp)'];
    const rows: (string | number)[][] = [];

    rows.push(['1. PENDAPATAN OPERASIONAL', '']);
    (data.revenues || []).forEach((r: any) => {
      rows.push([`   ${r.account_code || ''} ${r.account_name}`, parseFloat(r.amount || 0)]);
    });
    rows.push(['TOTAL PENDAPATAN', parseFloat(data.total_revenue || 0)]);
    rows.push([]);

    rows.push(['2. BEBAN POKOK PENJUALAN (HPP)', '']);
    (data.cogs || []).forEach((c: any) => {
      rows.push([`   ${c.account_code || ''} ${c.account_name}`, parseFloat(c.amount || 0)]);
    });
    rows.push(['TOTAL BEBAN POKOK', parseFloat(data.total_cogs || 0)]);
    rows.push(['LABA KOTOR (GROSS PROFIT)', parseFloat(data.gross_profit || 0)]);
    rows.push([]);

    rows.push(['3. BEBAN OPERASIONAL (OPEX)', '']);
    (data.operating_expenses || []).forEach((o: any) => {
      rows.push([`   ${o.account_code || ''} ${o.account_name}`, parseFloat(o.amount || 0)]);
    });
    rows.push(['TOTAL BEBAN OPERASIONAL', parseFloat(data.total_operating_expenses || 0)]);
    rows.push(['LABA OPERASIONAL', parseFloat(data.operating_income || 0)]);
    rows.push([]);

    for (const row of data.other_revenues) rows.push([row.account_name, Number(row.amount)]);
    for (const row of data.other_expenses) rows.push([row.account_name, -Number(row.amount)]);
    rows.push(['LABA / (RUGI) BERSIH PERIODE', parseFloat(data.net_income || 0)]);

    exportGenericTableToExcel({
      filename: `Laba_Rugi_${data.start_date}_${data.end_date}`,
      title: 'LAPORAN LABA RUGI KOMPREHENSIF',
      subtitle: `Periode: ${data.start_date} s/d ${data.end_date}`,
      headers,
      rows
    });
  };

  const handleExportWord = () => {
    if (!data) return;
    const headers = ['Kategori / Akun', 'Jumlah (Rp)'];
    const rows: (string | number)[][] = [];

    rows.push(['1. PENDAPATAN OPERASIONAL', '']);
    (data.revenues || []).forEach((r: any) => {
      rows.push([`   ${r.account_code || ''} ${r.account_name}`, parseFloat(r.amount || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    });
    rows.push(['TOTAL PENDAPATAN', parseFloat(data.total_revenue || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['', '']);

    rows.push(['2. BEBAN POKOK PENJUALAN (HPP)', '']);
    (data.cogs || []).forEach((c: any) => {
      rows.push([`   ${c.account_code || ''} ${c.account_name}`, parseFloat(c.amount || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    });
    rows.push(['TOTAL BEBAN POKOK', parseFloat(data.total_cogs || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['LABA KOTOR (GROSS PROFIT)', parseFloat(data.gross_profit || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['', '']);

    rows.push(['3. BEBAN OPERASIONAL (OPEX)', '']);
    (data.operating_expenses || []).forEach((o: any) => {
      rows.push([`   ${o.account_code || ''} ${o.account_name}`, parseFloat(o.amount || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    });
    rows.push(['TOTAL BEBAN OPERASIONAL', parseFloat(data.total_operating_expenses || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['LABA OPERASIONAL', parseFloat(data.operating_income || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['', '']);

    for (const row of data.other_revenues) rows.push([row.account_name, Number(row.amount)]);
    for (const row of data.other_expenses) rows.push([row.account_name, -Number(row.amount)]);
    rows.push(['LABA / (RUGI) BERSIH PERIODE', parseFloat(data.net_income || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);

    exportGenericTableToWord({
      filename: `Laba_Rugi_${data.start_date}_${data.end_date}`,
      title: 'LAPORAN LABA RUGI KOMPREHENSIF',
      subtitle: `Periode: ${data.start_date} s/d ${data.end_date}`,
      headers,
      rows
    });
  };

  const handleExportPdf = () => {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `Laba_Rugi_${data.start_date}_${data.end_date}`, 'portrait');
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
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>Laporan Laba Rugi Komprehensif (Income Statement)</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Kinerja pendapatan operasional, beban pokok penjualan, beban operasional, dan laba bersih periode berjalan
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleExportPdf} disabled={loading || !data} className="erp-btn erp-btn-secondary text-xs" title="Unduh PDF">
            <Download className="w-3.5 h-3.5 mr-1" />
            Unduh PDF
          </button>
          <button onClick={handleExportWord} disabled={loading || !data} className="erp-btn erp-btn-secondary text-xs" title="Unduh Word (.doc)">
            <FileText className="w-3.5 h-3.5 mr-1" />
            Unduh Word
          </button>
          <button onClick={handleExportExcel} disabled={loading || !data} className="erp-btn erp-btn-secondary text-xs" title="Unduh Excel (.xlsx)">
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
              <span className="text-[var(--text-muted)]">Periode Laporan:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="erp-input text-xs py-1"
              />
              <span className="text-[var(--text-muted)]">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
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
              LAPORAN LABA RUGI KOMPREHENSIF
            </h2>
            <p className="text-xs font-mono text-[var(--text-muted)] mt-1">
              Periode: {startDate} s/d {endDate} | Standar Akuntansi Keuangan SAK
            </p>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              Mengkalkulasi pendapatan dan beban...
            </div>
          ) : !data ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              Tidak ada data laba rugi pada rentang tanggal ini.
            </div>
          ) : (
            <div className="space-y-6 text-xs max-w-3xl mx-auto">
              {/* Pendapatan Operasional */}
              <div>
                <h3 className="font-bold text-xs uppercase text-primary pb-1 border-b border-[var(--border)] mb-2">
                  1. PENDAPATAN OPERASIONAL (REVENUES)
                </h3>
                <div className="space-y-1 pl-4">
                  {(data.revenues || []).map((r: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)]">
                      <span>{r.name || r.account_name}</span>
                      <span className="font-mono font-bold">
                        Rp {parseFloat(r.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold text-emerald-600 dark:text-emerald-400 border-t border-[var(--border)]">
                    <span>TOTAL PENDAPATAN OPERASIONAL</span>
                    <span className="font-mono">
                      Rp {parseFloat(data.total_revenue || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Beban Pokok Pendapatan (HPP) */}
              <div>
                <h3 className="font-bold text-xs uppercase text-primary pb-1 border-b border-[var(--border)] mb-2">
                  2. BEBAN POKOK PENDAPATAN (COST OF GOODS SOLD / COGS)
                </h3>
                <div className="space-y-1 pl-4">
                  {(data.cogs || []).map((c: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)]">
                      <span>{c.name || c.account_name}</span>
                      <span className="font-mono">
                        Rp {parseFloat(c.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold text-red-500 border-t border-[var(--border)]">
                    <span>TOTAL BEBAN POKOK PENDAPATAN</span>
                    <span className="font-mono">
                      (Rp {parseFloat(data.total_cogs || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })})
                    </span>
                  </div>
                </div>
              </div>

              {/* Laba Kotor */}
              <div className="p-3 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)] flex justify-between font-bold text-sm">
                <span>LABA KOTOR (GROSS PROFIT)</span>
                <span className="font-mono text-primary">
                  Rp {parseFloat(data.gross_profit || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                </span>
              </div>

              {/* Beban Operasional */}
              <div>
                <h3 className="font-bold text-xs uppercase text-primary pb-1 border-b border-[var(--border)] mb-2">
                  3. BEBAN OPERASIONAL (OPERATING EXPENSES)
                </h3>
                <div className="space-y-1 pl-4">
                  {(data.operating_expenses || []).map((e: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)]">
                      <span>{e.name || e.account_name}</span>
                      <span className="font-mono">
                        Rp {parseFloat(e.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold text-red-500 border-t border-[var(--border)]">
                    <span>TOTAL BEBAN OPERASIONAL</span>
                    <span className="font-mono">
                      (Rp {parseFloat(data.total_operating_expenses || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })})
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between"><strong>Laba / rugi operasional</strong><span>Rp {Number(data.operating_income).toLocaleString('id-ID')}</span></div>
                <div className="flex justify-between"><span>Pendapatan lain-lain</span><span>Rp {Number(data.total_other_revenue).toLocaleString('id-ID')}</span></div>
                <div className="flex justify-between"><span>Beban lain-lain</span><span>Rp {Number(data.total_other_expense).toLocaleString('id-ID')}</span></div>
              </div>

              {/* Laba Bersih */}
              <div className="p-4 rounded-lg bg-emerald-500/10 border-2 border-emerald-500/30 flex justify-between font-bold text-base">
                <span className="text-emerald-700 dark:text-emerald-300">LABA / RUGI BERSIH PERIODE</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                  Rp {parseFloat(data.net_income || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

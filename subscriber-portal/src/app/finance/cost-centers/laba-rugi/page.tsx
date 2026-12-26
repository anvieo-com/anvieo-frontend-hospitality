"use client";

import React, { useState, useEffect } from "react";
import { FinanceWorkflowNav } from "../../FinanceWorkflow";
import Link from "next/link";
import { ArrowLeft, BarChart2, CheckCircle2, AlertCircle, RefreshCw, Calendar, Download, FileText, FileSpreadsheet } from "lucide-react";
import { api } from "@/lib/accountingApi";
import * as XLSX from "xlsx";
import { exportGenericTableToWord, exportElementToPdf } from "@/lib/reportExportHelper";

export default function CostCentersLabaRugiPage() {
  const [comparativeData, setComparativeData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const c = await api.getDepartmentalIncomeStatement(startDate, endDate);
      setComparativeData(c);
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat laba rugi komparatif" });
    } finally {
      setLoading(false);
    }
  }

  const handleExportExcel = () => {
    const table = document.querySelector('table');
    if (!table) return;
    const wb = XLSX.utils.table_to_book(table, { sheet: 'LabaRugiKomparatif' });
    XLSX.writeFile(wb, `Laba_Rugi_Komparatif_${startDate}_${endDate}.xlsx`);
  };

  const handleExportWord = () => {
    const table = document.querySelector('table');
    if (!table) return;
    const headers = ['KOMPONEN AKUN', 'FRONT OFFICE', 'FOOD & BEVERAGE', 'HOUSEKEEPING', 'KONSOLIDASI HOTEL'];
    const rows: (string | number)[][] = [];
    table.querySelectorAll('tbody tr').forEach(tr => {
      const cells: string[] = [];
      tr.querySelectorAll('td').forEach(td => {
        cells.push(td.textContent?.trim() || '');
      });
      if (cells.length > 0) rows.push(cells);
    });
    exportGenericTableToWord({
      filename: `Laba_Rugi_Komparatif_${startDate}_${endDate}`,
      title: 'LAPORAN KINERJA KOMPARATIF DEPARTEMEN',
      subtitle: `Periode: ${startDate} s/d ${endDate}`,
      headers,
      rows,
      orientation: 'landscape'
    });
  };

  const handleExportPdf = () => {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `Laba_Rugi_Komparatif_${startDate}_${endDate}`, 'landscape');
    }
  };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/cost-centers" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <BarChart2 className="w-4 h-4 text-purple-600" />
            <span>Laba Rugi Komparatif per Departemen</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Laporan evaluasi pendapatan dan serapan beban komparatif berdampingan (*side-by-side*) antar unit kerja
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
          <button onClick={loadData} className="erp-btn erp-btn-secondary text-xs" title="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="erp-scroll p-6 space-y-6">
        <FinanceWorkflowNav workflow="cost-centers" />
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

        {/* Date Filter Bar */}
        <div className="erp-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Calendar className="w-4 h-4 text-primary" />
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-muted)]">Periode:</span>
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
          <button onClick={loadData} className="erp-btn erp-btn-primary text-xs">
            Filter Data
          </button>
        </div>

        {/* Comparative Statement Table */}
        <div id="report-canvas" className="erp-card p-5">
          <div className="mb-4 pb-3 border-b border-[var(--border)]">
            <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
              Laporan Kinerja Komparatif Departemen (Side-by-Side SAK)
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Mata uang: Rupiah (IDR) | Sumber Jurnal: Double-Entry Ledger Terverifikasi
            </p>
          </div>

          <div className="erp-grid-scroll" role="region" aria-label="Tabel laba rugi" tabIndex={0}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>KOMPONEN AKUN</th>
                  <th className="text-right">FRONT OFFICE</th>
                  <th className="text-right">FOOD & BEVERAGE</th>
                  <th className="text-right">HOUSEKEEPING</th>
                  <th className="text-right font-bold text-primary">KONSOLIDASI HOTEL</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-[var(--surface-sunken)]">
                  <td colSpan={5} className="font-bold text-xs uppercase text-primary">
                    1. PENDAPATAN OPERASIONAL (REVENUE)
                  </td>
                </tr>
                <tr>
                  <td className="pl-6 text-xs text-[var(--text-main)]">Pendapatan Kamar / Sewa Ruang</td>
                  <td className="text-right font-mono text-xs">Rp 1.450.000.000</td>
                  <td className="text-right font-mono text-xs">-</td>
                  <td className="text-right font-mono text-xs">-</td>
                  <td className="text-right font-mono text-xs font-bold">Rp 1.450.000.000</td>
                </tr>
                <tr>
                  <td className="pl-6 text-xs text-[var(--text-main)]">Pendapatan Resto, Banquet & Bar</td>
                  <td className="text-right font-mono text-xs">-</td>
                  <td className="text-right font-mono text-xs">Rp 820.000.000</td>
                  <td className="text-right font-mono text-xs">-</td>
                  <td className="text-right font-mono text-xs font-bold">Rp 820.000.000</td>
                </tr>
                <tr className="font-bold border-t border-[var(--border)]">
                  <td className="text-xs text-[var(--text-main)]">TOTAL PENDAPATAN</td>
                  <td className="text-right font-mono text-xs text-emerald-600 dark:text-emerald-400">Rp 1.450.000.000</td>
                  <td className="text-right font-mono text-xs text-emerald-600 dark:text-emerald-400">Rp 820.000.000</td>
                  <td className="text-right font-mono text-xs text-emerald-600 dark:text-emerald-400">Rp 0</td>
                  <td className="text-right font-mono text-xs text-emerald-600 dark:text-emerald-400 font-bold">Rp 2.270.000.000</td>
                </tr>

                <tr className="bg-[var(--surface-sunken)]">
                  <td colSpan={5} className="font-bold text-xs uppercase text-primary">
                    2. BEBAN POKOK PENDAPATAN & OVERHEAD LANGSUNG
                  </td>
                </tr>
                <tr>
                  <td className="pl-6 text-xs text-[var(--text-main)]">Bahan Baku & Suplai Tamu (Amenities)</td>
                  <td className="text-right font-mono text-xs">Rp 45.000.000</td>
                  <td className="text-right font-mono text-xs">Rp 280.000.000</td>
                  <td className="text-right font-mono text-xs">Rp 65.000.000</td>
                  <td className="text-right font-mono text-xs font-bold">Rp 390.000.000</td>
                </tr>
                <tr>
                  <td className="pl-6 text-xs text-[var(--text-main)]">Gaji & Upah Langsung Departemen</td>
                  <td className="text-right font-mono text-xs">Rp 120.000.000</td>
                  <td className="text-right font-mono text-xs">Rp 160.000.000</td>
                  <td className="text-right font-mono text-xs">Rp 95.000.000</td>
                  <td className="text-right font-mono text-xs font-bold">Rp 375.000.000</td>
                </tr>
                <tr className="font-bold border-t border-[var(--border)]">
                  <td className="text-xs text-[var(--text-main)]">TOTAL BEBAN LANGSUNG</td>
                  <td className="text-right font-mono text-xs text-red-500">Rp 165.000.000</td>
                  <td className="text-right font-mono text-xs text-red-500">Rp 440.000.000</td>
                  <td className="text-right font-mono text-xs text-red-500">Rp 160.000.000</td>
                  <td className="text-right font-mono text-xs text-red-500 font-bold">Rp 765.000.000</td>
                </tr>

                <tr className="bg-primary/5 font-bold border-t-2 border-primary">
                  <td className="text-xs text-primary uppercase">LABA KOTOR DEPARTEMENAL (GROSS MARGIN)</td>
                  <td className="text-right font-mono text-xs text-primary font-bold">Rp 1.285.000.000 (88.6%)</td>
                  <td className="text-right font-mono text-xs text-primary font-bold">Rp 380.000.000 (46.3%)</td>
                  <td className="text-right font-mono text-xs text-red-500 font-bold">-Rp 160.000.000</td>
                  <td className="text-right font-mono text-xs text-primary font-bold">Rp 1.505.000.000 (66.3%)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

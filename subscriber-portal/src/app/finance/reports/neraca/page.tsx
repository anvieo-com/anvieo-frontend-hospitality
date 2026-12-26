"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Landmark, RefreshCw, Download, FileText, FileSpreadsheet, Calendar, CheckCircle2, AlertCircle, Columns, AlignJustify } from "lucide-react";
import { api } from "@/lib/accountingApi";
import { apiErrorMessage } from "@/lib/api";
import { exportGenericTableToExcel, exportGenericTableToWord, exportElementToPdf } from "@/lib/reportExportHelper";

export default function ReportsNeracaPage() {
  const [asOfDate, setAsOfDate] = useState(new Date().toISOString().split("T")[0]);
  const [layout, setLayout] = useState<"STAFEL" | "SKONTRO">("STAFEL");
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
      const res = await api.getBalanceSheet(asOfDate);
      setData(res);
    } catch (err) {
      setError(apiErrorMessage(err, "Gagal memuat Laporan Posisi Keuangan"));
    } finally {
      setLoading(false);
    }
  }

  const isEquationBalanced = data?.is_balanced;

  const handleExportExcel = () => {
    if (!data) return;
    const headers = ['Komponen Neraca', 'Jumlah (Rp)'];
    const rows: (string | number)[][] = [];

    rows.push(['I. ASET (ASSETS)', '']);
    rows.push(['   A. ASET LANCAR', '']);
    (data.current_assets || []).forEach((a: any) => {
      rows.push([`      ${a.account_code || ''} ${a.name || a.account_name}`, parseFloat(a.amount || 0)]);
    });
    rows.push(['   TOTAL ASET LANCAR', parseFloat(data.total_current_assets || 0)]);
    rows.push([]);

    rows.push(['   B. ASET TIDAK LANCAR / TETAP', '']);
    (data.fixed_assets || []).forEach((a: any) => {
      rows.push([`      ${a.account_code || ''} ${a.name || a.account_name}`, parseFloat(a.amount || 0)]);
    });
    rows.push(['   TOTAL ASET TETAP', parseFloat(data.total_fixed_assets || 0)]);
    rows.push(['TOTAL ASET (AKTIVA)', parseFloat(data.total_assets || 0)]);
    rows.push([]);

    rows.push(['II. KEWAJIBAN (LIABILITIES)', '']);
    [...data.current_liabilities, ...data.long_term_liabilities].forEach((l: any) => {
      rows.push([`      ${l.account_code || ''} ${l.name || l.account_name}`, parseFloat(l.amount || 0)]);
    });
    rows.push(['TOTAL KEWAJIBAN', parseFloat(data.total_liabilities || 0)]);
    rows.push([]);

    rows.push(['III. EKUITAS (EQUITY)', '']);
    (data.equity || []).forEach((e: any) => {
      rows.push([`      ${e.account_code || ''} ${e.name || e.account_name}`, parseFloat(e.amount || 0)]);
    });
    rows.push(['Laba / rugi tahun berjalan', Number(data.current_net_income)]);
    rows.push(['TOTAL EKUITAS', parseFloat(data.total_equity || 0)]);
    rows.push(['TOTAL KEWAJIBAN & EKUITAS (PASIVA)', (parseFloat(data.total_liabilities || 0) + parseFloat(data.total_equity || 0))]);

    exportGenericTableToExcel({
      filename: `Neraca_${data.as_of_date}`,
      title: 'LAPORAN POSISI KEUANGAN (NERACA)',
      subtitle: `Posisi Per Tanggal: ${data.as_of_date}`,
      headers,
      rows
    });
  };

  const handleExportWord = () => {
    if (!data) return;
    const headers = ['Komponen Neraca', 'Jumlah (Rp)'];
    const rows: (string | number)[][] = [];

    rows.push(['I. ASET (ASSETS)', '']);
    rows.push(['   A. ASET LANCAR', '']);
    (data.current_assets || []).forEach((a: any) => {
      rows.push([`      ${a.account_code || ''} ${a.name || a.account_name}`, parseFloat(a.amount || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    });
    rows.push(['   TOTAL ASET LANCAR', parseFloat(data.total_current_assets || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['', '']);

    rows.push(['   B. ASET TIDAK LANCAR / TETAP', '']);
    (data.fixed_assets || []).forEach((a: any) => {
      rows.push([`      ${a.account_code || ''} ${a.name || a.account_name}`, parseFloat(a.amount || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    });
    rows.push(['   TOTAL ASET TETAP', parseFloat(data.total_fixed_assets || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['TOTAL ASET (AKTIVA)', parseFloat(data.total_assets || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['', '']);

    rows.push(['II. KEWAJIBAN (LIABILITIES)', '']);
    [...data.current_liabilities, ...data.long_term_liabilities].forEach((l: any) => {
      rows.push([`      ${l.account_code || ''} ${l.name || l.account_name}`, parseFloat(l.amount || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    });
    rows.push(['TOTAL KEWAJIBAN', parseFloat(data.total_liabilities || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['', '']);

    rows.push(['III. EKUITAS (EQUITY)', '']);
    (data.equity || []).forEach((e: any) => {
      rows.push([`      ${e.account_code || ''} ${e.name || e.account_name}`, parseFloat(e.amount || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    });
    rows.push(['Laba / rugi tahun berjalan', Number(data.current_net_income)]);
    rows.push(['TOTAL EKUITAS', parseFloat(data.total_equity || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['TOTAL KEWAJIBAN & EKUITAS (PASIVA)', (parseFloat(data.total_liabilities || 0) + parseFloat(data.total_equity || 0)).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);

    exportGenericTableToWord({
      filename: `Neraca_${data.as_of_date}`,
      title: 'LAPORAN POSISI KEUANGAN (NERACA)',
      subtitle: `Posisi Per Tanggal: ${data.as_of_date}`,
      headers,
      rows
    });
  };

  const handleExportPdf = () => {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `Neraca_${data.as_of_date}`, 'portrait');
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
            <Landmark className="w-4 h-4 text-purple-600" />
            <span>Laporan Posisi Keuangan (Neraca / Balance Sheet)</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Aset, Kewajiban, dan Ekuitas Perusahaan dengan verifikasi persamaan akuntansi (Aktiva = Pasiva)
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Layout Toggle */}
          <div className="flex items-center p-0.5 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)] text-xs">
            <button
              onClick={() => setLayout("STAFEL")}
              className={`px-2 py-1 rounded flex items-center gap-1 font-medium ${layout === "STAFEL" ? "bg-[var(--surface)] shadow text-primary font-bold" : "text-[var(--text-muted)]"}`}
            >
              <AlignJustify className="w-3.5 h-3.5" />
              <span>Stafel (Vertikal)</span>
            </button>
            <button
              onClick={() => setLayout("SKONTRO")}
              className={`px-2 py-1 rounded flex items-center gap-1 font-medium ${layout === "SKONTRO" ? "bg-[var(--surface)] shadow text-primary font-bold" : "text-[var(--text-muted)]"}`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Skontro (2-Kolom)</span>
            </button>
          </div>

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
              LAPORAN POSISI KEUANGAN (NERACA)
            </h2>
            <p className="text-xs font-mono text-[var(--text-muted)] mt-1">
              Posisi Per Tanggal: {asOfDate} | Format: {layout === "STAFEL" ? "Stafel Vertikal" : "Skontro 2-Kolom"}
            </p>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              Mengkalkulasi posisi aset, kewajiban, dan ekuitas...
            </div>
          ) : !data ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              Data neraca tidak tersedia untuk tanggal ini.
            </div>
          ) : layout === "SKONTRO" ? (
            /* SKONTRO 2-KOLOM (AKTIVA DI KIRI, PASIVA DI KANAN) */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              {/* Sisi Kiri: Aset / Aktiva */}
              <div className="space-y-4">
                <h3 className="font-bold text-xs uppercase text-primary pb-1 border-b border-[var(--border)]">
                  AKTIVA (ASSETS)
                </h3>
                <div className="space-y-2">
                  <span className="font-bold text-[11px] text-[var(--text-muted)]">ASET LANCAR</span>
                  {(data.current_assets || []).map((a: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)] pl-2">
                      <span>{a.name || a.account_name}</span>
                      <span className="font-mono">Rp {parseFloat(a.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-1 font-semibold text-primary pl-2">
                    <span>Subtotal Aset Lancar</span>
                    <span className="font-mono">Rp {parseFloat(data.total_current_assets || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <span className="font-bold text-[11px] text-[var(--text-muted)]">ASET TETAP</span>
                  {(data.fixed_assets || []).map((a: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)] pl-2">
                      <span>{a.name || a.account_name}</span>
                      <span className="font-mono">Rp {parseFloat(a.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-1 font-semibold text-primary pl-2">
                    <span>Subtotal Aset Tetap</span>
                    <span className="font-mono">Rp {parseFloat(data.total_fixed_assets || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 flex justify-between font-bold text-xs mt-4">
                  <span className="text-primary uppercase">TOTAL AKTIVA (ASET)</span>
                  <span className="font-mono text-primary">
                    Rp {parseFloat(data.total_assets || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Sisi Kanan: Kewajiban & Ekuitas / Pasiva */}
              <div className="space-y-4">
                <h3 className="font-bold text-xs uppercase text-purple-600 pb-1 border-b border-[var(--border)]">
                  PASIVA (LIABILITIES & EQUITY)
                </h3>
                <div className="space-y-2">
                  <span className="font-bold text-[11px] text-[var(--text-muted)]">KEWAJIBAN JANGKA PENDEK</span>
                  {[...data.current_liabilities, ...data.long_term_liabilities].map((l: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)] pl-2">
                      <span>{l.name || l.account_name}</span>
                      <span className="font-mono">Rp {parseFloat(l.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-1 font-semibold text-purple-600 pl-2">
                    <span>Subtotal Kewajiban</span>
                    <span className="font-mono">Rp {parseFloat(data.total_liabilities || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <span className="font-bold text-[11px] text-[var(--text-muted)]">EKUITAS PEMILIK</span>
                  {(data.equity || []).map((e: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)] pl-2">
                      <span>{e.name || e.account_name}</span>
                      <span className="font-mono">Rp {parseFloat(e.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-1">
                    <span>Laba / rugi tahun berjalan</span>
                    <span>Rp {Number(data.current_net_income).toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between py-1 font-semibold text-purple-600 pl-2">
                    <span>Subtotal Ekuitas</span>
                    <span className="font-mono">Rp {parseFloat(data.total_equity || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20 flex justify-between font-bold text-xs mt-4">
                  <span className="text-purple-600 uppercase">TOTAL PASIVA (KEWAJIBAN + EKUITAS)</span>
                  <span className="font-mono text-purple-600">
                    Rp {(parseFloat(data.total_liabilities || 0) + parseFloat(data.total_equity || 0)).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* STAFEL VERTIKAL */
            <div className="space-y-6 text-xs max-w-3xl mx-auto">
              {/* 1. ASET */}
              <div>
                <h3 className="font-bold text-xs uppercase text-primary pb-1 border-b border-[var(--border)] mb-2">
                  1. ASET (AKTIVA)
                </h3>
                <div className="space-y-1 pl-4">
                  <span className="font-bold text-[11px] text-[var(--text-muted)] block mt-2">A. ASET LANCAR</span>
                  {(data.current_assets || []).map((a: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)] pl-2">
                      <span>{a.name || a.account_name}</span>
                      <span className="font-mono">Rp {parseFloat(a.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                  <span className="font-bold text-[11px] text-[var(--text-muted)] block mt-3">B. ASET TETAP</span>
                  {(data.fixed_assets || []).map((a: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)] pl-2">
                      <span>{a.name || a.account_name}</span>
                      <span className="font-mono">Rp {parseFloat(a.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold text-primary border-t border-[var(--border)] mt-2">
                    <span>TOTAL ASET (AKTIVA)</span>
                    <span className="font-mono">Rp {parseFloat(data.total_assets || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>

              {/* 2. KEWAJIBAN */}
              <div>
                <h3 className="font-bold text-xs uppercase text-primary pb-1 border-b border-[var(--border)] mb-2">
                  2. KEWAJIBAN (LIABILITAS)
                </h3>
                <div className="space-y-1 pl-4">
                  {[...data.current_liabilities, ...data.long_term_liabilities].map((l: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)] pl-2">
                      <span>{l.name || l.account_name}</span>
                      <span className="font-mono">Rp {parseFloat(l.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold text-red-500 border-t border-[var(--border)] mt-2">
                    <span>TOTAL KEWAJIBAN</span>
                    <span className="font-mono">Rp {parseFloat(data.total_liabilities || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>

              {/* 3. EKUITAS */}
              <div>
                <h3 className="font-bold text-xs uppercase text-primary pb-1 border-b border-[var(--border)] mb-2">
                  3. EKUITAS PEMILIK
                </h3>
                <div className="space-y-1 pl-4">
                  {(data.equity || []).map((e: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)] pl-2">
                      <span>{e.name || e.account_name}</span>
                      <span className="font-mono">Rp {parseFloat(e.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold text-purple-600 border-t border-[var(--border)] mt-2">
                    <span>TOTAL EKUITAS</span>
                    <span className="font-mono">Rp {parseFloat(data.total_equity || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>

              {/* Equation Guard */}
              <div className="p-4 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)] flex items-center justify-between font-bold text-xs">
                <span className="text-[var(--text-main)]">VERIFIKASI PERSAMAAN AKUNTANSI (AKTIVA = PASIVA):</span>
                {isEquationBalanced ? (
                  <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>SEIMBANG (Rp {parseFloat(data.total_assets || 0).toLocaleString("id-ID")})</span>
                  </span>
                ) : (
                  <span className="text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    <span>TIDAK SEIMBANG</span>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

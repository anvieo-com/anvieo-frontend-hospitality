"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, RefreshCw, Download, FileText, FileSpreadsheet, Calendar, AlertCircle } from "lucide-react";
import { api } from "@/lib/accountingApi";
import { exportGenericTableToExcel, exportGenericTableToWord, exportElementToPdf } from "@/lib/reportExportHelper";

export default function ReportsArusKasPage() {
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
    try {
      const res = await api.getCashFlow(startDate, endDate);
      setData(res);
    } catch (err: any) {
      setError(err.message || "Gagal memuat Laporan Arus Kas");
    } finally {
      setLoading(false);
    }
  }

  const handleExportExcel = () => {
    if (!data) return;
    const headers = ['Aktivitas Kas', 'Arus Kas Masuk / (Keluar) (Rp)'];
    const rows: (string | number)[][] = [];

    rows.push(['1. ARUS KAS DARI AKTIVITAS OPERASI', '']);
    (data.operating_activities || []).forEach((o: any) => {
      rows.push([`   ${o.description || o.account_name}`, parseFloat(o.amount || 0)]);
    });
    rows.push(['ARUS KAS BERSIH DARI AKTIVITAS OPERASI', parseFloat(data.net_operating_cash || 0)]);
    rows.push([]);

    rows.push(['2. ARUS KAS DARI AKTIVITAS INVESTASI', '']);
    (data.investing_activities || []).forEach((i: any) => {
      rows.push([`   ${i.description || i.account_name}`, parseFloat(i.amount || 0)]);
    });
    rows.push(['ARUS KAS BERSIH DARI AKTIVITAS INVESTASI', parseFloat(data.net_investing_cash || 0)]);
    rows.push([]);

    rows.push(['3. ARUS KAS DARI AKTIVITAS PENDANAAN', '']);
    (data.financing_activities || []).forEach((f: any) => {
      rows.push([`   ${f.description || f.account_name}`, parseFloat(f.amount || 0)]);
    });
    rows.push(['ARUS KAS BERSIH DARI AKTIVITAS PENDANAAN', parseFloat(data.net_financing_cash || 0)]);
    rows.push([]);

    rows.push(['KENAIKAN / (PENURUNAN) BERSIH KAS', parseFloat(data.net_cash_change || 0)]);
    rows.push(['SALDO AWAL KAS DAN SETARA KAS', parseFloat(data.beginning_cash || 0)]);
    rows.push(['SALDO AKHIR KAS DAN SETARA KAS', parseFloat(data.ending_cash || 0)]);

    exportGenericTableToExcel({
      filename: `Arus_Kas_${startDate}_${endDate}`,
      title: 'LAPORAN ARUS KAS (METODE LANGSUNG)',
      subtitle: `Periode: ${startDate} s/d ${endDate} | Standar PSAK No. 2`,
      headers,
      rows
    });
  };

  const handleExportWord = () => {
    if (!data) return;
    const headers = ['Aktivitas Kas', 'Arus Kas Masuk / (Keluar) (Rp)'];
    const rows: (string | number)[][] = [];

    rows.push(['1. ARUS KAS DARI AKTIVITAS OPERASI', '']);
    (data.operating_activities || []).forEach((o: any) => {
      rows.push([`   ${o.description || o.account_name}`, parseFloat(o.amount || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    });
    rows.push(['ARUS KAS BERSIH DARI AKTIVITAS OPERASI', parseFloat(data.net_operating_cash || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['', '']);

    rows.push(['2. ARUS KAS DARI AKTIVITAS INVESTASI', '']);
    (data.investing_activities || []).forEach((i: any) => {
      rows.push([`   ${i.description || i.account_name}`, parseFloat(i.amount || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    });
    rows.push(['ARUS KAS BERSIH DARI AKTIVITAS INVESTASI', parseFloat(data.net_investing_cash || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['', '']);

    rows.push(['3. ARUS KAS DARI AKTIVITAS PENDANAAN', '']);
    (data.financing_activities || []).forEach((f: any) => {
      rows.push([`   ${f.description || f.account_name}`, parseFloat(f.amount || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    });
    rows.push(['ARUS KAS BERSIH DARI AKTIVITAS PENDANAAN', parseFloat(data.net_financing_cash || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['', '']);

    rows.push(['KENAIKAN / (PENURUNAN) BERSIH KAS', parseFloat(data.net_cash_change || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['SALDO AWAL KAS DAN SETARA KAS', parseFloat(data.beginning_cash || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);
    rows.push(['SALDO AKHIR KAS DAN SETARA KAS', parseFloat(data.ending_cash || 0).toLocaleString('id-ID', { minimumFractionDigits: 2 })]);

    exportGenericTableToWord({
      filename: `Arus_Kas_${startDate}_${endDate}`,
      title: 'LAPORAN ARUS KAS (METODE LANGSUNG)',
      subtitle: `Periode: ${startDate} s/d ${endDate} | Standar PSAK No. 2`,
      headers,
      rows
    });
  };

  const handleExportPdf = () => {
    const el = document.getElementById('report-canvas');
    if (el) {
      exportElementToPdf(el, `Arus_Kas_${startDate}_${endDate}`, 'portrait');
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
            <BarChart3 className="w-4 h-4 text-cyan-600" />
            <span>Laporan Arus Kas Langsung (Statement of Cash Flows)</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Klasifikasi mutasi kas riil: Aktivitas Operasi, Aktivitas Investasi, dan Aktivitas Pendanaan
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
              <span className="text-[var(--text-muted)]">Periode Arus Kas:</span>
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
              LAPORAN ARUS KAS (METODE LANGSUNG)
            </h2>
            <p className="text-xs font-mono text-[var(--text-muted)] mt-1">
              Periode: {startDate} s/d {endDate} | Standar PSAK No. 2
            </p>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              Mengkalkulasi arus kas per aktivitas...
            </div>
          ) : !data ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              Data arus kas tidak tersedia untuk periode ini.
            </div>
          ) : (
            <div className="space-y-6 text-xs max-w-3xl mx-auto">
              {/* 1. Aktivitas Operasi */}
              <div>
                <h3 className="font-bold text-xs uppercase text-primary pb-1 border-b border-[var(--border)] mb-2">
                  1. ARUS KAS DARI AKTIVITAS OPERASI
                </h3>
                <div className="space-y-1 pl-4">
                  {(data.operating_activities || []).map((o: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)]">
                      <span>{o.description || o.name}</span>
                      <span className="font-mono">
                        Rp {parseFloat(o.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold text-primary border-t border-[var(--border)]">
                    <span>ARUS KAS BERSIH DARI AKTIVITAS OPERASI</span>
                    <span className="font-mono">
                      Rp {parseFloat(data.net_operating_cash || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Aktivitas Investasi */}
              <div>
                <h3 className="font-bold text-xs uppercase text-primary pb-1 border-b border-[var(--border)] mb-2">
                  2. ARUS KAS DARI AKTIVITAS INVESTASI
                </h3>
                <div className="space-y-1 pl-4">
                  {(data.investing_activities || []).map((i: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)]">
                      <span>{i.description || i.name}</span>
                      <span className="font-mono">
                        Rp {parseFloat(i.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold text-purple-600 border-t border-[var(--border)]">
                    <span>ARUS KAS BERSIH DARI AKTIVITAS INVESTASI</span>
                    <span className="font-mono">
                      Rp {parseFloat(data.net_investing_cash || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Aktivitas Pendanaan */}
              <div>
                <h3 className="font-bold text-xs uppercase text-primary pb-1 border-b border-[var(--border)] mb-2">
                  3. ARUS KAS DARI AKTIVITAS PENDANAAN
                </h3>
                <div className="space-y-1 pl-4">
                  {(data.financing_activities || []).map((f: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-1 border-b border-dashed border-[var(--border)]">
                      <span>{f.description || f.name}</span>
                      <span className="font-mono">
                        Rp {parseFloat(f.amount || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold text-emerald-600 dark:text-emerald-400 border-t border-[var(--border)]">
                    <span>ARUS KAS BERSIH DARI AKTIVITAS PENDANAAN</span>
                    <span className="font-mono">
                      Rp {parseFloat(data.net_financing_cash || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Net Cash & Reconciliation */}
              <div className="p-4 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)] space-y-2 font-mono text-xs">
                <div className="flex justify-between font-bold text-primary">
                  <span>KENAIKAN / (PENURUNAN) BERSIH KAS:</span>
                  <span>Rp {parseFloat(data.net_change_in_cash || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-[var(--text-muted)]">
                  <span>SALDO KAS AWAL PERIODE:</span>
                  <span>Rp {parseFloat(data.beginning_cash || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-emerald-600 dark:text-emerald-400 pt-2 border-t border-[var(--border)]">
                  <span>SALDO KAS AKHIR PERIODE (REKONSILIASI KAS & BANK):</span>
                  <span>Rp {parseFloat(data.ending_cash || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

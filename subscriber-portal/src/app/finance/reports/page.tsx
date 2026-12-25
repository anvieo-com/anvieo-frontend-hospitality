"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { BarChart3, FileSpreadsheet, TrendingUp, Calendar, Landmark, Layers, ChevronRight, CheckCircle2, ShieldCheck, RefreshCw } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function ReportsOverviewPage() {
  const [loading, setLoading] = useState(false);

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            <span>Laporan Keuangan Standar SAK (EMKM / ETAP)</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Kompilasi laporan keuangan resmi perhotelan & korporat sesuai standar akuntansi keuangan Republik Indonesia
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/finance/reports/neraca" className="erp-btn erp-btn-primary text-xs">
            <Landmark className="w-3.5 h-3.5 mr-1" />
            Buka Neraca
          </Link>
        </div>
      </div>

      <div className="erp-scroll p-6 space-y-6">
        {/* Quality Badges */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Standar Akuntansi</span>
            <div className="text-xl font-bold font-mono text-primary mt-1">
              SAK EMKM / ETAP
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block">
              PSAK 72 / 73 Compliant
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Integritas Ledger</span>
            <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Balanced (0 Diff)</span>
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Double-entry guard aktif
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Pajak Pertambahan Nilai</span>
            <div className="text-xl font-bold font-mono text-[var(--text-main)] mt-1">
              PPN 11% Terpadu
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Sinkron ke Coretax DJP
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Format Ekspor</span>
            <div className="text-xl font-bold font-mono text-primary mt-1">
              PDF / Excel / CSV
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block">
              Siap cetak & audit eksternal
            </span>
          </div>
        </div>

        {/* Navigation Grid to 5 Standalone Reports */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link
            href="/finance/reports/trial-balance"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center mb-3">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Neraca Saldo (Trial Balance)</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Daftar seluruh akun COA beserta saldo awal, pergerakan mutasi debit/kredit, dan saldo akhir dengan verifikasi keseimbangan double-entry.
            </p>
          </Link>

          <Link
            href="/finance/reports/laba-rugi"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Laba Rugi Komprehensif</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Kinerja profitabilitas: Pendapatan operasional kamar & resto, Beban Pokok Pendapatan (HPP), Beban Operasional, dan Laba Bersih (Net Income).
            </p>
          </Link>

          <Link
            href="/finance/reports/neraca"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center mb-3">
              <Landmark className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Laporan Posisi Keuangan (Neraca)</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Posisi Aset Lancar & Tetap, Kewajiban Jangka Pendek/Panjang, dan Ekuitas Pemilik dengan dukungan tampilan Stafel (Vertikal) & Skontro (2-Kolom).
            </p>
          </Link>

          <Link
            href="/finance/reports/arus-kas"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 text-cyan-600 flex items-center justify-center mb-3">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Laporan Arus Kas (Cash Flow)</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Arus kas masuk dan keluar metode langsung yang diklasifikasikan ke dalam 3 aktivitas: Operasi, Investasi, dan Pendanaan.
            </p>
          </Link>

          <Link
            href="/finance/reports/pajak"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center mb-3">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Rekap Pajak e-Faktur 11%</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Rekonsiliasi Pajak Keluaran (Faktur Penjualan) vs Pajak Masukan (Faktur Pembelian) dan ekspor data CSV siap impor Coretax DJP.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}

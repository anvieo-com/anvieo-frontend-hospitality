"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Lock, Unlock, Calendar, CheckCircle2, AlertCircle, RefreshCw, ChevronRight, DollarSign, ShieldCheck } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function ClosingOverviewPage() {
  const [periods, setPeriods] = useState<any[]>([]);
  const [fiscalYears, setFiscalYears] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [pList, yList] = await Promise.all([
        api.listPeriods(),
        api.listFiscalYears(),
      ]);
      setPeriods(pList);
      setFiscalYears(yList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const openPeriods = periods.filter((p) => p.status === "OPEN" || !p.is_closed);
  const closedPeriods = periods.filter((p) => p.status === "CLOSED" || p.is_closed);
  const activeYear = fiscalYears.find((y) => !y.is_closed) || fiscalYears[0];

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Lock className="w-4 h-4 text-primary" />
            <span>Tutup Buku Fiskal & Manajemen Periode Akuntansi</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Penguncian transaksi periode bulanan, revaluasi valas kurs Bank Indonesia, dan tutup buku tahunan ke laba ditahan
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/finance/closing/bulanan" className="erp-btn erp-btn-primary text-xs">
            <Lock className="w-3.5 h-3.5 mr-1" />
            Tutup Buku Bulanan
          </Link>
          <Link href="/finance/closing/tahunan" className="erp-btn erp-btn-secondary text-xs">
            <Calendar className="w-3.5 h-3.5 mr-1" />
            Tutup Buku Tahunan
          </Link>
          <button onClick={loadData} className="erp-btn erp-btn-secondary text-xs" title="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="erp-scroll p-6 space-y-6">
        {/* KPI Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Tahun Buku Aktif</span>
            <div className="text-xl font-bold font-mono text-primary mt-1">
              {activeYear ? activeYear.year : "2026"}
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block">
              Status: {activeYear?.is_closed ? "CLOSED" : "OPEN (Aktif)"}
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Periode Terbuka</span>
            <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
              {openPeriods.length} Bulan
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Dapat menerima posting jurnal
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Periode Terkunci</span>
            <div className="text-xl font-bold font-mono text-amber-500 mt-1">
              {closedPeriods.length} Bulan
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Immutability guard aktif
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Audit Unlock Trail</span>
            <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Cryptographic</span>
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Setiap pembukaan kunci diaudit
            </span>
          </div>
        </div>

        {/* Feature Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            href="/finance/closing/bulanan"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center mb-3">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Tutup Buku Bulanan & Revaluasi Valas BI</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Penguncian transaksi bulanan, pembaruan kurs tengah Bank Indonesia (USD, SGD, EUR, JPY), auto-jurnal selisih kurs belum terealisasi (*unrealized forex*), dan audit log pembukaan kunci.
            </p>
          </Link>

          <Link
            href="/finance/closing/tahunan"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center mb-3">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Tutup Buku Akhir Tahun Fiskal</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Menutup seluruh akun nominal (Pendapatan & Beban), menjurnal saldo laba/rugi bersih ke akun Laba Ditahan (Retained Earnings 3-2001), dan menginisialisasi neraca saldo awal tahun baru.
            </p>
          </Link>
        </div>

        {/* Periods Table */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                Status Periode Fiskal Bulanan
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Daftar bulan kalender dan status izin posting transaksi
              </p>
            </div>
            <Link href="/finance/closing/bulanan" className="erp-btn erp-btn-secondary text-xs">
              Kelola Penguncian
            </Link>
          </div>

          <div className="erp-table-container">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>KODE PERIODE</th>
                  <th>NAMA PERIODE</th>
                  <th>TANGGAL AWAL</th>
                  <th>TANGGAL AKHIR</th>
                  <th className="text-center">STATUS PENGUNCIAN</th>
                </tr>
              </thead>
              <tbody>
                {periods.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-6 text-xs text-[var(--text-muted)]">
                      Belum ada periode fiskal yang dikonfigurasi.
                    </td>
                  </tr>
                ) : (
                  periods.map((p) => {
                    const isClosed = p.is_closed || p.status === "CLOSED";
                    return (
                      <tr key={p.id}>
                        <td className="font-mono text-xs font-bold text-primary">{p.period_number || p.code || "P"}</td>
                        <td className="text-xs font-medium text-[var(--text-main)]">{p.name || `Periode Bulan ${p.period_number}`}</td>
                        <td className="text-xs font-mono text-[var(--text-muted)]">{p.start_date}</td>
                        <td className="text-xs font-mono text-[var(--text-muted)]">{p.end_date}</td>
                        <td className="text-center">
                          <span className={`chip text-[10px] ${isClosed ? "chip-danger" : "chip-success"}`}>
                            {isClosed ? "TERKUNCI (CLOSED)" : "TERBUKA (OPEN)"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

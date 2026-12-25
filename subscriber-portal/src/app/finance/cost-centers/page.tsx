"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Layers, Briefcase, Plus, TrendingUp, DollarSign, ChevronRight, BarChart2, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function CostCentersOverviewPage() {
  const [departments, setDepartments] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [dList, pList] = await Promise.all([
        api.listDepartments(),
        api.listProjects(),
      ]);
      setDepartments(dList);
      setProjects(pList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const totalContractVal = projects.reduce((acc, p) => acc + Number(p.contract_amount || 0), 0);

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            <span>Pusat Biaya (Cost Center) & Job Costing Proyek</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Alokasi beban per departemen operasional, evaluasi margin kontrak proyek, dan laba rugi komparatif
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/finance/cost-centers/departemen" className="erp-btn erp-btn-primary text-xs">
            <Plus className="w-3.5 h-3.5 mr-1" />
            Departemen
          </Link>
          <Link href="/finance/cost-centers/proyek" className="erp-btn erp-btn-secondary text-xs">
            <Briefcase className="w-3.5 h-3.5 mr-1" />
            Proyek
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
            <span className="text-xs text-[var(--text-muted)] font-medium">Total Departemen</span>
            <div className="text-xl font-bold font-mono text-[var(--text-main)] mt-1">
              {departments.length} Cost Centers
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block">
              Unit alokasi beban operasional
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Proyek Kontrak Aktif</span>
            <div className="text-xl font-bold font-mono text-primary mt-1">
              {projects.length} Proyek
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Job Costing terisolasi
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Total Nilai Kontrak</span>
            <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
              Rp {totalContractVal.toLocaleString("id-ID")}
            </div>
            <span className="text-[10px] text-[var(--text-muted)] mt-1 block">
              Akumulasi komitmen klien
            </span>
          </div>

          <div className="erp-card p-4">
            <span className="text-xs text-[var(--text-muted)] font-medium">Metode Alokasi Biaya</span>
            <div className="text-xl font-bold font-mono text-[var(--text-main)] mt-1">
              Direct & Absorption
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block">
              Sesuai SAK & PSAK 72
            </span>
          </div>
        </div>

        {/* Feature Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/finance/cost-centers/departemen"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center mb-3">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Departemen (Cost Centers)</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Master unit kerja internal perusahaan (Front Office, F&B, Housekeeping, Sales, IT) untuk tag alokasi transaksi beban jurnal umum.
            </p>
          </Link>

          <Link
            href="/finance/cost-centers/proyek"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3">
              <Briefcase className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Proyek Kontrak (Job Costing)</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Pelacakan kontrak proyek per klien, kalkulasi biaya langsung BTKL, material & overhead, serta evaluasi margin laba kotor real-time.
            </p>
          </Link>

          <Link
            href="/finance/cost-centers/laba-rugi"
            className="erp-card p-5 hover:border-primary transition group block"
          >
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center mb-3">
              <BarChart2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text-main)] group-hover:text-primary transition flex items-center justify-between">
              <span>Laba Rugi Komparatif</span>
              <ChevronRight className="w-4 h-4 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
              Laporan pendapatan vs beban berdampingan (*side-by-side*) antar departemen untuk mengidentifikasi unit kerja paling profitabel.
            </p>
          </Link>
        </div>

        {/* Overview Tables */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Departemen List */}
          <div className="erp-card p-5">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--border)]">
              <h3 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" />
                <span>Departemen Terdaftar</span>
              </h3>
              <Link href="/finance/cost-centers/departemen" className="text-xs text-primary hover:underline">
                Kelola Semua →
              </Link>
            </div>
            <div className="erp-table-container">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>KODE</th>
                    <th>NAMA DEPARTEMEN</th>
                    <th className="text-center">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-4 text-xs text-[var(--text-muted)]">
                        Belum ada departemen terdaftar.
                      </td>
                    </tr>
                  ) : (
                    departments.slice(0, 5).map((d) => (
                      <tr key={d.id}>
                        <td className="font-mono text-xs font-bold text-primary">{d.code}</td>
                        <td className="text-xs font-medium text-[var(--text-main)]">{d.name}</td>
                        <td className="text-center">
                          <span className="chip chip-success text-[10px]">Aktif</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Proyek List */}
          <div className="erp-card p-5">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--border)]">
              <h3 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-emerald-600" />
                <span>Proyek Kontrak Terbaru</span>
              </h3>
              <Link href="/finance/cost-centers/proyek" className="text-xs text-primary hover:underline">
                Kelola Semua →
              </Link>
            </div>
            <div className="erp-table-container">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>KODE</th>
                    <th>NAMA PROYEK</th>
                    <th className="text-right">KONTRAK</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-4 text-xs text-[var(--text-muted)]">
                        Belum ada proyek kontrak terdaftar.
                      </td>
                    </tr>
                  ) : (
                    projects.slice(0, 5).map((p) => (
                      <tr key={p.id}>
                        <td className="font-mono text-xs font-bold text-primary">{p.code}</td>
                        <td className="text-xs font-medium text-[var(--text-main)]">{p.name}</td>
                        <td className="text-xs font-mono font-bold text-right text-emerald-600 dark:text-emerald-400">
                          Rp {Number(p.contract_amount || 0).toLocaleString("id-ID")}
                        </td>
                      </tr>
                    ))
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

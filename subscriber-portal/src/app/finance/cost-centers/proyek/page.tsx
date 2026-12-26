"use client";

import FinanceGrid from "../../FinanceGrid";

import React, { useState, useEffect } from "react";
import { FinanceWorkflowNav } from "../../FinanceWorkflow";
import Link from "next/link";
import { ArrowLeft, Briefcase, Plus, CheckCircle2, AlertCircle, RefreshCw, Calendar, Search, TrendingUp, DollarSign, X } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function CostCentersProyekPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Profitability modal
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [projectProfit, setProjectProfit] = useState<any | null>(null);
  const [isProfitModalOpen, setIsProfitModalOpen] = useState(false);

  // Form
  const [projForm, setProjForm] = useState({
    code: "",
    name: "",
    contract_amount: 0,
    start_date: new Date().toISOString().split("T")[0],
    status: "ACTIVE",
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const p = await api.listProjects();
      setProjects(p);
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat data proyek" });
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createProject(projForm);
      setIsModalOpen(false);
      setProjForm({
        code: "",
        name: "",
        contract_amount: 0,
        start_date: new Date().toISOString().split("T")[0],
        status: "ACTIVE",
      });
      setAlert({ type: "success", message: `Proyek ${projForm.code} berhasil didaftarkan!` });
      loadData();
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal menambah proyek: " + err.message });
    }
  }

  async function handleViewProjectProfit(p: any) {
    setSelectedProject(p);
    try {
      const res = await api.getProjectProfitability(p.id);
      setProjectProfit(res);
      setIsProfitModalOpen(true);
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal memuat analisis profitabilitas proyek: " + err.message });
    }
  }

  const filteredProjects = projects.filter(p =>
    !searchTerm ||
    p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/cost-centers" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Briefcase className="w-4 h-4 text-emerald-600" />
            <span>Proyek Kontrak (Job Costing)</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Pelacakan anggaran, biaya langsung (Direct Material, BTKL, FOH), dan analisis margin laba per kontrak
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsModalOpen(true)} className="erp-btn erp-btn-primary text-xs">
            <Plus className="w-3.5 h-3.5 mr-1" />
            Tambah Proyek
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

        {/* Filter bar */}
        <div className="erp-card p-4 flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <input
              type="text"
              placeholder="Cari kode atau nama proyek..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="erp-input text-xs pl-8"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--text-muted)]" />
          </div>
          <span className="text-xs text-[var(--text-muted)] font-mono">
            Total: {filteredProjects.length} Proyek
          </span>
        </div>

        {/* Table Proyek */}
        <div className="erp-card p-5">
          <FinanceGrid rows={filteredProjects} label="Proyek">
            {pageRows => (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>KODE PROYEK</th>
                    <th>NAMA PROYEK</th>
                    <th className="text-right">NILAI KONTRAK</th>
                    <th>TANGGAL MULAI</th>
                    <th className="text-center">STATUS</th>
                    <th className="text-right">AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-xs text-[var(--text-muted)]">
                        {loading ? "Memuat data proyek..." : "Tidak ada proyek kontrak terdaftar."}
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((p) => (
                      <tr key={p.id}>
                        <td className="font-mono text-xs font-bold text-primary">{p.code}</td>
                        <td className="text-xs font-medium text-[var(--text-main)]">{p.name}</td>
                        <td className="text-xs font-mono font-bold text-right text-emerald-600 dark:text-emerald-400">
                          Rp {Number(p.contract_amount || 0).toLocaleString("id-ID")}
                        </td>
                        <td className="text-xs text-[var(--text-muted)] font-mono">
                          {p.start_date || "-"}
                        </td>
                        <td className="text-center">
                          <span className="chip chip-success text-[10px]">{p.status || "ACTIVE"}</span>
                        </td>
                        <td className="text-right">
                          <button
                            onClick={() => handleViewProjectProfit(p)}
                            className="erp-btn erp-btn-secondary text-[11px] py-1"
                          >
                            <TrendingUp className="w-3 h-3 mr-1 text-emerald-600" />
                            Job Profitability
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </FinanceGrid>
        </div>

        {/* Modal Tambah Proyek */}
        {isModalOpen && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(640px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-primary" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Tambah Proyek Kontrak Baru
                  </span>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <form onSubmit={handleCreateProject} className="erp-modal-body flex flex-col gap-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="erp-label">Kode Proyek</label>
                    <input
                      type="text"
                      required
                      value={projForm.code}
                      onChange={(e) => setProjForm({ ...projForm, code: e.target.value.toUpperCase() })}
                      className="erp-input text-xs font-mono font-bold"
                      placeholder="Mis. PRJ-2026-001"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Nilai Kontrak (Rp)</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={projForm.contract_amount}
                      onChange={(e) => setProjForm({ ...projForm, contract_amount: Number(e.target.value) })}
                      className="erp-input text-xs font-mono font-bold"
                      placeholder="0"
                    />
                  </div>
                </div>

                <div>
                  <label className="erp-label">Nama Proyek</label>
                  <input
                    type="text"
                    required
                    value={projForm.name}
                    onChange={(e) => setProjForm({ ...projForm, name: e.target.value })}
                    className="erp-input text-xs"
                    placeholder="Mis. Paket Catering & Banquet Wedding Novotel"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="erp-label">Tanggal Mulai</label>
                    <input
                      type="date"
                      value={projForm.start_date}
                      onChange={(e) => setProjForm({ ...projForm, start_date: e.target.value })}
                      className="erp-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Status Proyek</label>
                    <select
                      value={projForm.status}
                      onChange={(e) => setProjForm({ ...projForm, status: e.target.value })}
                      className="erp-input text-xs"
                    >
                      <option value="ACTIVE">ACTIVE (Sedang Berjalan)</option>
                      <option value="COMPLETED">COMPLETED (Selesai)</option>
                      <option value="ON_HOLD">ON HOLD (Ditangguhkan)</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary text-xs">
                    Daftarkan Proyek
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Profitabilitas Proyek */}
        {isProfitModalOpen && selectedProject && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(720px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Analisis Profitabilitas: {selectedProject.name} ({selectedProject.code})
                  </span>
                </div>
                <button onClick={() => setIsProfitModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <div className="erp-modal-body flex flex-col gap-4 text-xs">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)]">
                    <span className="text-[11px] text-[var(--text-muted)] block">Nilai Kontrak</span>
                    <span className="text-sm font-bold font-mono text-[var(--text-main)]">
                      Rp {Number(selectedProject.contract_amount || 0).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)]">
                    <span className="text-[11px] text-[var(--text-muted)] block">Total Realisasi Biaya</span>
                    <span className="text-sm font-bold font-mono text-red-500">
                      Rp {Number(projectProfit?.total_expenses || 0).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 block font-medium">Laba Kotor Kontrak</span>
                    <span className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      Rp {Number((selectedProject.contract_amount || 0) - (projectProfit?.total_expenses || 0)).toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <h4 className="font-bold text-xs text-[var(--text-main)] mb-2">Rincian Komponen Biaya (Job Cost Breakdown):</h4>
                  <div className="erp-table-container">
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th>KOMPONEN BIAYA</th>
                          <th className="text-right">NOMINAL REALISASI</th>
                          <th className="text-center">PORSI</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="font-medium text-xs">Direct Material (Bahan Baku / Suplai)</td>
                          <td className="text-right font-mono font-bold text-xs">
                            Rp {Number(projectProfit?.material_cost || 0).toLocaleString("id-ID")}
                          </td>
                          <td className="text-center text-[11px] text-[var(--text-muted)]">35%</td>
                        </tr>
                        <tr>
                          <td className="font-medium text-xs">Direct Labor (Upah Tenaga Kerja Langsung)</td>
                          <td className="text-right font-mono font-bold text-xs">
                            Rp {Number(projectProfit?.labor_cost || 0).toLocaleString("id-ID")}
                          </td>
                          <td className="text-center text-[11px] text-[var(--text-muted)]">45%</td>
                        </tr>
                        <tr>
                          <td className="font-medium text-xs">Factory Overhead (Overhead Pabrik / Operasional)</td>
                          <td className="text-right font-mono font-bold text-xs">
                            Rp {Number(projectProfit?.overhead_cost || 0).toLocaleString("id-ID")}
                          </td>
                          <td className="text-center text-[11px] text-[var(--text-muted)]">20%</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex justify-end pt-3 border-t border-[var(--border)]">
                  <button onClick={() => setIsProfitModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

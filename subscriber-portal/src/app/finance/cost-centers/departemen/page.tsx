"use client";

import FinanceGrid from "../../FinanceGrid";

import React, { useState, useEffect } from "react";
import { FinanceWorkflowNav } from "../../FinanceWorkflow";
import Link from "next/link";
import { ArrowLeft, Layers, Plus, CheckCircle2, AlertCircle, RefreshCw, Calendar, Search } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function CostCentersDepartemenPage() {
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const [deptForm, setDeptForm] = useState({ code: "", name: "" });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const d = await api.listDepartments();
      setDepartments(d);
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat data departemen" });
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateDept(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createDepartment(deptForm);
      setIsModalOpen(false);
      setDeptForm({ code: "", name: "" });
      setAlert({ type: "success", message: `Departemen ${deptForm.code} berhasil ditambahkan!` });
      loadData();
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal menambah departemen: " + err.message });
    }
  }

  const filteredDepts = departments.filter(d =>
    !searchTerm ||
    d.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/cost-centers" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Layers className="w-4 h-4 text-blue-600" />
            <span>Departemen (Cost Centers)</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Daftar unit organisasi / pusat biaya operasional hotel & perusahaan untuk pembebanan anggaran
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsModalOpen(true)} className="erp-btn erp-btn-primary text-xs">
            <Plus className="w-3.5 h-3.5 mr-1" />
            Tambah Departemen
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
              placeholder="Cari kode atau nama departemen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="erp-input text-xs pl-8"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--text-muted)]" />
          </div>
          <span className="text-xs text-[var(--text-muted)] font-mono">
            Total: {filteredDepts.length} Unit
          </span>
        </div>

        {/* Table */}
        <div className="erp-card p-5">
          <FinanceGrid rows={filteredDepts} label="Departemen">
            {pageRows => (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>KODE DEPARTEMEN</th>
                    <th>NAMA DEPARTEMEN</th>
                    <th>TANGGAL REGISTRASI</th>
                    <th className="text-center">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDepts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8 text-xs text-[var(--text-muted)]">
                        {loading ? "Memuat data departemen..." : "Tidak ada departemen ditemukan."}
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((d) => (
                      <tr key={d.id}>
                        <td className="font-mono text-xs font-bold text-primary">{d.code}</td>
                        <td className="text-xs font-medium text-[var(--text-main)]">{d.name}</td>
                        <td className="text-xs text-[var(--text-muted)] font-mono">
                          {d.created_at ? new Date(d.created_at).toLocaleDateString("id-ID") : "-"}
                        </td>
                        <td className="text-center">
                          <span className="chip chip-success text-[10px]">Aktif</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </FinanceGrid>
        </div>

        {/* Modal Tambah Departemen */}
        {isModalOpen && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(560px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-primary" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Tambah Departemen Cost Center Baru
                  </span>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <form onSubmit={handleCreateDept} className="erp-modal-body flex flex-col gap-4 text-xs">
                <div>
                  <label className="erp-label">Kode Departemen</label>
                  <input
                    type="text"
                    required
                    value={deptForm.code}
                    onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
                    className="erp-input text-xs font-mono font-bold"
                    placeholder="Mis. DEPT-FO, DEPT-FB, DEPT-HK, DEPT-IT"
                  />
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">
                    Gunakan kode singkat untuk identifikasi tag jurnal umum.
                  </p>
                </div>

                <div>
                  <label className="erp-label">Nama Lengkap Departemen</label>
                  <input
                    type="text"
                    required
                    value={deptForm.name}
                    onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                    className="erp-input text-xs"
                    placeholder="Mis. Front Office & Reception, Food & Beverage Division"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary text-xs">
                    Simpan Departemen
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

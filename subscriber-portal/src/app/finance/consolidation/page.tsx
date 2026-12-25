"use client";

import React, { useState, useEffect } from "react";
import { Building2, Plus, Users, BarChart3, RefreshCw, X, CheckCircle2, ShieldCheck, Layers, ArrowRight, AlertCircle } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function ConsolidationPage() {
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<any | null>(null);
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Active Report Tab
  const [reportTab, setReportTab] = useState<"BALANCE_SHEET" | "INCOME_STATEMENT">("BALANCE_SHEET");
  const [asOfDate, setAsOfDate] = useState(new Date().toISOString().split("T")[0]);
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);

  // Report Data
  const [consolidatedBS, setConsolidatedBS] = useState<any | null>(null);
  const [consolidatedIS, setConsolidatedIS] = useState<any | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Modals
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);

  // Forms
  const [groupForm, setGroupForm] = useState({ code: "", name: "", reporting_currency: "IDR" });
  const [memberForm, setMemberForm] = useState({ tenant_id: "", ownership_percentage: 100 });

  useEffect(() => {
    loadGroupsAndCompanies();
  }, []);

  useEffect(() => {
    if (selectedGroup) {
      loadConsolidatedReport();
    }
  }, [selectedGroup, reportTab]);

  async function loadGroupsAndCompanies() {
    setLoading(true);
    try {
      const [gList, cList] = await Promise.all([
        api.listHoldingGroups(),
        api.listCompanies(),
      ]);
      setGroups(gList);
      setCompanies(cList);
      if (gList.length > 0 && !selectedGroup) {
        setSelectedGroup(gList[0]);
      }
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat data konsolidasi." });
    } finally {
      setLoading(false);
    }
  }

  async function loadConsolidatedReport() {
    if (!selectedGroup) return;
    setReportLoading(true);
    try {
      if (reportTab === "BALANCE_SHEET") {
        const bs = await api.getConsolidatedBalanceSheet(selectedGroup.id, asOfDate);
        setConsolidatedBS(bs);
      } else {
        const isData = await api.getConsolidatedIncomeStatement(selectedGroup.id, startDate, endDate);
        setConsolidatedIS(isData);
      }
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal memuat laporan konsolidasi: " + err.message });
    } finally {
      setReportLoading(false);
    }
  }

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createHoldingGroup(groupForm);
      setAlert({ type: "success", message: `Grup holding "${groupForm.name}" berhasil dibentuk!` });
      setIsGroupModalOpen(false);
      setGroupForm({ code: "", name: "", reporting_currency: "IDR" });
      loadGroupsAndCompanies();
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal membentuk grup: " + err.message });
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGroup) return;
    try {
      await api.addHoldingMember(selectedGroup.id, memberForm);
      setAlert({ type: "success", message: "Anak perusahaan berhasil ditambahkan ke grup holding!" });
      setIsMemberModalOpen(false);
      loadGroupsAndCompanies();
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal menambah anggota: " + err.message });
    }
  }

  return (
    <div className="erp-page">
      {/* Topbar Header */}
      <header className="erp-topbar">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[var(--text-main)] leading-tight">Konsolidasi Holding & Eliminasi Entitas</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Multi-Anak Perusahaan, Eliminasi Saldo Timbal Balik (Intercompany Reciprocal) & Translasi Mata Uang
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={loadGroupsAndCompanies} className="erp-btn erp-btn-secondary erp-btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setIsGroupModalOpen(true)}
            className="erp-btn erp-btn-primary erp-btn-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Bentuk Grup Holding</span>
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="erp-scroll">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Alert */}
          {alert && (
            <div
              className={`p-4 rounded-xl text-xs flex items-center justify-between border ${
                alert.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                  : "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300"
              }`}
            >
              <div className="flex items-center gap-2">
                {alert.type === "success" ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
                <span className="font-medium">{alert.message}</span>
              </div>
              <button onClick={() => setAlert(null)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">✕</button>
            </div>
          )}

          {/* Grid: Group Selector & Consolidated Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left Column: Holding Groups & Members */}
            <div className="space-y-4">
              <div className="erp-card p-4 space-y-3">
                <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">Pilih Grup Holding Aktif</h2>
                <div className="space-y-2">
                  {groups.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => setSelectedGroup(g)}
                      className={`w-full text-left p-3 rounded-xl border transition ${
                        selectedGroup?.id === g.id
                          ? "bg-primary/10 border-primary text-primary font-bold shadow-sm"
                          : "bg-[var(--surface-sunken)] border-[var(--border)] text-[var(--text-main)] hover:bg-[var(--surface-hover)]"
                      }`}
                    >
                      <p className="text-xs leading-tight font-bold">{g.name}</p>
                      <p className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">{g.code} • {g.reporting_currency}</p>
                      <p className="text-[10px] text-primary mt-1 font-semibold">{g.members?.length || 0} Entitas Terdaftar</p>
                    </button>
                  ))}
                  {groups.length === 0 && !loading && (
                    <p className="text-xs text-[var(--text-muted)] py-4 text-center">Belum ada grup holding.</p>
                  )}
                </div>
              </div>

              {selectedGroup && (
                <div className="erp-card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                      Anak Perusahaan ({selectedGroup.members?.length || 0})
                    </h3>
                    <button
                      onClick={() => {
                        const unadded = companies.find((c) => !selectedGroup.members?.some((m: any) => m.tenant_id === c.id));
                        setMemberForm({ tenant_id: unadded?.id || companies[0]?.id || "", ownership_percentage: 100 });
                        setIsMemberModalOpen(true);
                      }}
                      className="erp-btn erp-btn-secondary erp-btn-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {selectedGroup.members?.map((m: any) => (
                      <div key={m.id} className="p-2.5 bg-[var(--surface-sunken)] border border-[var(--border)] rounded-xl text-xs space-y-0.5">
                        <p className="font-bold text-[var(--text-main)]">{m.tenant_name}</p>
                        <div className="flex justify-between text-[10px] font-mono text-[var(--text-muted)]">
                          <span>Kode: {m.tenant_code}</span>
                          <span className="font-bold text-primary">Kepemilikan: {parseFloat(m.ownership_percentage)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Consolidation Worksheet */}
            <div className="lg:col-span-3 space-y-4">
              <div className="erp-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border)] w-fit">
                  <button
                    onClick={() => setReportTab("BALANCE_SHEET")}
                    className={`erp-btn erp-btn-sm ${reportTab === "BALANCE_SHEET" ? "erp-btn-primary" : "erp-btn-secondary"}`}
                  >
                    Neraca Konsolidasian
                  </button>
                  <button
                    onClick={() => setReportTab("INCOME_STATEMENT")}
                    className={`erp-btn erp-btn-sm ${reportTab === "INCOME_STATEMENT" ? "erp-btn-primary" : "erp-btn-secondary"}`}
                  >
                    Laba Rugi Konsolidasian
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--text-muted)]">Tanggal:</span>
                  <input
                    type="date"
                    value={asOfDate}
                    onChange={(e) => setAsOfDate(e.target.value)}
                    className="erp-input font-mono text-xs py-1"
                  />
                  <button
                    onClick={loadConsolidatedReport}
                    className="erp-btn erp-btn-primary erp-btn-sm"
                  >
                    Tampilkan
                  </button>
                </div>
              </div>

              {/* Table Report */}
              {reportLoading ? (
                <div className="erp-card p-12 text-center flex flex-col items-center justify-center space-y-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                  <span className="text-xs text-[var(--text-muted)]">Menggabungkan data ledger dan menghitung eliminasi antar-anak perusahaan...</span>
                </div>
              ) : (
                <>
                  {/* NERACA KONSOLIDASIAN */}
                  {reportTab === "BALANCE_SHEET" && consolidatedBS && (
                    <div className="erp-card overflow-hidden p-0 space-y-0">
                      <div className="p-4 border-b border-[var(--border)] text-center">
                        <h2 className="text-sm font-bold text-[var(--text-main)] uppercase tracking-wider">NERACA KONSOLIDASIAN GRUP</h2>
                        <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                          Grup: {consolidatedBS.group_name} • Posisi: {consolidatedBS.as_of_date} • Mata Uang: {consolidatedBS.reporting_currency}
                        </p>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="erp-table">
                          <thead>
                            <tr>
                              <th className="min-w-[200px]">Akun Neraca</th>
                              {selectedGroup?.members?.map((m: any) => (
                                <th key={m.tenant_code} className="text-right min-w-[130px] font-mono">
                                  {m.tenant_name}
                                </th>
                              ))}
                              <th className="text-right min-w-[120px] text-amber-600 dark:text-amber-400">Eliminasi Timbal Balik</th>
                              <th className="text-right min-w-[140px] bg-[var(--surface-sunken)] font-extrabold text-primary">TOTAL KONSOLIDASI</th>
                            </tr>
                          </thead>
                          <tbody>
                            {consolidatedBS.lines?.map((row: any) => (
                              <tr key={row.account_code}>
                                <td>
                                  <span className="font-mono font-bold text-primary mr-1.5">{row.account_code}</span>
                                  <span className="text-[var(--text-main)] font-medium">{row.account_name}</span>
                                </td>
                                {selectedGroup?.members?.map((m: any) => (
                                  <td key={m.tenant_code} className="text-right font-mono text-[var(--text-muted)]">
                                    {parseFloat(row.subsidiary_balances[m.tenant_code] || 0) > 0
                                      ? parseFloat(row.subsidiary_balances[m.tenant_code]).toLocaleString("id-ID", { minimumFractionDigits: 2 })
                                      : "-"}
                                  </td>
                                ))}
                                <td className="text-right font-mono text-rose-600 dark:text-rose-400 font-bold">
                                  {parseFloat(row.elimination_credit) > 0 ? `- Rp ${parseFloat(row.elimination_credit).toLocaleString("id-ID")}` : "-"}
                                </td>
                                <td className="text-right font-mono font-extrabold text-[var(--text-main)] bg-[var(--surface-sunken)]">
                                  Rp {parseFloat(row.consolidated_balance).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot className="font-mono font-bold border-t-2 border-[var(--border)] bg-[var(--surface-sunken)]">
                            <tr>
                              <td className="font-sans uppercase py-3 font-bold text-[var(--text-main)]">TOTAL ASET KONSOLIDASI</td>
                              <td colSpan={(selectedGroup?.members?.length || 0) + 1} />
                              <td className="text-right text-base text-emerald-600 dark:text-emerald-400 py-3">
                                Rp {parseFloat(consolidatedBS.total_assets || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                            <tr className="border-t border-[var(--border)]">
                              <td className="font-sans uppercase py-3 font-bold text-[var(--text-main)]">TOTAL KEWAJIBAN & EKUITAS</td>
                              <td colSpan={(selectedGroup?.members?.length || 0) + 1} />
                              <td className="text-right text-base text-primary py-3">
                                Rp {parseFloat(consolidatedBS.total_liabilities_and_equity || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* LABA RUGI KONSOLIDASIAN */}
                  {reportTab === "INCOME_STATEMENT" && consolidatedIS && (
                    <div className="erp-card overflow-hidden p-0 space-y-0">
                      <div className="p-4 border-b border-[var(--border)] text-center">
                        <h2 className="text-sm font-bold text-[var(--text-main)] uppercase tracking-wider">LAPORAN LABA RUGI KONSOLIDASIAN GRUP</h2>
                        <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                          Periode: {consolidatedIS.start_date} s/d {consolidatedIS.end_date}
                        </p>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="erp-table">
                          <thead>
                            <tr>
                              <th className="min-w-[200px]">Akun Nominal</th>
                              {selectedGroup?.members?.map((m: any) => (
                                <th key={m.tenant_code} className="text-right min-w-[130px] font-mono">
                                  {m.tenant_name}
                                </th>
                              ))}
                              <th className="text-right min-w-[120px] text-amber-600 dark:text-amber-400">Eliminasi Intercompany</th>
                              <th className="text-right min-w-[140px] bg-[var(--surface-sunken)] font-extrabold text-primary">TOTAL KONSOLIDASI</th>
                            </tr>
                          </thead>
                          <tbody>
                            {consolidatedIS.lines?.map((row: any) => (
                              <tr key={row.account_code}>
                                <td>
                                  <span className="font-mono font-bold text-primary mr-1.5">{row.account_code}</span>
                                  <span className="text-[var(--text-main)] font-medium">{row.account_name}</span>
                                </td>
                                {selectedGroup?.members?.map((m: any) => (
                                  <td key={m.tenant_code} className="text-right font-mono text-[var(--text-muted)]">
                                    {parseFloat(row.subsidiary_amounts[m.tenant_code] || 0) > 0
                                      ? parseFloat(row.subsidiary_amounts[m.tenant_code]).toLocaleString("id-ID", { minimumFractionDigits: 2 })
                                      : "-"}
                                  </td>
                                ))}
                                <td className="text-right font-mono text-rose-600 dark:text-rose-400 font-bold">
                                  {parseFloat(row.elimination_amount) > 0 ? `- Rp ${parseFloat(row.elimination_amount).toLocaleString("id-ID")}` : "-"}
                                </td>
                                <td className="text-right font-mono font-extrabold text-[var(--text-main)] bg-[var(--surface-sunken)]">
                                  Rp {parseFloat(row.consolidated_amount).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot className="font-mono font-bold border-t-2 border-[var(--border)] bg-[var(--surface-sunken)]">
                            <tr>
                              <td className="font-sans uppercase py-3 font-bold text-[var(--text-main)]">LABA BERSIH KONSOLIDASIAN (NET INCOME)</td>
                              <td colSpan={(selectedGroup?.members?.length || 0) + 1} />
                              <td className="text-right text-base text-emerald-600 dark:text-emerald-400 py-3">
                                Rp {parseFloat(consolidatedIS.net_income || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MODAL 1: BENTUK GRUP HOLDING */}
      {isGroupModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-sm">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                <span>Bentuk Grup Holding Baru</span>
              </h3>
              <button onClick={() => setIsGroupModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-3 pt-2">
              <div>
                <label className="erp-label">Kode Grup Holding</label>
                <input
                  type="text"
                  required
                  placeholder="GRP-HOLDING-01"
                  value={groupForm.code}
                  onChange={(e) => setGroupForm({ ...groupForm, code: e.target.value.toUpperCase() })}
                  className="erp-input font-mono font-bold uppercase"
                />
              </div>
              <div>
                <label className="erp-label">Nama Grup Holding</label>
                <input
                  type="text"
                  required
                  placeholder="PT Nusantara Makmur Holding"
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="erp-label">Mata Uang Pelaporan</label>
                <select
                  value={groupForm.reporting_currency}
                  onChange={(e) => setGroupForm({ ...groupForm, reporting_currency: e.target.value })}
                  className="erp-select font-mono"
                >
                  <option value="IDR">IDR (Rupiah)</option>
                  <option value="USD">USD (US Dollar)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button type="button" onClick={() => setIsGroupModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Bentuk Grup
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: TAMBAH ANAK PERUSAHAAN */}
      {isMemberModalOpen && selectedGroup && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-sm">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <span>Tambah Anak Perusahaan</span>
              </h3>
              <button onClick={() => setIsMemberModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="space-y-3 pt-2">
              <div>
                <label className="erp-label">Pilih Perusahaan</label>
                <select
                  value={memberForm.tenant_id}
                  onChange={(e) => setMemberForm({ ...memberForm, tenant_id: e.target.value })}
                  className="erp-select font-bold"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="erp-label">Persentase Kepemilikan (%)</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="100"
                  value={memberForm.ownership_percentage}
                  onChange={(e) => setMemberForm({ ...memberForm, ownership_percentage: parseFloat(e.target.value) || 100 })}
                  className="erp-input font-mono font-bold"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button type="button" onClick={() => setIsMemberModalOpen(false)} className="erp-btn erp-btn-secondary">
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Tambahkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

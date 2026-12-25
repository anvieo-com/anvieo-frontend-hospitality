"use client";

import React, { useState, useEffect } from "react";
import { Users, DollarSign, Plus, CheckCircle2, Clock, Calendar, ShieldCheck, FileSpreadsheet, RefreshCw, X, AlertCircle } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function PayrollPage() {
  const [activeTab, setActiveTab] = useState<"employees" | "runs">("employees");
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddEmpModal, setShowAddEmpModal] = useState(false);
  const [showRunModal, setShowRunModal] = useState(false);
  const [payrollRunResult, setPayrollRunResult] = useState<any>(null);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Form states
  const [empForm, setEmpForm] = useState({
    employee_code: "",
    full_name: "",
    nik: "",
    tax_number: "",
    ptkp_status: "TK/0",
    base_salary: "8000000",
    fixed_allowance: "1500000",
    bank_name: "BCA",
    bank_account_no: "",
  });

  const [runForm, setRunForm] = useState({
    payroll_period: "2026-11",
    payment_date: new Date().toISOString().split("T")[0],
    notes: "Penggajian Karyawan Bulanan",
  });

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const data = await api.listPayrollEmployees();
      setEmployees(data);
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat daftar pegawai" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createPayrollEmployee(empForm);
      setShowAddEmpModal(false);
      setAlert({ type: "success", message: `Karyawan ${empForm.full_name} (${empForm.employee_code}) berhasil didaftarkan!` });
      fetchEmployees();
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal menambah karyawan" });
    }
  };

  const handleGeneratePayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await api.runPayroll(runForm);
      setPayrollRunResult(data);
      setShowRunModal(false);
      setActiveTab("runs");
      setAlert({
        type: "success",
        message: `Kalkulasi gaji periode ${runForm.payroll_period} berhasil dihitung! Silakan periksa slip dan posting jurnal.`,
      });
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memproses gaji" });
    }
  };

  const handlePostJournal = async (runId: string) => {
    try {
      const updated = await api.postPayrollJournal(runId);
      setPayrollRunResult(updated);
      setAlert({
        type: "success",
        message: "Jurnal penggajian berhasil diposting ke Buku Besar secara otomatis dan seimbang!",
      });
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memposting jurnal gaji" });
    }
  };

  return (
    <div className="erp-page">
      {/* Topbar Header */}
      <header className="erp-topbar">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[var(--text-main)] leading-tight">Penggajian & PPh 21 TER (PP 58/2023)</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Kalkulator Tarif Efektif Rata-Rata (Kategori A, B, C), BPJS TK & Kesehatan, serta Penjurnalan Otomatis
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={fetchEmployees} className="erp-btn erp-btn-secondary erp-btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setShowAddEmpModal(true)}
            className="erp-btn erp-btn-secondary erp-btn-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Karyawan</span>
          </button>
          <button
            onClick={() => setShowRunModal(true)}
            className="erp-btn erp-btn-primary erp-btn-sm"
          >
            <Calendar className="w-4 h-4" />
            <span>Hitung Gaji Periode</span>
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

          {/* Segmented Tabs */}
          <div className="flex items-center gap-2 p-1.5 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border)] w-fit">
            <button
              onClick={() => setActiveTab("employees")}
              className={`erp-btn erp-btn-sm ${activeTab === "employees" ? "erp-btn-primary" : "erp-btn-secondary"}`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Daftar Karyawan ({employees.length})</span>
            </button>
            <button
              onClick={() => setActiveTab("runs")}
              className={`erp-btn erp-btn-sm ${activeTab === "runs" ? "erp-btn-primary" : "erp-btn-secondary"}`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Hasil Penggajian & Jurnal</span>
            </button>
          </div>

          {/* Tab 1: Karyawan */}
          {activeTab === "employees" ? (
            <div className="erp-card overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Kode & Nama</th>
                      <th>NIK / NPWP</th>
                      <th>PTKP & Kategori TER</th>
                      <th className="text-right">Gaji Pokok</th>
                      <th className="text-right">Tunjangan Tetap</th>
                      <th>Rekening Bank</th>
                      <th className="text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((emp) => (
                      <tr key={emp.id}>
                        <td>
                          <div className="font-semibold text-[var(--text-main)]">{emp.full_name}</div>
                          <div className="text-[10px] text-primary font-mono">{emp.employee_code}</div>
                        </td>
                        <td className="font-mono text-xs text-[var(--text-muted)]">
                          <div>NIK: {emp.nik}</div>
                          <div>NPWP: {emp.tax_number || "-"}</div>
                        </td>
                        <td>
                          <div className="flex items-center gap-1.5">
                            <span className="chip chip-default font-mono text-[10px]">
                              {emp.ptkp_status}
                            </span>
                            <span className="chip chip-success font-mono text-[10px]">
                              TER {emp.ter_category}
                            </span>
                          </div>
                        </td>
                        <td className="text-right font-mono font-bold text-[var(--text-main)]">
                          Rp {parseFloat(emp.base_salary).toLocaleString("id-ID")}
                        </td>
                        <td className="text-right font-mono text-[var(--text-muted)]">
                          Rp {parseFloat(emp.fixed_allowance).toLocaleString("id-ID")}
                        </td>
                        <td className="text-xs">
                          <div className="font-medium text-[var(--text-main)]">{emp.bank_name || "-"}</div>
                          <div className="text-[10px] text-[var(--text-muted)] font-mono">{emp.bank_account_no || "-"}</div>
                        </td>
                        <td className="text-center">
                          {emp.is_active ? (
                            <span className="chip chip-success">
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Aktif
                            </span>
                          ) : (
                            <span className="chip chip-default">Non-Aktif</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {employees.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-[var(--text-muted)]">
                          {loading ? "Memuat master karyawan..." : "Belum ada karyawan terdaftar. Klik 'Tambah Karyawan' untuk menambahkan."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {payrollRunResult ? (
                <div className="erp-card p-6 space-y-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[var(--border)] pb-4">
                    <div>
                      <div className="text-xs font-bold text-primary uppercase tracking-wider font-mono">
                        Periode Penggajian: {payrollRunResult.payroll_period}
                      </div>
                      <h2 className="text-base font-bold text-[var(--text-main)] mt-1">
                        Ringkasan Slip Gaji & Biaya Ketenagakerjaan
                      </h2>
                      <div className="text-xs text-[var(--text-muted)] mt-1">
                        Tanggal Bayar: {payrollRunResult.payment_date} · Status:{" "}
                        <span className="font-semibold text-[var(--text-main)]">{payrollRunResult.status}</span>
                      </div>
                    </div>

                    {payrollRunResult.status === "DRAFT" ? (
                      <button
                        onClick={() => handlePostJournal(payrollRunResult.id)}
                        className="erp-btn erp-btn-primary"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Posting Jurnal Penggajian</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Jurnal Terposting (ID: {payrollRunResult.journal_entry_id?.substring(0, 8)}...)</span>
                      </div>
                    )}
                  </div>

                  {/* KPI Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border)]">
                      <div className="text-xs text-[var(--text-muted)] font-medium">Total Penghasilan Bruto</div>
                      <div className="text-lg font-black text-[var(--text-main)] font-mono mt-1">
                        Rp {parseFloat(payrollRunResult.total_gross_salary || 0).toLocaleString("id-ID")}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border)]">
                      <div className="text-xs text-[var(--text-muted)] font-medium">Beban BPJS Pemberi Kerja</div>
                      <div className="text-lg font-black text-primary font-mono mt-1">
                        Rp {parseFloat(payrollRunResult.total_company_bpjs || 0).toLocaleString("id-ID")}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border)]">
                      <div className="text-xs text-[var(--text-muted)] font-medium">Potongan Pajak PPh 21 TER</div>
                      <div className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                        Rp {parseFloat(payrollRunResult.total_employee_tax_pph21 || 0).toLocaleString("id-ID")}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                      <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">Total Take Home Pay (Netto)</div>
                      <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                        Rp {parseFloat(payrollRunResult.total_net_salary || 0).toLocaleString("id-ID")}
                      </div>
                    </div>
                  </div>

                  {/* Items Table */}
                  <div className="overflow-x-auto border border-[var(--border)] rounded-xl">
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th>Karyawan</th>
                          <th className="text-right">Bruto</th>
                          <th>Tarif TER</th>
                          <th className="text-right">PPh 21</th>
                          <th className="text-right">BPJS Pegawai</th>
                          <th className="text-right">BPJS Perusahaan</th>
                          <th className="text-right">Gaji Bersih</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payrollRunResult.items?.map((item: any) => (
                          <tr key={item.id}>
                            <td className="font-semibold text-[var(--text-main)]">
                              {item.employee_id?.substring(0, 8)}
                            </td>
                            <td className="text-right font-mono text-[var(--text-muted)]">
                              Rp {parseFloat(item.gross_salary).toLocaleString("id-ID")}
                            </td>
                            <td className="font-mono text-xs">
                              TER {item.ter_category} ({(parseFloat(item.ter_rate) * 100).toFixed(2)}%)
                            </td>
                            <td className="text-right font-mono text-amber-600 dark:text-amber-400 font-medium">
                              Rp {parseFloat(item.pph21_amount).toLocaleString("id-ID")}
                            </td>
                            <td className="text-right font-mono text-[var(--text-muted)]">
                              Rp {(parseFloat(item.bpjs_kes_employee) + parseFloat(item.bpjs_tk_jht_employee) + parseFloat(item.bpjs_tk_jp_employee)).toLocaleString("id-ID")}
                            </td>
                            <td className="text-right font-mono text-primary">
                              Rp {(parseFloat(item.bpjs_kes_company) + parseFloat(item.bpjs_tk_jht_company) + parseFloat(item.bpjs_tk_jp_company) + parseFloat(item.bpjs_tk_jkk_company) + parseFloat(item.bpjs_tk_jkm_company)).toLocaleString("id-ID")}
                            </td>
                            <td className="text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              Rp {parseFloat(item.net_salary).toLocaleString("id-ID")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="erp-card p-12 text-center space-y-3">
                  <Clock className="w-10 h-10 mx-auto text-[var(--text-muted)] opacity-40" />
                  <p className="font-semibold text-sm text-[var(--text-main)]">Belum ada perhitungan gaji yang dijalankan.</p>
                  <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                    Klik tombol "Hitung Gaji Periode" di atas untuk memproses kalkulasi PPh 21 TER dan BPJS batch bulanan.
                  </p>
                  <button onClick={() => setShowRunModal(true)} className="erp-btn erp-btn-primary erp-btn-sm inline-flex">
                    <Calendar className="w-4 h-4" /> Hitung Gaji Periode
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal Add Employee */}
      {showAddEmpModal && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-lg">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <span>Tambah Master Karyawan</span>
              </h3>
              <button onClick={() => setShowAddEmpModal(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="erp-label">Kode Karyawan</label>
                  <input
                    type="text"
                    required
                    value={empForm.employee_code}
                    onChange={(e) => setEmpForm({ ...empForm, employee_code: e.target.value })}
                    placeholder="EMP-001"
                    className="erp-input font-mono"
                  />
                </div>
                <div>
                  <label className="erp-label">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={empForm.full_name}
                    onChange={(e) => setEmpForm({ ...empForm, full_name: e.target.value })}
                    placeholder="Nama Pegawai"
                    className="erp-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="erp-label">NIK (16 Digit)</label>
                  <input
                    type="text"
                    required
                    maxLength={16}
                    value={empForm.nik}
                    onChange={(e) => setEmpForm({ ...empForm, nik: e.target.value })}
                    placeholder="3171012345678901"
                    className="erp-input font-mono"
                  />
                </div>
                <div>
                  <label className="erp-label">NPWP (16 Digit)</label>
                  <input
                    type="text"
                    maxLength={16}
                    value={empForm.tax_number}
                    onChange={(e) => setEmpForm({ ...empForm, tax_number: e.target.value })}
                    placeholder="0123456789012345"
                    className="erp-input font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="erp-label">Status PTKP</label>
                  <select
                    value={empForm.ptkp_status}
                    onChange={(e) => setEmpForm({ ...empForm, ptkp_status: e.target.value })}
                    className="erp-select font-mono text-xs"
                  >
                    <option value="TK/0">TK/0 (TER A)</option>
                    <option value="TK/1">TK/1 (TER A)</option>
                    <option value="K/0">K/0 (TER A)</option>
                    <option value="TK/2">TK/2 (TER B)</option>
                    <option value="TK/3">TK/3 (TER B)</option>
                    <option value="K/1">K/1 (TER B)</option>
                    <option value="K/2">K/2 (TER B)</option>
                    <option value="K/3">K/3 (TER C)</option>
                  </select>
                </div>
                <div>
                  <label className="erp-label">Gaji Pokok</label>
                  <input
                    type="number"
                    required
                    value={empForm.base_salary}
                    onChange={(e) => setEmpForm({ ...empForm, base_salary: e.target.value })}
                    className="erp-input font-mono"
                  />
                </div>
                <div>
                  <label className="erp-label">Tunjangan</label>
                  <input
                    type="number"
                    value={empForm.fixed_allowance}
                    onChange={(e) => setEmpForm({ ...empForm, fixed_allowance: e.target.value })}
                    className="erp-input font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowAddEmpModal(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Karyawan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Run Payroll */}
      {showRunModal && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-md">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                <span>Proses Penggajian Periode</span>
              </h3>
              <button onClick={() => setShowRunModal(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGeneratePayroll} className="space-y-4 pt-2">
              <div>
                <label className="erp-label">Periode (YYYY-MM)</label>
                <input
                  type="text"
                  required
                  value={runForm.payroll_period}
                  onChange={(e) => setRunForm({ ...runForm, payroll_period: e.target.value })}
                  placeholder="2026-11"
                  className="erp-input font-mono"
                />
              </div>

              <div>
                <label className="erp-label">Tanggal Pembayaran</label>
                <input
                  type="date"
                  required
                  value={runForm.payment_date}
                  onChange={(e) => setRunForm({ ...runForm, payment_date: e.target.value })}
                  className="erp-input font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowRunModal(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Hitung Gaji Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, AlertCircle, RefreshCw, Lock, DollarSign, AlertTriangle } from "lucide-react";
import { api } from "@/lib/accountingApi";
import Select2 from "@/components/Select2";

export default function ClosingTahunanPage() {
  const [fiscalYears, setFiscalYears] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isYearModalOpen, setIsYearModalOpen] = useState(false);

  const [yearForm, setYearForm] = useState({
    fiscal_year_id: "",
    closing_date: new Date().toISOString().split("T")[0],
    retained_earnings_account_id: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const yList = await api.listFiscalYears();
      setFiscalYears(yList);
      const openYear = yList.find((y: any) => !y.is_closed);
      if (openYear) {
        setYearForm((prev) => ({
          ...prev,
          fiscal_year_id: openYear.id,
          closing_date: openYear.end_date,
        }));
      }
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat tahun buku fiskal" });
    } finally {
      setLoading(false);
    }
  }

  async function handleCloseYear(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.closeYear(yearForm);
      setAlert({
        type: "success",
        message: res?.message || "Tutup buku tahunan berhasil dan laba/rugi bersih telah dipindahkan ke Laba Ditahan!",
      });
      setIsYearModalOpen(false);
      loadData();
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal tutup buku tahunan: " + err.message });
    }
  }

  const yearOptions = fiscalYears.map(y => ({
    value: y.id,
    label: `Tahun Fiskal ${y.year} (${y.start_date} s/d ${y.end_date})`,
    description: `Status: ${y.is_closed ? "Sudah Ditutup" : "Aktif (Terbuka)"}`
  }));

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/closing" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Calendar className="w-4 h-4 text-purple-600" />
            <span>Tutup Buku Akhir Tahun Fiskal</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Menutup seluruh akun nominal pendapatan & beban, dan mengalihkan saldo laba bersih ke Laba Ditahan (Retained Earnings)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsYearModalOpen(true)} className="erp-btn erp-btn-primary text-xs">
            <Calendar className="w-3.5 h-3.5 mr-1" />
            Proses Tutup Buku Tahun
          </button>
          <button onClick={loadData} className="erp-btn erp-btn-secondary text-xs" title="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="erp-scroll p-6 space-y-6">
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

        {/* Informational Guidance */}
        <div className="erp-card p-5 border-l-4 border-l-purple-500">
          <h3 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider mb-2">
            Prosedur Standar Akuntansi Tutup Buku Tahunan (SAK)
          </h3>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed mb-4">
            Pada akhir tahun buku fiskal, seluruh akun nominal (Kelompok 4: Pendapatan, Kelompok 5: Beban Pokok, Kelompok 6: Beban Operasional, Kelompok 8-9: Pendapatan & Beban Lain) harus di-nol-kan (*zeroed out*) melalui Jurnal Penutup (Closing Entries).
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)]">
              <span className="font-bold text-primary block mb-1">1. Ikhtisar Laba Rugi</span>
              <p className="text-[11px] text-[var(--text-muted)]">
                Kompilasi saldo pendapatan di sisi debit dan beban di sisi kredit untuk menentukan laba/rugi bersih tahun berjalan.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)]">
              <span className="font-bold text-emerald-600 dark:text-emerald-400 block mb-1">2. Saldo Laba Ditahan</span>
              <p className="text-[11px] text-[var(--text-muted)]">
                Selisih laba bersih otomatis diposting ke akun Ekuitas: Laba Ditahan (Retained Earnings 3-2001).
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)]">
              <span className="font-bold text-purple-600 block mb-1">3. Neraca Awal Baru</span>
              <p className="text-[11px] text-[var(--text-muted)]">
                Saldo akun riil (Aset, Kewajiban, Ekuitas) diteruskan sebagai neraca awal periode tahun buku berikutnya.
              </p>
            </div>
          </div>
        </div>

        {/* Fiscal Years Table */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                Daftar Tahun Buku Fiskal
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Riwayat tahun buku dan status penutupan
              </p>
            </div>
          </div>

          <div className="erp-table-container">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>TAHUN FISKAL</th>
                  <th>TANGGAL AWAL</th>
                  <th>TANGGAL AKHIR</th>
                  <th className="text-center">STATUS PENUTUPAN</th>
                  <th className="text-right">AKSI</th>
                </tr>
              </thead>
              <tbody>
                {fiscalYears.map((y) => (
                  <tr key={y.id}>
                    <td className="font-mono text-xs font-bold text-primary">Tahun {y.year}</td>
                    <td className="text-xs font-mono text-[var(--text-muted)]">{y.start_date}</td>
                    <td className="text-xs font-mono text-[var(--text-muted)]">{y.end_date}</td>
                    <td className="text-center">
                      <span className={`chip text-[10px] ${y.is_closed ? "chip-danger" : "chip-success"}`}>
                        {y.is_closed ? "SUDAH DITUTUP (CLOSED)" : "TERBUKA (ACTIVE)"}
                      </span>
                    </td>
                    <td className="text-right">
                      {!y.is_closed ? (
                        <button
                          onClick={() => {
                            setYearForm((prev) => ({ ...prev, fiscal_year_id: y.id, closing_date: y.end_date }));
                            setIsYearModalOpen(true);
                          }}
                          className="erp-btn erp-btn-secondary text-[11px] py-1 text-purple-600"
                        >
                          Tutup Tahun Ini
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)] italic">Finalized</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Tutup Buku Tahunan */}
        {isYearModalOpen && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(680px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-purple-600" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Konfirmasi Tutup Buku Akhir Tahun Fiskal
                  </span>
                </div>
                <button onClick={() => setIsYearModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <form onSubmit={handleCloseYear} className="p-5 space-y-4 text-xs">
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-[11px] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold mb-0.5">Peringatan Permanen:</p>
                    <p>Setelah tutup buku tahunan dieksekusi, tahun buku fiskal akan dikunci secara permanen dan saldo laba bersih dipindahkan ke Laba Ditahan. Pastikan seluruh penyesuaian akhir tahun telah diposting.</p>
                  </div>
                </div>

                <div>
                  <label className="erp-label">Tahun Fiskal yang Akan Ditutup</label>
                  <Select2
                    value={yearForm.fiscal_year_id}
                    onChange={(val) => setYearForm({ ...yearForm, fiscal_year_id: val })}
                    options={yearOptions}
                    placeholder="Pilih tahun fiskal..."
                  />
                </div>

                <div>
                  <label className="erp-label">Tanggal Efektif Penutupan</label>
                  <input
                    type="date"
                    value={yearForm.closing_date}
                    onChange={(e) => setYearForm({ ...yearForm, closing_date: e.target.value })}
                    className="erp-input text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button type="button" onClick={() => setIsYearModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary text-xs bg-purple-600 hover:bg-purple-700 text-white">
                    Konfirmasi Tutup Buku Tahunan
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

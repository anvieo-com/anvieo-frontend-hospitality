"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, Unlock, Calendar, CheckCircle2, AlertCircle, RefreshCw, DollarSign, ShieldAlert } from "lucide-react";
import { api } from "@/lib/accountingApi";
import Select2 from "@/components/Select2";

export default function ClosingBulananPage() {
  const [periods, setPeriods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Month closing modal
  const [isMonthModalOpen, setIsMonthModalOpen] = useState(false);
  const [monthForm, setMonthForm] = useState({
    period_id: "",
    closing_date: new Date().toISOString().split("T")[0],
    perform_forex_revaluation: true,
    usd_rate: "16250",
    sgd_rate: "12100",
    eur_rate: "17400",
  });

  // Unlock modal
  const [selectedPeriod, setSelectedPeriod] = useState<any | null>(null);
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const pList = await api.listPeriods();
      setPeriods(pList);
      const firstOpen = pList.find((p: any) => !p.is_closed && p.status !== "CLOSED");
      if (firstOpen) {
        setMonthForm((prev) => ({
          ...prev,
          period_id: firstOpen.id,
          closing_date: firstOpen.end_date,
        }));
      }
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat data periode fiskal." });
    } finally {
      setLoading(false);
    }
  }

  async function handleCloseMonth(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.closeMonth({
        period_id: monthForm.period_id,
        closing_date: monthForm.closing_date,
        perform_forex_revaluation: monthForm.perform_forex_revaluation,
      });
      setAlert({
        type: "success",
        message: res?.message || "Tutup buku bulanan berhasil dan periode resmi dikunci!",
      });
      setIsMonthModalOpen(false);
      loadData();
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal menutup periode: " + err.message });
    }
  }

  function handleOpenUnlock(period: any) {
    setSelectedPeriod(period);
    setUnlockReason("");
    setIsUnlockModalOpen(true);
  }

  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPeriod) return;
    try {
      const res = await api.unlockPeriod({
        period_id: selectedPeriod.id,
        reason: unlockReason,
      });
      setAlert({
        type: "success",
        message: res?.message || `Periode ${selectedPeriod.name || selectedPeriod.period_number} berhasil dibuka kembali (Unlocked).`,
      });
      setIsUnlockModalOpen(false);
      loadData();
    } catch (err: any) {
      setAlert({ type: "error", message: "Gagal membuka kunci periode: " + err.message });
    }
  }

  const periodOptions = periods
    .filter(p => !p.is_closed && p.status !== "CLOSED")
    .map(p => ({
      value: p.id,
      label: `${p.name || `Periode ${p.period_number}`} (${p.start_date} s/d ${p.end_date})`,
      description: `Status: Terbuka untuk posting`
    }));

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/closing" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Lock className="w-4 h-4 text-blue-600" />
            <span>Tutup Buku Bulanan & Revaluasi Valas Kurs BI</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Kunci periode bulanan dari perubahan transaksi dan eksekusi revaluasi kurs valas akhir bulan
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setIsMonthModalOpen(true)} className="erp-btn erp-btn-primary text-xs">
            <Lock className="w-3.5 h-3.5 mr-1" />
            Proses Tutup Buku Bulan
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

        {/* Info card revaluasi valas */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border)] mb-4">
            <h3 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              <span>Kurs Acuan Revaluasi Valuta Asing (Bank Indonesia)</span>
            </h3>
            <span className="chip chip-info text-[10px] font-mono">Kurs Tengah BI</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)]">
              <span className="text-[11px] text-[var(--text-muted)] block font-mono">USD / IDR</span>
              <span className="text-sm font-bold font-mono text-[var(--text-main)]">Rp 16.250</span>
            </div>
            <div className="p-3 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)]">
              <span className="text-[11px] text-[var(--text-muted)] block font-mono">SGD / IDR</span>
              <span className="text-sm font-bold font-mono text-[var(--text-main)]">Rp 12.100</span>
            </div>
            <div className="p-3 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)]">
              <span className="text-[11px] text-[var(--text-muted)] block font-mono">EUR / IDR</span>
              <span className="text-sm font-bold font-mono text-[var(--text-main)]">Rp 17.400</span>
            </div>
            <div className="p-3 rounded-lg bg-[var(--surface-sunken)] border border-[var(--border)]">
              <span className="text-[11px] text-[var(--text-muted)] block font-mono">JPY / IDR (100)</span>
              <span className="text-sm font-bold font-mono text-[var(--text-main)]">Rp 10.450</span>
            </div>
          </div>
        </div>

        {/* Periods Table */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                Daftar Seluruh Periode Fiskal Bulanan
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Status penguncian dan aksi unlock audit trail
              </p>
            </div>
          </div>

          <div className="erp-table-container">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>KODE</th>
                  <th>NAMA PERIODE</th>
                  <th>RENTANG TANGGAL</th>
                  <th className="text-center">STATUS</th>
                  <th className="text-right">AKSI KONTROL</th>
                </tr>
              </thead>
              <tbody>
                {periods.map((p) => {
                  const isClosed = p.is_closed || p.status === "CLOSED";
                  return (
                    <tr key={p.id}>
                      <td className="font-mono text-xs font-bold text-primary">{p.period_number || p.code || "P"}</td>
                      <td className="text-xs font-medium text-[var(--text-main)]">{p.name || `Bulan ${p.period_number}`}</td>
                      <td className="text-xs font-mono text-[var(--text-muted)]">{p.start_date} s/d {p.end_date}</td>
                      <td className="text-center">
                        <span className={`chip text-[10px] ${isClosed ? "chip-danger" : "chip-success"}`}>
                          {isClosed ? "TERKUNCI (LOCKED)" : "TERBUKA (OPEN)"}
                        </span>
                      </td>
                      <td className="text-right">
                        {isClosed ? (
                          <button
                            onClick={() => handleOpenUnlock(p)}
                            className="erp-btn erp-btn-secondary text-[11px] py-1 text-amber-500 hover:text-amber-600"
                          >
                            <Unlock className="w-3 h-3 mr-1" />
                            Unlock Periode
                          </button>
                        ) : (
                          <span className="text-[11px] text-[var(--text-muted)] italic">Siap ditutup</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Tutup Buku Bulanan */}
        {isMonthModalOpen && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(680px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-primary" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Konfirmasi Tutup Buku Bulanan & Revaluasi Valas
                  </span>
                </div>
                <button onClick={() => setIsMonthModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <form onSubmit={handleCloseMonth} className="p-5 space-y-4 text-xs">
                <div>
                  <label className="erp-label">Periode yang Akan Ditutup</label>
                  <Select2
                    value={monthForm.period_id}
                    onChange={(val) => setMonthForm({ ...monthForm, period_id: val })}
                    options={periodOptions}
                    placeholder="Pilih periode..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="erp-label">Tanggal Efektif Penutupan</label>
                    <input
                      type="date"
                      value={monthForm.closing_date}
                      onChange={(e) => setMonthForm({ ...monthForm, closing_date: e.target.value })}
                      className="erp-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Kurs USD Akhir Bulan</label>
                    <input
                      type="text"
                      value={monthForm.usd_rate}
                      onChange={(e) => setMonthForm({ ...monthForm, usd_rate: e.target.value })}
                      className="erp-input text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-600 dark:text-blue-400 space-y-1">
                  <p className="font-bold">Otomasi yang akan dijalankan oleh sistem:</p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    <li>Revaluasi akun piutang, hutang, dan kas/bank valuta asing terhadap kurs tengah BI.</li>
                    <li>Pembuatan jurnal penyesuaian selisih kurs belum terealisasi (*Unrealized Forex Gain/Loss*).</li>
                    <li>Penguncian status periode sehingga mencegah penambahan atau perubahan jurnal pada tanggal tersebut.</li>
                  </ul>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button type="button" onClick={() => setIsMonthModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary text-xs">
                    Eksekusi Tutup Buku Bulan
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Unlock Periode */}
        {isUnlockModalOpen && selectedPeriod && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(560px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Audit Otorisasi: Buka Kunci Periode {selectedPeriod.name || selectedPeriod.period_number}
                  </span>
                </div>
                <button onClick={() => setIsUnlockModalOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <form onSubmit={handleUnlockSubmit} className="p-5 space-y-4 text-xs">
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-[11px]">
                  <p className="font-bold mb-1">Peringatan Kepatuhan Audit Finansial:</p>
                  <p>Membuka kunci periode yang telah ditutup dapat memicu ketidaksesuaian neraca saldo dan laporan perpajakan. Tindakan ini akan dicatat permanen dalam audit log.</p>
                </div>

                <div>
                  <label className="erp-label">Alasan Pembukaan Kunci (Wajib Diisi)</label>
                  <textarea
                    required
                    rows={3}
                    value={unlockReason}
                    onChange={(e) => setUnlockReason(e.target.value)}
                    className="erp-input text-xs"
                    placeholder="Jelaskan alasan pembukaan kunci (misal: koreksi jurnal audit auditor eksternal)..."
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button type="button" onClick={() => setIsUnlockModalOpen(false)} className="erp-btn erp-btn-secondary text-xs">
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary text-xs bg-amber-500 hover:bg-amber-600 text-white">
                    Konfirmasi Unlock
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

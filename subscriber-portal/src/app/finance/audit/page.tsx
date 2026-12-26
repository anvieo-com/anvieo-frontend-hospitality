"use client";

import FinanceGrid from "../FinanceGrid";

import React, { useState, useEffect } from "react";
import { ShieldCheck, ShieldAlert, CheckCircle2, AlertTriangle, RefreshCw, Eye, Lock, FileText, X } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function AuditTrailPage() {
  const [chainStatus, setChainStatus] = useState<any | null>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Selected Log Diff Modal
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  useEffect(() => {
    loadAuditData();
  }, []);

  async function loadAuditData() {
    setLoading(true);
    setError(null);
    try {
      const [chain, logList] = await Promise.all([
        api.verifyCryptoChain(),
        api.listAuditLogs(0, 50),
      ]);
      setChainStatus(chain);
      setLogs(logList);
    } catch (err: any) {
      setError(err.message || "Gagal memuat jejak audit kriptografis.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyChain() {
    setVerifying(true);
    try {
      const chain = await api.verifyCryptoChain();
      setChainStatus(chain);
    } catch (err: any) {
      setError("Gagal verifikasi: " + err.message);
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="erp-page">
      {/* Topbar Header */}
      <header className="erp-topbar">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[var(--text-main)] leading-tight">Audit Trail Kriptografis SHA-256</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Immutable Hash-Chained Ledger, Deteksi Manipulasi Database & Forensik Operasional
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleVerifyChain}
            disabled={verifying}
            className="erp-btn erp-btn-primary erp-btn-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${verifying ? "animate-spin" : ""}`} />
            <span>Verifikasi Ulang Rantai Kripto</span>
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="erp-scroll">
        <div className="max-w-7xl mx-auto space-y-6">
          {error && (
            <div className="p-4 rounded-xl text-xs bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-center justify-between">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">✕</button>
            </div>
          )}

          {/* SECTION 1: CRYPTOGRAPHIC CHAIN INTEGRITY STATUS */}
          {chainStatus && (
            <div className={`p-6 rounded-2xl border-2 transition ${
              chainStatus.is_valid
                ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-500/40 text-[var(--text-main)]"
                : "bg-rose-50/50 dark:bg-rose-950/20 border-rose-500/40 text-[var(--text-main)]"
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className={`p-3 rounded-2xl ${chainStatus.is_valid ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"}`}>
                    {chainStatus.is_valid ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold uppercase tracking-tight text-[var(--text-main)]">
                      {chainStatus.is_valid
                        ? "STATUS RANTAI BUKU BESAR: VALID 100% (UNTAMPERED)"
                        : "PERINGATAN KERUSAKAN INTEGRITAS BUKU BESAR (DATA TAMPERED!)"}
                    </h2>
                    <p className="text-xs mt-1 text-[var(--text-muted)] leading-relaxed font-mono">
                      {chainStatus.tamper_message}
                    </p>
                  </div>
                </div>

                <div className="text-right font-mono">
                  <span className="text-[10px] uppercase font-bold text-[var(--text-muted)]">Total Voucher Diverifikasi:</span>
                  <p className="text-2xl font-black text-[var(--text-main)]">{chainStatus.total_entries_verified} Jurnal</p>
                </div>
              </div>

              {!chainStatus.is_valid && (
                <div className="mt-4 p-3 bg-[var(--surface-sunken)] border border-rose-300 dark:border-rose-800 rounded-xl font-mono text-xs text-rose-700 dark:text-rose-400">
                  <p className="font-bold">Detail Pelanggaran Kripto:</p>
                  <p>ID Transaksi: {chainStatus.tampered_entry_id}</p>
                  <p>Nomor Voucher: {chainStatus.tampered_voucher_number}</p>
                </div>
              )}
            </div>
          )}

          {/* SECTION 2: AUDIT TRAIL FORENSIK LOG */}
          <div className="erp-card overflow-hidden p-0">
            <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
              <div>
                <h2 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                  Jejak Aktivitas & Forensik Operasional
                </h2>
                <p className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5">
                  Mencatat snapshot perubahan data, IP Address, dan identitas pengguna
                </p>
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">Menampilkan 50 log terakhir</span>
            </div>

            <div className="overflow-x-auto">
              <FinanceGrid rows={logs} label="Jejak Audit">
                {pageRows => (
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Waktu Kejadian</th>
                        <th>Aksi</th>
                        <th>Entitas</th>
                        <th>IP Address</th>
                        <th>User ID</th>
                        <th className="text-center">Snapshot Diff</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-[var(--text-muted)]">
                            {loading ? "Memuat catatan log..." : "Belum ada catatan aktivitas audit yang tersimpan."}
                          </td>
                        </tr>
                      ) : (
                        pageRows.map((log) => (
                          <tr key={log.id}>
                            <td className="font-mono text-xs text-[var(--text-muted)]">
                              {new Date(log.created_at).toLocaleString("id-ID")}
                            </td>
                            <td className="font-bold text-primary">{log.action}</td>
                            <td className="text-[var(--text-main)] font-medium">{log.entity_name}</td>
                            <td className="font-mono text-xs text-[var(--text-muted)]">{log.ip_address || "127.0.0.1"}</td>
                            <td className="font-mono text-xs text-[var(--text-muted)] truncate max-w-[120px]">{log.user_id || "SYSTEM"}</td>
                            <td className="text-center">
                              {(log.old_values || log.new_values) ? (
                                <button
                                  onClick={() => setSelectedLog(log)}
                                  className="erp-btn erp-btn-secondary erp-btn-sm"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Lihat Snapshot</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-[var(--text-muted)]">-</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </FinanceGrid>
            </div>
          </div>
        </div>
      </div>

      {/* SNAPSHOT DIFF MODAL */}
      {selectedLog && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-lg max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div>
                <h3 className="text-base font-bold text-[var(--text-main)]">Snapshot Audit Diff</h3>
                <p className="text-xs text-[var(--text-muted)] font-mono">{selectedLog.action} - {selectedLog.entity_name}</p>
              </div>
              <button onClick={() => setSelectedLog(null)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 pt-2 text-xs font-mono">
              {selectedLog.old_values && (
                <div>
                  <p className="font-bold text-rose-600 dark:text-rose-400 mb-1">Nilai Sebelum (Old Values):</p>
                  <pre className="p-3 bg-[var(--surface-sunken)] border border-[var(--border)] text-rose-700 dark:text-rose-300 rounded-xl overflow-x-auto text-[11px]">
                    {JSON.stringify(selectedLog.old_values, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.new_values && (
                <div>
                  <p className="font-bold text-emerald-600 dark:text-emerald-400 mb-1">Nilai Sesudah (New Values):</p>
                  <pre className="p-3 bg-[var(--surface-sunken)] border border-[var(--border)] text-emerald-700 dark:text-emerald-300 rounded-xl overflow-x-auto text-[11px]">
                    {JSON.stringify(selectedLog.new_values, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-[var(--border)]">
              <button
                onClick={() => setSelectedLog(null)}
                className="erp-btn erp-btn-secondary"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

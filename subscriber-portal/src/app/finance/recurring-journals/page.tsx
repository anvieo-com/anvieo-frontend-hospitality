"use client";

import FinanceGrid from "../FinanceGrid";

import React, { useState, useEffect } from "react";
import { Repeat, Play, CheckCircle2, Clock, Calendar, RefreshCw } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function RecurringJournalsPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const data = await api.listRecurringJournals();
      setTemplates(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleProcessDue = async () => {
    setProcessing(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      const result = await api.processRecurringJournals(today);
      alert(`Berhasil memproses ${result.processed_count || 0} jurnal berulang jatuh tempo!`);
      fetchTemplates();
    } catch (err: any) {
      alert(err.message || "Gagal memproses jurnal berulang.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Jurnal Berulang & Amortisasi Otomatis</div>
          <div className="erp-topbar-sub">Otomatisasi Jurnal Periodik Akrual, Amortisasi Sewa & Pembebanan Biaya Rutin</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="erp-btn erp-btn-secondary" onClick={fetchTemplates} disabled={loading}>
            <RefreshCw size={13} className={loading ? "erp-spin" : ""} />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleProcessDue}
            disabled={processing}
            className="erp-btn erp-btn-primary"
          >
            <Play size={13} />
            <span>{processing ? "Memproses..." : "Eksekusi Jatuh Tempo"}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Templates Table Card */}
          <div className="erp-card" style={{ overflow: "hidden" }}>
            <div className="erp-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div className="erp-card-label">
                <Repeat size={16} style={{ color: "var(--brand)" }} />
                Daftar Template Jurnal Berulang
              </div>
              <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                Total: <strong>{templates.length}</strong> Template
              </div>
            </div>

            {loading ? (
              <div style={{ padding: 48, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <RefreshCw size={24} className="erp-spin" style={{ color: "var(--brand)" }} />
                <span style={{ fontSize: 13, color: "var(--text-sub)" }}>Memuat template jurnal berulang...</span>
              </div>
            ) : (
              <FinanceGrid rows={templates} label="Jurnal Berulang">
                {pageRows => (
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Nama Template</th>
                        <th>Frekuensi</th>
                        <th>Jatuh Tempo Berikutnya</th>
                        <th>Progres Eksekusi</th>
                        <th style={{ textAlign: "center" }}>Status</th>
                        <th>Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((t) => (
                        <tr key={t.id}>
                          <td style={{ fontWeight: 600, color: "var(--text-main)" }}>{t.template_name}</td>
                          <td>
                            <span className="chip chip-info">{t.frequency}</span>
                          </td>
                          <td style={{ fontFamily: "monospace", fontSize: 12 }}>{t.next_run_date}</td>
                          <td style={{ fontSize: 12 }}>
                            <strong>{t.executed_occurrences}</strong> / {t.total_occurrences} kali
                          </td>
                          <td style={{ textAlign: "center" }}>
                            {t.is_active ? (
                              <span className="chip chip-success">
                                <CheckCircle2 size={11} style={{ marginRight: 3 }} />
                                Aktif
                              </span>
                            ) : (
                              <span className="chip chip-warning">Selesai / Nonaktif</span>
                            )}
                          </td>
                          <td style={{ color: "var(--text-sub)", fontSize: 12 }}>{t.description || "-"}</td>
                        </tr>
                      ))}
                      {templates.length === 0 && (
                        <tr>
                          <td colSpan={6} style={{ padding: 36, textAlign: "center", color: "var(--text-sub)" }}>
                            Belum ada template jurnal berulang.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
              </FinanceGrid>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Clock, RefreshCw, Search, X, CheckCircle2,
  Calendar, Building, ArrowLeft, AlertTriangle, AlertCircle
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

export default function AgingArPage() {
  const [agingData, setAgingData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadAging();
  }, []);

  async function loadAging() {
    setLoading(true);
    setErrorMessage(null);
    try {
      const data = await api.getAgingAR();
      const normalized = (data || []).map((r: any) => ({
        ...r,
        customer_name: r.customer_name || r.partner_name || "Pelanggan",
        customer_code: r.customer_code || r.partner_code || "-",
        current: Number(r.current ?? r.current_amount ?? 0),
        d1_30: Number(r.d1_30 ?? r.overdue_1_30 ?? 0),
        d31_60: Number(r.d31_60 ?? r.overdue_31_60 ?? 0),
        d61_90: Number(r.d61_90 ?? 0),
        d90_plus: Number(r.d90_plus ?? r.overdue_over_60 ?? 0),
        total: Number(r.total ?? r.total_outstanding ?? 0),
      }));
      setAgingData(normalized);
    } catch (err: any) {
      setErrorMessage("Gagal memuat data Analisa Umur Piutang (Aging AR): " + err.message);
    } finally {
      setLoading(false);
    }
  }

  // Totals
  const totals = useMemo(() => {
    return (agingData || []).reduce(
      (acc, r) => {
        acc.current += parseFloat(r.current ?? r.current_amount ?? 0);
        acc.d1_30 += parseFloat(r.d1_30 ?? r.overdue_1_30 ?? 0);
        acc.d31_60 += parseFloat(r.d31_60 ?? r.overdue_31_60 ?? 0);
        acc.d61_90 += parseFloat(r.d61_90 ?? 0);
        acc.d90_plus += parseFloat(r.d90_plus ?? r.overdue_over_60 ?? 0);
        acc.total += parseFloat(r.total ?? r.total_outstanding ?? 0);
        return acc;
      },
      { current: 0, d1_30: 0, d31_60: 0, d61_90: 0, d90_plus: 0, total: 0 }
    );
  }, [agingData]);

  const displayList = useMemo(() => {
    return (agingData || []).filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchName = (item.customer_name || item.partner_name || "").toLowerCase().includes(q);
      const matchCode = (item.customer_code || item.partner_code || "").toLowerCase().includes(q);
      return matchName || matchCode;
    });
  }, [agingData, searchQuery]);

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link
            href="/finance/sales"
            className="erp-btn erp-btn-secondary"
            style={{ padding: "6px 10px" }}
            title="Kembali ke Ringkasan Penjualan"
          >
            <ArrowLeft size={14} />
          </Link>
          <div>
            <div className="erp-topbar-title">Analisa Umur Piutang (Aging AR)</div>
            <div className="erp-topbar-sub">
              Monitoring jadwal jatuh tempo tagihan pelanggan: Lancar, 1-30 hari, 31-60 hari, 61-90 hari, dan &gt;90 hari
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            onClick={loadAging}
            disabled={loading}
            className="erp-btn erp-btn-secondary"
            title="Refresh Data"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Notifications */}
          {errorMessage && (
            <div className="erp-card" style={{ padding: "12px 16px", borderLeft: "4px solid var(--danger)", color: "var(--danger)", background: "var(--danger-light)", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <X size={16} />
                <span>{errorMessage}</span>
              </div>
              <button onClick={() => setErrorMessage(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}><X size={14} /></button>
            </div>
          )}

          {/* KPI Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>TOTAL PIUTANG (AR)</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "var(--brand)" }}>
                Rp {totals.total.toLocaleString("id-ID")}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Total tagihan ke pelanggan</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>LANCAR / BELUM JT</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "var(--success)" }}>
                Rp {totals.current.toLocaleString("id-ID")}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Belum jatuh tempo</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>JATUH TEMPO 1-60 HARI</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "var(--warning)" }}>
                Rp {(totals.d1_30 + totals.d31_60).toLocaleString("id-ID")}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Kirim penagihan reminder</div>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6, fontWeight: 600 }}>KRITIS &gt;60 HARI</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "var(--danger)" }}>
                Rp {(totals.d61_90 + totals.d90_plus).toLocaleString("id-ID")}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Risiko piutang tak tertagih</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 16, display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, maxWidth: 360 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Cari Nama atau Kode Pelanggan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="erp-input font-mono"
                style={{ paddingLeft: 30, fontSize: 13, height: 38 }}
              />
            </div>
          </div>

          {/* Aging Matrix Table */}
          <div className="erp-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)" }}>
                Matriks Umur Piutang Pelanggan ({displayList.length})
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>PELANGGAN (CLIENT)</th>
                    <th style={{ textAlign: "right" }}>LANCAR</th>
                    <th style={{ textAlign: "right" }}>1 - 30 HARI</th>
                    <th style={{ textAlign: "right" }}>31 - 60 HARI</th>
                    <th style={{ textAlign: "right" }}>61 - 90 HARI</th>
                    <th style={{ textAlign: "right" }}>&gt; 90 HARI</th>
                    <th style={{ textAlign: "right" }}>TOTAL PIUTANG</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        <RefreshCw size={20} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                        Menganalisa data umur piutang pelanggan...
                      </td>
                    </tr>
                  ) : displayList.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", padding: 32, color: "var(--text-muted)" }}>
                        Tidak ada catatan piutang usaha yang menunggak saat ini.
                      </td>
                    </tr>
                  ) : (
                    displayList.map((row, idx) => (
                      <tr key={idx}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{row.customer_name || row.partner_name || "Pelanggan"}</div>
                          <div style={{ fontSize: 11, color: "var(--text-muted)", fontFamily: "monospace" }}>{row.customer_code || row.partner_code || "-"}</div>
                        </td>
                        <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--success)" }}>
                          Rp {Number(row.current || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--warning)" }}>
                          Rp {Number(row.d1_30 || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--warning)" }}>
                          Rp {Number(row.d31_60 || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--danger)" }}>
                          Rp {Number(row.d61_90 || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700, color: "var(--danger)" }}>
                          Rp {Number(row.d90_plus || 0).toLocaleString("id-ID")}
                        </td>
                        <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700, color: "var(--brand)" }}>
                          Rp {Number(row.total || 0).toLocaleString("id-ID")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr style={{ background: "var(--bg-subtle)", fontWeight: 700 }}>
                    <td>TOTAL KESELURUHAN</td>
                    <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--success)" }}>
                      Rp {totals.current.toLocaleString("id-ID")}
                    </td>
                    <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--warning)" }}>
                      Rp {totals.d1_30.toLocaleString("id-ID")}
                    </td>
                    <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--warning)" }}>
                      Rp {totals.d31_60.toLocaleString("id-ID")}
                    </td>
                    <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--danger)" }}>
                      Rp {totals.d61_90.toLocaleString("id-ID")}
                    </td>
                    <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--danger)" }}>
                      Rp {totals.d90_plus.toLocaleString("id-ID")}
                    </td>
                    <td style={{ textAlign: "right", fontFamily: "monospace", color: "var(--brand)" }}>
                      Rp {totals.total.toLocaleString("id-ID")}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

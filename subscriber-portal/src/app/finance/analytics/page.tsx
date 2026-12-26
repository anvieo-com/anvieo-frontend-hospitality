"use client";

import React, { useState, useEffect } from "react";
import {
  Activity, ShieldCheck, AlertTriangle, TrendingUp,
  Wallet, ArrowUpRight, ArrowDownRight, RefreshCw, CheckCircle2
} from "lucide-react";
import { api } from "@/lib/accountingApi";

const NO_DATA = "Belum ada data";
const figure = (value: string | null, digits: number, unit: string) =>
  value === null ? NO_DATA : `${parseFloat(value).toFixed(digits)}${unit}`;

export default function AnalyticsHealthBEPPage() {
  const [health, setHealth] = useState<any | null>(null);
  const [bep, setBep] = useState<any | null>(null);
  const [cashForecast, setCashForecast] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAnalytics();
  }, []);

  async function loadAnalytics() {
    setLoading(true);
    setError(null);
    try {
      const [h, b, cf] = await Promise.all([
        api.getFinancialHealth(),
        api.getBEPStatus(),
        api.getCashForecast30d()
      ]);
      setHealth(h);
      setBep(b);
      setCashForecast(cf);
    } catch (err: any) {
      setError(err.message || "Gagal memuat indikator kesehatan keuangan.");
    } finally {
      setLoading(false);
    }
  }

  function getScoreBadge(score: number, status: string) {
    if (score >= 80) return <span className="chip chip-success">SKOR: {score}/100 ({status})</span>;
    if (score >= 60) return <span className="chip chip-info">SKOR: {score}/100 ({status})</span>;
    if (score >= 40) return <span className="chip chip-warning">SKOR: {score}/100 ({status})</span>;
    return <span className="chip chip-danger">SKOR: {score}/100 ({status})</span>;
  }

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Health Meter & BEP Radar (DSS)</div>
          <div className="erp-topbar-sub">Analisis Kesehatan Finansial, Break-Even Point & Prakiraan Kas 30 Hari</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="erp-btn erp-btn-secondary" onClick={loadAnalytics} disabled={loading}>
            <RefreshCw size={13} className={loading ? "erp-spin" : ""} />
            <span>Hitung Ulang DSS</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {error && (
            <div className="erp-card" style={{ padding: "12px 16px", borderLeft: "4px solid #ef4444", color: "#dc2626", fontSize: 13 }}>
              {error}
            </div>
          )}

          {loading ? (
            <div className="erp-card" style={{ padding: 48, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <RefreshCw size={24} className="erp-spin" style={{ color: "var(--brand)" }} />
              <span style={{ fontSize: 13, color: "var(--text-sub)" }}>
                Menghitung metrik kesehatan keuangan dan simulasi kas 30 hari...
              </span>
            </div>
          ) : (
            <>
              {/* SECTION 1: FINANCIAL HEALTH METER RADAR */}
              {health && (
                <div className="erp-card" style={{ padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, paddingBottom: 16, borderBottom: "1px solid var(--border)", marginBottom: 16 }}>
                    <div>
                      <div className="erp-card-label">
                        <Activity size={16} style={{ color: "var(--brand)" }} />
                        Indikator Kesehatan Finansial (Health Meter)
                      </div>
                      <p style={{ fontSize: 12, color: "var(--text-sub)", margin: "4px 0 0" }}>{health.interpretation}</p>
                    </div>
                    <div>
                      {getScoreBadge(health.composite_health_score, health.health_status)}
                    </div>
                  </div>

                  {/* 4 Pilar Rasio */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0 }}>
                        Rasio Lancar (Current Ratio)
                      </p>
                      <p style={{ fontSize: 22, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--text-main)" }}>
                        {figure(health.current_ratio, 2, "x")}
                      </p>
                      <p style={{ fontSize: 11, color: "var(--text-faint)", margin: 0 }}>Batas aman &gt; 1.5x (Aset / Kewajiban)</p>
                    </div>

                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0 }}>
                        Rasio Cepat (Quick Ratio)
                      </p>
                      <p style={{ fontSize: 22, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--text-main)" }}>
                        {figure(health.quick_ratio, 2, "x")}
                      </p>
                      <p style={{ fontSize: 11, color: "var(--text-faint)", margin: 0 }}>Batas aman &gt; 1.0x (Tanpa Persediaan)</p>
                    </div>

                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0 }}>
                        Debt to Equity (DER)
                      </p>
                      <p style={{ fontSize: 22, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--text-main)" }}>
                        {figure(health.debt_to_equity_ratio, 2, "x")}
                      </p>
                      <p style={{ fontSize: 11, color: "var(--text-faint)", margin: 0 }}>Batas aman &lt; 1.0x (Solvabilitas Hutang)</p>
                    </div>

                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0 }}>
                        Margin Laba Bersih (NPM)
                      </p>
                      <p style={{ fontSize: 22, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--success)" }}>
                        {figure(health.net_profit_margin_percent, 1, "%")}
                      </p>
                      <p style={{ fontSize: 11, color: "var(--text-faint)", margin: 0 }}>Rentabilitas laba bersih terhadap omzet</p>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 2: BREAK-EVEN POINT (BEP) CALCULATOR */}
              {bep && (
                <div className="erp-card" style={{ padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, paddingBottom: 16, borderBottom: "1px solid var(--border)", marginBottom: 16 }}>
                    <div>
                      <div className="erp-card-label">
                        <TrendingUp size={16} style={{ color: "var(--brand)" }} />
                        Analisis Titik Impas (Break-Even Point / BEP)
                      </div>
                      <p style={{ fontSize: 12, color: "var(--text-sub)", margin: "4px 0 0" }}>
                        Pemisahan Biaya Tetap (Fixed Cost) & Biaya Variabel (Variable Cost)
                      </p>
                    </div>
                    <div>
                      {bep.is_break_even_achieved ? (
                        <span className="chip chip-success">
                          <CheckCircle2 size={12} style={{ marginRight: 4 }} />
                          TITIK IMPAS TERCAPAI (PROFITABLE)
                        </span>
                      ) : (
                        <span className="chip chip-warning">
                          <AlertTriangle size={12} style={{ marginRight: 4 }} />
                          {bep.bep_revenue_target === null ? "BEP BELUM DAPAT DIHITUNG" : "BELUM MENCAPAI BEP"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar BEP */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600 }}>
                      <span style={{ color: "var(--text-sub)" }}>Progres Omzet terhadap Target BEP:</span>
                      <span style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--brand)" }}>
                        {figure(bep.bep_achievement_percent, 1, "%")}
                      </span>
                    </div>
                    <div style={{ width: "100%", background: "var(--surface-hover)", borderRadius: 999, height: 10, overflow: "hidden", border: "1px solid var(--border)" }}>
                      <div
                        style={{
                          height: "100%",
                          borderRadius: 999,
                          transition: "all 0.5s",
                          background: bep.is_break_even_achieved ? "var(--success)" : "var(--brand)",
                          width: `${Math.min(100, Math.max(0, parseFloat(bep.bep_achievement_percent ?? "0")))}%`
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0 }}>
                        Biaya Tetap (Fixed Costs)
                      </p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--text-main)" }}>
                        Rp {parseFloat(bep.fixed_costs).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </p>
                      <p style={{ fontSize: 10, color: "var(--text-faint)", margin: 0 }}>Gaji, Sewa, Depresiasi, Beban Tetap</p>
                    </div>

                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0 }}>
                        Biaya Variabel (Variable Costs)
                      </p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--text-main)" }}>
                        Rp {parseFloat(bep.variable_costs).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </p>
                      <p style={{ fontSize: 10, color: "var(--text-faint)", margin: 0 }}>Harga Pokok Penjualan (HPP FIFO)</p>
                    </div>

                    <div className="erp-card" style={{ padding: 14, background: "var(--brand-light)", border: "1px solid var(--brand-muted)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--brand)", margin: 0 }}>
                        Target Omzet Minimal BEP
                      </p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--brand)" }}>
                        {bep.bep_revenue_target === null ? NO_DATA : `Rp ${parseFloat(bep.bep_revenue_target).toLocaleString("id-ID", { minimumFractionDigits: 2 })}`}
                      </p>
                      <p style={{ fontSize: 10, color: "var(--brand)", margin: 0 }}>
                        Margin Kontribusi: {bep.contribution_margin_ratio === null ? NO_DATA : `${(parseFloat(bep.contribution_margin_ratio) * 100).toFixed(1)}%`}
                      </p>
                    </div>

                    <div className="erp-card" style={{ padding: 14, background: "var(--success-light)", border: "1px solid rgba(34,197,94,0.3)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--success)", margin: 0 }}>
                        Omzet Riil Berjalan
                      </p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--success)" }}>
                        Rp {parseFloat(bep.total_revenue).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </p>
                      <p style={{ fontSize: 10, color: "var(--success)", margin: 0 }}>Total Pendapatan Terbukukan</p>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION 3: 30-DAY CASH FORECAST (CASH RUNWAY) */}
              {cashForecast && (
                <div className="erp-card" style={{ padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, paddingBottom: 16, borderBottom: "1px solid var(--border)", marginBottom: 16 }}>
                    <div>
                      <div className="erp-card-label">
                        <Wallet size={16} style={{ color: "var(--brand)" }} />
                        Prakiraan Arus Kas 30 Hari (Cash Runway)
                      </div>
                      <p style={{ fontSize: 12, color: "var(--text-sub)", margin: "4px 0 0" }}>
                        Saldo Berjalan + Estimasi Piutang Masuk - Hutang Keluar dengan Peringatan Risiko Defisit
                      </p>
                    </div>
                    <div>
                      {cashForecast.is_deficit_risk_14d ? (
                        <span className="chip chip-danger">
                          <AlertTriangle size={12} style={{ marginRight: 4 }} />
                          RISIKO DEFISIT KAS DALAM 14 HARI!
                        </span>
                      ) : (
                        <span className="chip chip-success">
                          <ShieldCheck size={12} style={{ marginRight: 4 }} />
                          KAS AMAN & LIKUID (TIDAK ADA RISIKO DEFISIT)
                        </span>
                      )}
                    </div>
                  </div>

                  {cashForecast.deficit_warning_message && (
                    <div style={{ padding: "10px 14px", background: "var(--danger-light)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "var(--radius)", color: "var(--danger)", fontSize: 12, marginBottom: 16 }}>
                      {cashForecast.deficit_warning_message}
                    </div>
                  )}

                  {/* 4 Kartu Ringkasan Kas */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 20 }}>
                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0 }}>
                        Saldo Kas Saat Ini
                      </p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 0", color: "var(--text-main)" }}>
                        Rp {parseFloat(cashForecast.current_cash_balance).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </p>
                    </div>

                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>Piutang Masuk (30H)</span>
                        <ArrowUpRight size={14} style={{ color: "var(--success)" }} />
                      </p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 0", color: "var(--success)" }}>
                        + Rp {parseFloat(cashForecast.total_ar_inflow_30d).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </p>
                    </div>

                    <div className="erp-card" style={{ padding: 14, background: "var(--surface-hover)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>Hutang Keluar (30H)</span>
                        <ArrowDownRight size={14} style={{ color: "var(--danger)" }} />
                      </p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 0", color: "var(--danger)" }}>
                        - Rp {parseFloat(cashForecast.total_ap_outflow_30d).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </p>
                    </div>

                    <div className="erp-card" style={{ padding: 14, background: "var(--brand-light)", border: "1px solid var(--brand-muted)" }}>
                      <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--brand)", margin: 0 }}>
                        Proyeksi Saldo Kas H+30
                      </p>
                      <p style={{ fontSize: 16, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 0", color: "var(--brand)" }}>
                        Rp {parseFloat(cashForecast.projected_ending_cash_30d).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>

                  {/* Tabel Proyeksi Kas Harian */}
                  <div className="erp-card" style={{ overflow: "hidden" }}>
                    <div className="erp-card-header">
                      <div className="erp-card-label">Jadwal Proyeksi Kas Harian (14 Hari Pertama)</div>
                    </div>
                    <div className="erp-grid-scroll" role="region" aria-label="Tabel analytics" tabIndex={0}>
                      <table className="erp-table erp-table-compact">
                        <thead>
                          <tr>
                            <th>Tanggal</th>
                            <th style={{ textAlign: "right" }}>Piutang Masuk (Rp)</th>
                            <th style={{ textAlign: "right" }}>Hutang Keluar (Rp)</th>
                            <th style={{ textAlign: "right" }}>Perubahan Bersih (Rp)</th>
                            <th style={{ textAlign: "right" }}>Saldo Kas Akhir (Rp)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(cashForecast.daily_projection || []).slice(0, 14).map((d: any) => (
                            <tr key={d.forecast_date}>
                              <td style={{ fontWeight: 600 }}>{d.forecast_date}</td>
                              <td style={{ textAlign: "right", color: "var(--success)", fontFamily: "monospace" }}>
                                {parseFloat(d.expected_ar_inflow) > 0 ? parseFloat(d.expected_ar_inflow).toLocaleString("id-ID") : "-"}
                              </td>
                              <td style={{ textAlign: "right", color: "var(--danger)", fontFamily: "monospace" }}>
                                {parseFloat(d.expected_ap_outflow) > 0 ? parseFloat(d.expected_ap_outflow).toLocaleString("id-ID") : "-"}
                              </td>
                              <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                                {parseFloat(d.projected_net_change).toLocaleString("id-ID")}
                              </td>
                              <td
                                style={{
                                  textAlign: "right",
                                  fontWeight: 700,
                                  fontFamily: "monospace",
                                  color: parseFloat(d.projected_ending_cash) < 0 ? "var(--danger)" : "var(--text-main)"
                                }}
                              >
                                Rp {parseFloat(d.projected_ending_cash).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

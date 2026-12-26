"use client";

import React, { useState, useEffect } from "react";
import {
  Receipt, Download, FileText, CheckCircle, AlertTriangle,
  Calendar, Building, Calculator, ShieldCheck, RefreshCw
} from "lucide-react";
import { api, getStoredTenantId } from "@/lib/accountingApi";

const API_BASE = "/api/proxy/finance";

export default function CoretaxPage() {
  const [month, setMonth] = useState<number>(new Date().getMonth() + 1);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [taxData, setTaxData] = useState<any>(null);
  const [sptData, setSptData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [faktur, spt] = await Promise.all([
        api.getFakturKeluaran(month, year, "json"),
        api.getSptMasaPpn(month, year)
      ]);
      setTaxData(faktur);
      setSptData(spt);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [month, year]);

  const handleDownloadExport = async (format: "xml" | "csv") => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : "";
      const tenantId = typeof window !== "undefined" ? (getStoredTenantId() || localStorage.getItem("active_tenant_id")) : "";
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;
      if (tenantId) headers["X-Tenant-Id"] = tenantId;

      const url = `${API_BASE}/taxes/coretax/faktur-keluaran?month=${month}&year=${year}&format=${format}`;
      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error("Gagal mengekspor data pajak");
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `coretax_faktur_keluaran_${year}_${month}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err: any) {
      alert(err.message || "Gagal mengunduh file ekspor CoreTax");
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === "KURANG_BAYAR") return <span className="chip chip-warning">KURANG BAYAR</span>;
    if (status === "LEBIH_BAYAR") return <span className="chip chip-success">LEBIH BAYAR</span>;
    return <span className="chip chip-info">{status || "NIHIL"}</span>;
  };

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Coretax DJP & SPT Masa PPN 1111</div>
          <div className="erp-topbar-sub">Faktur Pajak Elektronik Standar Coretax DJP, NPWP 16 Digit & Rekap SPT PPN 1111</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="erp-select"
              style={{ width: 140 }}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  Masa {m} ({new Date(2026, m - 1).toLocaleString("id-ID", { month: "short" })})
                </option>
              ))}
            </select>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="erp-select font-mono"
              style={{ width: 85 }}
            >
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <button className="erp-btn erp-btn-secondary" onClick={fetchData} disabled={loading}>
            <RefreshCw size={13} className={loading ? "erp-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* KPI Cards: SPT Masa PPN 1111 Overview */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <div className="erp-card" style={{ padding: 16 }}>
              <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0 }}>
                Total DPP Penyerahan
              </p>
              <p style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--text-main)" }}>
                Rp {(sptData?.formulir_induk_1111?.bagian_i_penyerahan?.penyerahan_terutang_ppn_dpp || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
              </p>
              <p style={{ fontSize: 11, color: "var(--text-sub)", margin: 0 }}>
                {taxData?.invoice_count || 0} faktur ber-PPN
              </p>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--brand)", margin: 0 }}>
                Pajak Keluaran (PK)
              </p>
              <p style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--brand)" }}>
                Rp {(sptData?.formulir_induk_1111?.bagian_ii_penghitungan?.pajak_keluaran_pk || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
              </p>
              <p style={{ fontSize: 11, color: "var(--text-sub)", margin: 0 }}>
                Sudah dikurangi PPN retur penjualan
              </p>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--success)", margin: 0 }}>
                Pajak Masukan (PM)
              </p>
              <p style={{ fontSize: 20, fontWeight: 800, fontFamily: "monospace", margin: "6px 0 2px", color: "var(--success)" }}>
                Rp {(sptData?.formulir_induk_1111?.bagian_ii_penghitungan?.pajak_masukan_pm || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
              </p>
              <p style={{ fontSize: 11, color: "var(--text-sub)", margin: 0 }}>
                Sudah dikurangi PPN retur pembelian
              </p>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: "var(--text-sub)", margin: 0 }}>
                Status SPT Masa 1111
              </p>
              <div style={{ marginTop: 6, marginBottom: 2 }}>
                {getStatusBadge(sptData?.formulir_induk_1111?.bagian_ii_penghitungan?.status_ppn || "NIHIL")}
              </div>
              <p style={{ fontSize: 13, fontWeight: 700, fontFamily: "monospace", margin: 0, color: "var(--text-main)" }}>
                Rp {(sptData?.formulir_induk_1111?.bagian_ii_penghitungan?.nilai_kurang_lebih_bayar || 0).toLocaleString("id-ID", { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          {/* Export Action Card */}
          <div className="erp-card" style={{ padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ShieldCheck size={20} style={{ color: "var(--success)" }} />
              <span style={{ fontSize: 13, color: "var(--text-main)" }}>
                Berkas memuat faktur ber-PPN pada masa ini. Lengkapi NPWP penjual dan pembeli, lalu periksa hasilnya di Coretax; nomor seri faktur diterbitkan di sana.
              </span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => handleDownloadExport("xml")} className="erp-btn erp-btn-danger">
                <Download size={13} />
                <span>Ekspor XML Coretax</span>
              </button>
              <button onClick={() => handleDownloadExport("csv")} className="erp-btn erp-btn-secondary">
                <Download size={13} />
                <span>Ekspor CSV Coretax</span>
              </button>
            </div>
          </div>

          {/* Inward / Outward Tax Invoices Table */}
          <div className="erp-card" style={{ overflow: "hidden" }}>
            <div className="erp-card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div className="erp-card-label">
                <FileText size={16} style={{ color: "var(--brand)" }} />
                Daftar Faktur Pajak Keluaran (Masa {month}/{year})
              </div>
              <span style={{ fontSize: 11, fontFamily: "monospace", color: "var(--text-sub)" }}>
                NPWP Penjual: {taxData?.seller_npwp || "belum diisi"}
              </span>
            </div>

            {loading ? (
              <div style={{ padding: 48, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <RefreshCw size={24} className="erp-spin" style={{ color: "var(--brand)" }} />
                <span style={{ fontSize: 13, color: "var(--text-sub)" }}>Memuat data faktur Coretax...</span>
              </div>
            ) : (
              <div className="erp-grid-scroll" role="region" aria-label="Tabel coretax" tabIndex={0}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>No. Faktur (NSFP)</th>
                      <th>Ref Invoice</th>
                      <th>Tanggal</th>
                      <th>NPWP 16 Digit Pembeli</th>
                      <th>Nama Pembeli</th>
                      <th style={{ textAlign: "right" }}>DPP (Rp)</th>
                      <th style={{ textAlign: "right" }}>PPN (Rp)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taxData?.faktur_list?.length > 0 ? (
                      taxData.faktur_list.map((fp: any, idx: number) => (
                        <tr key={idx}>
                          <td style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--danger)" }}>
                            {fp.nsfp || "Diterbitkan Coretax"}
                          </td>
                          <td style={{ fontFamily: "monospace", color: "var(--text-sub)" }}>
                            {fp.invoice_number}
                          </td>
                          <td style={{ fontFamily: "monospace", fontSize: 12 }}>
                            {fp.invoice_date}
                          </td>
                          <td style={{ fontFamily: "monospace", color: "var(--brand)", fontWeight: 600 }}>
                            {fp.buyer_npwp || "belum diisi"}
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {fp.buyer_name}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                            {fp.dpp.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 700, color: "var(--brand)" }}>
                            {fp.ppn.toLocaleString("id-ID", { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} style={{ padding: 36, textAlign: "center", color: "var(--text-sub)" }}>
                          Tidak ada Faktur Pajak Keluaran yang diterbitkan pada masa pajak ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import {
  UploadCloud, Download, CheckCircle2, AlertCircle,
  FileSpreadsheet, RefreshCw, FileCheck
} from "lucide-react";
import { api, getStoredTenantId } from "@/lib/accountingApi";

const API_BASE = "/api/proxy/finance";

export default function ImportExportPage() {
  const [selectedType, setSelectedType] = useState<"coa" | "partners" | "products" | "opening-balance">("coa");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleDownloadTemplate = async () => {
    try {
      const typeKey = selectedType === "opening-balance" ? "opening_balance" : selectedType;
      const res = await fetch(`${API_BASE}/import/templates/${typeKey}`);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `template_${typeKey}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert("Gagal mendownload template");
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      alert("Pilih file CSV atau Excel terlebih dahulu");
      return;
    }

    setLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);
    if (selectedType === "opening-balance") {
      formData.append("voucher_date", new Date().toISOString().split("T")[0]);
    }

    const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : "";
    const tenantId = typeof window !== "undefined" ? (getStoredTenantId() || localStorage.getItem("active_tenant_id")) : "";

    try {
      const endpoint = `${API_BASE}/import/${selectedType}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Tenant-Id": tenantId || "",
        },
        body: formData,
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setResult({ success: false, errors: [{ row: 0, field: "network", error: "Gagal terhubung ke API Gateway" }] });
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { key: "coa", label: "Bagan Akun (COA)", desc: "16 Klasifikasi Akun SAK" },
    { key: "partners", label: "Kontak & Mitra", desc: "Pelanggan & Pemasok (NPWP 16)" },
    { key: "products", label: "Katalog Produk", desc: "Persediaan FIFO & Jasa" },
    { key: "opening-balance", label: "Saldo Awal Neraca", desc: "Penetapan Saldo Awal Buku Besar" },
  ];

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Impor & Ekspor Data Massal (Atomic Rollback)</div>
          <div className="erp-topbar-sub">Migrasi Master Data COA, Mitra, Produk & Saldo Awal Neraca dari Excel/CSV</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button onClick={handleDownloadTemplate} className="erp-btn erp-btn-secondary">
            <Download size={13} />
            <span>Download Template CSV ({selectedType.toUpperCase()})</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Entity Selector Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            {tabs.map((tab) => {
              const isSelected = selectedType === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setSelectedType(tab.key as any);
                    setResult(null);
                  }}
                  className="erp-card"
                  style={{
                    padding: 16,
                    textAlign: "left",
                    cursor: "pointer",
                    background: isSelected ? "var(--brand-light)" : "var(--surface)",
                    borderColor: isSelected ? "var(--brand)" : "var(--border)",
                    boxShadow: isSelected ? "0 0 0 1px var(--brand)" : "var(--shadow-sm)",
                    transition: "all 0.15s"
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: isSelected ? "var(--brand)" : "var(--text-main)" }}>
                    {tab.label}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-sub)", marginTop: 4 }}>
                    {tab.desc}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Upload Drop Zone Card */}
          <div className="erp-card" style={{ padding: 24 }}>
            <form onSubmit={handleUpload} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div
                style={{
                  border: "2px dashed var(--border)",
                  borderRadius: "var(--radius)",
                  padding: 32,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "var(--surface-hover)",
                  cursor: "pointer",
                  textAlign: "center"
                }}
              >
                <UploadCloud size={40} style={{ color: "var(--brand)", marginBottom: 12 }} />
                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text-main)", margin: 0 }}>
                  Pilih file CSV atau Excel (.xlsx) untuk diimpor ke modul{" "}
                  <span className="chip chip-info" style={{ marginLeft: 6 }}>{selectedType.toUpperCase()}</span>
                </p>
                <p style={{ fontSize: 11, color: "var(--text-sub)", margin: "6px 0 14px" }}>
                  Maksimal ukuran file 10MB. Format UTF-8 disarankan untuk menjaga integritas karakter.
                </p>
                <input
                  type="file"
                  accept=".csv, .xlsx, .xls"
                  onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                  className="erp-input"
                  style={{ maxWidth: 360, paddingTop: 4 }}
                />
                {file && (
                  <div style={{ marginTop: 12, fontSize: 12, color: "var(--success)", display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                    <FileCheck size={14} /> Berkas terpilih: {file.name} ({(file.size / 1024).toFixed(1)} KB)
                  </div>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="submit"
                  disabled={loading || !file}
                  className="erp-btn erp-btn-primary"
                >
                  {loading ? (
                    <>
                      <RefreshCw size={13} className="erp-spin" />
                      <span>Memvalidasi & Mengimpor Data...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={13} />
                      <span>Eksekusi Impor Atomik</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Result Status & Row Error Highlights */}
          {result && (
            <div
              className="erp-card"
              style={{
                padding: 20,
                borderLeft: result.success ? "4px solid var(--success)" : "4px solid var(--danger)",
                background: result.success ? "var(--success-light)" : "var(--danger-light)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                {result.success ? (
                  <CheckCircle2 size={20} style={{ color: "var(--success)" }} />
                ) : (
                  <AlertCircle size={20} style={{ color: "var(--danger)" }} />
                )}
                <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: result.success ? "var(--success)" : "var(--danger)" }}>
                  {result.success ? "Impor Data Berhasil Disimpan!" : "Impor Dibatalkan (Atomic Rollback)"}
                </h3>
              </div>

              {result.success ? (
                <p style={{ fontSize: 13, color: "var(--text-main)", margin: 0 }}>
                  Berhasil memasukkan data secara massal.{" "}
                  {result.imported_count ? `Total record berhasil: ${result.imported_count}.` : ""}
                  {result.journal_number ? ` Voucher Saldo Awal Terbit: ${result.journal_number} (Rp ${result.total_debit?.toLocaleString("id-ID")})` : ""}
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <p style={{ fontSize: 12, color: "var(--danger)", margin: 0 }}>
                    Terdapat kesalahan validasi pada berkas Anda. Seluruh transaksi dibatalkan (0 baris diubah ke database).
                    Harap perbaiki baris berikut dan unggah kembali:
                  </p>
                  <div className="erp-card" style={{ overflow: "hidden" }}>
                    <table className="erp-table erp-table-compact">
                      <thead>
                        <tr>
                          <th>Baris Excel</th>
                          <th>Kolom</th>
                          <th>Pesan Kesalahan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(result.errors || []).map((err: any, i: number) => (
                          <tr key={i}>
                            <td style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--danger)" }}>
                              Baris #{err.row}
                            </td>
                            <td style={{ fontWeight: 600 }}>{err.field}</td>
                            <td style={{ color: "var(--danger)" }}>{err.error}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

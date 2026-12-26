"use client";

import React, { useEffect, useState } from "react";
import {
  UploadCloud, Download, CheckCircle2, AlertCircle,
  FileSpreadsheet, RefreshCw, FileCheck
} from "lucide-react";
import Link from "next/link";
import { api, apiErrorMessage } from "@/lib/api";
import { usePerm } from "@/components/PermissionGate";

const API_BASE = "/api/proxy/finance";
const setupUrl = "/settings/profile?tab=accounting";

export default function ImportExportPage() {
  const [selectedType, setSelectedType] = useState<"coa" | "partners" | "products" | "opening-balance">("coa");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const [voucherDate, setVoucherDate] = useState(() => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()));
  const [error, setError] = useState("");
  const { canRead: canReadSetup } = usePerm("/settings/profile");
  const { canCreate } = usePerm("/finance/import-export");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("type") === "opening-balance") setSelectedType("opening-balance");
    const initialDate = params.get("date");
    if (initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate)) setVoucherDate(initialDate);
  }, []);

  const handleDownloadTemplate = async () => {
    setError("");
    try {
      const typeKey = selectedType === "opening-balance" ? "opening_balance" : selectedType;
      const res = await fetch(`${API_BASE}/import/templates/${typeKey}`);
      if (!res.ok) throw new Error("Template tidak dapat diunduh.");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `template_${typeKey}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(apiErrorMessage(err, "Gagal mengunduh template."));
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Pilih file CSV atau Excel terlebih dahulu.");
      return;
    }

    setLoading(true);
    setResult(null);
    setError("");

    const formData = new FormData();
    formData.append("file", file);
    if (selectedType === "opening-balance") {
      formData.append("voucher_date", voucherDate);
    }

    try {
      setResult(await api.upload(`/finance/import/${selectedType}`, formData));
    } catch (err) {
      setError(apiErrorMessage(err, "Impor gagal. Periksa koneksi dan coba lagi."));
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { key: "coa", label: "Bagan Akun (COA)", desc: "16 Klasifikasi Akun SAK" },
    { key: "partners", label: "Kontak & Mitra", desc: "Pelanggan & Pemasok (NPWP 16)" },
    { key: "products", label: "Katalog Produk", desc: "Persediaan FIFO & Jasa" },
    { key: "opening-balance", label: "Saldo Awal Neraca", desc: "Penetapan Saldo Awal Buku Besar" },
  ] as const;

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Impor & Ekspor Data</div>
          <div className="erp-topbar-sub">Bagan akun, mitra, produk, dan saldo awal dari Excel atau CSV</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button onClick={handleDownloadTemplate} className="erp-btn erp-btn-secondary">
            <Download size={13} />
            <span>Unduh template CSV</span>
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
                    setSelectedType(tab.key);
                    setResult(null);
                    setError("");
                    setFile(null);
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
              {selectedType === "opening-balance" && (
                <label className="erp-field max-w-xs">
                  <span className="erp-label">Tanggal saldo awal</span>
                  <input type="date" className="erp-input" required value={voucherDate} onChange={event => setVoucherDate(event.target.value)} />
                  <span className="erp-topbar-sub">Untuk pembukuan baru, samakan dengan tanggal mulai di Pengaturan Akuntansi.</span>
                  {!canCreate && <span className="erp-topbar-sub">Impor saldo awal memerlukan izin membuat data.</span>}
                </label>
              )}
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
                  key={selectedType}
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
                  disabled={loading || !file || (selectedType === "opening-balance" && !canCreate)}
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
                      <span>Impor data</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Result Status & Row Error Highlights */}
          {error && <p className="erp-card p-4! text-[var(--danger)]" role="alert">{error}</p>}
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
                  {result.success ? "Impor Data Berhasil Disimpan!" : "Impor dibatalkan"}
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
                    <div className="erp-grid-scroll" role="region" aria-label="Tabel import export" tabIndex={0}>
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
                </div>
              )}
              {result.success && selectedType === "opening-balance" && canReadSetup && (
                <Link href={setupUrl} className="erp-btn erp-btn-secondary mt-3!">Kembali ke pengaturan Akuntansi</Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

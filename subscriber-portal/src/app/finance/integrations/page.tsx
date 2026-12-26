"use client";

import React, { useState, useEffect } from "react";
import { Key, Webhook, Paperclip, Plus, ShieldCheck, Copy, Check, UploadCloud, RefreshCw, X, AlertCircle } from "lucide-react";
import { api } from "@/lib/accountingApi";

export default function IntegrationsPage() {
  const [activeTab, setActiveTab] = useState<"keys" | "webhooks" | "attachments">("keys");
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [newKeyResult, setNewKeyResult] = useState<any>(null);
  const [keyName, setKeyName] = useState("");
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resK, resW, resA] = await Promise.all([
        api.listApiKeys(),
        api.listWebhooks(),
        api.listAttachments(),
      ]);
      setApiKeys(resK);
      setWebhooks(resW);
      setAttachments(resA);
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal memuat data integrasi" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await api.createApiKey({ key_name: keyName, scopes: ["read", "write"], expires_in_days: 365 });
      setNewKeyResult(data);
      setAlert({ type: "success", message: `API Key "${keyName}" berhasil diterbitkan!` });
      fetchData();
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal membuat API Key" });
    }
  };

  return (
    <div className="erp-page">
      {/* Topbar Header */}
      <header className="erp-topbar">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
            <Webhook className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[var(--text-main)] leading-tight">Integrasi Ekosistem, API & Bukti Dokumen</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Manajemen API Keys, Webhook Event Dispatcher (HMAC-SHA256) & Brankas Lampiran Bukti Transaksi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={fetchData} className="erp-btn erp-btn-secondary erp-btn-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => {
              setNewKeyResult(null);
              setKeyName("");
              setShowKeyModal(true);
            }}
            className="erp-btn erp-btn-primary erp-btn-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Generate API Key</span>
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
                <AlertCircle className="w-4 h-4" />
                <span className="font-medium">{alert.message}</span>
              </div>
              <button onClick={() => setAlert(null)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">✕</button>
            </div>
          )}

          {/* Segmented Tabs */}
          <div className="flex items-center gap-2 p-1.5 rounded-xl bg-[var(--surface-sunken)] border border-[var(--border)] w-fit">
            <button
              onClick={() => setActiveTab("keys")}
              className={`erp-btn erp-btn-sm ${activeTab === "keys" ? "erp-btn-primary" : "erp-btn-secondary"}`}
            >
              <Key className="w-3.5 h-3.5" />
              <span>API Keys ({apiKeys.length})</span>
            </button>
            <button
              onClick={() => setActiveTab("webhooks")}
              className={`erp-btn erp-btn-sm ${activeTab === "webhooks" ? "erp-btn-primary" : "erp-btn-secondary"}`}
            >
              <Webhook className="w-3.5 h-3.5" />
              <span>Webhooks ({webhooks.length})</span>
            </button>
            <button
              onClick={() => setActiveTab("attachments")}
              className={`erp-btn erp-btn-sm ${activeTab === "attachments" ? "erp-btn-primary" : "erp-btn-secondary"}`}
            >
              <Paperclip className="w-3.5 h-3.5" />
              <span>Brankas Dokumen ({attachments.length})</span>
            </button>
          </div>

          {/* Tab 1: API Keys */}
          {activeTab === "keys" && (
            <div className="erp-card overflow-hidden p-0">
              <div className="overflow-x-auto">
                <div className="erp-grid-scroll" role="region" aria-label="Tabel integrations" tabIndex={0}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Nama Kunci</th>
                        <th>API Key Token</th>
                        <th>Cakupan (Scopes)</th>
                        <th className="text-center">Status</th>
                        <th>Dibuat</th>
                      </tr>
                    </thead>
                    <tbody>
                      {apiKeys.map((k) => (
                        <tr key={k.id}>
                          <td className="font-semibold text-[var(--text-main)]">{k.key_name}</td>
                          <td className="font-mono text-xs text-primary font-semibold">{k.api_key}</td>
                          <td>
                            <div className="flex items-center gap-1 flex-wrap">
                              {k.scopes?.map((sc: string) => (
                                <span key={sc} className="chip chip-default text-[10px]">
                                  {sc}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="text-center">
                            {k.is_active ? (
                              <span className="chip chip-success">Aktif</span>
                            ) : (
                              <span className="chip chip-danger">Dicabut</span>
                            )}
                          </td>
                          <td className="font-mono text-xs text-[var(--text-muted)]">{k.created_at?.split("T")[0]}</td>
                        </tr>
                      ))}
                      {apiKeys.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-[var(--text-muted)]">
                            {loading ? "Memuat API Keys..." : "Belum ada API Key eksternal."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Webhooks */}
          {activeTab === "webhooks" && (
            <div className="erp-card overflow-hidden p-0">
              <div className="overflow-x-auto">
                <div className="erp-grid-scroll" role="region" aria-label="Tabel integrations" tabIndex={0}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Endpoint URL</th>
                        <th>Events</th>
                        <th className="text-center">Status</th>
                        <th>Dibuat</th>
                      </tr>
                    </thead>
                    <tbody>
                      {webhooks.map((w) => (
                        <tr key={w.id}>
                          <td className="font-mono text-xs text-[var(--text-main)]">{w.endpoint_url}</td>
                          <td>
                            <div className="flex items-center gap-1 flex-wrap">
                              {w.events?.map((ev: string) => (
                                <span key={ev} className="chip chip-purple text-[10px]">
                                  {ev}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="text-center">
                            <span className="chip chip-success">Aktif</span>
                          </td>
                          <td className="font-mono text-xs text-[var(--text-muted)]">{w.created_at?.split("T")[0]}</td>
                        </tr>
                      ))}
                      {webhooks.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-[var(--text-muted)]">
                            {loading ? "Memuat webhooks..." : "Belum ada pendaftaran webhook."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Attachments */}
          {activeTab === "attachments" && (
            <div className="erp-card overflow-hidden p-0">
              <div className="overflow-x-auto">
                <div className="erp-grid-scroll" role="region" aria-label="Tabel integrations" tabIndex={0}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Nama Berkas</th>
                        <th>Voucher Terkait</th>
                        <th>Ukuran</th>
                        <th>SHA-256 Checksum</th>
                        <th>Waktu Unggah</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attachments.map((a) => (
                        <tr key={a.id}>
                          <td className="font-semibold text-[var(--text-main)] flex items-center gap-2">
                            <Paperclip className="w-4 h-4 text-primary" />
                            <span>{a.file_name}</span>
                          </td>
                          <td className="font-mono text-xs text-primary">{a.voucher_type} #{a.voucher_id?.substring(0, 8)}</td>
                          <td className="font-mono text-xs text-[var(--text-muted)]">{(a.file_size / 1024).toFixed(1)} KB</td>
                          <td className="font-mono text-xs text-[var(--text-muted)] truncate max-w-xs">{a.file_hash}</td>
                          <td className="font-mono text-xs text-[var(--text-muted)]">{a.uploaded_at?.split("T")[0]}</td>
                        </tr>
                      ))}
                      {attachments.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-[var(--text-muted)]">
                            {loading ? "Memuat berkas dokumen..." : "Belum ada lampiran dokumen diunggah."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal New Key */}
      {showKeyModal && (
        <div className="erp-modal-overlay">
          <div className="erp-modal max-w-md">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                <Key className="w-5 h-5 text-primary" />
                <span>Generate API Key Ekosistem</span>
              </h3>
              <button onClick={() => setShowKeyModal(false)} className="text-[var(--text-muted)] hover:text-[var(--text-main)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {newKeyResult ? (
              <div className="space-y-4 pt-3">
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-300 dark:border-emerald-800 space-y-2">
                  <div className="text-xs text-emerald-800 dark:text-emerald-300 font-bold">API Key Berhasil Dibuat!</div>
                  <div className="text-xs font-mono text-[var(--text-main)] break-all bg-[var(--surface)] p-2 rounded-lg border border-[var(--border)]">
                    <strong>API Key:</strong> {newKeyResult.api_key}
                  </div>
                  <div className="text-xs font-mono text-[var(--text-main)] break-all bg-[var(--surface)] p-2 rounded-lg border border-[var(--border)]">
                    <strong>Secret Token:</strong> {newKeyResult.secret_token}
                  </div>
                  <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-2 font-medium">
                    Simpan rahasia ini sekarang! Secret token tidak akan ditampilkan kembali.
                  </div>
                </div>
                <div className="flex justify-end pt-2 border-t border-[var(--border)]">
                  <button
                    onClick={() => setShowKeyModal(false)}
                    className="erp-btn erp-btn-secondary"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateApiKey} className="space-y-4 pt-3">
                <div>
                  <label className="erp-label">Nama Kunci Integrasi</label>
                  <input
                    type="text"
                    required
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    placeholder="Contoh: Konektor POS Ritel Cabang Bandung"
                    className="erp-input"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setShowKeyModal(false)}
                    className="erp-btn erp-btn-secondary"
                  >
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary">
                    Generate
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

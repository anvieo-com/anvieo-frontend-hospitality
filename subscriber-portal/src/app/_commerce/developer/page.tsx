'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { 
  Wrench, Download, Key, ShieldCheck, Copy, Check, Plus, 
  Trash2, AlertCircle, CheckCircle2, Code2, Terminal, ExternalLink, 
  Sparkles, RefreshCw, X
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function CommerceDeveloperPage() {
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedKeyForDownload, setSelectedKeyForDownload] = useState<string>('');
  const [downloading, setDownloading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // New Key Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [allowedOrigins, setAllowedOrigins] = useState('*');
  const [generating, setGenerating] = useState(false);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<any | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    notify(`${label} disalin ke clipboard!`);
    setTimeout(() => setCopiedText(null), 2500);
  };

  const fetchKeys = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/commerce/developer/keys');
      const list = Array.isArray(res) ? res : [];
      setKeys(list);
      if (list.length > 0 && !selectedKeyForDownload) {
        setSelectedKeyForDownload(list[0].id);
      }
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat API keys', false);
    } finally {
      setLoading(false);
    }
  }, [selectedKeyForDownload]);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.post('/commerce/developer/keys', {
        key_name: keyName || 'Storefront Web Key',
        allowed_origins: allowedOrigins || '*',
      });
      setNewlyCreatedKey(res);
      notify('API Key baru berhasil dibuat!');
      fetchKeys();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat API key', false);
    } finally {
      setGenerating(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!confirm('Apakah Anda yakin ingin mencabut (revoke) API Key ini? Storefront yang menggunakan key ini tidak akan bisa mengakses katalog.')) {
      return;
    }
    try {
      await api.delete(`/commerce/developer/keys/${keyId}`);
      notify('API Key berhasil dicabut');
      fetchKeys();
    } catch (err: any) {
      notify(err?.message || 'Gagal mencabut API key', false);
    }
  };

  const handleDownloadZip = () => {
    setDownloading(true);
    const backendUrl = typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:8001/api/v1` : '/api/v1';
    const downloadUrl = `${backendUrl}/commerce/developer/download-storefront${selectedKeyForDownload ? `?key_id=${selectedKeyForDownload}` : ''}`;
    
    // Trigger browser download via anchor
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = 'anvieo-storefront-source.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    notify('Mengunduh source code storefront ZIP...', true);
    setTimeout(() => setDownloading(false), 2000);
  };

  const activePublicKey = keys.find((k) => k.id === selectedKeyForDownload)?.public_key || keys[0]?.public_key || 'pk_live_your_key_here';

  return (
    <div className="erp-page" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <LoadingOverlay loading={loading} text="Memuat Developer Page..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            borderRadius: '8px',
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            fontWeight: 600,
            fontSize: '13px',
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px', width: '100%' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Wrench size={22} color="#2563eb" />
            <h1 style={{ fontSize: '24px', fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)' }}>
              Developer Page & API Keys
            </h1>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-faint, #64748b)', margin: '4px 0 0' }}>
            Simpan token, kelola API Key, dan unduh paket lengkap source code storefront web untuk diinstal di server Anda
          </p>
        </div>

        <button
          onClick={() => {
            setKeyName('');
            setAllowedOrigins('*');
            setNewlyCreatedKey(null);
            setIsModalOpen(true);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '8px',
            background: '#2563eb',
            color: '#ffffff',
            fontSize: '13px',
            fontWeight: 700,
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} />
          <span>Buat API Key Baru</span>
        </button>
      </div>

      {/* 1. DOWNLOAD STOREFRONT SOURCE CODE HERO CARD */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #1e3a8a 100%)',
        color: '#ffffff',
        borderRadius: '16px',
        padding: '30px',
        marginBottom: '28px',
        boxShadow: '0 8px 30px rgba(15, 23, 42, 0.2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '24px',
      }}>
        <div style={{ maxWidth: '680px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(255, 255, 255, 0.15)',
            padding: '4px 12px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '14px',
          }}>
            <Sparkles size={14} color="#38bdf8" />
            <span>DOWNLOADABLE STOREFRONT SOURCE CODE</span>
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: 900, marginBottom: '10px', lineHeight: 1.25 }}>
            Download & Instal Web Toko Online Sendiri
          </h2>

          <p style={{ fontSize: '14px', opacity: 0.88, lineHeight: 1.6, marginBottom: '16px' }}>
            Dapatkan source code frontend lengkap (Next.js/React) yang mandiri. File zip yang diunduh sudah otomatis disuntikkan file <code>.env.local</code> berisi API Endpoint dan Public Key tenant Anda, sehingga siap di-run dan dideploy ke Vercel, VPS, atau cPanel.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ fontSize: '13px', opacity: 0.8 }}>Gunakan API Key:</div>
            <select
              value={selectedKeyForDownload}
              onChange={(e) => setSelectedKeyForDownload(e.target.value)}
              style={{
                background: '#1e293b',
                color: '#ffffff',
                border: '1px solid #334155',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              {keys.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.key_name} ({k.public_key.slice(0, 16)}...)
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          disabled={downloading}
          onClick={handleDownloadZip}
          style={{
            background: '#38bdf8',
            color: '#0f172a',
            border: 'none',
            padding: '16px 28px',
            borderRadius: '12px',
            fontWeight: 900,
            fontSize: '15px',
            cursor: downloading ? 'not-allowed' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 4px 16px rgba(56, 189, 248, 0.4)',
            transition: 'transform 0.1s ease',
          }}
        >
          <Download size={20} />
          <span>{downloading ? 'Menyiapkan ZIP...' : 'Download Source Code (.ZIP)'}</span>
        </button>
      </div>

      {/* 2. API KEYS & TOKEN TABLE */}
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: '14px',
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
        marginBottom: '28px',
      }}>
        <div style={{ padding: '18px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: '#0f172a' }}>
              Daftar Token & API Key Tenant
            </h3>
            <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0' }}>
              Public Key digunakan di web storefront publik, Secret Key dirahasiakan untuk akses server
            </p>
          </div>
          <button
            onClick={fetchKeys}
            style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>NAMA KUNCI</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>PUBLIC KEY (CLIENT)</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>SECRET KEY (SERVER)</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>ALLOWED ORIGINS</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>STATUS</th>
              <th style={{ padding: '14px 16px', fontWeight: 700, textAlign: 'right' }}>AKSI</th>
            </tr>
          </thead>
          <tbody>
            {keys.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                  Belum ada API Key. Klik tombol "Buat API Key Baru" untuk menghubungkan storefront web Anda.
                </td>
              </tr>
            ) : (
              keys.map((k) => (
                <tr key={k.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{k.key_name}</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                      Dibuat: {new Date(k.created_at).toLocaleDateString('id-ID')}
                    </div>
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <code style={{ background: '#f1f5f9', padding: '3px 8px', borderRadius: '6px', fontSize: '12px', color: '#0284c7', fontWeight: 600 }}>
                        {k.public_key}
                      </code>
                      <button
                        onClick={() => copyToClipboard(k.public_key, 'Public Key')}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
                        title="Salin Public Key"
                      >
                        {copiedText === 'Public Key' ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                      </button>
                    </div>
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <code style={{ background: '#f8fafc', padding: '3px 8px', borderRadius: '6px', fontSize: '12px', color: '#64748b' }}>
                      {k.secret_key_preview || 'sk_live_••••••••'}
                    </code>
                  </td>

                  <td style={{ padding: '14px 16px', color: '#64748b' }}>
                    {k.allowed_origins || '*'}
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: k.is_active ? '#dcfce7' : '#fee2e2',
                      color: k.is_active ? '#16a34a' : '#dc2626',
                    }}>
                      {k.is_active ? 'Aktif' : 'Dicabut'}
                    </span>
                  </td>

                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    <button
                      onClick={() => handleRevokeKey(k.id)}
                      style={{ background: '#fee2e2', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer' }}
                      title="Cabut API Key"
                    >
                      <Trash2 size={14} color="#dc2626" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 3. STEP-BY-STEP INSTALLATION & RUN GUIDE */}
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: '14px',
        padding: '24px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
        marginBottom: '28px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <Terminal size={18} color="#2563eb" />
          <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>
            Panduan Menjalankan & Deploy Storefront Mandiri
          </h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 800, fontSize: '13px', color: '#2563eb', marginBottom: '6px' }}>
              Langkah 1: Ekstrak Source Code
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.5, marginBottom: '8px' }}>
              Ekstrak file <code>storefront-*.zip</code> yang Anda download ke folder proyek lokal Anda.
            </p>
            <pre style={{ background: '#0f172a', color: '#38bdf8', padding: '8px', borderRadius: '6px', fontSize: '11px', overflowX: 'auto' }}>
unzip storefront-*.zip
cd anvieo-storefront
            </pre>
          </div>

          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 800, fontSize: '13px', color: '#2563eb', marginBottom: '6px' }}>
              Langkah 2: Instalasi Dependencies
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.5, marginBottom: '8px' }}>
              Jalankan perintah npm untuk menginstal Next.js, React, dan Lucide Icons.
            </p>
            <pre style={{ background: '#0f172a', color: '#38bdf8', padding: '8px', borderRadius: '6px', fontSize: '11px', overflowX: 'auto' }}>
npm install
            </pre>
          </div>

          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 800, fontSize: '13px', color: '#2563eb', marginBottom: '6px' }}>
              Langkah 3: Jalankan di Local PC
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.5, marginBottom: '8px' }}>
              Buka development server dan akses web toko online Anda di browser:
            </p>
            <pre style={{ background: '#0f172a', color: '#38bdf8', padding: '8px', borderRadius: '6px', fontSize: '11px', overflowX: 'auto' }}>
npm run dev
# Buka http://localhost:3005
            </pre>
          </div>

          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 800, fontSize: '13px', color: '#2563eb', marginBottom: '6px' }}>
              Langkah 4: Deploy ke Vercel / VPS
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.5, marginBottom: '8px' }}>
              Push ke GitHub lalu import ke Vercel, atau build untuk server VPS Linux:
            </p>
            <pre style={{ background: '#0f172a', color: '#38bdf8', padding: '8px', borderRadius: '6px', fontSize: '11px', overflowX: 'auto' }}>
npm run build
npm run start
            </pre>
          </div>
        </div>
      </div>

      {/* 4. API ENDPOINT DOCUMENTATION & CODE EXAMPLES */}
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: '14px',
        padding: '24px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <Code2 size={18} color="#2563eb" />
          <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>
            Dokumentasi REST API Storefront
          </h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>Contoh Request cURL:</div>
            <pre style={{ background: '#0f172a', color: '#f1f5f9', padding: '14px', borderRadius: '8px', fontSize: '12px', lineHeight: 1.5, overflowX: 'auto' }}>
{`curl -X GET "http://localhost:8001/api/v1/commerce/storefront/products" \\
  -H "X-Storefront-Key: ${activePublicKey}"`}
            </pre>
          </div>

          <div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>Contoh Request JavaScript (Fetch):</div>
            <pre style={{ background: '#0f172a', color: '#f1f5f9', padding: '14px', borderRadius: '8px', fontSize: '12px', lineHeight: 1.5, overflowX: 'auto' }}>
{`const res = await fetch("http://localhost:8001/api/v1/commerce/storefront/config", {
  headers: {
    "X-Storefront-Key": "${activePublicKey}"
  }
});
const store = await res.json();
console.log("Template:", store.template_code);`}
            </pre>
          </div>
        </div>
      </div>

      {/* GENERATE KEY MODAL */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.6)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        }}>
          <div style={{
            background: '#ffffff',
            maxWidth: '520px',
            width: '100%',
            borderRadius: '16px',
            padding: '24px',
            position: 'relative',
          }}>
            <button
              onClick={() => setIsModalOpen(false)}
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>
              Buat Developer API Key Baru
            </h2>
            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '20px' }}>
              Key ini akan digunakan oleh storefront web Anda untuk mengambil katalog dan mengirim pesanan.
            </p>

            {newlyCreatedKey ? (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '16px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#16a34a', fontWeight: 800, fontSize: '14px', marginBottom: '10px' }}>
                  <CheckCircle2 size={18} />
                  <span>API Key Berhasil Dibuat!</span>
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#334155' }}>Public Key (Client-Side):</label>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                    <input
                      readOnly
                      value={newlyCreatedKey.public_key}
                      style={{ width: '100%', padding: '6px 10px', fontSize: '12px', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                    />
                    <button
                      type="button"
                      onClick={() => copyToClipboard(newlyCreatedKey.public_key, 'Public Key')}
                      style={{ padding: '6px 10px', background: '#2563eb', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                    >
                      <Copy size={13} />
                    </button>
                  </div>
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#dc2626' }}>Secret Key (Simpan Sekarang - Hanya Ditampilkan 1x):</label>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                    <input
                      readOnly
                      value={newlyCreatedKey.secret_key}
                      style={{ width: '100%', padding: '6px 10px', fontSize: '12px', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', color: '#b91c1c', fontWeight: 600 }}
                    />
                    <button
                      type="button"
                      onClick={() => copyToClipboard(newlyCreatedKey.secret_key, 'Secret Key')}
                      style={{ padding: '6px 10px', background: '#0f172a', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                    >
                      <Copy size={13} />
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => setIsModalOpen(false)}
                  style={{ width: '100%', padding: '10px', background: '#16a34a', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}
                >
                  Selesai
                </button>
              </div>
            ) : (
              <form onSubmit={handleGenerateKey} style={{ display: 'grid', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Nama Kunci / Penggunaan *</label>
                  <input
                    required
                    type="text"
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    placeholder="Contoh: Production Web Storefront"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600 }}>Allowed Origins (CORS)</label>
                  <input
                    type="text"
                    value={allowedOrigins}
                    onChange={(e) => setAllowedOrigins(e.target.value)}
                    placeholder="* atau https://tokoekspor.com"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '4px', fontSize: '13px' }}
                  />
                  <span style={{ fontSize: '11px', color: '#64748b' }}>Gunakan * untuk mengizinkan semua domain / localhost development</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer' }}
                  >
                    Batal
                  </button>
                  <button
                    disabled={generating}
                    type="submit"
                    style={{
                      padding: '8px 20px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#2563eb',
                      color: '#ffffff',
                      fontWeight: 700,
                      cursor: generating ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {generating ? 'Menghasilkan...' : 'Generate Key'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}

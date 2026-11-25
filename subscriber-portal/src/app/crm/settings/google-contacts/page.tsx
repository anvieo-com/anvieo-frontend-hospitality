'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { RefreshCw, CheckCircle2, AlertTriangle, ShieldCheck, ExternalLink } from 'lucide-react';

export default function GoogleContactsSettingsPage() {
  const { canManage } = useCrmPerm('settings');

  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<any>(null);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/settings/google-contacts');
      setConfig(res?.data || res || {});
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat konfigurasi Google Contacts', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      await api.post('/crm/settings/google-contacts/sync');
      notify('Sinkronisasi Google Contacts berhasil dijalankan');
      fetchConfig();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyinkronkan kontak Google', false);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Konfigurasi Google..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Google Contacts Two-Way Sync</div>
          <div className="erp-topbar-sub">
            Integrasi Google People API OAuth2 untuk sinkronisasi kontak buku telepon sales rep
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canManage && config?.is_connected && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={handleSyncNow}
              disabled={syncing}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Menyinkronkan...' : 'Sinkron Sekarang'}
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 20, maxWidth: 640 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                background: config?.is_connected ? '#dcfce7' : 'var(--surface-hover)',
                color: config?.is_connected ? '#15803d' : 'var(--text-faint)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={24} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-main)' }}>
                {config?.is_connected ? 'Terhubung dengan Google Workspace' : 'Belum Terhubung'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>
                {config?.connected_account || 'Hubungkan akun Google untuk menyinkronkan kontak'}
              </div>
            </div>
          </div>

          <p style={{ fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.6, marginBottom: 20 }}>
            Fitur ini secara aman menggunakan token OAuth2 dengan scope terbatas (<code>contacts.readonly</code> / <code>contacts</code>).
            Setiap kontak baru yang ditambahkan di CRM dapat otomatis disinkronkan ke buku alamat Google Anda.
          </p>

          <div style={{ display: 'flex', gap: 10 }}>
            {!config?.is_connected ? (
              <a
                href="/api/v1/crm/settings/google-contacts/oauth/start"
                className="erp-btn erp-btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <ExternalLink size={14} /> Hubungkan Akun Google
              </a>
            ) : (
              <button
                type="button"
                className="erp-btn erp-btn-danger"
                onClick={() => {
                  if (confirm('Putuskan koneksi Google Contacts?')) {
                    api.delete('/crm/settings/google-contacts').then(fetchConfig);
                  }
                }}
              >
                Putuskan Koneksi
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

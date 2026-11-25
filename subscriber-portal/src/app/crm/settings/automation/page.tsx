'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Zap, Webhook, Plus, ShieldCheck, RefreshCw } from 'lucide-react';

export default function AutomationSettingsPage() {
  const { canManage } = useCrmPerm('settings');

  const [loading, setLoading] = useState(true);
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    target_url: 'https://',
    event: 'lead.created',
    secret_key: '',
  });

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchWebhooks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/settings/webhooks');
      setWebhooks(res?.data || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat konfigurasi webhook', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWebhooks();
  }, [fetchWebhooks]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/crm/settings/webhooks', formData);
      notify('Outbound webhook berhasil didaftarkan');
      setShowModal(false);
      fetchWebhooks();
    } catch (err: any) {
      notify(err?.message || 'Gagal mendaftarkan webhook', false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Pengaturan Otomasi..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Workflows & Signed Webhooks</div>
          <div className="erp-topbar-sub">
            Otomasi alur kerja CRM dan webhook keluar dengan tanda tangan HMAC SHA-256 anti-SSRF
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canManage && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => setShowModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} /> Daftarkan Webhook Baru
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Webhook</th>
                <th>Event Pemicu</th>
                <th>Target URL</th>
                <th>Tanda Tangan Keamanan</th>
              </tr>
            </thead>
            <tbody>
              {webhooks.map((w) => (
                <tr key={w.id}>
                  <td style={{ fontWeight: 600 }}>{w.name}</td>
                  <td><code>{w.event}</code></td>
                  <td><code style={{ fontSize: 11 }}>{w.target_url}</code></td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#16a34a', fontSize: 11 }}>
                      <ShieldCheck size={12} /> HMAC-SHA256
                    </span>
                  </td>
                </tr>
              ))}
              {webhooks.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                    Belum ada outbound webhook yang didaftarkan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => !saving && setShowModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Daftarkan Outbound Webhook</div>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)} disabled={saving}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Nama Webhook *</label>
                  <input
                    className="erp-input"
                    placeholder="Sync Lead ke Zapier / Slack"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Event Pemicu *</label>
                  <select
                    className="erp-select"
                    value={formData.event}
                    onChange={(e) => setFormData({ ...formData, event: e.target.value })}
                  >
                    <option value="lead.created">lead.created (Lead baru dibuat)</option>
                    <option value="lead.won">lead.won (Deals berhasil ditutup)</option>
                    <option value="quote.approved">quote.approved (Penawaran disetujui)</option>
                  </select>
                </div>
                <div>
                  <label className="erp-label">Target URL (HTTPS publik, non-internal) *</label>
                  <input
                    type="url"
                    className="erp-input"
                    placeholder="https://hooks.zapier.com/hooks/catch/..."
                    value={formData.target_url}
                    onChange={(e) => setFormData({ ...formData, target_url: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Secret Key HMAC (Opsional)</label>
                  <input
                    className="erp-input"
                    placeholder="whsec_xxxxxxxx"
                    value={formData.secret_key}
                    onChange={(e) => setFormData({ ...formData, secret_key: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)} disabled={saving}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Webhook'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

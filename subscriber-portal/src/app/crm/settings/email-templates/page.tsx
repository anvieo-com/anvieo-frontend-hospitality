'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { FileText, Plus, RefreshCw } from 'lucide-react';

export default function EmailTemplatesSettingsPage() {
  const { canManage } = useCrmPerm('settings');

  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    content: '',
  });

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/email-templates');
      setTemplates(res?.data || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat template email', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/crm/email-templates', formData);
      notify('Template email berhasil disimpan');
      setShowModal(false);
      fetchTemplates();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan template', false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Template Email..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Email Templates Management</div>
          <div className="erp-topbar-sub">
            Templat pesan penawaran otomatis, BEO konfirmasi, dan follow-up prospek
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
              <Plus size={14} /> Tambah Template
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Template</th>
                <th>Subjek Standar</th>
              </tr>
            </thead>
            <tbody>
              {templates.map((t) => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 600 }}>{t.name}</td>
                  <td>{t.subject}</td>
                </tr>
              ))}
              {templates.length === 0 && !loading && (
                <tr>
                  <td colSpan={2} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                    Belum ada template email yang dibuat.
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
              <div className="erp-modal-title">Tambah Template Email</div>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)} disabled={saving}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Nama Template *</label>
                  <input
                    className="erp-input"
                    placeholder="Konfirmasi Penawaran Banquet"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Subjek Email *</label>
                  <input
                    className="erp-input"
                    placeholder="Penawaran Paket Acara - {{hotel_name}}"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Isi Template (Gunakan placeholder {'{{name}}'}, {'{{total}}'})</label>
                  <textarea
                    className="erp-input"
                    rows={5}
                    placeholder="Yth. {{name}}, Terlampir penawaran acara dengan total {{total}}..."
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)} disabled={saving}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

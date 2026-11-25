'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Globe, Plus, Copy, ExternalLink, CheckCircle2, RefreshCw } from 'lucide-react';

export default function WebFormsAdminPage() {
  const { can, canManage } = useCrmPerm('web_forms');

  const [loading, setLoading] = useState(true);
  const [forms, setForms] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    success_message: 'Terima kasih, tim sales kami akan segera menghubungi Anda.',
  });

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchForms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/web-forms');
      setForms(res?.data || res?.items || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat formulir web publik', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchForms();
  }, [fetchForms]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/crm/web-forms', formData);
      notify('Formulir web publik berhasil dibuat');
      setShowModal(false);
      fetchForms();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat formulir', false);
    } finally {
      setSaving(false);
    }
  };

  const copyUrl = (slug: string, id: string) => {
    const url = `${window.location.origin}/web-form/${slug || 'default'}/${id}`;
    navigator.clipboard.writeText(url);
    notify('Tautan formulir publik berhasil disalin ke clipboard');
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Formulir Web..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Public Web Forms & Lead Capture</div>
          <div className="erp-topbar-sub">
            Formulir publik untuk website hotel dengan persetujuan UU PDP dan honeypot anti-spam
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
              <Plus size={14} /> Buat Formulir Baru
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Judul Formulir</th>
                <th>Keterangan</th>
                <th>Tautan Publik</th>
                <th style={{ textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {forms.map((f) => {
                const publicUrl = `/web-form/${f.tenant_slug || 'default'}/${f.id}`;
                return (
                  <tr key={f.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{f.title}</div>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>{f.description || '-'}</td>
                    <td>
                      <code style={{ fontSize: 11, background: 'var(--surface-hover)', padding: '2px 6px', borderRadius: 4 }}>
                        {publicUrl}
                      </code>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <button
                          type="button"
                          className="erp-btn-icon"
                          onClick={() => copyUrl(f.tenant_slug, f.id)}
                          title="Salin Tautan"
                        >
                          <Copy size={14} />
                        </button>
                        <a
                          href={publicUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="erp-btn-icon"
                          title="Buka Formulir Publik"
                        >
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {forms.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                    Belum ada formulir web publik. Buat formulir baru untuk dipasang di landing page hotel.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="erp-overlay" onClick={() => !saving && setShowModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Buat Formulir Web Publik</div>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)} disabled={saving}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Judul Formulir *</label>
                  <input
                    className="erp-input"
                    placeholder="Reservasi Acara & Banquet Online"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Deskripsi Formulir</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Silakan isi data kontak dan detail rencana acara Anda..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div>
                  <label className="erp-label">Pesan Sukses Setelah Submit</label>
                  <input
                    className="erp-input"
                    value={formData.success_message}
                    onChange={(e) => setFormData({ ...formData, success_message: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)} disabled={saving}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Formulir'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

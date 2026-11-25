'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Layers, Plus, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function PipelinesSettingsPage() {
  const { canManage } = useCrmPerm('settings');

  const [loading, setLoading] = useState(true);
  const [pipelines, setPipelines] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    rotten_days: 30,
    is_default: false,
  });

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchPipelines = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/pipelines');
      setPipelines(res?.data || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat pipeline', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPipelines();
  }, [fetchPipelines]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/crm/pipelines', {
        name: formData.name,
        code: formData.name.toLowerCase().replace(/[^a-z0-9]/g, '_'),
        rotten_days: Number(formData.rotten_days),
        is_default: formData.is_default,
      });
      notify('Pipeline baru berhasil dibuat');
      setShowModal(false);
      fetchPipelines();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat pipeline', false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Pengaturan Pipeline..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Pipelines & Stages Management</div>
          <div className="erp-topbar-sub">
            Konfigurasi multi-pipeline, tahapan closing, probabilitas, dan ambang batas rotten deals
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
              <Plus size={14} /> Tambah Pipeline Baru
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Pipeline</th>
                <th>Kode</th>
                <th>Rotten Deals Threshold</th>
                <th>Default Pipeline</th>
              </tr>
            </thead>
            <tbody>
              {pipelines.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>{p.name}</td>
                  <td><code>{p.code}</code></td>
                  <td>{p.rotten_days} Hari Idle</td>
                  <td>
                    {p.is_default ? (
                      <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#dcfce7', color: '#15803d', fontWeight: 600 }}>
                        Default
                      </span>
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>
              ))}
              {pipelines.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                    Belum ada pipeline.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => !saving && setShowModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Tambah Pipeline Penjualan</div>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)} disabled={saving}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Nama Pipeline *</label>
                  <input
                    className="erp-input"
                    placeholder="Corporate MICE Pipeline"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Ambang Batas Rotten Deal (Hari)</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={formData.rotten_days}
                    onChange={(e) => setFormData({ ...formData, rotten_days: Number(e.target.value) })}
                    required
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <input
                    type="checkbox"
                    id="is_default_chk"
                    checked={formData.is_default}
                    onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                  />
                  <label htmlFor="is_default_chk" style={{ fontSize: 13, cursor: 'pointer' }}>
                    Jadikan sebagai pipeline default
                  </label>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)} disabled={saving}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Pipeline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

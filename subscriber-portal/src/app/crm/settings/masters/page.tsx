'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { List, Plus, RefreshCw, Tag } from 'lucide-react';

export default function MastersSettingsPage() {
  const { canManage } = useCrmPerm('settings');

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'sources' | 'types' | 'lost_reasons'>('sources');
  const [sources, setSources] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [lostReasons, setLostReasons] = useState<any[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ name: '' });
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchMasters = useCallback(async () => {
    setLoading(true);
    try {
      const [srcRes, typRes, lstRes] = await Promise.all([
        api.get('/crm/sources'),
        api.get('/crm/types'),
        api.get('/crm/lost-reasons'),
      ]);
      setSources(srcRes?.data || srcRes || []);
      setTypes(typRes?.data || typRes || []);
      setLostReasons(lstRes?.data || lstRes || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat master data CRM', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMasters();
  }, [fetchMasters]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const endpoint =
        activeTab === 'sources'
          ? '/crm/sources'
          : activeTab === 'types'
          ? '/crm/types'
          : '/crm/lost-reasons';

      await api.post(endpoint, {
        name: formData.name,
        code: formData.name.toLowerCase().replace(/[^a-z0-9]/g, '_'),
      });
      notify('Master data berhasil ditambahkan');
      setShowModal(false);
      setFormData({ name: '' });
      fetchMasters();
    } catch (err: any) {
      notify(err?.message || 'Gagal menambahkan master data', false);
    } finally {
      setSaving(false);
    }
  };

  const currentList =
    activeTab === 'sources' ? sources : activeTab === 'types' ? types : lostReasons;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Master Data..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Sources, Types & Lost Reasons</div>
          <div className="erp-topbar-sub">
            Master klasifikasi sumber prospek (lead source), jenis acara (lead type), dan alasan gagal (lost reason)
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
              <Plus size={14} /> Tambah Data Master
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            className={`erp-btn ${activeTab === 'sources' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('sources')}
          >
            Sumber Prospek (Sources)
          </button>
          <button
            type="button"
            className={`erp-btn ${activeTab === 'types' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('types')}
          >
            Tipe Acara (Types)
          </button>
          <button
            type="button"
            className={`erp-btn ${activeTab === 'lost_reasons' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('lost_reasons')}
          >
            Alasan Kalah / Batal (Lost Reasons)
          </button>
        </div>

        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Master</th>
                <th>Kode</th>
              </tr>
            </thead>
            <tbody>
              {currentList.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 600 }}>{item.name}</td>
                  <td><code>{item.code}</code></td>
                </tr>
              ))}
              {currentList.length === 0 && !loading && (
                <tr>
                  <td colSpan={2} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                    Belum ada data pada kategori ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => !saving && setShowModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Tambah Data Master</div>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)} disabled={saving}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="erp-modal-body">
                <label className="erp-label">Nama Item *</label>
                <input
                  className="erp-input"
                  placeholder="Contoh: Website Direct, Referensi Sales, Harga Kompetitor..."
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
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

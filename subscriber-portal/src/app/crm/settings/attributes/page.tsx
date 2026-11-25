'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Sliders, Plus, RefreshCw } from 'lucide-react';

export default function CustomAttributesSettingsPage() {
  const { canManage } = useCrmPerm('settings');

  const [loading, setLoading] = useState(true);
  const [attributes, setAttributes] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    type: 'text',
    entity_type: 'leads',
    is_required: false,
  });

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAttributes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/settings/attributes');
      setAttributes(res?.data || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat atribut kustom', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAttributes();
  }, [fetchAttributes]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/crm/settings/attributes', formData);
      notify('Atribut kustom (EAV) berhasil ditambahkan');
      setShowModal(false);
      fetchAttributes();
    } catch (err: any) {
      notify(err?.message || 'Gagal menambahkan atribut kustom', false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Custom Attributes..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Custom Attributes (EAV System)</div>
          <div className="erp-topbar-sub">
            Field kustom fleksibel untuk entitas Leads, Persons, Organizations, dan Quotes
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
              <Plus size={14} /> Tambah Atribut Baru
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Kode Atribut</th>
                <th>Label / Nama Field</th>
                <th>Tipe Data</th>
                <th>Entitas Terkait</th>
                <th>Wajib Diisi</th>
              </tr>
            </thead>
            <tbody>
              {attributes.map((a) => (
                <tr key={a.id}>
                  <td><code>{a.code}</code></td>
                  <td style={{ fontWeight: 600 }}>{a.name}</td>
                  <td style={{ textTransform: 'capitalize' }}>{a.type}</td>
                  <td style={{ textTransform: 'capitalize' }}>{a.entity_type}</td>
                  <td>{a.is_required ? 'Ya' : 'Tidak'}</td>
                </tr>
              ))}
              {attributes.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                    Belum ada atribut kustom yang dikonfigurasi.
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
              <div className="erp-modal-title">Tambah Atribut Kustom</div>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)} disabled={saving}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Kode Field (alphanumeric_underscore) *</label>
                  <input
                    className="erp-input"
                    placeholder="dietary_requirements"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Label / Nama Field *</label>
                  <input
                    className="erp-input"
                    placeholder="Kebutuhan Khusus / Diet Tamu"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Entitas Terkait</label>
                  <select
                    className="erp-select"
                    value={formData.entity_type}
                    onChange={(e) => setFormData({ ...formData, entity_type: e.target.value })}
                  >
                    <option value="leads">Leads & Deals</option>
                    <option value="persons">Persons & Guests</option>
                    <option value="organizations">Organizations</option>
                    <option value="quotes">Quotations</option>
                  </select>
                </div>
                <div>
                  <label className="erp-label">Tipe Data</label>
                  <select
                    className="erp-select"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  >
                    <option value="text">Teks Singkat</option>
                    <option value="textarea">Teks Panjang (Textarea)</option>
                    <option value="number">Angka (Number)</option>
                    <option value="date">Tanggal (Date)</option>
                    <option value="boolean">Pilihan Ya/Tidak (Boolean)</option>
                  </select>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)} disabled={saving}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Atribut'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Type, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Languages, Check, ArrowRight,
  Sliders, RotateCcw, Sparkles, Layers, FileText
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import ToolsUtilitiesNavTabs from '@/components/hotel/ToolsUtilitiesNavTabs';

interface CustomMessageItem {
  id: string;
  screen_module: string;
  original_label: string;
  custom_label_1?: string;
  custom_label_2?: string;
  notes?: string;
}

const MODULES_LIST = [
  'Folio & Billing',
  'Reservation',
  'Front Desk & Check-In',
  'Stay View',
  'Room & Rates',
  'Cashier & Shift',
  'General UI'
];

export default function ChangeMessagesPage() {
  const [messages, setMessages] = useState<CustomMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/utilities/change-messages');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Drawer Form State
  const [showDrawer, setShowDrawer] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    screen_module: 'Folio & Billing',
    original_label: '',
    custom_label_1: '',
    custom_label_2: '',
    notes: ''
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (moduleFilter !== 'all') params.append('screen_module', moduleFilter);
      if (search) params.append('search', search);

      const res = await api.get(`/hotel/utilities/custom-messages?${params.toString()}`);
      if (Array.isArray(res)) {
        setMessages(res);
      } else {
        setMessages([]);
      }
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Daftar label gagal dimuat.'), false);
    } finally {
      setLoading(false);
    }
  }, [moduleFilter, search]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setForm({
      screen_module: 'Folio & Billing',
      original_label: '',
      custom_label_1: '',
      custom_label_2: '',
      notes: ''
    });
    setShowDrawer(true);
  };

  const handleOpenEdit = (item: CustomMessageItem) => {
    setIsEditing(true);
    setEditingId(item.id);
    setForm({
      screen_module: item.screen_module,
      original_label: item.original_label,
      custom_label_1: item.custom_label_1 || '',
      custom_label_2: item.custom_label_2 || '',
      notes: item.notes || ''
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.original_label.trim()) {
      notify('Label teks asli wajib diisi', false);
      return;
    }

    setIsSaving(true);
    try {
      if (isEditing && editingId) {
        await api.put(`/hotel/utilities/custom-messages/${editingId}`, form);
        notify('Kustomisasi label berhasil diperbarui');
      } else {
        await api.post('/hotel/utilities/custom-messages', form);
        notify('Entri label kustom baru berhasil ditambahkan');
      }
      setShowDrawer(false);
      fetchMessages();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Label gagal disimpan.'), false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, label: string) => {
    if (!confirm(`Hapus kustomisasi label "${label}"?`)) return;
    try {
      await api.delete(`/hotel/utilities/custom-messages/${id}`);
      notify('Label kustom berhasil dihapus');
      fetchMessages();
    } catch (err) {
      notify(apiErrorMessage(err, 'Label gagal dihapus.'), false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat kustomisasi label antarmuka..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Type size={18} color="var(--brand)" />
            <span>Change Messages (Daftar Istilah Hotel)</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Utilities &middot; Catatan padanan istilah yang disepakati hotel
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchMessages} title="Refresh data">
            <RefreshCw size={14} /> Refresh
          </button>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate}>
            <Plus size={14} /> Tambah Label Kustom
          </button>}
        </div>
      </div>

      {/* Main Body */}
      <div className="erp-scroll">
        <ToolsUtilitiesNavTabs />

        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: 'var(--text-sub)' }}>
          <AlertCircle size={15} color="#d97706" />
          Daftar ini belum mengubah teks di layar lain. Pakai sebagai acuan istilah bagi petugas.
        </div>

        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari label teks asli atau hasil kustomisasi..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="erp-select" style={{ width: 200 }} value={moduleFilter} onChange={e => setModuleFilter(e.target.value)}>
            <option value="all">Semua Modul Layar</option>
            {MODULES_LIST.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        {/* Table View */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', minHeight: 400 }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Type size={15} />
              <span>Daftar Pemetaan Label Teks ({messages.length})</span>
            </div>
          </div>

          <div style={{ overflowX: 'auto', flex: 1 }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 170 }}>Modul Layar</th>
                  <th style={{ minWidth: 200 }}>Label Teks Asli (Default)</th>
                  <th style={{ minWidth: 190 }}>Custom 1 (Opsi 1)</th>
                  <th style={{ minWidth: 190 }}>Custom 2 (Opsi 2)</th>
                  <th>Keterangan / Catatan</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {messages.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 50, color: 'var(--text-faint)' }}>
                      Belum ada pemetaan kustomisasi label. Klik tombol "+ Tambah Label Kustom" di atas.
                    </td>
                  </tr>
                ) : (
                  messages.map(item => (
                      <tr key={item.id}>
                        <td>
                          <span className="chip chip-info" style={{ fontWeight: 600 }}>
                            {item.screen_module}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 600, color: 'var(--text-sub)' }}>
                            {item.original_label}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                            {item.custom_label_1 || '-'}
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                            {item.custom_label_2 || '-'}
                          </span>
                        </td>
                        <td style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          {item.notes || '-'}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                            {canUpdate && <button
                              className="erp-btn-icon"
                              title="Edit Kustomisasi"
                              onClick={() => handleOpenEdit(item)}
                            >
                              <Edit2 size={13} color="var(--brand)" />
                            </button>}
                            {canDelete && <button
                              className="erp-btn-icon"
                              title="Hapus Pemetaan"
                              onClick={() => handleDelete(item.id, item.original_label)}
                            >
                              <Trash2 size={13} color="#ef4444" />
                            </button>}
                          </div>
                        </td>
                      </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="erp-card-footer">
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Total: {messages.length} istilah label terdaftar
            </span>
          </div>
        </div>
      </div>

      {/* Drawer: Add / Edit Custom Label */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={() => setShowDrawer(false)}>
          <div
            className="erp-drawer"
            style={{ maxWidth: 520 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Type size={16} color="var(--brand)" />
                <span className="erp-drawer-title">
                  {isEditing ? 'Ubah Label Kustom' : 'Tambah Pemetaan Label Baru'}
                </span>
              </div>
              <button
                className="erp-drawer-close"
                onClick={() => setShowDrawer(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Modul Layar *</label>
                  <select
                    className="erp-select"
                    value={form.screen_module}
                    onChange={e => setForm({ ...form, screen_module: e.target.value })}
                  >
                    {MODULES_LIST.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Label Teks Asli (Original Label) *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Amount Paid, Tariff, Guest Folio"
                    value={form.original_label}
                    onChange={e => setForm({ ...form, original_label: e.target.value })}
                    required
                  />
                  <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                    Istilah yang tampil di aplikasi.
                  </span>
                </div>

                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Teks Kustom 1 (Custom 1)</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Payment / Room Rate"
                    value={form.custom_label_1}
                    onChange={e => setForm({ ...form, custom_label_1: e.target.value })}
                  />
                  <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                    Padanan pertama.
                  </span>
                </div>

                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Teks Kustom 2 (Custom 2)</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Pembayaran Lunas / Tarif Kamar"
                    value={form.custom_label_2}
                    onChange={e => setForm({ ...form, custom_label_2: e.target.value })}
                  />
                  <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                    Padanan kedua.
                  </span>
                </div>

                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Catatan / Keterangan Peruntukan</label>
                  <textarea
                    className="erp-textarea"
                    rows={3}
                    placeholder="Catatan fungsi label atau letak tombol pada layar..."
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowDrawer(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={isSaving}
                >
                  <Check size={14} /> {isSaving ? 'Menyimpan...' : isEditing ? 'Perbarui Label' : 'Simpan Label'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

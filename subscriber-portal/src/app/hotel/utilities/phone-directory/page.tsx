'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Phone, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Globe, Building2, Mail,
  Copy, ExternalLink, User, MapPin, Check, ShieldAlert,
  Compass, Truck, PhoneCall, RotateCcw
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import ToolsUtilitiesNavTabs from '@/components/hotel/ToolsUtilitiesNavTabs';

interface PhoneContact {
  id: string;
  reference?: string;
  title?: string;
  suffix?: string;
  name: string;
  phone?: string;
  mobile?: string;
  email?: string;
  company?: string;
  department?: string;
  category: string; // 'internal', 'emergency', 'transport', 'supplier'
  address?: string;
  business_address?: string;
  website?: string;
  remarks?: string;
  is_active: boolean;
  created_at?: string;
}

export default function PhoneDirectoryPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/utilities/phone-directory');
  const [contacts, setContacts] = useState<PhoneContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedContact, setSelectedContact] = useState<PhoneContact | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Drawer Form State
  const [showDrawer, setShowDrawer] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    reference: '',
    title: 'Bpk.',
    suffix: '',
    name: '',
    phone: '',
    mobile: '',
    email: '',
    category: 'internal',
    address: '',
    company: '',
    department: '',
    business_address: '',
    website: '',
    remarks: ''
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (search) params.append('search', search);

      const res = await api.get(`/hotel/phone-directory?${params.toString()}`);
      if (Array.isArray(res)) {
        setContacts(res);
        // Default select first contact
        if (res.length > 0 && (!selectedContact || !res.find(c => c.id === selectedContact.id))) {
          setSelectedContact(res[0]);
        }
      } else {
        setContacts([]);
        setSelectedContact(null);
      }
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Buku telepon gagal dimuat.'), false);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, search]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setForm({
      reference: '',
      title: 'Bpk.',
      suffix: '',
      name: '',
      phone: '',
      mobile: '',
      email: '',
      category: 'internal',
      address: '',
      company: '',
      department: '',
      business_address: '',
      website: '',
      remarks: ''
    });
    setShowDrawer(true);
  };

  const handleOpenEdit = (c: PhoneContact) => {
    setIsEditing(true);
    setEditingId(c.id);
    setForm({
      reference: c.reference || '',
      title: c.title || 'Bpk.',
      suffix: c.suffix || '',
      name: c.name,
      phone: c.phone || '',
      mobile: c.mobile || '',
      email: c.email || '',
      category: c.category || 'internal',
      address: c.address || '',
      company: c.company || '',
      department: c.department || '',
      business_address: c.business_address || '',
      website: c.website || '',
      remarks: c.remarks || ''
    });
    setShowDrawer(true);
  };

  // eZee Specific Feature: "Copy Address" copies General Address to Business Address
  const copyAddressInForm = () => {
    if (!form.address) {
      notify('Alamat umum masih kosong', false);
      return;
    }
    setForm(prev => ({ ...prev, business_address: prev.address }));
    notify('Alamat umum disalin ke Alamat Kantor');
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    notify(`${label} disalin ke clipboard`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      notify('Nama kontak wajib diisi', false);
      return;
    }

    setIsSaving(true);
    try {
      if (isEditing && editingId) {
        await api.put(`/hotel/phone-directory/${editingId}`, form);
        notify('Kontak berhasil diperbarui');
      } else {
        await api.post('/hotel/phone-directory', form);
        notify('Kontak baru berhasil ditambahkan');
      }
      setShowDrawer(false);
      fetchContacts();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Kontak gagal disimpan.'), false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus kontak "${name}" dari buku telepon?`)) return;
    try {
      await api.delete(`/hotel/phone-directory/${id}`);
      notify('Kontak berhasil dihapus');
      if (selectedContact?.id === id) setSelectedContact(null);
      fetchContacts();
    } catch (err) {
      notify(apiErrorMessage(err, 'Kontak gagal dihapus.'), false);
    }
  };

  const getCategoryBadge = (category: string) => {
    switch (category?.toLowerCase()) {
      case 'emergency':
        return <span className="chip chip-danger"><ShieldAlert size={10} style={{ marginRight: 3, display: 'inline' }} />Darurat 24 Jam</span>;
      case 'transport':
        return <span className="chip chip-info"><Compass size={10} style={{ marginRight: 3, display: 'inline' }} />Transportasi</span>;
      case 'supplier':
        return <span className="chip chip-warning"><Truck size={10} style={{ marginRight: 3, display: 'inline' }} />Supplier</span>;
      default:
        return <span className="chip chip-purple"><Phone size={10} style={{ marginRight: 3, display: 'inline' }} />Internal FO</span>;
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat buku telepon hotel..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Phone size={18} color="var(--brand)" />
            <span>Phone Directory (Buku Telepon & Kontak Darurat Hotel)</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Utilities &middot; Direktori nomor ekstensi internal hotel, taksi bandara, vendor rekanan, dan layanan darurat
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchContacts} title="Refresh direktori">
            <RefreshCw size={14} /> Refresh
          </button>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate}>
            <Plus size={14} /> Tambah Kontak Baru
          </button>}
        </div>
      </div>

      {/* Main Body */}
      <div className="erp-scroll">
        <ToolsUtilitiesNavTabs />

        {/* Master-Detail Two Column View */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 380px) 1fr', gap: 16, height: 'calc(100vh - 190px)', minHeight: 520 }}>
          
          {/* Left Column: Search & Alphabetical Contact List */}
          <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
              {/* Search Criteria Bar */}
              <div style={{ position: 'relative', marginBottom: 10 }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input
                  className="erp-input"
                  style={{ paddingLeft: 30, fontSize: 12, height: 32 }}
                  placeholder="Cari nama, ekstensi, instansi..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-sub)' }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Category Filter Pills */}
              <div style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 2 }}>
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'internal', label: 'Internal' },
                  { id: 'emergency', label: 'Darurat' },
                  { id: 'transport', label: 'Transport' },
                  { id: 'supplier', label: 'Supplier' },
                ].map(c => (
                  <button
                    key={c.id}
                    className={`erp-btn ${selectedCategory === c.id ? 'erp-btn-primary' : ''}`}
                    style={{ height: 24, fontSize: 10, padding: '0 8px', borderRadius: 12 }}
                    onClick={() => setSelectedCategory(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* List Entries */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 6 }}>
              {contacts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)', fontSize: 12 }}>
                  Tidak ada kontak yang cocok.
                </div>
              ) : (
                contacts.map(c => {
                  const isSelected = selectedContact?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedContact(c)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 6,
                        marginBottom: 4,
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(37, 99, 235, 0.12)' : 'transparent',
                        border: `1px solid ${isSelected ? 'var(--brand)' : 'transparent'}`,
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span style={{ fontWeight: 700, fontSize: 13, color: isSelected ? 'var(--brand)' : 'var(--text-main)' }}>
                          {c.name}
                        </span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 12, color: 'var(--brand)' }}>
                          {c.phone || c.mobile || '-'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                        <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          {c.company || c.department || c.reference || '-'}
                        </span>
                        {getCategoryBadge(c.category)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="erp-card-footer" style={{ padding: '8px 12px' }}>
              <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>{contacts.length} Kontak Terdaftar</span>
            </div>
          </div>

          {/* Right Column: Contact Detail Card (General & Business Details) */}
          <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            {selectedContact ? (
              <>
                {/* Header Profile Title */}
                <div className="erp-card-header" style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        background: 'rgba(37, 99, 235, 0.15)',
                        color: 'var(--brand)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: 15
                      }}
                    >
                      {selectedContact.name.charAt(0)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text-main)' }}>
                        {selectedContact.title ? `${selectedContact.title} ` : ''}{selectedContact.name}{selectedContact.suffix ? `, ${selectedContact.suffix}` : ''}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span>Ref: {selectedContact.reference || '-'}</span>
                        &middot;
                        {getCategoryBadge(selectedContact.category)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    {canUpdate && <button
                      className="erp-btn"
                      onClick={() => handleOpenEdit(selectedContact)}
                      style={{ height: 30, fontSize: 11 }}
                    >
                      <Edit2 size={13} /> Edit Kontak
                    </button>}
                    {canDelete && <button
                      className="erp-btn"
                      onClick={() => handleDelete(selectedContact.id, selectedContact.name)}
                      style={{ height: 30, fontSize: 11, color: '#ef4444' }}
                    >
                      <Trash2 size={13} /> Hapus (Void)
                    </button>}
                  </div>
                </div>

                {/* Detail Information Body */}
                <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
                    
                    {/* 1. General Detail */}
                    <div
                      style={{
                        background: 'var(--surface-sunken, rgba(0,0,0,0.02))',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: 16
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--brand)', borderBottom: '1px solid var(--border)', paddingBottom: 8, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <User size={14} />
                        <span>Informasi Umum (General Detail)</span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
                        <div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Nomor Telepon / Ekstensi Utama</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                            <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)', fontFamily: 'monospace' }}>
                              {selectedContact.phone || '-'}
                            </span>
                            {selectedContact.phone && (
                              <button
                                className="erp-btn-icon"
                                style={{ width: 24, height: 24 }}
                                onClick={() => copyToClipboard(selectedContact.phone || '', 'Nomor Telepon')}
                                title="Salin nomor"
                              >
                                <Copy size={11} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Nomor Handphone / WhatsApp</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                            <span style={{ fontSize: 14, fontWeight: 700, color: '#10b981', fontFamily: 'monospace' }}>
                              {selectedContact.mobile || '-'}
                            </span>
                            {selectedContact.mobile && (
                              <a
                                href={`https://wa.me/${selectedContact.mobile.replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                className="erp-btn"
                                style={{ height: 22, fontSize: 10, padding: '0 6px', color: '#10b981' }}
                              >
                                Hubungi WA
                              </a>
                            )}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Email Resmi</div>
                          <div style={{ marginTop: 2, color: 'var(--text-main)', fontWeight: 500 }}>
                            {selectedContact.email ? (
                              <a href={`mailto:${selectedContact.email}`} style={{ color: 'var(--brand)', textDecoration: 'none' }}>
                                {selectedContact.email}
                              </a>
                            ) : '-'}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Alamat Tempat / Ruangan</div>
                          <div style={{ marginTop: 2, color: 'var(--text-main)' }}>
                            {selectedContact.address || '-'}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Catatan Khusus (Remarks)</div>
                          <div style={{ marginTop: 2, color: 'var(--text-sub)', fontStyle: 'italic' }}>
                            {selectedContact.remarks || 'Tidak ada catatan.'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 2. Business Detail */}
                    <div
                      style={{
                        background: 'var(--surface-sunken, rgba(0,0,0,0.02))',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: 16
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--brand)', borderBottom: '1px solid var(--border)', paddingBottom: 8, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Building2 size={14} />
                        <span>Detail Bisnis & Perusahaan (Business Detail)</span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
                        <div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Perusahaan / Instansi</div>
                          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', marginTop: 2 }}>
                            {selectedContact.company || '-'}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Departemen / Divisi</div>
                          <div style={{ marginTop: 2, color: 'var(--text-main)', fontWeight: 600 }}>
                            {selectedContact.department || '-'}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Alamat Kantor / Kantor Pusat</div>
                          <div style={{ marginTop: 2, color: 'var(--text-main)' }}>
                            {selectedContact.business_address || '-'}
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Website Resmi (Go)</div>
                          <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                            {selectedContact.website ? (
                              <a
                                href={selectedContact.website.startsWith('http') ? selectedContact.website : `https://${selectedContact.website}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="erp-btn erp-btn-primary"
                                style={{ height: 26, fontSize: 11, padding: '0 10px', textDecoration: 'none' }}
                              >
                                <ExternalLink size={12} /> Buka Website (Go)
                              </a>
                            ) : (
                              <span style={{ color: 'var(--text-sub)' }}>-</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-faint)' }}>
                <Phone size={36} style={{ marginBottom: 12, opacity: 0.4 }} />
                <span>Pilih kontak dari daftar di sebelah kiri untuk melihat rincian lengkap</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Drawer: Add / Edit Contact */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={() => setShowDrawer(false)}>
          <div
            className="erp-drawer"
            style={{ maxWidth: 560 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Phone size={16} color="var(--brand)" />
                <span className="erp-drawer-title">{isEditing ? 'Ubah Profil Kontak' : 'Tambah Kontak Baru'}</span>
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
                {/* Section A: General Detail */}
                <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--brand)', textTransform: 'uppercase', marginBottom: 10 }}>
                  A. Informasi Umum (General Detail)
                </div>

                <div className="erp-form-row" style={{ marginBottom: 10 }}>
                  <div className="erp-field" style={{ width: 100 }}>
                    <label className="erp-label">Gelar / Title</label>
                    <select
                      className="erp-select"
                      value={form.title}
                      onChange={e => setForm({ ...form, title: e.target.value })}
                    >
                      <option value="Bpk.">Bpk.</option>
                      <option value="Ibu">Ibu</option>
                      <option value="PT">PT</option>
                      <option value="CV">CV</option>
                      <option value="Kantor">Kantor</option>
                      <option value="UGD">UGD</option>
                      <option value="Dinas">Dinas</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nama Kontak / Instansi *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: Resepsionis Utama / Blue Bird Taxi"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field" style={{ width: 90 }}>
                    <label className="erp-label">Suffix</label>
                    <input
                      className="erp-input"
                      placeholder="S.E., M.M."
                      value={form.suffix}
                      onChange={e => setForm({ ...form, suffix: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row" style={{ marginBottom: 10 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nomor Telepon / Ext. *</label>
                    <input
                      className="erp-input"
                      placeholder="Ext. 100 / 021-..."
                      value={form.phone}
                      onChange={e => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">No. HP / WhatsApp</label>
                    <input
                      className="erp-input"
                      placeholder="0812-..."
                      value={form.mobile}
                      onChange={e => setForm({ ...form, mobile: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row" style={{ marginBottom: 10 }}>
                  <div className="erp-field">
                    <label className="erp-label">Email</label>
                    <input
                      type="email"
                      className="erp-input"
                      placeholder="kontak@perusahaan.com"
                      value={form.email}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kategori</label>
                    <select
                      className="erp-select"
                      value={form.category}
                      onChange={e => setForm({ ...form, category: e.target.value })}
                    >
                      <option value="internal">Internal Hotel / Ekstensi FO</option>
                      <option value="emergency">Darurat (Polisi, RS, Damkar)</option>
                      <option value="transport">Transportasi & Taksi</option>
                      <option value="supplier">Supplier & Rekanan Laundry/Linen</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field" style={{ marginBottom: 10 }}>
                  <label className="erp-label">Alamat Umum</label>
                  <textarea
                    className="erp-textarea"
                    rows={2}
                    placeholder="Alamat ruangan atau lokasi..."
                    value={form.address}
                    onChange={e => setForm({ ...form, address: e.target.value })}
                  />
                </div>

                {/* Section B: Business Detail */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 8, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                  <span style={{ fontWeight: 700, fontSize: 12, color: 'var(--brand)', textTransform: 'uppercase' }}>
                    B. Detail Bisnis (Business Detail)
                  </span>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ height: 24, fontSize: 10, padding: '0 8px' }}
                    onClick={copyAddressInForm}
                    title="Salin Alamat Umum ke Alamat Kantor"
                  >
                    <Copy size={11} /> Copy Address
                  </button>
                </div>

                <div className="erp-form-row" style={{ marginBottom: 10 }}>
                  <div className="erp-field">
                    <label className="erp-label">Perusahaan / Kantor</label>
                    <input
                      className="erp-input"
                      placeholder="Nama PT / Agensi"
                      value={form.company}
                      onChange={e => setForm({ ...form, company: e.target.value })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Departemen / Divisi</label>
                    <input
                      className="erp-input"
                      placeholder="e.g. Front Office / Dispatch"
                      value={form.department}
                      onChange={e => setForm({ ...form, department: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-field" style={{ marginBottom: 10 }}>
                  <label className="erp-label">Alamat Kantor (Business Address)</label>
                  <textarea
                    className="erp-textarea"
                    rows={2}
                    placeholder="Alamat kantor pusat..."
                    value={form.business_address}
                    onChange={e => setForm({ ...form, business_address: e.target.value })}
                  />
                </div>

                <div className="erp-field" style={{ marginBottom: 10 }}>
                  <label className="erp-label">Website Resmi</label>
                  <input
                    className="erp-input"
                    placeholder="https://..."
                    value={form.website}
                    onChange={e => setForm({ ...form, website: e.target.value })}
                  />
                </div>

                <div className="erp-field" style={{ marginBottom: 10 }}>
                  <label className="erp-label">Catatan / Remarks</label>
                  <textarea
                    className="erp-textarea"
                    rows={2}
                    placeholder="Keterangan waktu operasional atau catatan khusus..."
                    value={form.remarks}
                    onChange={e => setForm({ ...form, remarks: e.target.value })}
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
                  <Check size={14} /> {isSaving ? 'Menyimpan...' : isEditing ? 'Perbarui Kontak' : 'Simpan Kontak'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

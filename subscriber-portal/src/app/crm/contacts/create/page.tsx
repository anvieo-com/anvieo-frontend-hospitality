'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { ArrowLeft, Save, UserPlus, Building2 } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface CompanyOption { id: string; name: string; }

export default function CreateContactPage() {
  const router = useRouter();
  const { canCreate } = usePerm('/crm/contacts');

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    job_title: '',
    company_id: '',
    owner_id: '',
  });

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchOptions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/companies?limit=100');
      setCompanies((res.data || []).map((c: any) => ({ id: c.id, name: c.name })));
    } catch { /* opsional */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchOptions(); }, [fetchOptions]);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.first_name.trim()) { notify('Nama depan wajib diisi', false); return; }
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) { notify('Format email tidak valid', false); return; }
    setSaving(true);
    try {
      const payload: any = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        job_title: form.job_title.trim() || null,
      };
      if (form.company_id) payload.company_id = form.company_id;
      if (form.owner_id) payload.owner_id = form.owner_id;
      const res = await api.post('/crm/contacts', payload);
      notify('Kontak berhasil dibuat');
      router.push(`/crm/contacts/${res.data?.id || ''}`);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan kontak', false); }
    finally { setSaving(false); }
  };

  if (!canCreate) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin membuat kontak.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat...'} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/contacts')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">Kontak Baru</div>
            <div className="erp-topbar-sub">Tambah kontak pelanggan atau prospek</div>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <form onSubmit={handleSave} style={{ maxWidth: 820, margin: '0 auto' }}>
          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <UserPlus size={15} style={{ color: '#2563eb' }} />
              <span>Informasi Kontak</span>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Nama Depan *</label>
                <input className="erp-input" value={form.first_name} onChange={(e) => set('first_name', e.target.value)} placeholder="cth. Budi" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Nama Belakang</label>
                <input className="erp-input" value={form.last_name} onChange={(e) => set('last_name', e.target.value)} placeholder="cth. Santoso" />
              </div>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Email</label>
                <input className="erp-input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="nama@perusahaan.co.id" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Telepon</label>
                <input className="erp-input" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="cth. 0812-3456-7890" />
              </div>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Jabatan</label>
                <input className="erp-input" value={form.job_title} onChange={(e) => set('job_title', e.target.value)} placeholder="cth. Direktur Pembelian" />
              </div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <Building2 size={15} style={{ color: '#7c3aed' }} />
              <span>Afiliasi</span>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Perusahaan</label>
                <select className="erp-select" value={form.company_id} onChange={(e) => set('company_id', e.target.value)}>
                  <option value="">— Pilih Perusahaan —</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Owner (User ID)</label>
                <input className="erp-input" value={form.owner_id} onChange={(e) => set('owner_id', e.target.value)} placeholder="UUID pengguna pemilik" />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="erp-btn" onClick={() => router.push('/crm/contacts')}>Batal</button>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan Kontak'}
            </button>
          </div>
        </form>
      </div>
</div>
  );
}

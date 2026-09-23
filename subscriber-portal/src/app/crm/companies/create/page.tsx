'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { ArrowLeft, Save, Building2, MapPin, Info } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Option { id: string; name: string; }

const EMPTY_FORM = {
  name: '',
  industry_id: '',
  segment_id: '',
  territory_id: '',
  website: '',
  phone: '',
  email: '',
  annual_revenue: '',
  employee_count: '',
  partner_id: '',
  owner_id: '',
};

export default function CreateCompanyPage() {
  const router = useRouter();
  const { canCreate } = usePerm('/crm/companies');

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [industries, setIndustries] = useState<Option[]>([]);
  const [segments, setSegments] = useState<Option[]>([]);
  const [territories, setTerritories] = useState<Option[]>([]);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchOptions = useCallback(async () => {
    setLoading(true);
    try {
      const [ind, seg, ter] = await Promise.all([
        api.get('/crm/master/industries?limit=100').catch(() => ({ data: [] })),
        api.get('/crm/master/segments?limit=100').catch(() => ({ data: [] })),
        api.get('/crm/master/territories?limit=100').catch(() => ({ data: [] })),
      ]);
      setIndustries((ind.data || []).map((x: any) => ({ id: x.id, name: x.name })));
      setSegments((seg.data || []).map((x: any) => ({ id: x.id, name: x.name })));
      setTerritories((ter.data || []).map((x: any) => ({ id: x.id, name: x.name })));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchOptions(); }, [fetchOptions]);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { notify('Nama perusahaan wajib diisi', false); return; }
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) { notify('Format email tidak valid', false); return; }
    setSaving(true);
    try {
      const payload: any = { name: form.name.trim() };
      if (form.industry_id) payload.industry_id = form.industry_id;
      if (form.segment_id) payload.segment_id = form.segment_id;
      if (form.territory_id) payload.territory_id = form.territory_id;
      if (form.website.trim()) payload.website = form.website.trim();
      if (form.phone.trim()) payload.phone = form.phone.trim();
      if (form.email.trim()) payload.email = form.email.trim();
      if (form.annual_revenue) payload.annual_revenue = Number(form.annual_revenue.replace(/\D/g, ''));
      if (form.employee_count) payload.employee_count = Number(form.employee_count.replace(/\D/g, ''));
      if (form.partner_id.trim()) payload.partner_id = form.partner_id.trim();
      if (form.owner_id.trim()) payload.owner_id = form.owner_id.trim();

      const res = await api.post('/crm/companies', payload);
      notify('Perusahaan berhasil dibuat');
      router.push(`/crm/companies/${res.data?.id || ''}`);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan perusahaan', false); }
    finally { setSaving(false); }
  };

  if (!canCreate) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin membuat perusahaan.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat...'} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/companies')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">Perusahaan Baru</div>
            <div className="erp-topbar-sub">Tambah akun perusahaan</div>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <form onSubmit={handleSave} style={{ maxWidth: 820, margin: '0 auto' }}>
          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <Building2 size={15} style={{ color: '#2563eb' }} />
              <span>Informasi Perusahaan</span>
            </div>
            <div className="erp-form-row">
              <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
                <label className="erp-label">Nama Perusahaan *</label>
                <input className="erp-input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="cth. PT Anvieo Teknologi Nusantara" />
              </div>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Email</label>
                <input className="erp-input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="info@perusahaan.co.id" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Telepon</label>
                <input className="erp-input" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="cth. 021-555-0123" />
              </div>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Website</label>
                <input className="erp-input" value={form.website} onChange={(e) => set('website', e.target.value)} placeholder="https://perusahaan.co.id" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Jumlah Karyawan</label>
                <input className="erp-input" value={form.employee_count} onChange={(e) => set('employee_count', e.target.value.replace(/\D/g, ''))} placeholder="cth. 250" />
              </div>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Annual Revenue (Rp)</label>
                <input className="erp-input" value={form.annual_revenue} onChange={(e) => set('annual_revenue', e.target.value.replace(/\D/g, ''))} placeholder="cth. 2500000000" />
              </div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <MapPin size={15} style={{ color: '#7c3aed' }} />
              <span>Klasifikasi</span>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Industri</label>
                <select className="erp-select" value={form.industry_id} onChange={(e) => set('industry_id', e.target.value)}>
                  <option value="">— Pilih Industri —</option>
                  {industries.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Segmen Pelanggan</label>
                <select className="erp-select" value={form.segment_id} onChange={(e) => set('segment_id', e.target.value)}>
                  <option value="">— Pilih Segmen —</option>
                  {segments.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Wilayah (Territory)</label>
                <select className="erp-select" value={form.territory_id} onChange={(e) => set('territory_id', e.target.value)}>
                  <option value="">— Pilih Wilayah —</option>
                  {territories.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Partner ID (opsional)</label>
                <input className="erp-input" value={form.partner_id} onChange={(e) => set('partner_id', e.target.value)} placeholder="UUID partner dari modul Partner" />
              </div>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Owner (User ID)</label>
                <input className="erp-input" value={form.owner_id} onChange={(e) => set('owner_id', e.target.value)} placeholder="UUID pengguna pemilik akun" />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4, marginRight: 'auto' }}>
              <Info size={12} /> Kolom bertanda * wajib diisi
            </span>
            <button type="button" className="erp-btn" onClick={() => router.push('/crm/companies')}>Batal</button>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan Perusahaan'}
            </button>
          </div>
        </form>
      </div>
</div>
  );
}

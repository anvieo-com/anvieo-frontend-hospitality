'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft, Save } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

export default function CreateCampaignPage() {
  const router = useRouter();
  const { can } = useCrmPerm('campaigns');
  const canCreate = can('create');

  const [saving, setSaving] = useState(false);
  const [loadingMasters, setLoadingMasters] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [owners, setOwners] = useState<any[]>([]);
  const [form, setForm] = useState({
    name: '',
    description: '',
    type: 'other',
    status: 'planned',
    start_date: '',
    end_date: '',
    budget: '',
    actual_cost: '',
    target_audience: '',
    owner_id: '',
  });

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    api.get('/crm/masters/sales-reps').then(r => setOwners(r.data || [])).catch(() => setOwners([])).finally(() => setLoadingMasters(false));
  }, []);

  const handleSave = async () => {
    if (!form.name.trim()) return notify('Nama campaign wajib diisi', false);
    setSaving(true);
    try {
      const payload: any = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        type: form.type,
        status: form.status,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        budget: form.budget ? Number(form.budget) : 0,
        actual_cost: form.actual_cost ? Number(form.actual_cost) : 0,
        owner_id: form.owner_id || null,
      };
      if (form.target_audience.trim()) {
        try {
          payload.target_audience = JSON.parse(form.target_audience);
        } catch {
          payload.target_audience = { raw: form.target_audience };
        }
      }
      const res = await api.post('/crm/campaigns', payload);
      notify('Campaign berhasil dibuat');
      router.push(`/crm/campaigns/${res.data?.id || ''}`);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan campaign', false); }
    finally { setSaving(false); }
  };

  if (!canCreate) {
    return (
      <div className="erp-page"><div className="erp-scroll">
        <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626', fontWeight: 700 }}>
          Anda tidak memiliki izin untuk menambah campaign.
        </div>
      </div></div>
    );
  }

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/campaigns')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Tambah Campaign</div>
            <div className="erp-topbar-sub">Buat campaign pemasaran baru</div>
          </div>
        </div>
        <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
          <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Campaign'}
        </button>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loadingMasters} />
        <div className="erp-card" style={{ padding: 24, maxWidth: 860 }}>
          <div className="erp-form-row">
            <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
              <label className="erp-label">Nama Campaign *</label>
              <input className="erp-input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="cth. Promo Akhir Tahun 2026" />
            </div>
          </div>

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Tipe</label>
              <select className="erp-select" value={form.type} onChange={e => set('type', e.target.value)}>
                <option value="email">Email</option>
                <option value="event">Event</option>
                <option value="ads">Ads</option>
                <option value="social">Social</option>
                <option value="referral">Referral</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="erp-field">
              <label className="erp-label">Status</label>
              <select className="erp-select" value={form.status} onChange={e => set('status', e.target.value)}>
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="erp-field">
              <label className="erp-label">Owner</label>
              <select className="erp-select" value={form.owner_id} onChange={e => set('owner_id', e.target.value)}>
                <option value="">-- Pilih Owner --</option>
                {owners.map(o => <option key={o.id} value={o.id}>{o.name || o.full_name}</option>)}
              </select>
            </div>
          </div>

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Start Date</label>
              <input className="erp-input" type="date" value={form.start_date} onChange={e => set('start_date', e.target.value)} />
            </div>
            <div className="erp-field">
              <label className="erp-label">End Date</label>
              <input className="erp-input" type="date" value={form.end_date} onChange={e => set('end_date', e.target.value)} />
            </div>
            <div className="erp-field">
              <label className="erp-label">Budget</label>
              <input className="erp-input" type="number" value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="0" />
            </div>
            <div className="erp-field">
              <label className="erp-label">Actual Cost</label>
              <input className="erp-input" type="number" value={form.actual_cost} onChange={e => set('actual_cost', e.target.value)} placeholder="0" />
            </div>
          </div>

          <div className="erp-field" style={{ marginBottom: 8 }}>
            <label className="erp-label">Deskripsi</label>
            <textarea className="erp-textarea" rows={3} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Tujuan, target audiens, channel..." />
          </div>

          <div className="erp-field" style={{ marginBottom: 16 }}>
            <label className="erp-label">Target Audience (JSON opsional)</label>
            <textarea className="erp-textarea" rows={3} value={form.target_audience} onChange={e => set('target_audience', e.target.value)} placeholder='{"industry": "tech", "segment": "enterprise"}' />
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="erp-btn" onClick={() => router.push('/crm/campaigns')}>Batal</button>
            <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Campaign'}
            </button>
          </div>
        </div>
      </div>
</div>
  );
}

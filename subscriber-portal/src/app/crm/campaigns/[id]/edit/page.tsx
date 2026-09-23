'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Campaign {
  id: string;
  name: string;
  description: string | null;
  type: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  budget: number | string | null;
  actual_cost: number | string | null;
  target_audience: any;
  owner_id: string | null;
}

export default function CampaignEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can } = useCrmPerm('campaigns');
  const canUpdate = can('update');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [form, setForm] = useState({
    name: '',
    description: '',
    type: 'email',
    status: 'planned',
    start_date: '',
    end_date: '',
    budget: '',
    actual_cost: '',
    target_audience: '',
  });

  const fetchCampaign = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get(`/crm/campaigns/${id}`);
      const c: Campaign = res.data;
      setForm({
        name: c.name || '',
        description: c.description || '',
        type: c.type || 'email',
        status: c.status || 'planned',
        start_date: c.start_date || '',
        end_date: c.end_date || '',
        budget: c.budget ? String(c.budget) : '',
        actual_cost: c.actual_cost ? String(c.actual_cost) : '',
        target_audience: c.target_audience ? JSON.stringify(c.target_audience) : '',
      });
    } catch (e: any) { notify(e?.message || 'Gagal memuat campaign', false); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchCampaign(); }, [fetchCampaign]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const payload: any = { ...form };
      if (payload.budget) payload.budget = Number(payload.budget);
      if (payload.actual_cost) payload.actual_cost = Number(payload.actual_cost);
      if (payload.target_audience) {
        try { payload.target_audience = JSON.parse(payload.target_audience); }
        catch { payload.target_audience = null; }
      } else { payload.target_audience = null; }
      await api.put(`/crm/campaigns/${id}`, payload);
      notify('Campaign berhasil diperbarui');
      router.push(`/crm/campaigns/${id}`);
    } catch (e: any) { notify(e?.message || 'Gagal memperbarui campaign', false); }
    finally { setSaving(false); }
  };

  if (loading) {
    return <div className="erp-page"><div className="erp-scroll"><LoadingOverlay loading /></div></div>;
  }

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push(`/crm/campaigns/${id}`)}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Edit Campaign</div>
            <div className="erp-topbar-sub">Perbarui informasi campaign</div>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <form onSubmit={handleSubmit} style={{ maxWidth: 700 }}>
          <div className="erp-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              { label: 'Nama Campaign', key: 'name', type: 'text', required: true },
              { label: 'Tipe', key: 'type', type: 'select', options: ['email', 'social', 'event', 'webinar', 'other'] },
              { label: 'Status', key: 'status', type: 'select', options: ['planned', 'active', 'completed', 'cancelled'] },
              { label: 'Start Date', key: 'start_date', type: 'date' },
              { label: 'End Date', key: 'end_date', type: 'date' },
              { label: 'Budget', key: 'budget', type: 'number' },
              { label: 'Actual Cost', key: 'actual_cost', type: 'number' },
              { label: 'Target Audience (JSON)', key: 'target_audience', type: 'textarea' },
            ].map(field => (
              <div key={field.key} className="erp-field">
                <label className="erp-label">{field.label}{field.required ? ' *' : ''}</label>
                {field.type === 'select' ? (
                  <select className="erp-select" value={form[field.key as keyof typeof form] as string} onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}>
                    {(field.options as string[]).map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea className="erp-input" rows={3} value={form[field.key as keyof typeof form] as string} onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))} />
                ) : (
                  <input className="erp-input" type={field.type} value={form[field.key as keyof typeof form] as string} onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))} required={field.required} />
                )}
              </div>
            ))}
            <div className="erp-field">
              <label className="erp-label">Deskripsi</label>
              <textarea className="erp-input" rows={4} value={form.description} onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end' }}>
            <button type="button" className="erp-btn" onClick={() => router.push(`/crm/campaigns/${id}`)}>Batal</button>
            {canUpdate && <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>}
          </div>
        </form>
      </div>
</div>
  );
}

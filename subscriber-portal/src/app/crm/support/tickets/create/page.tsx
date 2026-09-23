'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { ArrowLeft, Plus, Save, AlertTriangle } from 'lucide-react';

export default function CreateTicketPage() {
  const router = useRouter();
  const { canCreate } = usePerm('/crm/tickets');

  const [form, setForm] = useState({
    subject: '',
    description: '',
    category_id: '',
    priority_id: '',
    contact_id: '',
    company_id: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (field: string, value: any) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (!form.subject.trim()) { setError('Subjek ticket wajib diisi'); setSaving(false); return; }
      const payload: any = { ...form };
      Object.keys(payload).forEach((k) => { if (!payload[k]) delete payload[k]; });
      await api.post('/crm/support-tickets', payload);
      router.push('/crm/support/tickets');
    } catch (e: any) {
      setError(e?.message || 'Gagal membuat ticket');
    } finally { setSaving(false); }
  };

  if (!canCreate) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>
            <AlertTriangle size={40} style={{ color: '#dc2626', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Akses Ditolak</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16 }}>Anda tidak memiliki izin untuk membuat ticket.</p>
            <Link href="/crm/support/tickets" className="erp-btn erp-btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>Kembali</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={saving} text="Menyimpan..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/support/tickets')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">Ticket Baru</div>
            <div className="erp-topbar-sub">Buat tiket support baru</div>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <form onSubmit={handleSubmit} className="erp-card" style={{ padding: 24, maxWidth: 720 }}>
          <div className="erp-field" style={{ marginBottom: 16 }}>
            <label className="erp-label">Subjek *</label>
            <input className="erp-input" value={form.subject} onChange={(e) => update('subject', e.target.value)} required />
          </div>
          <div className="erp-field" style={{ marginBottom: 16 }}>
            <label className="erp-label">Deskripsi</label>
            <textarea className="erp-input" rows={4} value={form.description} onChange={(e) => update('description', e.target.value)} />
          </div>
          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Category ID</label>
              <input className="erp-input" value={form.category_id} onChange={(e) => update('category_id', e.target.value)} placeholder="UUID" />
            </div>
            <div className="erp-field">
              <label className="erp-label">Priority ID</label>
              <input className="erp-input" value={form.priority_id} onChange={(e) => update('priority_id', e.target.value)} placeholder="UUID" />
            </div>
          </div>
          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Contact ID</label>
              <input className="erp-input" value={form.contact_id} onChange={(e) => update('contact_id', e.target.value)} placeholder="UUID" />
            </div>
            <div className="erp-field">
              <label className="erp-label">Company ID</label>
              <input className="erp-input" value={form.company_id} onChange={(e) => update('company_id', e.target.value)} placeholder="UUID" />
            </div>
          </div>
          {error && (
            <div style={{ padding: 10, borderRadius: 8, background: '#fee2e2', color: '#dc2626', fontSize: 12, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={14} /> {error}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="erp-btn" onClick={() => router.push('/crm/support/tickets')} disabled={saving}>Batal</button>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}><Save size={14} /> Simpan</button>
          </div>
        </form>
      </div>
    </div>
  );
}

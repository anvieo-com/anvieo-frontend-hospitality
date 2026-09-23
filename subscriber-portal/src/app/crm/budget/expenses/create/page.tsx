'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useToast } from '@/components/ToastProvider';
import { ArrowLeft, Plus, Save, AlertTriangle, Receipt } from 'lucide-react';

const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

const EXPENSE_TYPES = [
  { value: 'travel', label: 'Travel' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'tools', label: 'Tools' },
  { value: 'training', label: 'Training' },
  { value: 'other', label: 'Lainnya' },
];

export default function CreateExpensePage() {
  const router = useRouter();
  const { canCreate } = usePerm('/crm/budgets');
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [form, setForm] = useState({
    employee_id: '',
    team_id: '',
    budget_item_id: '',
    expense_type: 'other',
    description: '',
    amount: '',
    expense_date: new Date().toISOString().slice(0, 10),
    receipt_url: '',
    status: 'draft',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (field: string, value: any) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: any = { ...form };
      if (!payload.employee_id) { setError('Employee wajib diisi'); setSaving(false); return; }
      if (!payload.amount || Number(payload.amount) <= 0) { setError('Jumlah harus lebih dari 0'); setSaving(false); return; }
      payload.amount = Number(payload.amount);
      if (!payload.team_id) delete payload.team_id;
      if (!payload.budget_item_id) delete payload.budget_item_id;
      if (!payload.receipt_url) delete payload.receipt_url;
      await api.post('/crm/expenses', payload);
      notify('Expense berhasil dibuat');
      router.push('/crm/budget/expenses');
    } catch (e: any) {
      setError(e?.message || 'Gagal menyimpan expense');
    } finally { setSaving(false); }
  };

  if (!canCreate) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>
            <AlertTriangle size={40} style={{ color: '#dc2626', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Akses Ditolak</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16 }}>Anda tidak memiliki izin untuk membuat expense.</p>
            <Link href="/crm/budget/expenses" className="erp-btn erp-btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>Kembali</Link>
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
          <button className="erp-btn-icon" onClick={() => router.push('/crm/budget/expenses')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">Expense Baru</div>
            <div className="erp-topbar-sub">Catat pengeluaran penjualan</div>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <form onSubmit={handleSubmit} className="erp-card" style={{ padding: 24, maxWidth: 720 }}>
          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Tipe Expense</label>
              <select className="erp-select" value={form.expense_type} onChange={(e) => update('expense_type', e.target.value)} required>
                {EXPENSE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="erp-field">
              <label className="erp-label">Jumlah (IDR)</label>
              <input className="erp-input" type="number" min={0} value={form.amount} onChange={(e) => update('amount', e.target.value)} required />
            </div>
          </div>

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Tanggal Expense</label>
              <input className="erp-input" type="date" value={form.expense_date} onChange={(e) => update('expense_date', e.target.value)} required />
            </div>
            <div className="erp-field">
              <label className="erp-label">Employee ID</label>
              <input className="erp-input" value={form.employee_id} onChange={(e) => update('employee_id', e.target.value)} placeholder="UUID karyawan" required />
            </div>
          </div>

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Team ID <span style={{ color: '#94a3b8', fontWeight: 400 }}>(opsional)</span></label>
              <input className="erp-input" value={form.team_id} onChange={(e) => update('team_id', e.target.value)} placeholder="UUID team" />
            </div>
            <div className="erp-field">
              <label className="erp-label">Budget Item ID <span style={{ color: '#94a3b8', fontWeight: 400 }}>(opsional)</span></label>
              <input className="erp-input" value={form.budget_item_id} onChange={(e) => update('budget_item_id', e.target.value)} placeholder="UUID budget item" />
            </div>
          </div>

          <div className="erp-field" style={{ marginBottom: 16 }}>
            <label className="erp-label">Deskripsi</label>
            <textarea className="erp-textarea" rows={3} value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Keterangan expense..." />
          </div>

          <div className="erp-field" style={{ marginBottom: 16 }}>
            <label className="erp-label">URL Receipt <span style={{ color: '#94a3b8', fontWeight: 400 }}>(opsional)</span></label>
            <input className="erp-input" value={form.receipt_url} onChange={(e) => update('receipt_url', e.target.value)} placeholder="https://..." />
          </div>

          {error && (
            <div style={{ padding: 10, borderRadius: 8, background: '#fee2e2', color: '#dc2626', fontSize: 12, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={14} /> {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="erp-btn" onClick={() => router.push('/crm/budget/expenses')} disabled={saving}>Batal</button>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}><Save size={14} /> Simpan</button>
          </div>
        </form>
      </div>
    </div>
  );
}

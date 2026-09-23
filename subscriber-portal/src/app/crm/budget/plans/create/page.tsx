'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { ArrowLeft, Save, Plus, Trash2, FileText, Target } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const formatIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);

interface ItemRow {
  id: string;
  budget_type: string;
  category: string;
  team_id: string;
  territory_id: string;
  product_line: string;
  month_1: number;
  month_2: number;
  month_3: number;
  month_4: number;
  month_5: number;
  month_6: number;
  month_7: number;
  month_8: number;
  month_9: number;
  month_10: number;
  month_11: number;
  month_12: number;
  assumptions: string;
}

const EMPTY_ITEM = (): ItemRow => ({
  id: crypto.randomUUID(),
  budget_type: 'revenue',
  category: '',
  team_id: '',
  territory_id: '',
  product_line: '',
  month_1: 0, month_2: 0, month_3: 0, month_4: 0, month_5: 0, month_6: 0,
  month_7: 0, month_8: 0, month_9: 0, month_10: 0, month_11: 0, month_12: 0,
  assumptions: '',
});

const MONTH_LABELS = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12'];
const MONTH_KEYS = ['month_1', 'month_2', 'month_3', 'month_4', 'month_5', 'month_6', 'month_7', 'month_8', 'month_9', 'month_10', 'month_11', 'month_12'] as const;

export default function CreateBudgetPlanPage() {
  const router = useRouter();
  const { canCreate } = usePerm('/crm/budgets');

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', year: new Date().getFullYear(), version: 1, status: 'draft' });
  const [items, setItems] = useState<ItemRow[]>([EMPTY_ITEM()]);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const updateItem = (idx: number, field: keyof ItemRow, value: any) => {
    const next = [...items];
    next[idx] = { ...next[idx], [field]: value };
    setItems(next);
  };

  const addItem = () => setItems([...items, EMPTY_ITEM()]);
  const removeItem = (idx: number) => {
    if (items.length <= 1) { notify('Minimal 1 item budget', false); return; }
    setItems(items.filter((_, i) => i !== idx));
  };

  const rowTotal = (item: ItemRow) => MONTH_KEYS.reduce((s, k) => s + (Number(item[k]) || 0), 0);
  const grandTotal = items.reduce((s, i) => s + rowTotal(i), 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { notify('Nama plan wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload: any = {
        name: form.name.trim(),
        year: Number(form.year),
        version: Number(form.version),
        status: form.status,
        items: items.map((it) => ({
          budget_type: it.budget_type,
          category: it.category || null,
          team_id: it.team_id || null,
          territory_id: it.territory_id || null,
          product_line: it.product_line || null,
          assumptions: it.assumptions || null,
          ...Object.fromEntries(MONTH_KEYS.map((k) => [k, Number(it[k]) || 0])),
        })),
      };
      const res = await api.post('/crm/budgets', payload);
      notify('Budget plan berhasil dibuat');
      router.push(`/crm/budget/plans/${res.data?.id || ''}`);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan budget', false); }
    finally { setSaving(false); }
  };

  if (!canCreate) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin membuat budget.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat...'} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/budget/plans')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">Budget Plan Baru</div>
            <div className="erp-topbar-sub">Buat rencana anggaran penjualan</div>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <form onSubmit={handleSave} style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <FileText size={15} style={{ color: '#2563eb' }} />
              <span>Informasi Plan</span>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Nama Plan *</label>
                <input className="erp-input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="cth. Budget Penjualan 2026" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Tahun</label>
                <input className="erp-input" type="number" value={form.year} onChange={(e) => set('year', parseInt(e.target.value) || 0)} />
              </div>
              <div className="erp-field">
                <label className="erp-label">Versi</label>
                <input className="erp-input" type="number" value={form.version} onChange={(e) => set('version', parseInt(e.target.value) || 1)} />
              </div>
              <div className="erp-field">
                <label className="erp-label">Status</label>
                <select className="erp-select" value={form.status} onChange={(e) => set('status', e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="submitted">Diajukan</option>
                  <option value="approved">Disetujui</option>
                  <option value="rejected">Ditolak</option>
                  <option value="closed">Ditutup</option>
                </select>
              </div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div className="erp-card-label">
                <Target size={15} style={{ color: '#7c3aed' }} />
                <span>Item Budget</span>
              </div>
              <button type="button" className="erp-btn" onClick={addItem}><Plus size={14} /> Tambah Item</button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table" style={{ minWidth: 1100 }}>
                <thead>
                  <tr>
                    <th style={{ width: 28 }}>#</th>
                    <th>Tipe</th>
                    <th>Kategori</th>
                    <th>Team ID</th>
                    <th>Territory ID</th>
                    <th>Produk Line</th>
                    {MONTH_LABELS.map((m) => <th key={m} style={{ textAlign: 'right' }}>{m}</th>)}
                    <th style={{ textAlign: 'right' }}>Total</th>
                    <th style={{ width: 50 }} />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={item.id}>
                      <td style={{ color: '#94a3b8', fontSize: 11 }}>{idx + 1}</td>
                      <td>
                        <select className="erp-select" value={item.budget_type} onChange={(e) => updateItem(idx, 'budget_type', e.target.value)}>
                          <option value="revenue">Revenue</option>
                          <option value="cost">Cost</option>
                          <option value="campaign">Campaign</option>
                          <option value="commission">Commission</option>
                          <option value="headcount">Headcount</option>
                        </select>
                      </td>
                      <td><input className="erp-input" value={item.category} onChange={(e) => updateItem(idx, 'category', e.target.value)} placeholder="Kategori" /></td>
                      <td><input className="erp-input" value={item.team_id} onChange={(e) => updateItem(idx, 'team_id', e.target.value)} placeholder="UUID" /></td>
                      <td><input className="erp-input" value={item.territory_id} onChange={(e) => updateItem(idx, 'territory_id', e.target.value)} placeholder="UUID" /></td>
                      <td><input className="erp-input" value={item.product_line} onChange={(e) => updateItem(idx, 'product_line', e.target.value)} placeholder="Opsional" /></td>
                      {MONTH_KEYS.map((k) => (
                        <td key={k} style={{ textAlign: 'right' }}>
                          <input className="erp-input" type="number" min={0} value={item[k] as any} onChange={(e) => updateItem(idx, k, parseFloat(e.target.value) || 0)} style={{ textAlign: 'right', width: 80 }} />
                        </td>
                      ))}
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatIDR(rowTotal(item))}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button type="button" className="erp-btn-icon" onClick={() => removeItem(idx)}><Trash2 size={14} style={{ color: '#dc2626' }} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12, fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
              Total Semua Item: {formatIDR(grandTotal)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="erp-btn" onClick={() => router.push('/crm/budget/plans')}>Batal</button>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan Budget'}
            </button>
          </div>
        </form>
      </div>
</div>
  );
}

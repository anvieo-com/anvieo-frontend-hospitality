'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { FileText, Plus, Trash2, RefreshCw, Loader2, ArrowLeft } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Template {
  id: string;
  name: string;
  terms_conditions: string;
  discount_amount: number;
  tax_amount: number;
  lines: { product_name: string; description?: string; quantity: number; unit_price: number; discount_percent: number }[];
  created_at?: string;
}

const STORAGE_KEY = 'crm_quotations_templates';

export default function TemplatesPage() {
  const { canCreate, canDelete } = usePerm('/crm/quotations');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [terms, setTerms] = useState('');
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(0);
  const [lines, setLines] = useState<{ product_name: string; description: string; quantity: number; unit_price: number; discount_percent: number }[]>([{ product_name: '', description: '', quantity: 1, unit_price: 0, discount_percent: 0 }]);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const load = useCallback(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      setTemplates(raw ? JSON.parse(raw) : []);
    } catch { setTemplates([]); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const saveTemplates = (next: Template[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setTemplates(next);
  };

  const addLine = () => setLines([...lines, { product_name: '', description: '', quantity: 1, unit_price: 0, discount_percent: 0 }]);
  const removeLine = (idx: number) => { if (lines.length <= 1) return; setLines(lines.filter((_, i) => i !== idx)); };
  const updateLine = (idx: number, field: string, value: any) => {
    const next = [...lines];
    next[idx] = { ...next[idx], [field]: value };
    setLines(next);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { notify('Nama template wajib diisi', false); return; }
    if (!lines.some((l) => l.product_name.trim())) { notify('Minimal 1 item', false); return; }
    const template: Template = {
      id: crypto.randomUUID(),
      name: name.trim(),
      terms_conditions: terms.trim(),
      discount_amount: Number(discount) || 0,
      tax_amount: Number(tax) || 0,
      lines: lines.map((l) => ({ ...l, quantity: Number(l.quantity) || 0, unit_price: Number(l.unit_price) || 0, discount_percent: Number(l.discount_percent) || 0 })),
      created_at: new Date().toISOString(),
    };
    saveTemplates([template, ...templates]);
    notify('Template disimpan');
    setShowForm(false);
    setName(''); setTerms(''); setDiscount(0); setTax(0); setLines([{ product_name: '', description: '', quantity: 1, unit_price: 0, discount_percent: 0 }]);
  };

  const handleDelete = (id: string) => {
    saveTemplates(templates.filter((t) => t.id !== id));
    notify('Template dihapus');
    setDeleteId(null);
  };

  const useTemplate = (t: Template) => {
    sessionStorage.setItem('quotation_draft_template', JSON.stringify(t));
    notify('Template dipilih — buka halaman create', true);
    window.location.href = '/crm/quotations/create';
  };

  if (!canCreate && templates.length === 0) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin mengelola template.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat template..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/quotations" className="erp-btn-icon" style={{ textDecoration: 'none' }}><ArrowLeft size={15} /></Link>
          <div>
            <div className="erp-topbar-title">Template Quotation</div>
            <div className="erp-topbar-sub">Kelola template penawaran harga (disimpan di browser)</div>
          </div>
        </div>
        {canCreate && (
          <button className="erp-btn erp-btn-primary" onClick={() => setShowForm(true)}><Plus size={15} /> Template Baru</button>
        )}
      </div>

      <div className="erp-scroll">
        {templates.length === 0 && !loading && (
          <div className="erp-card" style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>
            <FileText size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
            Belum ada template. Buat template untuk mempercepat pembuatan quotation.
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          {templates.map((t) => (
            <div key={t.id} className="erp-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>{t.name}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                    {t.lines.length} item • Diskon: {t.discount_amount} • Pajak: {t.tax_amount}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="erp-btn" onClick={() => useTemplate(t)} style={{ fontSize: 11, padding: '6px 10px' }}>Pakai</button>
                  {canDelete && (
                    <button className="erp-btn-icon" onClick={() => setDeleteId(t.id)}><Trash2 size={13} style={{ color: '#dc2626' }} /></button>
                  )}
                </div>
              </div>
              {t.terms_conditions && (
                <div style={{ fontSize: 11.5, color: '#94a3b8', background: 'var(--bg-page, #f8fafc)', padding: '8px 10px', borderRadius: 6, whiteSpace: 'pre-wrap' }}>
                  {t.terms_conditions.slice(0, 120)}{t.terms_conditions.length > 120 ? '...' : ''}
                </div>
              )}
              <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
                {t.created_at ? new Date(t.created_at).toLocaleDateString('id-ID') : ''}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CREATE TEMPLATE DRAWER */}
      {showForm && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 720 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">Template Baru</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}>×</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="erp-drawer-body">
                <div className="erp-form-row">
                  <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
                    <label className="erp-label">Nama Template *</label>
                    <input className="erp-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="cth. Template Jasa Konsultan" />
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Diskon (Rp)</label>
                    <input className="erp-input" type="number" min={0} value={discount} onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Pajak (Rp)</label>
                    <input className="erp-input" type="number" min={0} value={tax} onChange={(e) => setTax(parseFloat(e.target.value) || 0)} />
                  </div>
                </div>
                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Syarat & Ketentuan</label>
                  <textarea className="erp-textarea" value={terms} onChange={(e) => setTerms(e.target.value)} rows={2} placeholder="Opsional" />
                </div>

                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 8 }}>Item</div>
                {lines.map((line, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 36px', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                    <input className="erp-input" value={line.product_name} onChange={(e) => updateLine(idx, 'product_name', e.target.value)} placeholder="Produk" />
                    <input className="erp-input" type="number" min={0} value={line.quantity} onChange={(e) => updateLine(idx, 'quantity', parseFloat(e.target.value) || 0)} />
                    <input className="erp-input" type="number" min={0} value={line.unit_price} onChange={(e) => updateLine(idx, 'unit_price', parseFloat(e.target.value) || 0)} />
                    <input className="erp-input" type="number" min={0} max={100} value={line.discount_percent} onChange={(e) => updateLine(idx, 'discount_percent', parseFloat(e.target.value) || 0)} />
                    <button type="button" className="erp-btn-icon" onClick={() => removeLine(idx)}><Trash2 size={13} style={{ color: '#dc2626' }} /></button>
                  </div>
                ))}
                <button type="button" className="erp-btn" onClick={addLine}><Plus size={14} /> Tambah Item</button>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Template'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleteId && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && setDeleteId(null)}>
          <div className="erp-modal" style={{ width: 380, padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Hapus Template</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>Yakin ingin menghapus template ini?</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="erp-btn" onClick={() => setDeleteId(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={() => handleDelete(deleteId)} style={{ background: '#dc2626' }}>Hapus</button>
            </div>
          </div>
        </div>
      )}
</div>
  );
}

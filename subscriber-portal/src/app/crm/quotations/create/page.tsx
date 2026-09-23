'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { ArrowLeft, Save, Plus, Trash2, FileText, Calculator } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface Line {
  id: string;
  product_name: string;
  description: string;
  quantity: number;
  unit_price: number;
  discount_percent: number;
  line_total: number;
}

const EMPTY_LINE = (): Line => ({
  id: crypto.randomUUID(),
  product_name: '',
  description: '',
  quantity: 1,
  unit_price: 0,
  discount_percent: 0,
  line_total: 0,
});

export default function CreateQuotationPage() {
  const router = useRouter();
  const { canCreate } = usePerm('/crm/quotations');

  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    opportunity_id: '',
    contact_id: '',
    company_id: '',
    valid_until: '',
    terms_conditions: '',
    discount_amount: 0,
    tax_amount: 0,
  });
  const [lines, setLines] = useState<Line[]>([EMPTY_LINE()]);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
useEffect(() => { setLoading(false); }, []);

  const recalc = (next: Line[]) => {
    const mapped = next.map((l) => ({
      ...l,
      line_total: Number((l.quantity * l.unit_price * (1 - (l.discount_percent || 0) / 100)).toFixed(2)),
    }));
    setLines(mapped);
  };

  const updateLine = (idx: number, field: keyof Line, value: string | number) => {
    const next = [...lines];
    (next[idx] as any)[field] = value;
    recalc(next);
  };

  const addLine = () => recalc([...lines, EMPTY_LINE()]);
  const removeLine = (idx: number) => {
    if (lines.length <= 1) { notify('Minimal 1 baris item', false); return; }
    recalc(lines.filter((_, i) => i !== idx));
  };

  const subtotal = lines.reduce((s, l) => s + (Number(l.line_total) || 0), 0);
  const total = Number((subtotal - Number(form.discount_amount) + Number(form.tax_amount)).toFixed(2));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lines.some((l) => l.product_name.trim())) { notify('Minimal 1 item dengan nama produk', false); return; }
    setSaving(true);
    try {
      const payload: any = {
        opportunity_id: form.opportunity_id || null,
        contact_id: form.contact_id || null,
        company_id: form.company_id || null,
        valid_until: form.valid_until || null,
        terms_conditions: form.terms_conditions || null,
        discount_amount: Number(form.discount_amount),
        tax_amount: Number(form.tax_amount),
        lines: lines.map((l) => ({
          product_name: l.product_name,
          description: l.description || null,
          quantity: Number(l.quantity),
          unit_price: Number(l.unit_price),
          discount_percent: Number(l.discount_percent),
        })),
      };
      const res = await api.post('/crm/quotations', payload);
      notify('Quotation berhasil dibuat');
      router.push(`/crm/quotations/${res.data?.id || ''}`);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan quotation', false); }
    finally { setSaving(false); }
  };

  if (!canCreate) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin membuat quotation.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat...'} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/quotations')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">Quotation Baru</div>
            <div className="erp-topbar-sub">Buat penawaran harga baru</div>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <form onSubmit={handleSave} style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <FileText size={15} style={{ color: '#2563eb' }} />
              <span>Informasi Quotation</span>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Opportunity ID</label>
                <input className="erp-input" value={form.opportunity_id} onChange={(e) => setForm((f) => ({ ...f, opportunity_id: e.target.value }))} placeholder="UUID opportunity" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Contact ID</label>
                <input className="erp-input" value={form.contact_id} onChange={(e) => setForm((f) => ({ ...f, contact_id: e.target.value }))} placeholder="UUID contact" />
              </div>
            </div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Company ID</label>
                <input className="erp-input" value={form.company_id} onChange={(e) => setForm((f) => ({ ...f, company_id: e.target.value }))} placeholder="UUID company" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Berlaku S/D</label>
                <input className="erp-input" type="date" value={form.valid_until} onChange={(e) => setForm((f) => ({ ...f, valid_until: e.target.value }))} />
              </div>
            </div>
            <div className="erp-form-row">
              <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
                <label className="erp-label">Syarat & Ketentuan</label>
                <textarea className="erp-textarea" value={form.terms_conditions} onChange={(e) => setForm((f) => ({ ...f, terms_conditions: e.target.value }))} placeholder="Syarat pembayaran, delivery, dll." rows={3} />
              </div>
            </div>
          </div>

          {/* LINE ITEMS */}
          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div className="erp-card-label" style={{ marginBottom: 16 }}>
              <Calculator size={15} style={{ color: '#7c3aed' }} />
              <span>Item Penawaran</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table" style={{ minWidth: 720 }}>
                <thead>
                  <tr>
                    <th style={{ width: 28 }}>#</th>
                    <th>Produk / Layanan</th>
                    <th style={{ width: 160 }}>Deskripsi</th>
                    <th style={{ width: 90 }}>Qty</th>
                    <th style={{ width: 130 }}>Harga Satuan</th>
                    <th style={{ width: 90 }}>Disc %</th>
                    <th style={{ width: 140 }}>Total</th>
                    <th style={{ width: 50 }} />
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, idx) => (
                    <tr key={line.id}>
                      <td style={{ color: '#94a3b8', fontSize: 11 }}>{idx + 1}</td>
                      <td>
                        <input className="erp-input" value={line.product_name} onChange={(e) => updateLine(idx, 'product_name', e.target.value)} placeholder="Nama produk" />
                      </td>
                      <td>
                        <input className="erp-input" value={line.description} onChange={(e) => updateLine(idx, 'description', e.target.value)} placeholder="Opsional" />
                      </td>
                      <td>
                        <input className="erp-input" type="number" min={0} value={line.quantity} onChange={(e) => updateLine(idx, 'quantity', parseFloat(e.target.value) || 0)} />
                      </td>
                      <td>
                        <input className="erp-input" type="number" min={0} value={line.unit_price} onChange={(e) => updateLine(idx, 'unit_price', parseFloat(e.target.value) || 0)} />
                      </td>
                      <td>
                        <input className="erp-input" type="number" min={0} max={100} value={line.discount_percent} onChange={(e) => updateLine(idx, 'discount_percent', parseFloat(e.target.value) || 0)} />
                      </td>
                      <td style={{ fontWeight: 700 }}>{formatIDR(Number(line.line_total || 0))}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button type="button" className="erp-btn-icon" onClick={() => removeLine(idx)}><Trash2 size={14} style={{ color: '#dc2626' }} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" className="erp-btn" onClick={addLine} style={{ marginTop: 12 }}>
              <Plus size={14} /> Tambah Item
            </button>
          </div>

          {/* TOTALS */}
          <div className="erp-card" style={{ padding: 24, marginBottom: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, maxWidth: 420, marginLeft: 'auto' }}>
              <div className="erp-field">
                <label className="erp-label">Diskon (Rp)</label>
                <input className="erp-input" type="number" min={0} value={form.discount_amount} onChange={(e) => setForm((f) => ({ ...f, discount_amount: parseFloat(e.target.value) || 0 }))} />
              </div>
              <div className="erp-field">
                <label className="erp-label">Pajak (Rp)</label>
                <input className="erp-input" type="number" min={0} value={form.tax_amount} onChange={(e) => setForm((f) => ({ ...f, tax_amount: parseFloat(e.target.value) || 0 }))} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16, gap: 24, maxWidth: 420, marginLeft: 'auto' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Subtotal</div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{formatIDR(subtotal)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Total</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#059669' }}>{formatIDR(total)}</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="erp-btn" onClick={() => router.push('/crm/quotations')}>Batal</button>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan Quotation'}
            </button>
          </div>
        </form>
      </div>
</div>
  );
}

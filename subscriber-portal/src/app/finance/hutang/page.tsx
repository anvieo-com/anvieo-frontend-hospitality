'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Save, X, Trash2, Loader2, CheckCircle, AlertCircle,
  FileText, CreditCard, ChevronLeft, ChevronRight
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface APItem {
  id: string;
  ap_number: string;
  ap_date: string;
  supplier_name: string;
  total: number;
  paid_amount: number;
  outstanding: number;
  status: string;
  due_date: string;
}

interface APLineItem {
  description: string;
  qty: number;
  unit_price: number;
}

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  open: { bg: '#dbeafe', color: '#2563eb', label: 'Open' },
  partial: { bg: '#fef3c7', color: '#d97706', label: 'Sebagian' },
  paid: { bg: '#dcfce7', color: '#16a34a', label: 'Lunas' },
  overdue: { bg: '#fee2e2', color: '#dc2626', label: 'Jatuh Tempo' },
  voided: { bg: '#fee2e2', color: '#dc2626', label: 'Void' },
};

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

const emptyLineItem = (): APLineItem => ({ description: '', qty: 1, unit_price: 0 });

export default function HutangPage() {
  const { canCreate, canUpdate } = usePerm('/finance/hutang');
  const [items, setItems] = useState<APItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [showPayment, setShowPayment] = useState(false);
  const [paymentAP, setPaymentAP] = useState<APItem | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentNotes, setPaymentNotes] = useState('');

  const [form, setForm] = useState({
    ap_date: new Date().toISOString().slice(0, 10),
    supplier_name: '',
    due_date: '',
    notes: '',
    items: [emptyLineItem()] as APLineItem[],
  });

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterStatus) params.set('status', filterStatus);
      if (search) params.set('search', search);
      const res = await api.get(`/finance/hutang?${params}`);
      setItems(res.data || res.items || []);
      setTotalPages(res.total_pages || res.pagination?.total_pages || 1);
    } catch {} finally { setLoading(false); }
  }, [page, filterStatus, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const updateItem = (idx: number, field: keyof APLineItem, value: any) => {
    const updated = [...form.items];
    updated[idx] = { ...updated[idx], [field]: value };
    setForm({ ...form, items: updated });
  };

  const addItem = () => setForm({ ...form, items: [...form.items, emptyLineItem()] });
  const removeItem = (idx: number) => {
    if (form.items.length <= 1) { notify('Minimal 1 item', false); return; }
    setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });
  };

  const formTotal = form.items.reduce((s, i) => s + (i.qty * i.unit_price), 0);

  const handleSave = async () => {
    if (!form.supplier_name) { notify('Nama supplier wajib diisi', false); return; }
    const validItems = form.items.filter(i => i.description && i.qty > 0 && i.unit_price > 0);
    if (validItems.length === 0) { notify('Minimal 1 item dengan data lengkap', false); return; }
    setSaving(true);
    try {
      const payload = {
        ap_date: form.ap_date,
        supplier_name: form.supplier_name,
        due_date: form.due_date || undefined,
        notes: form.notes,
        items: validItems,
      };
      await api.post('/finance/hutang', payload);
      setShowForm(false);
      setForm({ ap_date: new Date().toISOString().slice(0, 10), supplier_name: '', due_date: '', notes: '', items: [emptyLineItem()] });
      fetchData(); notify('Hutang berhasil dibuat');
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const openPayment = (item: APItem) => {
    setPaymentAP(item);
    setPaymentAmount(item.outstanding);
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setPaymentMethod('bank_transfer');
    setPaymentNotes('');
    setShowPayment(true);
  };

  const handlePayment = async () => {
    if (!paymentAP || paymentAmount <= 0) { notify('Jumlah pembayaran tidak valid', false); return; }
    if (paymentAmount > paymentAP.outstanding) { notify('Jumlah melebihi sisa hutang', false); return; }
    setSaving(true);
    try {
      await api.post(`/finance/hutang/${paymentAP.id}/payment`, {
        amount: paymentAmount,
        payment_date: paymentDate,
        payment_method: paymentMethod,
        notes: paymentNotes,
      });
      setShowPayment(false); setPaymentAP(null);
      fetchData(); notify('Pembayaran berhasil dicatat');
    } catch (e: any) { notify(e?.message || 'Gagal pembayaran', false); } finally { setSaving(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat hutang..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Hutang (Accounts Payable)</div>
          <div className="erp-topbar-sub">Kelola hutang ke supplier</div>
        </div>
        {canCreate && (
          <button className="erp-btn erp-btn-primary" onClick={() => {
            setForm({ ap_date: new Date().toISOString().slice(0, 10), supplier_name: '', due_date: '', notes: '', items: [emptyLineItem()] });
            setShowForm(true);
          }}>
            <Plus size={14} /> Buat Hutang
          </button>
        )}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nomor/supplier..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" style={{ width: 160 }} value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(STATUS_COLORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nomor AP</th>
                <th>Tanggal</th>
                <th>Supplier</th>
                <th style={{ textAlign: 'right' }}>Total</th>
                <th style={{ textAlign: 'right' }}>Dibayar</th>
                <th style={{ textAlign: 'right' }}>Sisa</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th>Jatuh Tempo</th>
                <th style={{ textAlign: 'center', width: 80 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <FileText size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada hutang.</p>
                </td></tr>
              ) : items.map(item => {
                const st = STATUS_COLORS[item.status] || STATUS_COLORS.draft;
                return (
                  <tr key={item.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.ap_number}</td>
                    <td style={{ fontSize: 12 }}>{item.ap_date}</td>
                    <td style={{ fontSize: 12 }}>{item.supplier_name}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.total)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(item.paid_amount)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: item.outstanding > 0 ? '#dc2626' : '#16a34a', fontWeight: 600 }}>{fmt(item.outstanding)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ fontSize: 12 }}>{item.due_date || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      {item.outstanding > 0 && canUpdate && (
                        <button className="erp-btn-icon" onClick={() => openPayment(item)} title="Bayar"><CreditCard size={12} color="#16a34a" /></button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {totalPages}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
              <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
            </div>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 680 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Buat Hutang Baru</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Tanggal *</label><input className="erp-input" type="date" value={form.ap_date} onChange={e => setForm({ ...form, ap_date: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Jatuh Tempo</label><input className="erp-input" type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} /></div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Nama Supplier *</label><input className="erp-input" value={form.supplier_name} onChange={e => setForm({ ...form, supplier_name: e.target.value })} placeholder="Nama supplier" /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>

              <div style={{ marginTop: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label className="erp-label" style={{ margin: 0 }}>Item Hutang</label>
                  <button className="erp-btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={addItem}><Plus size={12} /> Tambah Item</button>
                </div>
                <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Deskripsi</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 80 }}>Qty</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 120 }}>Harga Satuan</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 120 }}>Subtotal</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid var(--border)', width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {form.items.map((item, idx) => (
                        <tr key={idx}>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ fontSize: 11 }} value={item.description} onChange={e => updateItem(idx, 'description', e.target.value)} placeholder="Deskripsi item" />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ textAlign: 'right', fontSize: 11 }} type="number" min={1} value={item.qty} onChange={e => updateItem(idx, 'qty', parseInt(e.target.value) || 0)} />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ textAlign: 'right', fontSize: 11 }} type="number" min={0} value={item.unit_price} onChange={e => updateItem(idx, 'unit_price', parseFloat(e.target.value) || 0)} />
                          </td>
                          <td style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', textAlign: 'right', fontFamily: 'monospace' }}>{fmt(item.qty * item.unit_price)}</td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)', textAlign: 'center' }}>
                            <button className="erp-btn-icon" onClick={() => removeItem(idx)}><Trash2 size={12} color="var(--danger)" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                        <td colSpan={3} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontSize: 12 }}>TOTAL</td>
                        <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(formTotal)}</td>
                        <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)' }}></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {showPayment && paymentAP && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowPayment(false)}>
          <div className="erp-drawer" style={{ width: 440 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Pembayaran Hutang</span>
              <button className="erp-btn-icon" onClick={() => setShowPayment(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div style={{ background: '#f8fafc', borderRadius: 'var(--radius)', padding: 12, marginBottom: 16, fontSize: 12 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{paymentAP.ap_number}</div>
                <div>Supplier: <strong>{paymentAP.supplier_name}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <span>Total: <strong>{fmt(paymentAP.total)}</strong></span>
                  <span>Sisa: <strong style={{ color: '#dc2626' }}>{fmt(paymentAP.outstanding)}</strong></span>
                </div>
              </div>
              <div className="erp-field"><label className="erp-label">Tanggal Bayar *</label><input className="erp-input" type="date" value={paymentDate} onChange={e => setPaymentDate(e.target.value)} /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Jumlah Bayar *</label><input className="erp-input" type="number" min={0} max={paymentAP.outstanding} value={paymentAmount} onChange={e => setPaymentAmount(parseFloat(e.target.value) || 0)} /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Metode Bayar</label>
                <select className="erp-select" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                  <option value="bank_transfer">Transfer Bank</option>
                  <option value="cash">Tunai</option>
                  <option value="giro">Giro</option>
                  <option value="e_wallet">E-Wallet</option>
                </select>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={paymentNotes} onChange={e => setPaymentNotes(e.target.value)} /></div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowPayment(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handlePayment} disabled={saving || paymentAmount <= 0 || paymentAmount > paymentAP.outstanding}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <CreditCard size={14} />} Bayar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

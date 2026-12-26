'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, type FinanceOrderSummary } from '@/lib/accountingApi';
import { apiErrorMessage } from '@/lib/api';
import { fmtCurrency } from '@/lib/styles';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2 } from '@/components/Select2';
import FinanceGrid from './FinanceGrid';
import { FinanceWorkflowNav } from './FinanceWorkflow';
import { orderStatusLabel } from './orderStatus';

interface Product {
  id: string;
  sku: string;
  name: string;
  sale_price: string;
  cost_price: string;
}

interface Partner {
  id: string;
  code: string;
  name: string;
}

const dates = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });

function blankOrder() {
  return {
    partner: '', product: '', date: dates.format(new Date()), expected: '',
    quantity: '1', price: '', notes: '', salesperson: '', commission: '',
  };
}

export default function FinanceOrdersPage({ workflow }: { workflow: 'purchases' | 'sales' }) {
  const purchasing = workflow === 'purchases';
  const title = purchasing ? 'Pesanan Pembelian' : 'Pesanan Penjualan';
  const partnerLabel = purchasing ? 'Pemasok' : 'Pelanggan';
  const { canCreate, canApprove } = usePerm(`/finance/${workflow}/order`);
  const workflowPermissions = usePerm(`/finance/${workflow}`);
  const [orders, setOrders] = useState<FinanceOrderSummary[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<FinanceOrderSummary | null>(null);
  const [form, setForm] = useState<ReturnType<typeof blankOrder> | null>(null);
  const [query, setQuery] = useState('');
  const [partnerId, setPartnerId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, names] = await Promise.all([
        purchasing ? api.listPurchaseOrders() : api.listSalesOrders(),
        api.listPartners(purchasing ? 'VENDOR' : 'CUSTOMER'),
      ]);
      setOrders(data);
      setPartners(names);
    } catch (err) {
      setError(apiErrorMessage(err, 'Gagal memuat pesanan.'));
    } finally {
      setLoading(false);
    }
  }, [purchasing]);

  useEffect(() => { void load(); }, [load]);

  async function openForm() {
    setLoading(true);
    setFormError('');
    setError('');
    setNotice('');
    try {
      setProducts(await api.listProducts());
      setForm(blankOrder());
    } catch (err) {
      setError(apiErrorMessage(err, 'Gagal memuat produk.'));
    } finally {
      setLoading(false);
    }
  }

  async function createOrder(event: FormEvent) {
    event.preventDefault();
    if (!form || saving) return;
    if (!form.partner || !form.product || !form.date || Number(form.quantity) <= 0 || form.price === '' || Number(form.price) < 0) {
      setFormError('Lengkapi mitra, produk, kuantitas, dan harga satuan.');
      return;
    }
    setSaving(true);
    setFormError('');
    const payload = {
      order_date: form.date,
      notes: form.notes || null,
      items: [{ product_id: form.product, qty: form.quantity, unit_price: form.price }],
    };
    try {
      const result = purchasing
        ? await api.createPurchaseOrder({ ...payload, vendor_id: form.partner, expected_date: form.expected || null })
        : await api.createSalesOrder({
          ...payload, customer_id: form.partner, salesman_name: form.salesperson || null, commission_rate: form.commission || '0',
        });
      setNotice(`Pesanan ${purchasing ? result.po_number : result.so_number} tersimpan. ${orderStatusLabel(result.status)}.`);
      setForm(null);
      setQuery('');
      setPartnerId('');
      await load();
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Pesanan gagal disimpan.'));
    } finally {
      setSaving(false);
    }
  }

  async function approveOrder() {
    if (!selected || saving) return;
    setSaving(true);
    setFormError('');
    try {
      const result = await api.approvePurchaseOrder(selected.id);
      setSelected({ ...selected, status: result.status });
      setNotice(`Pesanan ${selected.number} disetujui.`);
      await load();
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Pesanan gagal disetujui.'));
    } finally {
      setSaving(false);
    }
  }

  const search = query.trim().toLowerCase();
  const filtered = orders.filter(order => (
    (!partnerId || order.partner_id === partnerId) &&
    [order.number, order.partner_name, order.notes ?? ''].some(value => value.toLowerCase().includes(search))
  ));

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading && !selected} text="Memuat pesanan…" />
      <header className="erp-topbar">
        <h1 className="erp-topbar-title">{title}</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="erp-btn" disabled={loading} onClick={() => void load()}>Muat ulang</button>
          {(canCreate || workflowPermissions.canCreate) && (
            <button type="button" className="erp-btn erp-btn-primary" disabled={loading} onClick={() => void openForm()}>Buat pesanan</button>
          )}
        </div>
      </header>
      <div className="erp-scroll">
        <FinanceWorkflowNav workflow={workflow} />
        <div className="erp-form-row mb-4">
          <label className="erp-field">
            <span className="erp-label">Cari pesanan</span>
            <input className="erp-input" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nomor, nama atau catatan" />
          </label>
          <label className="erp-field">
            <span className="erp-label">{partnerLabel}</span>
            <select className="erp-select" value={partnerId} onChange={event => setPartnerId(event.target.value)}>
              <option value="">Semua {partnerLabel.toLowerCase()}</option>
              {partners.map(partner => <option key={partner.id} value={partner.id}>{partner.name}</option>)}
            </select>
          </label>
        </div>
        {error && <p className="erp-hint mb-3" role="alert">{error}</p>}
        {notice && <p className="erp-hint mb-3" role="status">{notice}</p>}
        {(!error || orders.length > 0) && <div className="erp-card">
          <FinanceGrid rows={filtered} label={title} filterKey={JSON.stringify([search, partnerId])}>
            {rows => <table className="erp-table">
              <thead><tr><th>Nomor</th><th>Tanggal</th><th>{partnerLabel}</th><th>Total</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {!rows.length && <tr><td colSpan={6}>{search || partnerId ? 'Tidak ada pesanan yang cocok.' : 'Belum ada pesanan.'}</td></tr>}
                {rows.map(order => <tr key={order.id}>
                  <td className="font-semibold">{order.number}</td><td>{order.order_date}</td>
                  <td>{order.partner_name}</td><td className="tabular-nums">{fmtCurrency(order.total_amount)}</td>
                  <td><span className="chip">{orderStatusLabel(order.status)}</span></td>
                  <td><button type="button" className="erp-btn erp-btn-sm" onClick={() => {
                    setFormError('');
                    setSelected(order);
                  }}>Rincian</button></td>
                </tr>)}
              </tbody>
            </table>}
          </FinanceGrid>
        </div>}
      </div>
      {form && <div className="erp-modal-overlay">
        <section className="erp-modal" role="dialog" aria-modal="true" aria-labelledby="finance-order-form">
          <div className="erp-modal-header"><h2 id="finance-order-form" className="erp-modal-title">Buat {title}</h2></div>
          <form onSubmit={createOrder}>
            <div className="erp-modal-body space-y-3">
              <label className="erp-field"><span className="erp-label">{partnerLabel}</span>
                <select required className="erp-select" value={form.partner} onChange={e => setForm({ ...form, partner: e.target.value })}>
                  <option value="">Pilih {partnerLabel.toLowerCase()}</option>
                  {partners.map(partner => <option key={partner.id} value={partner.id}>{partner.code} · {partner.name}</option>)}
                </select>
              </label>
              <div className="erp-two-col-grid">
                <label className="erp-field"><span className="erp-label">Tanggal pesanan</span><input type="date" required className="erp-input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
                {purchasing && <label className="erp-field"><span className="erp-label">Perkiraan kedatangan</span><input type="date" min={form.date} className="erp-input" value={form.expected} onChange={e => setForm({ ...form, expected: e.target.value })} /></label>}
                {!purchasing && <>
                  <label className="erp-field"><span className="erp-label">Salesperson</span><input className="erp-input" value={form.salesperson} onChange={e => setForm({ ...form, salesperson: e.target.value })} /></label>
                  <label className="erp-field"><span className="erp-label">Komisi (%)</span><input type="number" min="0" max="100" step="0.01" className="erp-input" value={form.commission} onChange={e => setForm({ ...form, commission: e.target.value })} /></label>
                </>}
              </div>
              <div className="erp-field"><span className="erp-label">Produk</span><Select2
                options={products.map(product => ({ value: product.id, label: `${product.sku} · ${product.name}` }))}
                value={form.product} placeholder="Cari produk" onChange={id => {
                  const product = products.find(item => item.id === id);
                  setForm({ ...form, product: id, price: String((purchasing ? product?.cost_price : product?.sale_price) ?? '') });
                }}
              /></div>
              <div className="erp-two-col-grid">
                <label className="erp-field"><span className="erp-label">Kuantitas</span><input required type="number" min="0.0001" step="any" className="erp-input" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} /></label>
                <label className="erp-field"><span className="erp-label">Harga satuan (Rp)</span><input required type="number" min="0" step="any" className="erp-input" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} /></label>
              </div>
              <p className="erp-hint">Subtotal {fmtCurrency(Number(form.quantity) * Number(form.price))}</p>
              <label className="erp-field"><span className="erp-label">Catatan</span><textarea className="erp-textarea" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label>
              {formError && <p role="alert">{formError}</p>}
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" disabled={saving} onClick={() => setForm(null)}>Batal</button>
              <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan pesanan'}</button>
            </div>
          </form>
        </section>
      </div>}
      {selected && <div className="erp-modal-overlay">
        <section className="erp-modal" role="dialog" aria-modal="true" aria-labelledby="finance-order-detail">
          <div className="erp-modal-header"><h2 id="finance-order-detail" className="erp-modal-title">{selected.number}</h2></div>
          <dl className="erp-modal-body erp-two-col-grid">
            <div><dt className="erp-label">{partnerLabel}</dt><dd>{selected.partner_name}</dd></div>
            <div><dt className="erp-label">Tanggal</dt><dd>{selected.order_date}</dd></div>
            <div><dt className="erp-label">Status</dt><dd>{orderStatusLabel(selected.status)}</dd></div>
            <div><dt className="erp-label">Total</dt><dd>{fmtCurrency(selected.total_amount)}</dd></div>
            {selected.notes && <div><dt className="erp-label">Catatan</dt><dd>{selected.notes}</dd></div>}
            {formError && <div role="alert">{formError}</div>}
          </dl>
          <div className="erp-modal-footer">
            <button type="button" className="erp-btn" disabled={saving} onClick={() => setSelected(null)}>Tutup</button>
            {purchasing && (canApprove || workflowPermissions.canApprove) && selected.status === 'PENDING_APPROVAL' && (
              <button type="button" className="erp-btn erp-btn-primary" disabled={saving} onClick={() => void approveOrder()}>{saving ? 'Menyetujui…' : 'Setujui pesanan'}</button>
            )}
          </div>
        </section>
      </div>}
    </div>
  );
}

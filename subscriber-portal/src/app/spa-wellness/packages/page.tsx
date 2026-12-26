'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Package, Plus, Save } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { journalNotice } from '@/lib/journalNotice';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SectionCard,
  SimpleModal,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { SpaCashShift, SpaCustomer, extractErrorMessage, formatIdr, shortId } from '../components/spaTypes';

interface PkgRow { id: string; code: string; name: string; package_price: number; total_sessions: number; allocated_price_per_session: number; total_commission_cap_pct: number; }
interface BalRow { id: string; customer_id: string; package_id: string; purchase_price: number; remaining_sessions: number; total_sessions: number; status: string; payment_status: string; }

export default function SpaPackagesPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [packages, setPackages] = useState<PkgRow[]>([]);
  const [balances, setBalances] = useState<BalRow[]>([]);
  const [customers, setCustomers] = useState<SpaCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<'pkg' | 'buy' | null>(null);
  const [pForm, setPForm] = useState({ code: '', name: '', package_price: '1000000', total_sessions: 5 });
  const [bForm, setBForm] = useState({ customer_id: '', package_id: '' });
  const [paying, setPaying] = useState<BalRow | null>(null);
  const [payMethod, setPayMethod] = useState('CASH');
  const [payBusy, setPayBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [pk, bl, cu] = await Promise.all([
        api.get<PkgRow[]>(`/spa-wellness/packages?outlet_id=${selectedOutletId}`),
        api.get<BalRow[]>(`/spa-wellness/package-balances?outlet_id=${selectedOutletId}`),
        api.get<SpaCustomer[]>(`/spa-wellness/customers?outlet_id=${selectedOutletId}`),
      ]);
      setPackages(pk || []);
      setBalances(bl || []);
      setCustomers(cu || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const payPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paying) return;
    setPayBusy(true);
    try {
      const shifts = await api.get<SpaCashShift[]>(`/spa-wellness/cash-shifts?outlet_id=${selectedOutletId}&status=OPEN`);
      if (payMethod === 'CASH' && shifts.length === 0) throw new Error('Buka shift kasir dulu sebelum menerima tunai.');
      const res = await api.post<{ payment_number: string; journal_pending: string | null }>('/spa-wellness/payments', {
        outlet_id: selectedOutletId,
        package_balance_id: paying.id,
        cash_shift_id: shifts[0]?.id ?? null,
        payment_purpose: 'PACKAGE_PURCHASE',
        lines: [{ method: payMethod, amount: paying.purchase_price, ...(payMethod === 'QRIS' && { gateway_ref: `QRIS-${Date.now()}`, webhook_verified: true }) }],
      });
      setSuccess(`Pembayaran paket ${res.payment_number} tersimpan.${journalNotice(res)}`);
      await loadData();
    } catch (err) { setError(extractErrorMessage(err)); }
    setPaying(null);
    setPayBusy(false);
  };

  return (
    <SpaShell
      title="Paket Terapis (Dual-Point & K13)"
      subtitle="Komisi jual 4% + alokasi sesi (cap 45%) · Default non-transferable & 1 outlet"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setModal('buy')} className={btnSecondaryCls}><Package size={14} /> Jual Paket</button>
          <button type="button" onClick={() => setModal('pkg')} className={btnPrimaryCls}><Plus size={14} /> Tambah Paket Baru</button>
        </div>
      }
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <div className="erp-two-col-grid">
        <SectionCard title={`Katalog Paket (${packages.length})`} icon={<Package size={14} />} flushTable>
          {packages.length === 0 ? <EmptyState message="Belum ada paket terdaftar." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Paket & Sesi</th><th style={{ textAlign: 'right' }}>Harga / Alokasi</th></tr></thead>
              <tbody>
                {packages.map((pk) => (
                  <tr key={pk.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}><span style={{ fontFamily: 'monospace', color: 'var(--brand)' }}>{pk.code}</span> — {pk.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{pk.total_sessions} sesi · Cap komisi {pk.total_commission_cap_pct}%</div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, color: 'var(--brand)' }}>{formatIdr(pk.package_price)}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{formatIdr(pk.allocated_price_per_session)}/sesi</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        <SectionCard title={`Saldo Paket Customer (${balances.length})`} icon={<Package size={14} />} flushTable>
          {balances.length === 0 ? <EmptyState message="Belum ada pembelian paket." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Customer & Paket</th><th style={{ width: 90, textAlign: 'center' }}>Sisa</th><th style={{ width: 130, textAlign: 'center' }}>Status</th></tr></thead>
              <tbody>
                {balances.map((b) => {
                  const c = customers.find((x) => x.id === b.customer_id);
                  const pk = packages.find((x) => x.id === b.package_id);
                  return (
                    <tr key={b.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{c?.full_name || shortId(b.customer_id)}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{pk?.name || shortId(b.package_id)}</div>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 700 }}>{b.remaining_sessions}/{b.total_sessions}</td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}><StatusBadge status={b.status} /><StatusBadge status={b.payment_status} /></div>
                        {b.payment_status !== 'PAID' && (
                          <button type="button" className="erp-btn erp-btn-sm erp-btn-primary" onClick={() => setPaying(b)}>Bayar</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>

      <SimpleModal open={paying !== null} title="Bayar Paket" onClose={() => setPaying(null)}>
        <form onSubmit={payPackage} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>Harga paket <strong>{formatIdr(paying?.purchase_price ?? 0)}</strong>, dibayar penuh.</div>
          <ErpField label="Cara bayar">
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className={selectCls}>
              <option value="CASH">Tunai</option>
              <option value="QRIS">QRIS</option>
            </select>
          </ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setPaying(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" disabled={payBusy} className={btnPrimaryCls}><Save size={14} /> Simpan Pembayaran</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'pkg'} title="Tambah Paket Treatment Baru" onClose={() => setModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/packages', { ...pForm, outlet_id: selectedOutletId, package_price: Number(pForm.package_price) });
            setModal(null); setSuccess('Paket baru disimpan.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-form-row">
            <ErpField label="Kode Paket *"><input required placeholder="PKG-5X" value={pForm.code} onChange={(e) => setPForm({ ...pForm, code: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Nama Paket *"><input required placeholder="Paket 5x Massage" value={pForm.name} onChange={(e) => setPForm({ ...pForm, name: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-form-row">
            <ErpField label="Harga Paket (Rp) *"><input type="number" required value={pForm.package_price} onChange={(e) => setPForm({ ...pForm, package_price: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Jumlah Sesi *"><input type="number" min="1" required value={pForm.total_sessions} onChange={(e) => setPForm({ ...pForm, total_sessions: Number(e.target.value) })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Paket Baru</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'buy'} title="Jual Paket ke Customer" onClose={() => setModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/packages/purchase', { ...bForm, outlet_id: selectedOutletId });
            setModal(null); setSuccess('Pembelian paket dicatat (menunggu lunas sebelum komisi cair).'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Customer *">
            <select required value={bForm.customer_id} onChange={(e) => setBForm({ ...bForm, customer_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Customer --</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
            </select>
          </ErpField>
          <ErpField label="Paket *">
            <select required value={bForm.package_id} onChange={(e) => setBForm({ ...bForm, package_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Paket --</option>
              {packages.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatIdr(p.package_price)})</option>)}
            </select>
          </ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Proses Penjualan</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

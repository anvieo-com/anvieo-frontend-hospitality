'use client';

import { useEffect, useState } from 'react';
import { ArrowRightLeft, Package, ShoppingBag, Wallet } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { journalNotice } from '@/lib/journalNotice';
import { Code, CrudPanel, FieldGrid, Form, Sub, Tabs } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, FeedbackBanner, SectionCard, SimpleModal, StatusBadge, btnPrimaryCls, btnSecondaryCls, btnSmPrimaryCls, btnSmSecondaryCls } from '../components/SpaPrimitives';
import { SpaCashShift, SpaCustomer, SpaTherapist, formatIdr } from '../components/spaTypes';
import { asOptions, nameOf, useSpaLists } from '../components/useSpaLists';

interface Plan { id: string; code: string; name: string; package_price: number; total_sessions: number; validity_days: number; allocated_price_per_session: number; allow_transfer: boolean; allow_cross_outlet: boolean; is_active: boolean }
interface Balance { id: string; customer_id: string; package_id: string; purchase_price: number; remaining_sessions: number; total_sessions: number; status: string; payment_status: string; allow_transfer: boolean; expires_at: string | null }
type Action = { kind: 'sell' } | { kind: 'pay' | 'transfer'; balance: Balance };
const menu = '/spa-wellness/packages';

export default function SpaPackagesPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const { canCreate, canUpdate } = usePerm(menu);
  const cashier = usePerm('/spa-wellness/cashier');
  const [tab, setTab] = useState('plans');
  const [version, setVersion] = useState(0);
  const [balances, setBalances] = useState<Balance[] | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const reload = () => setVersion(v => v + 1);
  const here = selectedOutletId && '?outlet_id=' + selectedOutletId;
  const { lists, error: listError } = useSpaLists<{ customers: SpaCustomer[]; plans: Plan[]; therapists: SpaTherapist[] }>(
    { customers: here && 'customers' + here, plans: here && 'packages' + here + '&include_inactive=true', therapists: here && 'therapists' + here }, version);

  useEffect(() => {
    if (!here) return;
    let active = true;
    api.get<Balance[]>('/spa-wellness/package-balances' + here).then(rows => { if (active) { setBalances(rows); setError(''); } })
      .catch(e => { if (active) { setBalances([]); setError(apiErrorMessage(e, 'Saldo paket tidak dapat dimuat.')); } });
    return () => { active = false; };
  }, [here, version]);

  return <SpaShell title="Paket treatment" subtitle="Paket yang dijual dan sisa sesinya" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={id => { setAction(null); setBalances(null); selectOutlet(id); }} onRefreshOutlets={refreshOutlets} onRefreshPage={reload}
    actions={canCreate && <button type="button" className={btnPrimaryCls} onClick={() => setAction({ kind: 'sell' })}><ShoppingBag size={14}/> Jual paket</button>}>
    <LoadingOverlay loading={!!selectedOutletId && !balances}/>
    <FeedbackBanner error={error || listError} success={message} onClear={() => { setMessage(''); setError(''); }}/>
    <Tabs value={tab} onChange={setTab} tabs={[{ value: 'plans', label: 'Paket' }, { value: 'balances', label: 'Paket milik pelanggan' + (balances ? ' (' + balances.length + ')' : '') }]}/>
    {selectedOutletId && tab === 'plans' && <CrudPanel<Plan> key={selectedOutletId} resource="packages" menu={menu} noun="Paket" title="Daftar paket" icon={<Package size={14}/>}
      version={version} onChanged={reload} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }}
      defaults={{ total_sessions: '5', validity_days: '180', sales_commission_pct: '4', total_commission_cap_pct: '45' }} search={p => p.code + ' ' + p.name}
      fields={[
        { name: 'code', label: 'Kode', required: true, placeholder: 'PKG-5X' },
        { name: 'name', label: 'Nama paket', required: true },
        { name: 'package_price', label: 'Harga paket (Rp)', type: 'number', required: true, hint: 'Perubahan harga hanya berlaku untuk penjualan baru.' },
        { name: 'total_sessions', label: 'Jumlah sesi', type: 'number', min: 1, step: 1, required: true },
        { name: 'validity_days', label: 'Masa berlaku (hari)', type: 'number', min: 1, step: 1, required: true },
        { name: 'sales_commission_pct', label: 'Komisi penjual (%)', type: 'percent', required: true },
        { name: 'total_commission_cap_pct', label: 'Batas total komisi (%)', type: 'percent', required: true },
        { name: 'allow_transfer', label: 'Boleh dipindahkan ke pelanggan lain', type: 'checkbox' },
        { name: 'allow_cross_outlet', label: 'Boleh dipakai di outlet lain', type: 'checkbox' },
        { name: 'description', label: 'Keterangan', type: 'textarea', wide: true },
      ]}
      columns={[
        { label: 'Paket', render: p => <><strong>{p.name}</strong><Sub><Code>{p.code}</Code></Sub></> },
        { label: 'Sesi', align: 'center', render: p => p.total_sessions },
        { label: 'Harga', align: 'right', render: p => <><strong>{formatIdr(p.package_price)}</strong><Sub>{formatIdr(p.allocated_price_per_session)} per sesi</Sub></> },
        { label: 'Masa berlaku', align: 'right', render: p => p.validity_days + ' hari' },
        { label: 'Aturan', render: p => [p.allow_transfer && 'Bisa dipindahkan', p.allow_cross_outlet && 'Lintas outlet'].filter(Boolean).join(', ') || 'Pemilik dan outlet ini saja' },
      ]}/>}
    {tab === 'balances' && balances && <SectionCard title={'Paket milik pelanggan (' + balances.length + ')'} subtitle="Sisa sesi hanya berubah lewat pemakaian, pembayaran, dan refund" icon={<Package size={14}/>} flushTable>
      {balances.length === 0 ? <EmptyState message="Belum ada paket yang terjual."/> : <table className="erp-table">
        <thead><tr><th>Pelanggan</th><th style={{ textAlign: 'center' }}>Sisa sesi</th><th>Berlaku sampai</th><th style={{ textAlign: 'center' }}>Status</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
        <tbody>{balances.map(b => <tr key={b.id}>
          <td><strong>{nameOf(lists.customers, b.customer_id)}</strong><Sub>{nameOf(lists.plans, b.package_id)} · {formatIdr(b.purchase_price)}</Sub></td>
          <td style={{ textAlign: 'center' }}><strong>{b.remaining_sessions}</strong> / {b.total_sessions}</td>
          <td>{b.expires_at?.slice(0, 10) || '-'}</td>
          <td style={{ textAlign: 'center' }}><StatusBadge status={b.status}/> {b.payment_status !== b.status && <StatusBadge status={b.payment_status}/>}</td>
          <td><div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
            {cashier.canCreate && b.payment_status === 'UNPAID' && <button type="button" className={btnSmPrimaryCls} onClick={() => setAction({ kind: 'pay', balance: b })}><Wallet size={12}/> Bayar</button>}
            {canUpdate && b.allow_transfer && b.status === 'ACTIVE' && <button type="button" className={btnSmSecondaryCls} onClick={() => setAction({ kind: 'transfer', balance: b })}><ArrowRightLeft size={12}/> Pindahkan</button>}
          </div></td>
        </tr>)}</tbody>
      </table>}
    </SectionCard>}
    {action && <ActionDialog action={action} outletId={selectedOutletId} customers={lists.customers} plans={lists.plans} therapists={lists.therapists}
      onClose={() => setAction(null)} onDone={text => { setAction(null); setMessage(text); setTab('balances'); reload(); }}/>}
  </SpaShell>;
}

function ActionDialog({ action, outletId, customers, plans, therapists, onClose, onDone }: {
  action: Action; outletId: string; customers: SpaCustomer[]; plans: Plan[]; therapists: SpaTherapist[]; onClose: () => void; onDone: (message: string) => void;
}) {
  const [form, setForm] = useState<Form>({ method: 'CASH' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const text = (name: string) => String(form[name] || '').trim();
  const title = action.kind === 'sell' ? 'Jual paket' : action.kind === 'pay' ? 'Bayar paket' : 'Pindahkan paket';

  async function run() {
    if (action.kind === 'sell') {
      await api.post('/spa-wellness/packages/purchase', { outlet_id: outletId, customer_id: text('customer'), package_id: text('plan'), sold_by_therapist_id: text('seller') || null });
      return 'Paket terjual. Catat pembayarannya agar sesi bisa dipakai.';
    }
    const url = '/spa-wellness/packages/' + action.balance.id;
    if (action.kind === 'transfer') {
      await api.post(url + '/transfer', { to_customer_id: text('customer'), reason: text('reason') });
      return 'Paket dipindahkan ke ' + nameOf(customers, text('customer')) + '.';
    }
    const shifts = await api.get<SpaCashShift[]>('/spa-wellness/cash-shifts?outlet_id=' + outletId + '&status=OPEN');
    const mine = shifts.find(s => s.is_mine);
    if (!mine) throw new Error('Buka shift kasir Anda dulu di menu Shift Kasir.');
    const result = await api.post<{ payment_number: string; journal_pending: string | null }>('/spa-wellness/payments', {
      outlet_id: outletId, package_balance_id: action.balance.id, cash_shift_id: mine.id, payment_purpose: 'PACKAGE_PURCHASE',
      lines: [{ method: text('method'), amount: action.balance.purchase_price, gateway_ref: text('method') === 'CASH' ? null : text('reference') }],
    });
    return 'Pembayaran paket ' + result.payment_number + ' tersimpan.' + journalNotice(result);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try { onDone(await run()); } catch (err) { setError(err instanceof Error && err.message ? apiErrorMessage(err, err.message) : 'Tidak dapat disimpan.'); setBusy(false); }
  }

  return <SimpleModal open title={title} onClose={onClose}>
    <form onSubmit={save} style={{ display: 'grid', gap: 14 }}>
      <FeedbackBanner error={error} onClear={() => setError('')}/>
      {action.kind === 'pay' && <p style={{ fontSize: 13 }}>{nameOf(customers, action.balance.customer_id)}, {nameOf(plans, action.balance.package_id)}: <strong>{formatIdr(action.balance.purchase_price)}</strong>, dibayar penuh.</p>}
      {action.kind === 'transfer' && <p style={{ fontSize: 13 }}>{action.balance.remaining_sessions} sesi milik {nameOf(customers, action.balance.customer_id)}.</p>}
      <FieldGrid form={form} patch={next => setForm(f => ({ ...f, ...next }))} fields={action.kind === 'pay' ? [
        { name: 'method', label: 'Cara bayar', type: 'select', required: true, options: [{ value: 'CASH', label: 'Tunai' }, { value: 'QRIS', label: 'QRIS' }] },
        { name: 'reference', label: 'Nomor referensi', required: true, hint: 'Dari notifikasi pembayaran.', when: f => f.method !== 'CASH' },
      ] : action.kind === 'transfer' ? [
        { name: 'customer', label: 'Pelanggan baru', type: 'select', required: true, options: asOptions(customers.filter(c => c.id !== action.balance.customer_id)) },
        { name: 'reason', label: 'Alasan', type: 'textarea', required: true, wide: true },
      ] : [
        { name: 'customer', label: 'Pelanggan', type: 'select', required: true, options: asOptions(customers) },
        { name: 'plan', label: 'Paket', type: 'select', required: true, options: plans.filter(p => p.is_active).map(p => ({ value: p.id, label: p.name + ' · ' + formatIdr(p.package_price) })) },
        { name: 'seller', label: 'Dijual oleh terapis', type: 'select', placeholder: 'Bukan terapis', options: asOptions(therapists) },
      ]}/>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>Batal</button>
        <button disabled={busy} className={btnPrimaryCls}>{busy ? 'Menyimpan…' : title}</button>
      </div>
    </form>
  </SimpleModal>;
}

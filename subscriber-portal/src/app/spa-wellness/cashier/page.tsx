'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, History, Printer, Wallet } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useHotelIdentity } from '@/lib/hotelIdentity';
import { usePerm } from '@/components/PermissionGate';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, FeedbackBanner, SimpleModal, StatusBadge, btnSecondaryCls } from '../components/SpaPrimitives';
import { formatDateTime, formatIdr, SpaOutlet } from '../components/spaTypes';
import { Counter } from './Counter';
import { Receipt } from './posTypes';
import { printReceipt } from './receipt';
import './pos.css';

interface PaymentRow { id: string; payment_number: string; payment_purpose: string; status: string; net_service_amount: number; retail_amount: number; tax_amount: number; service_charge_amount: number; tip_amount: number; total_paid: number; paid_at: string | null }

function PaymentHistory({ outlet, onClose }: { outlet: SpaOutlet; onClose: () => void }) {
  const hotel = useHotelIdentity();
  const [rows, setRows] = useState<PaymentRow[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.get<PaymentRow[]>('/spa-wellness/payments?outlet_id=' + outlet.id)
      .then(list => { if (active) setRows(list); })
      .catch(e => { if (active) setError(apiErrorMessage(e, 'Gagal memuat riwayat pembayaran.')); });
    return () => { active = false; };
  }, [outlet.id]);
  async function reprint(id: string) {
    setError('');
    try { printReceipt(await api.get<Receipt>('/spa-wellness/pos/receipts/' + id), outlet, hotel); }
    catch (e) { setError(apiErrorMessage(e, 'Struk tidak dapat dibuka.')); }
  }
  return <SimpleModal open width={900} title="Riwayat transaksi" onClose={onClose}>
    <FeedbackBanner error={error} onClear={() => setError('')}/>
    {rows && !rows.length && <EmptyState message="Belum ada pembayaran di outlet ini."/>}
    {!!rows?.length && <div style={{ overflowX: 'auto' }}><table className="erp-table erp-table-compact">
      <thead><tr><th>No. bayar</th><th>Rincian</th><th style={{ textAlign: 'right' }}>Total</th><th>Status</th><th>Struk</th></tr></thead>
      <tbody>{rows.map(p => <tr key={p.id}>
        <td><strong>{p.payment_number}</strong><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{formatDateTime(p.paid_at)}</div></td>
        <td style={{ fontSize: 11.5 }}>Jasa {formatIdr(p.net_service_amount)} · Produk {formatIdr(p.retail_amount)} · Pajak &amp; service {formatIdr(p.tax_amount + p.service_charge_amount)} · Tip {formatIdr(p.tip_amount)}</td>
        <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatIdr(p.total_paid)}</td>
        <td><StatusBadge status={p.status}/></td>
        <td><button className="erp-btn-icon" title="Cetak ulang struk" onClick={() => reprint(p.id)}><Printer size={14}/></button></td>
      </tr>)}</tbody>
    </table></div>}
  </SimpleModal>;
}

export default function SpaCashierPage() {
  const { outlets, selectedOutlet, selectedOutletId, selectOutlet, refreshOutlets, loadingOutlets, outletError } = useSpaOutlets();
  const [version, setVersion] = useState(0);
  const [history, setHistory] = useState(false);
  const shifts = usePerm('/spa-wellness/cash-shifts');
  const calendar = usePerm('/spa-wellness/availability');
  return <SpaShell title="POS Spa & Salon" subtitle="Treatment, produk, dan pembayaran dalam satu order" loading={loadingOutlets}
    outlets={outlets} selectedOutletId={selectedOutletId} onSelectOutlet={selectOutlet} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}
    actions={<>
      {calendar.canRead && <Link className={btnSecondaryCls} href="/spa-wellness/availability"><CalendarDays size={14}/> Kalender</Link>}
      {shifts.canRead && <Link className={btnSecondaryCls} href="/spa-wellness/cash-shifts"><Wallet size={14}/> Shift kasir</Link>}
      <button className={btnSecondaryCls} onClick={() => setHistory(true)}><History size={14}/> Riwayat</button>
    </>}>
    <FeedbackBanner error={outletError}/>
    {selectedOutlet && <Counter key={selectedOutletId} outlet={selectedOutlet} version={version}/>}
    {history && selectedOutlet && <PaymentHistory outlet={selectedOutlet} onClose={() => setHistory(false)}/>}
  </SpaShell>;
}

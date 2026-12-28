'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { usePermission } from '@/components/PermissionProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import './CashierShift.css';

const endpoint = '/hotel/cashier/current-shift';

interface PosSession {
  id: string; reference: string; status: string; started_at: string; closed_at: string | null;
  opening_balance: number; cash_sales: number; non_cash_sales: number; cash_in: number; cash_out: number;
  expected_balance: number; counted_balance: number | null; difference: number | null;
}
interface PosReport { source: string; available: boolean; sessions: PosSession[] }
export const CASH_DENOMINATIONS = [100000, 75000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50] as const;
export function countCash(values: Record<string, string>) {
  const counts = Object.fromEntries(CASH_DENOMINATIONS.map(d => [String(d), Number(values[d] || '0')]));
  const total = CASH_DENOMINATIONS.reduce((sum, d) => sum + d * counts[d], 0);
  const valid = Object.values(counts).every(n => Number.isSafeInteger(n) && n >= 0) && Number.isSafeInteger(total) && total <= 9999999999999.99;
  return { counts, total, valid };
}
export interface CashierShift {
  id: string;
  user_name: string;
  business_date: string;
  started_at: string;
  opening_balance: number;
  cash_in: number;
  cash_out: number;
  current_balance: number;
  non_cash: number;
  transaction_count: number;
  closed_at?: string | null;
  payment_breakdown?: { method: string; in: number; out: number; net: number; count: number }[];
  pos_reports?: PosReport[] | null;
  pos_revision?: string | null;
  transactions: { description: string; method: string; amount: number; occurred_at: string }[];
}
export interface ShiftSnapshot { shift: CashierShift | null; as_of: string; shift_required?: boolean; review_key?: string | null }
export const fetchCashierShift = (includeTransactions = true) => api.get<ShiftSnapshot>(endpoint + '?include_transactions=' + includeTransactions);
export const fetchLogoutShift = () => api.get<ShiftSnapshot>('/auth/logout-status');
const money = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 2 }).format(value);
const dateOnly = (value: string) => new Date(value).toLocaleDateString('id-ID');
const timeOnly = (value: string) => new Date(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short' });
const reviewStorageKey = 'anvieo:cashier-shift-reviewed';
export function readShiftReview() {
  try { return window.localStorage.getItem(reviewStorageKey) || ''; } catch { return ''; }
}
export function rememberShiftReview(key: string) {
  // Only non-secret, server-generated session/shift fingerprints persist.
  if (/^[a-f0-9]{64}$/.test(key)) {
    try { window.localStorage.setItem(reviewStorageKey, key); } catch {}
  }
}
function ShiftFields({ snapshot }: { snapshot: ShiftSnapshot }) {
  const s = snapshot.shift;
  if (!s) return null;
  const fields = [
    ['Cashier', s.user_name], ['Start Date', dateOnly(s.started_at)],
    ['Start Time', timeOnly(s.started_at)], ['Opening Balance', money(s.opening_balance)],
    ['Current Balance', money(s.current_balance)], ['As of (waktu lokal)', dateOnly(snapshot.as_of) + ' ' + timeOnly(snapshot.as_of)],
  ];
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '16px 22px' }}>
    {fields.map(([label, value]) => <div key={label}>
      <div className="erp-label" style={{ fontSize: 10 }}>{label}</div>
      <div style={{ fontSize: 12, fontWeight: 700, color: label === 'Current Balance' ? 'var(--brand)' : 'var(--text-main)' }}>{value}</div>
    </div>)}
  </div>;
}

function ShiftInformationDialog({ snapshot, error, onRefresh, onContinue }: {
  snapshot: ShiftSnapshot; error: string; onRefresh: () => Promise<void>; onContinue: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  if (typeof document === 'undefined' || !snapshot.shift) return null;
  return createPortal(<dialog ref={dialogRef} className="erp-modal cashier-shift-dialog" aria-label="Shift Information"
    aria-modal="true" style={{ position: 'fixed', inset: 0, margin: 'auto', padding: 0, width: 520, maxWidth: 'calc(100vw - 40px)', border: '1px solid var(--border)', color: 'var(--text-main)' }}
    onCancel={e => e.preventDefault()}>
    <div className="erp-modal-header">
      <div className="erp-modal-title">Shift Information</div>
      <span style={{ color: 'var(--success)', fontSize: 12, fontWeight: 700 }}>OPEN</span>
    </div>
    <div className="erp-modal-body">
      <ShiftFields snapshot={snapshot} />
      {error && <div role="alert" style={{ marginTop: 12, color: 'var(--danger)', fontSize: 12 }}>{error} (saldo terakhir yang berhasil dimuat)</div>}
    </div>
    <div className="erp-modal-footer">
      <button type="button" className="erp-btn" disabled={refreshing} onClick={async () => {
        setRefreshing(true);
        try { await onRefresh(); } finally { setRefreshing(false); }
      }}>{refreshing ? 'Memuat...' : 'Refresh'}</button>
      <button type="button" className="erp-btn erp-btn-primary" autoFocus disabled={refreshing || !!error} onClick={onContinue}>Lanjut ke Stay View</button>
    </div>
  </dialog>, document.body);
}

export function CashierShiftGate({ children }: { children: React.ReactNode }) {
  const { canCreate, canUpdate, canVoid, canDelete } = usePerm('/hotel/stay-view');
  const { loading: permissionsLoading } = usePermission();
  const legacyRequired = canCreate || canUpdate || canVoid || canDelete;
  const [snapshot, setSnapshot] = useState<ShiftSnapshot | null>(null);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewedShiftKey, setReviewedShiftKey] = useState(readShiftReview);
  const requestSequence = useRef(0);
  const openingPending = useRef(false);
  const refresh = useCallback(async () => {
    if (openingPending.current) return;
    const request = ++requestSequence.current;
    try {
      const data = await fetchCashierShift(false);
      if (request === requestSequence.current) { setSnapshot(data); setError(''); }
    } catch (e) {
      if (request === requestSequence.current) setError(apiErrorMessage(e, 'Gagal memuat informasi shift.'));
    }
  }, []);
  useEffect(() => {
    void refresh();
    const timer = window.setInterval(refresh, 10000);
    window.addEventListener('focus', refresh);
    window.addEventListener('anvieo:cashier-shift-refresh', refresh);
    return () => {
      ++requestSequence.current;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('anvieo:cashier-shift-refresh', refresh);
    };
  }, [refresh]);
  useEffect(() => {
    const syncReview = (event: StorageEvent) => {
      if (event.key === reviewStorageKey) setReviewedShiftKey(readShiftReview());
    };
    window.addEventListener('storage', syncReview);
    return () => window.removeEventListener('storage', syncReview);
  }, []);
  // The server knows the authenticated role and active group assignments.
  // Preserve the old server's guard during a staggered backend rollout.
  const required = snapshot?.shift_required ?? legacyRequired;
  if (permissionsLoading || (!snapshot && !error)) return <LoadingOverlay loading text="Memuat informasi shift..." fullScreen />;
  // Both shift dialogs are independent portals. Acknowledge each active shift
  // once per login and shift; navigating/reloading must not reopen the dialog.
  const activeShift = snapshot?.shift;
  const reviewKey = snapshot?.review_key || activeShift?.id || '';
  return <>
    {children}
    {required && !activeShift && <OpenShiftDialog
      opening={opening} setOpening={setOpening} busy={busy} error={error}
      canOpen={!!snapshot} onRefresh={refresh} onOpen={async () => {
        if (openingPending.current || !snapshot || opening.trim() === '') return;
        openingPending.current = true;
        ++requestSequence.current;
        setBusy(true);
        try { setSnapshot(await api.post<ShiftSnapshot>(endpoint + '/open', { opening_balance: opening })); setError(''); }
        catch (e) { setError(apiErrorMessage(e, 'Shift gagal dibuka.')); }
        finally { openingPending.current = false; setBusy(false); }
      }} />}
    {required && snapshot && activeShift && reviewedShiftKey !== reviewKey && <ShiftInformationDialog
      key={activeShift.id} snapshot={snapshot} error={error} onRefresh={refresh}
      onContinue={() => { rememberShiftReview(reviewKey); setReviewedShiftKey(reviewKey); }} />}
  </>;
}

function OpenShiftDialog({ opening, setOpening, busy, error, canOpen, onRefresh, onOpen }: {
  opening: string; setOpening: (value: string) => void; busy: boolean; error: string;
  canOpen: boolean; onRefresh: () => Promise<void>; onOpen: () => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    // Native modal blocks keyboard and pointer input on the underlying Stay View
    // without introducing an extra layout wrapper around the timeline.
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  if (typeof document === 'undefined') return null;
  return createPortal(<dialog ref={dialogRef} className="erp-modal cashier-shift-dialog" aria-label="Shift Information — Open Shift"
    aria-modal="true" style={{ position: 'fixed', inset: 0, margin: 'auto', padding: 0, width: 480, maxWidth: 'calc(100vw - 40px)', border: '1px solid var(--border)', color: 'var(--text-main)' }}
    onCancel={e => e.preventDefault()}>
    <form onSubmit={e => { e.preventDefault(); void onOpen(); }}>
      <div className="erp-modal-header"><div className="erp-modal-title">Shift Information — Open Shift</div></div>
      <div className="erp-modal-body" style={{ display: 'grid', gap: 14 }}>
        <p style={{ margin: 0, color: 'var(--text-sub)', fontSize: 13 }}>Masukkan jumlah uang tunai yang benar-benar ada di laci kasir sebelum memulai operasional Stay View.</p>
        <label className="erp-field"><span className="erp-label">Opening Balance (Rp)</span>
          <input autoFocus className="erp-input" required type="number" min="0" max="9999999999999.99" step="0.01" placeholder="Masukkan saldo awal, 0 jika kosong" value={opening} disabled={busy} onChange={e => setOpening(e.target.value)} />
        </label>
        {error && <div role="alert" style={{ color: 'var(--danger)' }}>{error}</div>}
      </div>
      <div className="erp-modal-footer" style={{ flexWrap: 'wrap' }}>
        <button type="button" className="erp-btn" disabled={busy} onClick={() => window.location.assign('/dashboard')}>Kembali ke Dashboard</button>
        <button type="button" className="erp-btn" disabled={busy} onClick={onRefresh}>Muat ulang</button>
        <button type="submit" className="erp-btn erp-btn-primary" disabled={busy || !canOpen || opening.trim() === ''}>{busy ? 'Membuka...' : 'Open Shift'}</button>
      </div>
    </form>
  </dialog>, document.body);
}

const dateTime = (value: string) => dateOnly(value) + ' ' + timeOnly(value);
const reportSection: React.CSSProperties = { border: '1px solid var(--border)', borderRadius: 8, padding: 12, minWidth: 0 };
const sectionTitle: React.CSSProperties = { fontSize: 13, fontWeight: 750, margin: '0 0 10px' };
const numeric: React.CSSProperties = { textAlign: 'right', fontVariantNumeric: 'tabular-nums' };
const methodLabel = (method: string) => method.replace(/_/g, ' ').toUpperCase();

function PosReports({ reports }: { reports: PosReport[] | null | undefined }) {
  return <section style={reportSection}>
    <h3 style={sectionTitle}>POS Report</h3>
    <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: '0 0 10px' }}>Rekap seluruh sesi POS milik petugas yang beririsan dengan shift ini. Saldo POS terpisah dari kas Front Desk; sesi POS tidak otomatis ditutup.</p>
    {!reports?.length && <p style={{ fontSize: 12, color: 'var(--text-sub)' }}>Data POS belum tersedia.</p>}
    {reports?.map(report => <div key={report.source} style={{ marginTop: 12 }}>
      <strong style={{ fontSize: 12 }}>{report.source}</strong>
      {!report.available ? <p style={{ margin: '5px 0', fontSize: 12, color: 'var(--text-sub)' }}>Sumber data belum tersedia.</p>
        : !report.sessions.length ? <p style={{ margin: '5px 0', fontSize: 12, color: 'var(--text-sub)' }}>Tidak ada sesi kasir pada periode ini.</p>
        : report.sessions.map(session => <div key={session.id} style={{ marginTop: 8, borderTop: '1px solid var(--border)', paddingTop: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700 }}>{session.reference} · {session.status.toUpperCase()}</div>
          <div style={{ fontSize: 11, color: 'var(--text-sub)', margin: '4px 0 8px' }}>{dateTime(session.started_at)} — {session.closed_at ? dateTime(session.closed_at) : 'Masih aktif'}</div>
          <table className="erp-table"><tbody>
            {([['Opening Balance', session.opening_balance], ['Cash Sales', session.cash_sales], ['Non-Cash / Room Charge', session.non_cash_sales], ['Cash In', session.cash_in], ['Cash Out', -session.cash_out], ['Expected Cash', session.expected_balance], ['Actual Cash', session.counted_balance], ['Difference', session.difference]] as const).map(([label, amount]) =>
              <tr key={label}><td>{label}</td><td style={numeric}>{amount == null ? '—' : money(amount)}</td></tr>)}
          </tbody></table>
        </div>)}
    </div>)}
  </section>;
}

export function CloseCashierShiftDialog({ snapshot, onCancel, onClosed, onRefresh }: {
  snapshot: ShiftSnapshot; onCancel: () => void; onClosed: () => Promise<void>; onRefresh: (next: ShiftSnapshot) => void;
}) {
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const closingPending = useRef(false);
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const s = snapshot.shift;
  const hasShift = !!s;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !hasShift) return;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, [hasShift]);
  if (!s || typeof document === 'undefined') return null;
  const { total, counts, valid } = countCash(quantities);
  const diff = valid ? Number((total - s.current_balance).toFixed(2)) : null;
  const canClose = !busy && confirmed && valid && !!s.pos_revision && (diff === 0 || !!note.trim());
  return createPortal(<dialog ref={dialogRef} className="erp-modal cashier-shift-dialog" aria-modal="true" aria-label="Cashier Report"
    style={{ position: 'fixed', inset: 0, margin: 'auto', padding: 0, width: 1100, maxWidth: '96vw', maxHeight: '92vh', border: '1px solid var(--border)', color: 'var(--text-main)' }}
    onCancel={e => { e.preventDefault(); if (!busy) onCancel(); }}>
    <form style={{ maxHeight: '92vh', minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }} onSubmit={async e => {
      e.preventDefault();
      if (closingPending.current || !canClose) return;
      closingPending.current = true;
      setBusy(true); setError('');
      try {
        await api.post(endpoint + '/close', { shift_id: s.id, counted_balance: total, cash_count: counts, pos_revision: s.pos_revision, expected_balance: s.current_balance, expected_transaction_count: s.transaction_count, note });
        await onClosed();
      } catch (e) {
        setConfirmed(false);
        setError(apiErrorMessage(e, 'Close Shift gagal. Anda belum logout.'));
        try { onRefresh(await fetchCashierShift()); } catch { /* show original failure */ }
      } finally { closingPending.current = false; setBusy(false); }
    }}>
      <div className="erp-modal-header"><div className="erp-modal-title">Cashier Report — Close Shift</div></div>
      <div className="erp-modal-body" style={{ display: 'grid', gap: 12, minHeight: 0, overflowY: 'auto' }}>
        <section style={{ ...reportSection, display: 'flex', flexWrap: 'wrap', gap: '10px 28px' }}>
          {[
            ['Cashier', s.user_name], ['Business Date (Shift In)', s.business_date], ['Shift In', dateTime(s.started_at)],
            ['Shift Out (waktu laporan)', dateTime(s.closed_at || snapshot.as_of)], ['Transactions', String(s.transaction_count)],
          ].map(([label, value]) => <div key={label}><div className="erp-label">{label}</div><strong style={{ fontSize: 13 }}>{value}</strong></div>)}
        </section>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%, 380px),1fr))', gap: 12, alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: 12, minWidth: 0 }}>
            <section style={reportSection}>
              <h3 style={sectionTitle}>Front Desk — Shift Summary</h3>
              <table className="erp-table"><tbody>
                {([['Opening Balance', s.opening_balance], ['Cash In', s.cash_in], ['Cash Out', -s.cash_out], ['Expected Cash / Current Balance', s.current_balance], ['Net Non-Cash', s.non_cash]] as const).map(([label, amount]) =>
                <tr key={label} style={label.startsWith('Expected') ? { background: 'var(--surface-2)' } : undefined}><td>{label}</td><td style={{ ...numeric, fontWeight: 700 }}>{money(amount)}</td></tr>)}
              </tbody></table>
              <h3 style={{ ...sectionTitle, marginTop: 14 }}>Payment Summary</h3>
              {s.payment_breakdown?.length ? <div style={{ overflowX: 'auto' }}><table className="erp-table"><thead><tr><th>Method</th><th style={numeric}>In</th><th style={numeric}>Out</th><th style={numeric}>Net</th></tr></thead><tbody>
                {s.payment_breakdown.map(r => <tr key={r.method}><td>{methodLabel(r.method)}</td><td style={numeric}>{money(r.in)}</td><td style={numeric}>{money(r.out)}</td><td style={numeric}>{money(r.net)}</td></tr>)}
              </tbody></table></div> : <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Tidak ada mutasi pembayaran.</div>}
              <details style={{ marginTop: 12 }}><summary style={{ cursor: 'pointer', fontSize: 12 }}>Detail mutasi ({s.transaction_count})</summary>
                <div style={{ maxHeight: 250, overflow: 'auto' }}><table className="erp-table"><thead><tr><th>Waktu</th><th>Transaksi</th><th>Metode</th><th>Jumlah</th></tr></thead><tbody>
                  {s.transactions.map((tx, i) => <tr key={i}><td>{dateTime(tx.occurred_at)}</td><td>{tx.description}</td><td>{methodLabel(tx.method)}</td><td style={numeric}>{money(tx.amount)}</td></tr>)}
                </tbody></table></div>
              </details>
            </section>
            <PosReports reports={s.pos_reports} />
          </div>
          <section style={reportSection}>
            <h3 style={sectionTitle}>Cash Count (IDR)</h3>
            <p style={{ color: 'var(--text-sub)', fontSize: 12, margin: '0 0 10px' }}>Masukkan jumlah lembar/koin di laci Front Desk untuk setiap pecahan. Kolom kosong dihitung 0.</p>
            <table className="erp-table"><thead><tr><th>Denomination</th><th style={numeric}>Qty</th><th style={numeric}>Subtotal</th></tr></thead><tbody>
              {CASH_DENOMINATIONS.map(denom => <tr key={denom}>
                <td>{money(denom)}</td><td style={{ width: 98 }}><input className="erp-input" aria-label={'Jumlah pecahan ' + denom} type="number" inputMode="numeric" min="0" max="9999999999999" step="1" disabled={busy} value={quantities[denom] || ''} placeholder="0" style={{ width: '100%', textAlign: 'right', minHeight: 28, padding: '3px 8px' }} onChange={e => { setQuantities(prev => ({ ...prev, [denom]: e.target.value })); setConfirmed(false); }} /></td>
                <td style={numeric}>{Number.isFinite(counts[denom]) ? money(denom * counts[denom]) : '—'}</td>
              </tr>)}
            </tbody><tfoot><tr><td colSpan={2}><strong>Actual Closing Balance</strong></td><td style={numeric}><strong>{valid ? money(total) : '—'}</strong></td></tr>
              <tr><td colSpan={2}><strong>Difference</strong></td><td style={{ ...numeric, color: diff === 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 750 }}>{diff === null ? '—' : money(diff)}</td></tr>
            </tfoot></table>
            {!valid && <div role="alert" style={{ color: 'var(--danger)', fontSize: 12 }}>Jumlah pecahan harus bilangan bulat non-negatif dan total dalam batas nominal.</div>}
            <label className="erp-field" style={{ marginTop: 12 }}><span className="erp-label">Keterangan {diff ? '(wajib jika selisih)' : '(opsional)'}</span><textarea className="erp-textarea" rows={2} maxLength={1000} required={!!diff} value={note} onChange={e => setNote(e.target.value)} disabled={busy} /></label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12, marginTop: 12 }}><input type="checkbox" checked={confirmed} disabled={busy || !valid} onChange={e => setConfirmed(e.target.checked)} /> Saya sudah menghitung seluruh kas fisik Front Desk dan meninjau laporan shift.</label>
          </section>
        </div>
        {error && <div role="alert" style={{ color: 'var(--danger)' }}>{error}</div>}
      </div>
      <div className="erp-modal-footer" style={{ flexShrink: 0 }}>
        <button type="button" className="erp-btn" disabled={busy} onClick={onCancel}>Batal</button>
        <button type="button" className="erp-btn" disabled={busy} onClick={async () => {
          setBusy(true); setConfirmed(false);
          try { onRefresh(await fetchCashierShift()); setError(''); } catch (e) { setError(apiErrorMessage(e, 'Gagal memuat saldo.')); } finally { setBusy(false); }
        }}>Refresh</button>
        <button className="erp-btn erp-btn-primary" type="submit" disabled={!canClose}>{busy ? 'Memproses...' : 'Close Shift & Logout'}</button>
      </div>
    </form>
  </dialog>, document.body);
}

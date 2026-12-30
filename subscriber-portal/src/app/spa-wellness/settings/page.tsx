'use client';

import { useEffect, useState } from 'react';
import { Building2, Check, Save, Settings, ShieldAlert, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { useBranches } from '@/components/BranchField';
import { Code, CrudPanel, Field, FieldGrid, Form, Sub, Tabs, formValues, rowForm } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, FeedbackBanner, SectionCard, SimpleModal, StatusBadge, btnDangerCls, btnPrimaryCls, btnSecondaryCls, btnSmDangerCls, btnSmPrimaryCls, inputCls } from '../components/SpaPrimitives';
import { SpaOutlet, formatDateTime } from '../components/spaTypes';

interface Approval { id: string; change_type: string; proposed_changes: Record<string, unknown>; effective_from_date: string | null; status: string; reason: string | null }
interface Emergency { id: string; actor_label: string; reason: string; session_expires_at: string | null }
type Hours = Record<string, { open: string | null; close: string | null } | null>;

const menu = '/spa-wellness/settings';
const days = [['mon', 'Senin'], ['tue', 'Selasa'], ['wed', 'Rabu'], ['thu', 'Kamis'], ['fri', 'Jumat'], ['sat', 'Sabtu'], ['sun', 'Minggu']];
const zones = [{ value: 'Asia/Jakarta', label: 'WIB' }, { value: 'Asia/Makassar', label: 'WITA' }, { value: 'Asia/Jayapura', label: 'WIT' }];
const groups: { title: string; fields: Field[] }[] = [
  { title: 'Pajak dan pembayaran', fields: [
    { name: 'tax_rate', label: 'Pajak PB1 (%)', type: 'percent', required: true },
    { name: 'service_charge_rate', label: 'Service charge (%)', type: 'percent', required: true },
    { name: 'tax_inclusive', label: 'Harga sudah termasuk pajak', type: 'checkbox' },
    { name: 'enabled_payment_methods', label: 'Cara bayar yang diterima', type: 'multi', options: [
      { value: 'CASH', label: 'Tunai' }, { value: 'QRIS', label: 'QRIS' }, { value: 'ROOM_FOLIO', label: 'Tagih ke kamar' }, { value: 'CARD', label: 'Kartu' }, { value: 'TRANSFER', label: 'Transfer' }] },
  ] },
  { title: 'Booking', fields: [
    { name: 'same_day_booking_cutoff_minutes', label: 'Pesan paling lambat (menit sebelumnya)', type: 'number', step: 1, required: true, hint: 'Lebih mendadak dari ini perlu alasan.' },
    { name: 'noshow_default_forfeit_percent', label: 'Hangus bila tidak datang (%)', type: 'percent', required: true },
    { name: 'default_buffer_minutes', label: 'Jeda antar treatment (menit)', type: 'number', step: 5, required: true },
    { name: 'retail_refund_days', label: 'Batas retur produk (hari)', type: 'number', step: 1, required: true },
  ] },
  { title: 'Komisi dan pencairan', fields: [
    { name: 'commission_hold_days', label: 'Komisi ditahan (hari)', type: 'number', step: 1, required: true },
    { name: 'min_payout_threshold', label: 'Pencairan minimal (Rp)', type: 'number', required: true },
    { name: 'pair_primary_ratio', label: 'Bagian terapis utama (%)', type: 'percent', required: true },
    { name: 'pair_companion_ratio', label: 'Bagian terapis pendamping (%)', type: 'percent', required: true, hint: 'Jumlah keduanya harus 100%.' },
    { name: 'compensation_fixed_commission', label: 'Komisi sesi kompensasi (Rp)', type: 'number', required: true },
    { name: 'training_fixed_commission', label: 'Komisi sesi training (Rp)', type: 'number', required: true },
    { name: 'event_min_fixed_rate', label: 'Komisi minimal event (Rp)', type: 'number', required: true },
    { name: 'promo_pusat_commission_on_gross', label: 'Promo pusat: komisi dari harga sebelum diskon', type: 'checkbox' },
  ] },
  { title: 'Paket', fields: [
    { name: 'package_sales_commission_pct', label: 'Komisi penjualan paket (%)', type: 'percent', required: true },
    { name: 'package_total_commission_cap_pct', label: 'Batas total komisi paket (%)', type: 'percent', required: true },
    { name: 'allow_package_transfer', label: 'Paket boleh dipindahkan ke pelanggan lain', type: 'checkbox' },
    { name: 'allow_package_cross_outlet', label: 'Paket boleh dipakai di outlet lain', type: 'checkbox' },
  ] },
  { title: 'Pemakaian bahan', fields: [
    { name: 'default_tolerance_regular_pct', label: 'Toleransi bahan biasa (%)', type: 'percent', required: true },
    { name: 'default_tolerance_expensive_pct', label: 'Toleransi bahan mahal (%)', type: 'percent', required: true },
    { name: 'variance_second_threshold_pct', label: 'Selisih yang memicu pemeriksaan (%)', type: 'percent', required: true },
  ] },
];
const policyFields = groups.flatMap(g => g.fields);

function HoursInput({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const hours = JSON.parse(value || '{}') as Hours;
  const set = (day: string, next: Hours[string]) => onChange(JSON.stringify({ ...hours, [day]: next }));
  return <div style={{ display: 'grid', gap: 6 }}>{days.map(([key, label]) => {
    const day = hours[key];
    const open = Boolean(day?.open);
    return <div key={key} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <label style={{ display: 'flex', gap: 6, width: 110, fontSize: 12.5 }}><input type="checkbox" checked={open} onChange={e => set(key, e.target.checked ? { open: '09:00', close: '21:00' } : { open: null, close: null })}/> {label}</label>
      {open ? <>
        <input type="time" required aria-label={'Buka ' + label} className={inputCls} style={{ width: 120 }} value={day?.open || ''} onChange={e => set(key, { open: e.target.value, close: day?.close || '' })}/>
        <span>–</span>
        <input type="time" required aria-label={'Tutup ' + label} className={inputCls} style={{ width: 120 }} value={day?.close || ''} onChange={e => set(key, { open: day?.open || '', close: e.target.value })}/>
      </> : <span className="erp-hint">Tutup</span>}
    </div>;
  })}</div>;
}

export default function SpaSettingsPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [tab, setTab] = useState('policy');
  const [version, setVersion] = useState(0);
  const branches = useBranches();
  return <SpaShell title="Pengaturan spa" subtitle="Outlet, pajak, komisi, dan aturan booking" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={selectOutlet} onRefreshOutlets={refreshOutlets} onRefreshPage={() => setVersion(v => v + 1)}>
    <Tabs value={tab} onChange={setTab} tabs={[{ value: 'policy', label: 'Kebijakan outlet' }, { value: 'outlets', label: 'Outlet' }, { value: 'control', label: 'Persetujuan dan akses darurat' }]}/>
    {selectedOutletId && tab === 'policy' && <Policy key={selectedOutletId + version} outletId={selectedOutletId}/>}
    {tab === 'outlets' && <CrudPanel<SpaOutlet & { is_active: boolean; branch_id: string | null; operating_hours: Hours }> resource="outlets" menu={menu} noun="Outlet" title="Daftar outlet" icon={<Building2 size={14}/>}
      version={version} onChanged={refreshOutlets}
      defaults={{ timezone: 'Asia/Jakarta', operating_hours: JSON.stringify(Object.fromEntries(days.map(([d]) => [d, { open: '09:00', close: '21:00' }]))) }}
      fields={[
        { name: 'code', label: 'Kode', required: true },
        { name: 'name', label: 'Nama outlet', required: true },
        { name: 'phone', label: 'Telepon', type: 'tel' },
        { name: 'timezone', label: 'Zona waktu', type: 'select', required: true, options: zones },
        { name: 'branch_id', label: 'Cabang', type: 'select', options: branches.map(b => ({ value: b.id, label: b.name })), hint: 'Menentukan cabang pendapatan spa di laba rugi.' },
        { name: 'address', label: 'Alamat', wide: true },
        { name: 'qris_merchant_id', label: 'Merchant ID QRIS' },
        { name: 'settlement_bank_account', label: 'Rekening penerimaan' },
        { name: 'is_default', label: 'Outlet utama', type: 'checkbox' },
        { name: 'operating_hours', label: 'Jam buka', wide: true, format: v => JSON.stringify(v || {}), parse: v => JSON.parse(v || '{}'),
          render: (form, patch) => <HoursInput value={String(form.operating_hours || '')} onChange={next => patch({ operating_hours: next })}/> },
      ]}
      columns={[
        { label: 'Outlet', render: o => <><strong>{o.name}</strong> {o.is_default && <span className="chip chip-info">Utama</span>}<Sub><Code>{o.code}</Code>{o.phone && ' · ' + o.phone}</Sub></> },
        { label: 'Cabang', render: o => branches.find(b => b.id === o.branch_id)?.name || 'Belum ditentukan' },
        { label: 'Alamat', render: o => o.address || '-' },
        { label: 'Jam buka', render: o => { const open = days.filter(([d]) => o.operating_hours?.[d]?.open); return open.length ? <>{o.operating_hours[open[0][0]]?.open} – {o.operating_hours[open[0][0]]?.close}<Sub>{open.length} hari seminggu</Sub></> : 'Belum diisi'; } },
        { label: 'Zona waktu', render: o => zones.find(z => z.value === o.timezone)?.label || o.timezone },
      ]}/>}
    {selectedOutletId && tab === 'control' && <Control key={selectedOutletId + version} outletId={selectedOutletId}/>}
  </SpaShell>;
}

function Policy({ outletId }: { outletId: string }) {
  const { canUpdate } = usePerm(menu);
  const [form, setForm] = useState<Form | null>(null);
  const [before, setBefore] = useState<Form>({});
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const url = '/spa-wellness/outlets/' + outletId + '/settings';

  useEffect(() => {
    let active = true;
    api.get<Record<string, unknown>>(url).then(data => { if (active) { const values = rowForm(policyFields, data, ''); setForm(values); setBefore(values); } })
      .catch(e => { if (active) setError(apiErrorMessage(e, 'Kebijakan tidak dapat dimuat.')); });
    return () => { active = false; };
  }, [url]);

  const changed = form ? formValues(policyFields, form, '', before) : {};
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !form) return;
    setBusy(true);
    try {
      const values = rowForm(policyFields, await api.patch<Record<string, unknown>>(url, { ...changed, reason: reason.trim() }), '');
      setForm(values); setBefore(values); setReason(''); setError(''); setDone('Kebijakan disimpan dan berlaku untuk transaksi berikutnya.');
    } catch (err) { setError(apiErrorMessage(err, 'Kebijakan tidak dapat disimpan.')); }
    setBusy(false);
  }

  return <form onSubmit={save} style={{ display: 'grid', gap: 14 }}>
    <LoadingOverlay loading={!form && !error}/>
    <FeedbackBanner error={error} success={done} onClear={() => { setError(''); setDone(''); }}/>
    {form && <fieldset disabled={!canUpdate} style={{ display: 'grid', gap: 14, border: 0, minWidth: 0 }}>
      {groups.map(g => <SectionCard key={g.title} title={g.title} icon={<Settings size={14}/>}><FieldGrid fields={g.fields} form={form} patch={next => setForm(f => ({ ...f, ...next }))} editing/></SectionCard>)}
    </fieldset>}
    {form && canUpdate && <div className="erp-card" style={{ padding: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
      <input required aria-label="Alasan perubahan" placeholder="Alasan perubahan (tercatat di audit)" className={inputCls} style={{ flex: '1 1 260px' }} value={reason} onChange={e => setReason(e.target.value)}/>
      <button disabled={busy || !Object.keys(changed).length || !reason.trim()} className={btnPrimaryCls}><Save size={14}/> Simpan {Object.keys(changed).length || ''} perubahan</button>
    </div>}
  </form>;
}

function Control({ outletId }: { outletId: string }) {
  const { canCreate, canUpdate } = usePerm(menu);
  const [approvals, setApprovals] = useState<Approval[] | null>(null);
  const [logs, setLogs] = useState<Emergency[]>([]);
  const [round, setRound] = useState(0);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.get<Approval[]>('/spa-wellness/settings/approvals?outlet_id=' + outletId), api.get<Emergency[]>('/spa-wellness/break-glass?outlet_id=' + outletId)])
      .then(([a, b]) => { if (active) { setApprovals(a); setLogs(b); } })
      .catch(e => { if (active) { setApprovals([]); setError(apiErrorMessage(e, 'Data tidak dapat dimuat.')); } });
    return () => { active = false; };
  }, [outletId, round]);

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    try { await action(); setForm(null); setError(''); setDone(message); setRound(n => n + 1); } catch (e) { setError(apiErrorMessage(e, 'Tidak dapat disimpan.')); }
    setBusy(false);
  }

  return <div style={{ display: 'grid', gap: 14 }}>
    <LoadingOverlay loading={!approvals}/>
    <FeedbackBanner error={error} success={done} onClear={() => { setError(''); setDone(''); }}/>
    <SectionCard title={'Permintaan perubahan (' + (approvals?.length || 0) + ')'} subtitle="Diputuskan oleh orang yang bukan pengajunya" icon={<Check size={14}/>} flushTable>
      {!approvals?.length ? <EmptyState message="Tidak ada permintaan perubahan."/> : <table className="erp-table"><tbody>{approvals.map(a => <tr key={a.id}>
        <td><strong>{Object.keys(a.proposed_changes || {}).map(k => policyFields.find(f => f.name === k)?.label || k).join(', ') || a.change_type}</strong><Sub>{a.reason || 'Tanpa keterangan'}</Sub></td>
        <td style={{ textAlign: 'center' }}><StatusBadge status={a.status}/></td>
        <td><div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>{canUpdate && a.status === 'PENDING' && [true, false].map(approve => <button key={String(approve)} type="button" disabled={busy}
          className={approve ? btnSmPrimaryCls : btnSmDangerCls} onClick={() => run(() => api.post('/spa-wellness/settings/approvals/' + a.id + '/decide', { approve }), approve ? 'Perubahan disetujui.' : 'Perubahan ditolak.')}>
          {approve ? <><Check size={12}/> Setujui</> : <><X size={12}/> Tolak</>}</button>)}</div></td>
      </tr>)}</tbody></table>}
    </SectionCard>
    <SectionCard title={'Akses darurat (' + logs.length + ')'} subtitle="Catatan pemakaian akses di luar prosedur. Tidak bisa diubah atau dihapus." icon={<ShieldAlert size={14}/>} flushTable
      action={canCreate && <button type="button" className={btnDangerCls} onClick={() => setForm({})}><ShieldAlert size={14}/> Catat akses darurat</button>}>
      {!logs.length ? <EmptyState message="Belum ada akses darurat."/> : <table className="erp-table"><tbody>{logs.map(b => <tr key={b.id}>
        <td><strong>{b.actor_label}</strong><Sub>{b.reason}</Sub></td><td style={{ textAlign: 'right' }}>sampai {formatDateTime(b.session_expires_at)}</td></tr>)}</tbody></table>}
    </SectionCard>
    <SimpleModal open={form !== null} title="Catat akses darurat" onClose={() => setForm(null)}>
      {form && <form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); run(() => api.post('/spa-wellness/security/break-glass', {
        outlet_id: outletId, actor_label: String(form.actor).trim(), reason: String(form.reason).trim(), notified_recipients: [String(form.first).trim(), String(form.second).trim()],
      }), 'Akses darurat tercatat.'); }}>
        <FeedbackBanner error={error} onClear={() => setError('')}/>
        <FieldGrid form={form} patch={next => setForm(f => ({ ...f, ...next }))} fields={[
          { name: 'actor', label: 'Siapa yang memakai akses', required: true, wide: true },
          { name: 'first', label: 'Orang pertama yang diberi tahu', required: true },
          { name: 'second', label: 'Orang kedua yang diberi tahu', required: true, hint: 'Aplikasi hanya mencatat; hubungi mereka sendiri.' },
          { name: 'reason', label: 'Alasan darurat', type: 'textarea', required: true, wide: true },
        ]}/>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button type="button" className={btnSecondaryCls} onClick={() => setForm(null)}>Batal</button>
          <button disabled={busy} className={btnDangerCls}>Catat</button></div>
      </form>}
    </SimpleModal>
  </div>;
}

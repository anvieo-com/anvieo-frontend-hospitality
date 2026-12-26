'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, type ConsolidationInvitation, type Elimination } from '@/lib/accountingApi';
import { apiErrorMessage } from '@/lib/api';
import { fmtCurrency } from '@/lib/styles';
import { usePerm } from '@/components/PermissionGate';
import { usePermission } from '@/components/PermissionProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import { todayJakarta, useFinanceAction } from '../useFinanceAction';

interface Member { id: string; tenant_id: string; tenant_name: string; tenant_code: string; ownership_percentage: string; status: ConsolidationInvitation['status'] }
interface Group { id: string; code: string; name: string; reporting_currency: string; parent_tenant_id: string; members: Member[] }
interface ReportRow { account_code: string; account_name: string; values: Record<string, string>; elimination: number; total: string }
interface Report { title: string; waiting: string[]; rows: ReportRow[]; totals: [string, string][]; balanced: boolean }

const memberStatus = { pending: 'Menunggu persetujuan', accepted: 'Disetujui', declined: 'Ditolak', revoked: 'Akses dicabut' };
const difference = (total: string, values: Record<string, string>) => Number(total) - Object.values(values).reduce((sum, value) => sum + Number(value), 0);
type Dialog = 'group' | 'member' | 'elimination' | null;

export default function ConsolidationPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/finance/consolidation');
  const { isAdmin } = usePermission();
  const canChange = canCreate || canUpdate;
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupId, setGroupId] = useState('');
  const [invitations, setInvitations] = useState<ConsolidationInvitation[]>([]);
  const [eliminations, setEliminations] = useState<Elimination[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [view, setView] = useState<'balance' | 'income'>('balance');
  const [start, setStart] = useState(() => `${todayJakarta().slice(0, 4)}-01-01`);
  const [end, setEnd] = useState(todayJakarta);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const { busy, error, notice, run, setError } = useFinanceAction();
  const group = groups.find(item => item.id === groupId);

  const loadGroups = useCallback(async () => {
    try {
      const [list, received] = await Promise.all([api.listHoldingGroups() as Promise<Group[]>, api.listConsolidationInvitations()]);
      setGroups(list);
      setInvitations(received);
      setGroupId(current => (list.some(item => item.id === current) ? current : list[0]?.id ?? ''));
      if (!list.length) setLoading(false);
    } catch (err) {
      setLoadError(apiErrorMessage(err, 'Data grup gagal dimuat.'));
      setLoading(false);
    }
  }, []);

  const loadReport = useCallback(async () => {
    if (!groupId || !end || !start) return;
    setLoading(true);
    setLoadError('');
    try {
      const entries = api.listEliminations(groupId);
      if (view === 'balance') {
        const data = await api.getConsolidatedBalanceSheet(groupId, end);
        setReport({
          title: `Neraca konsolidasian per ${data.as_of_date}`, waiting: data.waiting_members, balanced: data.is_balanced,
          rows: data.lines.map((line: Record<string, never>) => ({
            account_code: line.account_code, account_name: line.account_name, values: line.subsidiary_balances,
            elimination: difference(line.consolidated_balance, line.subsidiary_balances), total: line.consolidated_balance,
          })),
          totals: [
            ['Total aset', data.total_assets], ['Total kewajiban dan ekuitas', data.total_liabilities_and_equity],
            ['Bagian pemegang saham nonpengendali', data.noncontrolling_interest],
          ],
        });
      } else {
        const data = await api.getConsolidatedIncomeStatement(groupId, start, end);
        setReport({
          title: `Laba rugi konsolidasian ${data.start_date} s/d ${data.end_date}`, waiting: data.waiting_members, balanced: true,
          rows: data.lines.map((line: Record<string, never>) => ({
            account_code: line.account_code, account_name: line.account_name, values: line.subsidiary_amounts,
            elimination: difference(line.consolidated_amount, line.subsidiary_amounts), total: line.consolidated_amount,
          })),
          totals: [
            ['Pendapatan', data.total_revenue], ['Laba kotor', data.gross_profit], ['Laba bersih grup', data.net_income],
            ['Bagian induk', data.net_income_parent], ['Bagian nonpengendali', data.net_income_noncontrolling],
          ],
        });
      }
      setEliminations(await entries);
    } catch (err) {
      setReport(null);
      setLoadError(apiErrorMessage(err, 'Laporan grup gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [groupId, view, start, end]);

  useEffect(() => { void loadGroups(); }, [loadGroups]);
  useEffect(() => { void loadReport(); }, [loadReport]);

  function open(next: Dialog) {
    setError('');
    setForm(next === 'elimination' ? { elimination_date: end } : next === 'member' ? { ownership_percentage: '100' } : {});
    setDialog(next);
  }

  async function act(action: () => Promise<string>, fallback: string) {
    if (!await run(action, fallback)) return;
    setDialog(null);
    await loadGroups();
    await loadReport();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (dialog === 'group') {
      void act(async () => { await api.createHoldingGroup({ code: form.code, name: form.name, reporting_currency: 'IDR' }); return `Grup ${form.name} dibuat.`; }, 'Grup gagal dibuat.');
    } else if (dialog === 'member') {
      void act(async () => {
        const member: Member = await api.addHoldingMember(groupId, { tenant_code: form.tenant_code.trim(), ownership_percentage: form.ownership_percentage });
        return `Undangan ke ${member.tenant_name} terkirim. Laporannya terbaca setelah admin perusahaan itu menyetujui.`;
      }, 'Undangan gagal dikirim.');
    } else {
      void act(async () => {
        await api.createElimination(groupId, {
          elimination_date: form.elimination_date, description: form.description, amount: form.amount,
          debit_account_code: form.debit_account_code.trim(), credit_account_code: form.credit_account_code.trim(),
        });
        return 'Eliminasi tersimpan.';
      }, 'Eliminasi gagal disimpan.');
    }
  }

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="erp-field"><span className="erp-label">{label}</span>
      <input required className="erp-input" value={form[name] ?? ''} onChange={e => setForm({ ...form, [name]: e.target.value })} {...props} /></label>
  );
  const accepted = group?.members.filter(member => member.status === 'accepted') ?? [];
  const received = invitations.filter(item => ['pending', 'accepted'].includes(item.status));

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan grup…" />
      <header className="erp-topbar">
        <div>
          <h1 className="erp-topbar-title">Laporan Grup Perusahaan</h1>
          <p className="erp-topbar-sub">Menggabungkan laporan perusahaan yang sudah memberi izin membaca pembukuannya.</p>
        </div>
        {canChange && <div className="flex flex-wrap gap-2">
          {group && <button type="button" className="erp-btn" onClick={() => open('member')}>Undang perusahaan</button>}
          <button type="button" className={`erp-btn ${group ? '' : 'erp-btn-primary'}`} onClick={() => open('group')}>Buat grup</button>
        </div>}
      </header>
      <div className="erp-scroll flex flex-col gap-4">
        {(loadError || (!dialog && error)) && <p role="alert">{loadError || error}</p>}
        {notice && <p role="status">{notice}</p>}

        {received.length > 0 && <section className="erp-card" aria-labelledby="received-invitations">
          <h2 id="received-invitations" className="p-4! font-semibold">Permintaan membaca laporan perusahaan ini</h2>
          <table className="erp-table"><thead><tr><th>Perusahaan induk</th><th>Grup</th><th className="text-right">Kepemilikan</th><th>Status</th><th>Keputusan</th></tr></thead>
            <tbody>{received.map(item => <tr key={item.id}>
              <td>{item.parent_name}</td><td>{item.group_name}</td><td className="text-right">{Number(item.ownership_percentage)}%</td><td>{memberStatus[item.status]}</td>
              <td>{!isAdmin ? 'Diputuskan admin perusahaan' : item.status === 'pending' ? <span className="flex flex-wrap gap-2">
                <button type="button" className="erp-btn erp-btn-sm erp-btn-primary" disabled={busy} onClick={() => {
                  if (window.confirm(`Izinkan ${item.parent_name} membaca neraca dan laba rugi perusahaan ini?`)) void act(async () => { await api.decideConsolidationInvitation(item.id, 'accept'); return 'Izin diberikan.'; }, 'Izin gagal disimpan.');
                }}>Setujui</button>
                <button type="button" className="erp-btn erp-btn-sm" disabled={busy} onClick={() => void act(async () => { await api.decideConsolidationInvitation(item.id, 'decline'); return 'Permintaan ditolak.'; }, 'Keputusan gagal disimpan.')}>Tolak</button>
              </span> : <button type="button" className="erp-btn erp-btn-sm" disabled={busy} onClick={() => void act(async () => { await api.decideConsolidationInvitation(item.id, 'revoke'); return 'Izin dicabut.'; }, 'Izin gagal dicabut.')}>Cabut izin</button>}</td>
            </tr>)}</tbody></table>
        </section>}

        {!group ? !loading && <p className="erp-hint">Belum ada grup. Buat grup untuk menggabungkan laporan beberapa perusahaan.</p> : <>
          <div className="erp-form-row">
            {groups.length > 1 && <label className="erp-field"><span className="erp-label">Grup</span><select className="erp-select" value={groupId} onChange={e => setGroupId(e.target.value)}>
              {groups.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>}
            <label className="erp-field"><span className="erp-label">Laporan</span><select className="erp-select" value={view} onChange={e => setView(e.target.value as typeof view)}>
              <option value="balance">Neraca</option><option value="income">Laba rugi</option></select></label>
            {view === 'income' && <label className="erp-field"><span className="erp-label">Dari tanggal</span><input type="date" className="erp-input" value={start} onChange={e => setStart(e.target.value)} /></label>}
            <label className="erp-field"><span className="erp-label">{view === 'income' ? 'Sampai tanggal' : 'Per tanggal'}</span><input type="date" className="erp-input" value={end} onChange={e => setEnd(e.target.value)} /></label>
          </div>

          <section className="erp-card" aria-labelledby="group-members">
            <h2 id="group-members" className="p-4! font-semibold">Perusahaan dalam {group.name}</h2>
            <table className="erp-table"><thead><tr><th>Perusahaan</th><th>Kode</th><th className="text-right">Kepemilikan</th><th>Status</th>{canDelete && <th>Aksi</th>}</tr></thead>
              <tbody>{group.members.map(member => <tr key={member.id}>
                <td>{member.tenant_name}</td><td>{member.tenant_code}</td><td className="text-right">{Number(member.ownership_percentage)}%</td>
                <td>{member.tenant_id === group.parent_tenant_id ? 'Induk' : memberStatus[member.status]}</td>
                {canDelete && <td>{member.tenant_id === group.parent_tenant_id ? '—' : <button type="button" className="erp-btn erp-btn-sm" disabled={busy} onClick={() => {
                  if (window.confirm(`Keluarkan ${member.tenant_name} dari grup?`)) void act(async () => { await api.removeHoldingMember(group.id, member.tenant_id); return `${member.tenant_name} dikeluarkan dari grup.`; }, 'Perusahaan gagal dikeluarkan.');
                }}>Keluarkan</button>}</td>}
              </tr>)}</tbody></table>
          </section>

          {report && <section className="erp-card" aria-labelledby="group-report">
            <div className="p-4!">
              <h2 id="group-report" className="font-semibold">{report.title}</h2>
              {report.waiting.length > 0 && <p className="erp-topbar-sub">Belum termasuk {report.waiting.join(', ')} karena belum ada izinnya. Eliminasi dengan perusahaan itu perlu diperiksa ulang.</p>}
              {!report.balanced && <p role="alert">Neraca gabungan belum seimbang. Periksa eliminasi dan neraca tiap perusahaan.</p>}
            </div>
            <div className="erp-grid-scroll"><table className="erp-table">
              <thead><tr><th>Akun</th>{accepted.map(member => <th key={member.id} className="text-right">{member.tenant_name}</th>)}<th className="text-right">Eliminasi</th><th className="text-right">Gabungan</th></tr></thead>
              <tbody>
                {!report.rows.length && <tr><td colSpan={accepted.length + 3}>Belum ada saldo pada tanggal ini.</td></tr>}
                {report.rows.map(row => <tr key={row.account_code}>
                  <td>{row.account_code} · {row.account_name}</td>
                  {accepted.map(member => <td key={member.id} className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(row.values[member.tenant_code] ?? 0)}</td>)}
                  <td className="text-right tabular-nums whitespace-nowrap">{row.elimination ? fmtCurrency(row.elimination) : '—'}</td>
                  <td className="text-right tabular-nums whitespace-nowrap font-semibold">{fmtCurrency(row.total)}</td>
                </tr>)}
              </tbody>
              <tfoot>{report.totals.map(([label, value]) => <tr key={label} className="font-semibold"><td colSpan={accepted.length + 2}>{label}</td><td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(value)}</td></tr>)}</tfoot>
            </table></div>
          </section>}

          <section className="erp-card" aria-labelledby="eliminations">
            <div className="flex flex-wrap items-center justify-between gap-2 p-4!">
              <div><h2 id="eliminations" className="font-semibold">Eliminasi antarperusahaan</h2>
                <p className="erp-topbar-sub">Menghapus transaksi dan saldo antaranggota grup dari laporan gabungan. Pembukuan tiap perusahaan tidak berubah.</p></div>
              {canChange && <button type="button" className="erp-btn" onClick={() => open('elimination')}>Tambah eliminasi</button>}
            </div>
            <table className="erp-table"><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Debit</th><th>Kredit</th><th className="text-right">Nilai</th>{canDelete && <th>Aksi</th>}</tr></thead>
              <tbody>
                {!eliminations.length && <tr><td colSpan={6}>Belum ada eliminasi.</td></tr>}
                {eliminations.map(row => <tr key={row.id}><td>{row.elimination_date}</td><td>{row.description}</td><td>{row.debit_account_code}</td><td>{row.credit_account_code}</td><td className="text-right tabular-nums">{fmtCurrency(row.amount)}</td>
                  {canDelete && <td><button type="button" className="erp-btn erp-btn-sm" disabled={busy} onClick={() => void act(async () => { await api.deleteElimination(group.id, row.id); return 'Eliminasi dihapus.'; }, 'Eliminasi gagal dihapus.')}>Hapus</button></td>}</tr>)}
              </tbody></table>
          </section>
        </>}
      </div>

      {dialog && <div className="erp-modal-overlay"><section className="erp-modal" style={{ maxWidth: 560 }} role="dialog" aria-modal="true" aria-labelledby="group-dialog">
        <div className="erp-modal-header"><h2 id="group-dialog" className="erp-modal-title">{{ group: 'Buat grup', member: 'Undang perusahaan', elimination: 'Tambah eliminasi' }[dialog]}</h2></div>
        <form onSubmit={submit}>
          <div className="erp-modal-body flex flex-col gap-3">
            {dialog === 'group' && <>{field('code', 'Kode grup', { maxLength: 30 })}{field('name', 'Nama grup', { maxLength: 150 })}</>}
            {dialog === 'member' && <>{field('tenant_code', 'Kode perusahaan', { minLength: 2 })}{field('ownership_percentage', 'Kepemilikan (%)', { type: 'number', min: '0.01', max: '100', step: 'any' })}
              <p className="erp-hint">Kode perusahaan ada di profil organisasinya. Admin perusahaan itu menyetujui dari halaman ini di akunnya.</p></>}
            {dialog === 'elimination' && <>{field('elimination_date', 'Tanggal', { type: 'date' })}{field('description', 'Keterangan', { minLength: 3, maxLength: 255 })}
              <div className="erp-two-col-grid">{field('debit_account_code', 'Kode akun debit')}{field('credit_account_code', 'Kode akun kredit')}</div>
              {field('amount', 'Nilai (Rp)', { type: 'number', min: '0.01', step: 'any' })}
              <p className="erp-hint">Contoh jasa antaranggota: debit akun pendapatan, kredit akun beban atau piutangnya.</p></>}
            {error && <p role="alert">{error}</p>}
          </div>
          <div className="erp-modal-footer"><button type="button" className="erp-btn" disabled={busy} onClick={() => setDialog(null)}>Batal</button><button type="submit" className="erp-btn erp-btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button></div>
        </form>
      </section></div>}
    </div>
  );
}

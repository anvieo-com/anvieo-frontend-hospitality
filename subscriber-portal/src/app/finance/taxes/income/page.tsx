'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, type IncomeTaxSummary, type Withholding } from '@/lib/accountingApi';
import { apiErrorMessage } from '@/lib/api';
import { fmtCurrency } from '@/lib/styles';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2 } from '@/components/Select2';
import { todayJakarta, useFinanceAction } from '../../useFinanceAction';
import { withholdingTypes } from '../../withholding';

interface Account { id: string; account_code: string; account_name: string; is_header?: boolean }
interface Named { id: string; code: string; name: string }

const months = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(new Date(2026, index, 1)));

function previousMonth() {
  const [year, month] = todayJakarta().split('-').map(Number);
  return month === 1 ? { month: 12, year: year - 1 } : { month: month - 1, year };
}

export default function IncomeTaxPage() {
  const perms = usePerm('/finance/taxes/income');
  const canChange = perms.canCreate || perms.canUpdate;
  const [period, setPeriod] = useState(previousMonth);
  const [summary, setSummary] = useState<IncomeTaxSummary | null>(null);
  const [withholdings, setWithholdings] = useState<Withholding[]>([]);
  const [banks, setBanks] = useState<Account[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [partners, setPartners] = useState<Named[]>([]);
  const [payment, setPayment] = useState<{ tax_type: string; label: string; date: string; amount: string; bank: string; billing: string; ntpn: string } | null>(null);
  const [withholding, setWithholding] = useState<{ direction: 'OUT' | 'IN'; tax_type: string; date: string; base: string; rate: string; counter: string; partner: string; document: string; certificate: string } | null>(null);
  const [final, setFinal] = useState<{ rate: string; excluded: string } | null>(null);
  const [certificates, setCertificates] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const { busy, error, notice, run, setError } = useFinanceAction();

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [totals, rows] = await Promise.all([
        api.getIncomeTaxSummary(period.month, period.year), api.listWithholdings(period.month, period.year),
      ]);
      setSummary(totals);
      setWithholdings(rows);
    } catch (err) {
      setSummary(null);
      setLoadError(apiErrorMessage(err, 'Rekap pajak gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { void load(); }, [load]);

  async function openPayment(item: IncomeTaxSummary['items'][number]) {
    setError('');
    try {
      if (!banks.length) setBanks(await api.listCashBankAccounts());
      setPayment({ tax_type: item.tax_type, label: item.label, date: todayJakarta(), amount: item.outstanding > 0 ? String(item.outstanding) : '', bank: '', billing: '', ntpn: '' });
    } catch (err) {
      setError(apiErrorMessage(err, 'Daftar rekening gagal dimuat.'));
    }
  }

  async function openWithholding() {
    setError('');
    try {
      if (!accounts.length) {
        const [accountList, partnerList] = await Promise.all([api.listAccounts(), api.listPartners()]);
        setAccounts((accountList as Account[]).filter(account => !account.is_header));
        setPartners(partnerList);
      }
      setWithholding({ direction: 'OUT', tax_type: 'PPH23', date: todayJakarta(), base: '', rate: '2', counter: '', partner: '', document: '', certificate: '' });
    } catch (err) {
      setError(apiErrorMessage(err, 'Data untuk formulir gagal dimuat.'));
    }
  }

  async function submitPayment(event: FormEvent) {
    event.preventDefault();
    if (!payment) return;
    const done = await run(async () => {
      const result = await api.payIncomeTax({
        tax_type: payment.tax_type, period_year: period.year, period_month: period.month, payment_date: payment.date,
        amount: payment.amount, bank_account_id: payment.bank, billing_code: payment.billing || null, ntpn: payment.ntpn || null,
      });
      return `Setoran ${payment.label} terjurnal ${result.voucher_number}.`;
    }, 'Setoran gagal disimpan.');
    if (done) { setPayment(null); await load(); }
  }

  async function submitWithholding(event: FormEvent) {
    event.preventDefault();
    if (!withholding) return;
    if (!withholding.counter) { setError('Pilih akun lawan lebih dulu.'); return; }
    const done = await run(async () => {
      await api.createWithholding({
        direction: withholding.direction, tax_type: withholding.tax_type, withholding_date: withholding.date,
        base_amount: withholding.base, rate: withholding.rate, counter_account_id: withholding.counter,
        partner_id: withholding.partner || null, document_number: withholding.document || null, certificate_number: withholding.certificate || null,
      });
      return 'Pemotongan pajak tersimpan dan terjurnal.';
    }, 'Pemotongan pajak gagal disimpan.');
    if (done) { setWithholding(null); await load(); }
  }

  async function submitFinal(event: FormEvent) {
    event.preventDefault();
    if (!final) return;
    const done = await run(async () => {
      const result = await api.accrueFinalTax({ period_year: period.year, period_month: period.month, rate: final.rate, excluded_revenue: final.excluded || '0' });
      return `PPh final dari omzet ${fmtCurrency(result.turnover)} sebesar ${fmtCurrency(result.tax_amount)} tercatat.`;
    }, 'PPh final gagal dihitung.');
    if (done) { setFinal(null); await load(); }
  }

  async function cancelPayment(id: string) {
    if (!window.confirm('Batalkan setoran ini? Jurnalnya akan dibalik.')) return;
    if (await run(async () => { await api.cancelIncomeTaxPayment(id); return 'Setoran dibatalkan dan jurnalnya dibalik.'; }, 'Setoran gagal dibatalkan.')) await load();
  }

  async function saveCertificate(id: string) {
    if (await run(async () => { await api.setWithholdingCertificate(id, certificates[id]); return 'Nomor bukti potong tersimpan.'; }, 'Nomor bukti potong gagal disimpan.')) await load();
  }

  async function download() {
    await run(async () => {
      const url = URL.createObjectURL(await api.downloadWithholdings(period.month, period.year));
      const link = document.createElement('a');
      link.href = url;
      link.download = `bukti_potong_${period.year}_${String(period.month).padStart(2, '0')}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    }, 'Daftar bukti potong gagal diunduh.');
  }

  const accountOptions = accounts.map(account => ({ value: account.id, label: `${account.account_code} · ${account.account_name}` }));

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat rekap pajak…" />
      <header className="erp-topbar">
        <div>
          <h1 className="erp-topbar-title">PPh & Pajak Daerah</h1>
          <p className="erp-topbar-sub">Pajak terutang dibaca dari buku besar, termasuk PPh 21 dari payroll dan PB1 dari hotel serta restoran.</p>
        </div>
        {canChange && <div className="flex flex-wrap gap-2">
          <button type="button" className="erp-btn" onClick={() => { setError(''); setFinal({ rate: '0.5', excluded: '' }); }}>Hitung PPh final UMKM</button>
          <button type="button" className="erp-btn erp-btn-primary" onClick={() => void openWithholding()}>Catat pemotongan</button>
        </div>}
      </header>
      <div className="erp-scroll flex flex-col gap-4">
        <div className="erp-form-row">
          <label className="erp-field"><span className="erp-label">Masa pajak</span>
            <select className="erp-select" value={period.month} onChange={e => setPeriod({ ...period, month: Number(e.target.value) })}>
              {months.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
            </select></label>
          <label className="erp-field"><span className="erp-label">Tahun</span>
            <select className="erp-select" value={period.year} onChange={e => setPeriod({ ...period, year: Number(e.target.value) })}>
              {Array.from({ length: 6 }, (_, index) => Number(todayJakarta().slice(0, 4)) - index).map(year => <option key={year}>{year}</option>)}
            </select></label>
        </div>
        {(loadError || error) && <p role="alert">{loadError || error}</p>}
        {notice && <p role="status">{notice}</p>}

        {summary && <section className="erp-card" aria-labelledby="tax-due">
          <div className="p-4!">
            <h2 id="tax-due" className="font-semibold">Terutang dan disetor</h2>
            <p className="erp-topbar-sub">PPh disetor paling lambat {summary.payment_due_date} dan dilaporkan paling lambat {summary.report_due_date}. Batas PB1 mengikuti aturan daerah.</p>
          </div>
          <div className="erp-grid-scroll"><table className="erp-table">
            <thead><tr><th>Jenis pajak</th><th>Kode akun pajak</th><th className="text-right">Terutang</th><th className="text-right">Disetor</th><th className="text-right">Sisa</th>{canChange && <th>Aksi</th>}</tr></thead>
            <tbody>{summary.items.map(item => <tr key={item.tax_type}>
              <td>{item.label}</td><td>{item.kap ?? '—'}</td>
              <td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(item.accrued)}</td>
              <td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(item.paid)}</td>
              <td className="text-right tabular-nums whitespace-nowrap font-semibold">{fmtCurrency(item.outstanding)}</td>
              {canChange && <td>{(item.outstanding > 0 || item.tax_type === 'PPH25') ? <button type="button" className="erp-btn erp-btn-sm" onClick={() => void openPayment(item)}>Catat setoran</button> : '—'}</td>}
            </tr>)}</tbody>
          </table></div>
        </section>}

        {summary && summary.payments.length > 0 && <section className="erp-card" aria-labelledby="tax-payments">
          <h2 id="tax-payments" className="p-4! font-semibold">Setoran masa ini</h2>
          <div className="erp-grid-scroll"><table className="erp-table">
            <thead><tr><th>Tanggal</th><th>Pajak</th><th>Kode billing</th><th>NTPN</th><th>Jurnal</th><th className="text-right">Jumlah</th>{canChange && <th>Aksi</th>}</tr></thead>
            <tbody>{summary.payments.map(row => <tr key={row.id}>
              <td>{row.payment_date}</td><td>{row.label}</td><td>{row.billing_code ?? '—'}</td><td>{row.ntpn ?? '—'}</td><td>{row.voucher_number ?? '—'}</td>
              <td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(row.amount)}</td>
              {canChange && <td><button type="button" className="erp-btn erp-btn-sm" disabled={busy} onClick={() => void cancelPayment(row.id)}>Batalkan</button></td>}
            </tr>)}</tbody>
          </table></div>
        </section>}

        <section className="erp-card" aria-labelledby="withholdings">
          <div className="flex flex-wrap items-center justify-between gap-2 p-4!">
            <div><h2 id="withholdings" className="font-semibold">Pemotongan pajak</h2>
              <p className="erp-topbar-sub">Pajak yang kita potong dari pemasok dan pajak kita yang dipotong pelanggan.</p></div>
            {withholdings.length > 0 && <button type="button" className="erp-btn" disabled={busy} onClick={() => void download()}>Unduh CSV</button>}
          </div>
          <div className="erp-grid-scroll"><table className="erp-table">
            <thead><tr><th>Tanggal</th><th>Arah</th><th>Pajak</th><th>Rekanan</th><th>Dokumen</th><th className="text-right">Dasar</th><th className="text-right">Tarif</th><th className="text-right">Pajak</th><th>Nomor bukti potong</th></tr></thead>
            <tbody>
              {!withholdings.length && <tr><td colSpan={9}>Belum ada pemotongan pada masa ini.</td></tr>}
              {withholdings.map(row => <tr key={row.id}>
                <td className="whitespace-nowrap">{row.withholding_date}</td><td>{row.direction === 'OUT' ? 'Kita memotong' : 'Kita dipotong'}</td><td>{row.label}</td>
                <td>{row.partner_name ?? '—'}</td><td>{row.document_number ?? row.voucher_number ?? '—'}</td>
                <td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(row.base_amount)}</td><td className="text-right tabular-nums">{row.rate}%</td>
                <td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(row.tax_amount)}</td>
                <td>{row.certificate_number ?? (canChange ? <span className="flex gap-2">
                  <input className="erp-input" style={{ minWidth: 130 }} maxLength={60} aria-label={`Nomor bukti potong ${row.document_number ?? row.withholding_date}`} value={certificates[row.id] ?? ''} onChange={e => setCertificates({ ...certificates, [row.id]: e.target.value })} />
                  <button type="button" className="erp-btn erp-btn-sm" disabled={busy || !certificates[row.id]?.trim()} onClick={() => void saveCertificate(row.id)}>Simpan</button>
                </span> : 'Belum ada')}</td>
              </tr>)}
            </tbody>
          </table></div>
        </section>
      </div>

      {payment && <div className="erp-modal-overlay"><section className="erp-modal" style={{ maxWidth: 600 }} role="dialog" aria-modal="true" aria-labelledby="payment-title">
        <div className="erp-modal-header"><h2 id="payment-title" className="erp-modal-title">Setoran {payment.label} · {months[period.month - 1]} {period.year}</h2></div>
        <form onSubmit={submitPayment}>
          <div className="erp-modal-body flex flex-col gap-3">
            <div className="erp-two-col-grid">
              <label className="erp-field"><span className="erp-label">Tanggal setor</span><input type="date" required className="erp-input" value={payment.date} onChange={e => setPayment({ ...payment, date: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Jumlah (Rp)</span><input type="number" required min="1" step="any" className="erp-input" value={payment.amount} onChange={e => setPayment({ ...payment, amount: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Dibayar dari</span><select required className="erp-select" value={payment.bank} onChange={e => setPayment({ ...payment, bank: e.target.value })}>
                <option value="">Pilih akun</option>{banks.map(account => <option key={account.id} value={account.id}>{account.account_code} · {account.account_name}</option>)}</select></label>
              <label className="erp-field"><span className="erp-label">Kode billing</span><input maxLength={30} className="erp-input" value={payment.billing} onChange={e => setPayment({ ...payment, billing: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">NTPN</span><input maxLength={30} className="erp-input" value={payment.ntpn} onChange={e => setPayment({ ...payment, ntpn: e.target.value })} /></label>
            </div>
            {error && <p role="alert">{error}</p>}
          </div>
          <div className="erp-modal-footer"><button type="button" className="erp-btn" disabled={busy} onClick={() => setPayment(null)}>Batal</button><button type="submit" className="erp-btn erp-btn-primary" disabled={busy}>Simpan setoran</button></div>
        </form>
      </section></div>}

      {withholding && <div className="erp-modal-overlay"><section className="erp-modal" style={{ maxWidth: 680 }} role="dialog" aria-modal="true" aria-labelledby="withholding-title">
        <div className="erp-modal-header"><h2 id="withholding-title" className="erp-modal-title">Catat pemotongan pajak</h2></div>
        <form onSubmit={submitWithholding}>
          <div className="erp-modal-body flex flex-col gap-3">
            <p className="erp-hint">Untuk transaksi di luar pelunasan faktur. Pemotongan atas faktur diisi langsung di Pelunasan Hutang atau Penerimaan Piutang.</p>
            <div className="erp-two-col-grid">
              <label className="erp-field"><span className="erp-label">Arah</span><select className="erp-select" value={withholding.direction} onChange={e => setWithholding({ ...withholding, direction: e.target.value as 'OUT' | 'IN' })}>
                <option value="OUT">Kita memotong pajak pemasok</option><option value="IN">Pajak kita dipotong pelanggan</option></select></label>
              <label className="erp-field"><span className="erp-label">Jenis pajak</span><select className="erp-select" value={withholding.tax_type} onChange={e => setWithholding({ ...withholding, tax_type: e.target.value, rate: withholdingTypes.find(type => type.value === e.target.value)?.rate ?? '' })}>
                {withholdingTypes.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}</select></label>
              <label className="erp-field"><span className="erp-label">Tanggal</span><input type="date" required className="erp-input" value={withholding.date} onChange={e => setWithholding({ ...withholding, date: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Dasar pengenaan (Rp)</span><input type="number" required min="1" step="any" className="erp-input" value={withholding.base} onChange={e => setWithholding({ ...withholding, base: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Tarif (%)</span><input type="number" required min="0.01" max="100" step="any" className="erp-input" value={withholding.rate} onChange={e => setWithholding({ ...withholding, rate: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Rekanan</span><select className="erp-select" value={withholding.partner} onChange={e => setWithholding({ ...withholding, partner: e.target.value })}>
                <option value="">Tanpa rekanan</option>{partners.map(partner => <option key={partner.id} value={partner.id}>{partner.code} · {partner.name}</option>)}</select></label>
              <label className="erp-field"><span className="erp-label">Nomor dokumen</span><input maxLength={100} className="erp-input" value={withholding.document} onChange={e => setWithholding({ ...withholding, document: e.target.value })} /></label>
              <label className="erp-field"><span className="erp-label">Nomor bukti potong</span><input maxLength={60} className="erp-input" value={withholding.certificate} onChange={e => setWithholding({ ...withholding, certificate: e.target.value })} /></label>
            </div>
            <div className="erp-field"><span className="erp-label">Akun lawan</span>
              <Select2 value={withholding.counter} onChange={value => setWithholding({ ...withholding, counter: value })} options={accountOptions} placeholder="Akun hutang, beban, atau bank yang nilainya dikoreksi" /></div>
            <p className="erp-hint">Pajak {fmtCurrency(Math.floor(Number(withholding.base) * Number(withholding.rate) / 100))}</p>
            {error && <p role="alert">{error}</p>}
          </div>
          <div className="erp-modal-footer"><button type="button" className="erp-btn" disabled={busy} onClick={() => setWithholding(null)}>Batal</button><button type="submit" className="erp-btn erp-btn-primary" disabled={busy}>Simpan pemotongan</button></div>
        </form>
      </section></div>}

      {final && <div className="erp-modal-overlay"><section className="erp-modal" style={{ maxWidth: 520 }} role="dialog" aria-modal="true" aria-labelledby="final-title">
        <div className="erp-modal-header"><h2 id="final-title" className="erp-modal-title">PPh final UMKM · {months[period.month - 1]} {period.year}</h2></div>
        <form onSubmit={submitFinal}>
          <div className="erp-modal-body flex flex-col gap-3">
            <p className="erp-hint">Khusus usaha yang memakai tarif final atas omzet. Dihitung dari pendapatan di buku besar dan bisa diulang bila omzetnya berubah.</p>
            <label className="erp-field"><span className="erp-label">Tarif (%)</span><input type="number" required min="0.01" max="100" step="any" className="erp-input" value={final.rate} onChange={e => setFinal({ ...final, rate: e.target.value })} /></label>
            <label className="erp-field"><span className="erp-label">Pendapatan yang dikecualikan (Rp)</span><input type="number" min="0" step="any" className="erp-input" value={final.excluded} onChange={e => setFinal({ ...final, excluded: e.target.value })} /></label>
            {error && <p role="alert">{error}</p>}
          </div>
          <div className="erp-modal-footer"><button type="button" className="erp-btn" disabled={busy} onClick={() => setFinal(null)}>Batal</button><button type="submit" className="erp-btn erp-btn-primary" disabled={busy}>Hitung dan jurnal</button></div>
        </form>
      </section></div>}
    </div>
  );
}

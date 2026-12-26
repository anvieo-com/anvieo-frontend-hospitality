'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePermission } from '@/components/PermissionProvider';
import { api, apiErrorMessage } from '@/lib/api';

const endpoint = '/organization/accounting-config';
const steps = ['Bagan akun & periode', 'Pajak', 'Pemetaan akun', 'Saldo awal & aktivasi'] as const;
const states = {
  pending: 'Belum aktif',
  opening_balance_pending: 'Menunggu saldo awal',
  active: 'Pembukuan aktif',
  existing: 'Sudah memiliki jurnal',
};
const accountDefinitions = {
  CASH_DEFAULT: ['Kas', 'ASSET'],
  BANK_DEFAULT: ['Bank', 'ASSET'],
  AR_DEFAULT: ['Piutang usaha', 'ASSET'],
  AP_DEFAULT: ['Utang usaha', 'LIABILITY'],
  SALES_REVENUE: ['Pendapatan penjualan', 'REVENUE'],
  VAT_OUT: ['PPN keluaran', 'LIABILITY'],
  HOTEL_GUEST_LEDGER: ['Piutang tamu', 'ASSET'],
  HOTEL_FRONT_DESK_CASH: ['Kas Front Desk', 'ASSET'],
  HOTEL_EDC_CLEARING: ['Kliring EDC & QRIS', 'ASSET'],
  HOTEL_CITY_LEDGER: ['Piutang City Ledger', 'ASSET'],
  ROOM_REVENUE: ['Pendapatan kamar', 'REVENUE'],
  FB_REVENUE: ['Pendapatan makanan & minuman', 'REVENUE'],
  HOTEL_OTHER_REVENUE: ['Pendapatan layanan hotel', 'REVENUE'],
  PB1_OUT: ['Utang pajak daerah (PB1)', 'LIABILITY'],
  HOTEL_SERVICE_CHARGE: ['Utang service charge', 'LIABILITY'],
  SALES_DISCOUNT: ['Diskon penjualan', 'REVENUE'],
  VAT_IN: ['PPN masukan', 'ASSET'],
  UNBILLED_AP: ['Utang belum ditagih', 'LIABILITY'],
  GOODS_IN_TRANSIT: ['Barang dalam perjalanan', 'ASSET'],
  INVENTORY_DEFAULT: ['Persediaan', 'ASSET'],
  COGS_DEFAULT: ['Beban pokok penjualan', 'COGS'],
  RETAINED_EARNINGS: ['Laba ditahan', 'EQUITY'],
  CURRENT_EARNINGS: ['Laba tahun berjalan', 'EQUITY'],
  OPENING_BALANCE_EQUITY: ['Ekuitas saldo awal', 'EQUITY'],
  INVENTORY_CENTRAL: ['Persediaan gudang pusat', 'ASSET'],
  INVENTORY_KITCHEN: ['Persediaan bahan baku restoran', 'ASSET'],
  POS_CASH: ['Kas laci minimarket', 'ASSET'],
  RESTAURANT_CASH: ['Kas laci restoran', 'ASSET'],
  OUTLET_ROOM_CHARGE: ['Tagihan outlet ke kamar', 'ASSET'],
  BANQUET_RECEIVABLE: ['Piutang banquet', 'ASSET'],
  CASHIER_UNCLASSIFIED: ['Pengeluaran kasir belum dirinci', 'ASSET'],
  CUSTOMER_DEPOSIT: ['Uang muka pelanggan', 'LIABILITY'],
  VOUCHER_LIABILITY: ['Utang voucher', 'LIABILITY'],
  BANQUET_REVENUE: ['Pendapatan banquet', 'REVENUE'],
  CANCELLATION_REVENUE: ['Pendapatan pembatalan', 'REVENUE'],
  COGS_FOOD: ['Beban pokok makanan & minuman', 'COGS'],
  STOCK_ADJUSTMENT: ['Selisih persediaan', 'COGS'],
  DEPARTMENT_SUPPLIES: ['Perlengkapan departemen', 'EXPENSE'],
  CASH_OVER_SHORT: ['Selisih kas', 'EXPENSE'],
  PPH_PREPAID: ['PPh dipotong pihak lain', 'ASSET'],
  PPH25_PREPAID: ['Angsuran PPh 25', 'ASSET'],
  PAYROLL_PPH21_PAYABLE: ['Utang PPh 21', 'LIABILITY'],
  PPH22_PAYABLE: ['Utang PPh 22', 'LIABILITY'],
  PPH23_PAYABLE: ['Utang PPh 23', 'LIABILITY'],
  PPH26_PAYABLE: ['Utang PPh 26', 'LIABILITY'],
  PPH4_2_PAYABLE: ['Utang PPh 4(2)', 'LIABILITY'],
  PPH_FINAL_PAYABLE: ['Utang PPh final UMKM', 'LIABILITY'],
  PPH29_PAYABLE: ['Utang PPh badan', 'LIABILITY'],
  CORPORATE_TAX_EXPENSE: ['Beban PPh badan', 'OTHER'],
  FOREX_GAIN: ['Laba selisih kurs', 'OTHER'],
  FOREX_LOSS: ['Rugi selisih kurs', 'OTHER'],
} as const;
type AccountKey = keyof typeof accountDefinitions;
const generalKeys: AccountKey[] = ['CASH_DEFAULT', 'BANK_DEFAULT', 'AR_DEFAULT', 'AP_DEFAULT', 'SALES_REVENUE'];
const hotelKeys: AccountKey[] = [
  'HOTEL_GUEST_LEDGER', 'HOTEL_FRONT_DESK_CASH', 'HOTEL_EDC_CLEARING', 'HOTEL_CITY_LEDGER',
  'ROOM_REVENUE', 'FB_REVENUE', 'HOTEL_OTHER_REVENUE', 'PB1_OUT', 'HOTEL_SERVICE_CHARGE', 'SALES_DISCOUNT',
];
const optionalKeys: AccountKey[] = [
  'VAT_IN', 'UNBILLED_AP', 'GOODS_IN_TRANSIT', 'INVENTORY_DEFAULT', 'COGS_DEFAULT',
  'RETAINED_EARNINGS', 'CURRENT_EARNINGS', 'OPENING_BALANCE_EQUITY',
];
const outletKeys: AccountKey[] = [
  'INVENTORY_CENTRAL', 'INVENTORY_KITCHEN', 'POS_CASH', 'RESTAURANT_CASH', 'OUTLET_ROOM_CHARGE', 'BANQUET_RECEIVABLE',
  'CUSTOMER_DEPOSIT', 'VOUCHER_LIABILITY', 'BANQUET_REVENUE', 'CANCELLATION_REVENUE', 'COGS_FOOD',
  'STOCK_ADJUSTMENT', 'DEPARTMENT_SUPPLIES', 'CASHIER_UNCLASSIFIED', 'CASH_OVER_SHORT',
];
const taxKeys: AccountKey[] = [
  'PAYROLL_PPH21_PAYABLE', 'PPH22_PAYABLE', 'PPH23_PAYABLE', 'PPH26_PAYABLE', 'PPH4_2_PAYABLE', 'PPH_FINAL_PAYABLE',
  'PPH29_PAYABLE', 'PPH_PREPAID', 'PPH25_PREPAID', 'CORPORATE_TAX_EXPENSE', 'FOREX_GAIN', 'FOREX_LOSS',
];

interface Config {
  setup: {
    state: keyof typeof states;
    start_date: string | null;
    suggested_start_date: string;
    hotel_business_date: string | null;
    has_coa: boolean;
    has_open_period: boolean;
    period_name: string | null;
    tax_reviewed: boolean;
    missing_accounts: AccountKey[];
  };
  currency: string | null;
  coa_count: number;
  accounts_list: { id: string; account_code: string; account_name: string; classification: string }[];
  accounting_config: {
    tax_config: { tax_id?: string | null; is_pkp?: boolean; default_tax_rate?: number | string };
    default_accounts: Partial<Record<AccountKey, string>>;
    purchase_approval_threshold: number | string;
  };
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(value));
}

export default function AccountingSetup() {
  const { hasPermission } = usePermission();
  const canUpdate = hasPermission('/settings/profile', 'update');
  const canImport = hasPermission('/finance/import-export', 'read') && hasPermission('/finance/import-export', 'create');
  const canReadCoa = hasPermission('/finance/coa', 'read');
  const hotelTaxUrl = '/hotel/configuration/tax-info';
  const [config, setConfig] = useState<Config | null>(null);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [start, setStart] = useState('');
  const [pkp, setPkp] = useState('');
  const [taxId, setTaxId] = useState('');
  const [rate, setRate] = useState('');
  const [accounts, setAccounts] = useState<Partial<Record<AccountKey, string>>>({});
  const [threshold, setThreshold] = useState('');
  const [openingMode, setOpeningMode] = useState<'zero' | 'import' | ''>('');

  function applyConfig(data: Config) {
    setConfig(data);
    const { state, start_date, suggested_start_date } = data.setup;
    setStart(state === 'pending' || state === 'opening_balance_pending' ? start_date ?? suggested_start_date : suggested_start_date);
    const tax = data.accounting_config.tax_config;
    setPkp(typeof tax.is_pkp === 'boolean' ? (tax.is_pkp ? 'pkp' : 'non-pkp') : '');
    setTaxId(tax.tax_id ?? '');
    setRate(tax.default_tax_rate === undefined ? '' : String(tax.default_tax_rate));
    setAccounts(data.accounting_config.default_accounts);
    setThreshold(String(Number(data.accounting_config.purchase_approval_threshold)));
  }

  async function load() {
    setError('');
    setLoading(true);
    try {
      const data = await api.get<Config>(endpoint);
      applyConfig(data);
      const status = data.setup;
      if (status.state === 'opening_balance_pending') setStep(3);
      else if (status.state === 'existing' || status.state === 'active') setStep(1);
      else if (status.start_date && status.has_coa && status.has_open_period) {
        setStep(!status.tax_reviewed ? 1 : status.missing_accounts.length ? 2 : 3);
      } else setStep(0);
    } catch (err) {
      setError(apiErrorMessage(err, 'Pengaturan Akuntansi gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function save(action: () => Promise<unknown>, message: string, nextStep?: number) {
    if (working || !canUpdate) return;
    setWorking(true);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(message);
      if (nextStep !== undefined) setStep(nextStep);
      applyConfig(await api.get<Config>(endpoint));
    } catch (err) {
      setError(apiErrorMessage(err, 'Pengaturan Akuntansi gagal diperbarui.'));
    } finally {
      setWorking(false);
    }
  }

  if (loading) return <LoadingOverlay loading text="Memuat pengaturan Akuntansi…" />;
  if (!config) return (
    <div className="erp-card grid gap-3 p-4!">
      <p role="alert">{error}</p>
      <button type="button" className="erp-btn justify-self-start" onClick={() => void load()}>Coba lagi</button>
    </div>
  );

  const status = config.setup;
  const pending = status.state === 'pending';
  const taxSaved = status.tax_reviewed;
  const periodReady = status.has_coa && status.has_open_period && (!pending || Boolean(status.start_date));
  const mappingReady = status.has_coa && status.missing_accounts.length === 0;
  const ready = [periodReady, taxSaved, mappingReady, status.state === 'active' || status.state === 'existing'];
  const disabled = working || !canUpdate;
  const changedAccounts = Object.fromEntries(
    Object.entries(accounts).filter(([key, value]) => value && value !== config.accounting_config.default_accounts[key as AccountKey]),
  );
  const mainAccountKeys = pkp === 'pkp' ? [...generalKeys, 'VAT_OUT' as const] : generalKeys;

  function goTo(next: number) {
    setNotice('');
    setError('');
    setStep(next);
  }

  function accountFields(keys: AccountKey[]) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {keys.map(key => {
          const [label, classification] = accountDefinitions[key];
          const options = config?.accounts_list.filter(account => account.classification === classification) ?? [];
          const value = accounts[key] ?? '';
          return (
            <label key={key} className="erp-field min-w-0">
              <span className="erp-label">{label}</span>
              <select
                className="erp-select"
                value={options.some(account => account.id === value) ? value : ''}
                disabled={disabled || !options.length}
                onChange={event => setAccounts({ ...accounts, [key]: event.target.value })}
              >
                <option value="" disabled>Pilih akun</option>
                {options.map(account => (
                  <option value={account.id} key={account.id}>{account.account_code} · {account.account_name}</option>
                ))}
              </select>
            </label>
          );
        })}
      </div>
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 0 && start) {
      void save(() => api.post(endpoint + '/initialize-coa', { start_date: start }), `Bagan akun dan periode untuk ${dateLabel(start)} disiapkan.`, pending ? 1 : undefined);
    } else if (step === 1) {
      void save(() => api.put(endpoint, {
        tax_config: { is_pkp: pkp === 'pkp', tax_id: taxId, default_tax_rate: pkp === 'pkp' ? rate : null },
      }), 'Pengaturan pajak tersimpan.', pending ? 2 : undefined);
    } else if (step === 2) {
      void save(() => api.put(endpoint, { default_accounts: changedAccounts }), 'Pemetaan akun tersimpan.');
    } else if (step === 3) {
      void save(() => api.post(endpoint + '/activate', { opening_mode: openingMode }), 'Pembukuan berhasil diaktifkan.');
    }
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[220px_minmax(0,1fr)]" style={{ maxWidth: 1050 }}>
      <nav className="erp-card p-3!" aria-label="Tahapan Akuntansi">
        <div className="px-2! pb-3!">
          <span className={`chip ${ready[3] ? 'chip-success' : 'chip-warning'}`}>{states[status.state]}</span>
        </div>
        <ol className="grid grid-cols-2 gap-1 lg:grid-cols-1">
          {steps.map((label, index) => (
            <li key={label}>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-2! py-2.5! text-left text-sm font-medium"
                style={{ background: step === index ? 'var(--brand-light)' : undefined, color: step === index ? 'var(--brand)' : 'var(--text-main)' }}
                aria-current={step === index ? 'step' : undefined}
                disabled={working}
                onClick={() => goTo(index)}
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs" aria-label={ready[index] ? 'Selesai' : undefined}>
                  {ready[index] ? <Check size={12} aria-hidden="true" /> : index + 1}
                </span>
                {label}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <section className="erp-card min-w-0 p-4! sm:p-5!" aria-labelledby="accounting-step-title">
        <h2 id="accounting-step-title" className="mb-3! text-base font-semibold">{steps[step]}</h2>
        <form onSubmit={submit} className="grid gap-4">
          {step === 0 && (
            <>
              <p className="erp-topbar-sub">Siapkan akun dan periode fiskal untuk tanggal mulai pembukuan.</p>
              <label className="erp-field max-w-xs">
                <span className="erp-label">{pending ? 'Tanggal mulai pembukuan' : 'Tanggal periode yang ingin disiapkan'}</span>
                <input type="date" className="erp-input" value={start} disabled={disabled} required onChange={event => setStart(event.target.value)} />
              </label>
              {status.hotel_business_date && <p className="erp-topbar-sub">Tanggal bisnis hotel {dateLabel(status.hotel_business_date)}. {pending && 'Jika ada jurnal Night Audit dari tanggal sebelumnya yang perlu dibukukan, masukkan tanggal awal yang akan dicakup.'}</p>}
              <dl className="grid grid-cols-2 gap-3 rounded-md border border-[var(--border)] p-3!">
                <div><dt className="erp-label">Akun detail aktif</dt><dd>{config.coa_count}</dd></div>
                <div><dt className="erp-label">{status.start_date && (pending || status.state === 'opening_balance_pending') ? 'Periode pada tanggal mulai' : 'Periode saat ini'}</dt><dd>{status.period_name ?? 'Belum tersedia'}</dd></div>
                {config.currency && <div><dt className="erp-label">Mata uang organisasi</dt><dd>{config.currency}</dd></div>}
              </dl>
              <div className="flex flex-wrap gap-2">
                {canUpdate && <button className="erp-btn erp-btn-primary" disabled={working || !start}>{pending ? 'Siapkan bagan akun dan periode' : 'Siapkan periode'}</button>}
                {canReadCoa && status.has_coa && <Link className="erp-btn erp-btn-secondary" href="/finance/coa">Buka bagan akun</Link>}
                {pending && periodReady && <button type="button" className="erp-btn erp-btn-secondary" onClick={() => goTo(1)}>Lanjut ke pajak</button>}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <p className="erp-topbar-sub">Tarif ini menjadi bawaan untuk faktur penjualan baru di Akuntansi.</p>
              {!taxSaved && <p>Konfirmasi status dan tarif yang berlaku bagi organisasi, lalu simpan.</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="erp-field">
                  <span className="erp-label">Status PKP</span>
                  <select className="erp-select" value={pkp} required disabled={disabled} onChange={event => setPkp(event.target.value)}>
                    <option value="" disabled>Pilih status</option>
                    <option value="pkp">PKP</option>
                    <option value="non-pkp">Non-PKP</option>
                  </select>
                </label>
                <label className="erp-field">
                  <span className="erp-label">NPWP {pkp === 'pkp' ? '' : '(opsional)'}</span>
                  <input className="erp-input" value={taxId} required={pkp === 'pkp'} disabled={disabled} onChange={event => setTaxId(event.target.value)} />
                </label>
                {pkp === 'pkp' && <label className="erp-field">
                  <span className="erp-label">Tarif PPN bawaan (%)</span>
                  <input className="erp-input" type="number" min="0" max="100" step="0.0001" value={rate} required disabled={disabled} onChange={event => setRate(event.target.value)} />
                </label>}
              </div>
              {status.hotel_business_date && (
                <div className="rounded-md border border-[var(--border)] p-3!">
                  Night Audit membukukan pajak kamar yang tercatat di folio. Harga reservasi dan walk-in saat ini masih menggunakan perhitungan PMS lama.
                  {hasPermission(hotelTaxUrl, 'read') && <div className="mt-2!"><Link className="erp-btn erp-btn-secondary" href={hotelTaxUrl}>Buka konfigurasi pajak hotel</Link></div>}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {canUpdate && <button className="erp-btn erp-btn-primary" disabled={working || !pkp}>Simpan pengaturan pajak</button>}
                {pending && taxSaved && <button type="button" className="erp-btn erp-btn-secondary" onClick={() => goTo(2)}>Lanjut ke pemetaan</button>}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="erp-topbar-sub">Tentukan akun untuk jurnal otomatis. Pemetaan bawaan dapat digunakan jika sesuai dengan bagan akun organisasi.</p>
              {!status.has_coa && <button type="button" className="erp-btn" onClick={() => goTo(0)}>Siapkan bagan akun</button>}
              {status.has_coa && <>
                {status.missing_accounts.length > 0 && <p role="status">
                  Akun wajib yang belum terpetakan: {status.missing_accounts.map(key => accountDefinitions[key][0]).join(', ')}.
                </p>}
                {accountFields(mainAccountKeys)}
                {status.hotel_business_date && (
                  <details className="rounded-md border border-[var(--border)] p-3!" open={hotelKeys.some(key => status.missing_accounts.includes(key)) ? true : undefined}>
                    <summary className="cursor-pointer font-semibold">Akun Night Audit</summary>
                    <div className="mt-3!">{accountFields(hotelKeys)}</div>
                  </details>
                )}
                <details className="rounded-md border border-[var(--border)] p-3!">
                  <summary className="cursor-pointer font-semibold">Akun tambahan</summary>
                  <div className="mt-3!">{accountFields(optionalKeys)}</div>
                </details>
                <details className="rounded-md border border-[var(--border)] p-3!">
                  <summary className="cursor-pointer font-semibold">Akun minimarket, restoran, banquet, dan gudang</summary>
                  <p className="erp-topbar-sub mt-2!">Akun yang kosong dibuat otomatis saat jurnal pertamanya terbit.</p>
                  <div className="mt-3!">{accountFields(outletKeys)}</div>
                </details>
                <details className="rounded-md border border-[var(--border)] p-3!">
                  <summary className="cursor-pointer font-semibold">Akun pajak penghasilan dan selisih kurs</summary>
                  <p className="erp-topbar-sub mt-2!">Akun yang kosong dibuat otomatis saat jurnal pertamanya terbit.</p>
                  <div className="mt-3!">{accountFields(taxKeys)}</div>
                </details>
                <div className="flex flex-wrap gap-2">
                  {canUpdate && <button className="erp-btn erp-btn-primary" disabled={working || !Object.keys(changedAccounts).length}>Simpan pemetaan</button>}
                  {pending && mappingReady && <button type="button" className="erp-btn erp-btn-secondary" onClick={() => goTo(3)}>Lanjut ke saldo awal</button>}
                </div>
              </>}
            </>
          )}

          {step === 3 && (
            <>
              {status.start_date && <p>Tanggal mulai pembukuan <strong>{dateLabel(status.start_date)}</strong></p>}
              {pending && (
                <>
                  {!ready.slice(0, 3).every(Boolean) && (
                    <div className="grid gap-2">
                      <p>Lengkapi tahapan ini sebelum mengaktifkan pembukuan.</p>
                      <div className="flex flex-wrap gap-2">
                        {steps.slice(0, 3).map((label, index) => !ready[index] && <button key={label} type="button" className="erp-btn" onClick={() => goTo(index)}>{label}</button>)}
                      </div>
                    </div>
                  )}
                  <fieldset className="grid gap-2" disabled={disabled}>
                    <legend className="erp-label">Saldo saat mulai pembukuan</legend>
                    <label className="flex items-center gap-2"><input type="radio" name="opening" value="zero" required checked={openingMode === 'zero'} onChange={() => setOpeningMode('zero')} /> Mulai dengan saldo nol</label>
                    <label className="flex items-center gap-2"><input type="radio" name="opening" value="import" checked={openingMode === 'import'} onChange={() => setOpeningMode('import')} /> Impor saldo awal dari pembukuan sebelumnya</label>
                  </fieldset>
                  {openingMode === 'import' && <p className="erp-topbar-sub">Setelah aktivasi, impor saldo awal yang seimbang pada tanggal mulai agar jurnal transaksi bisa dibukukan.</p>}
                  {canUpdate && <button className="erp-btn erp-btn-primary justify-self-start" disabled={working || !openingMode || !ready.slice(0, 3).every(Boolean)}>Aktifkan pembukuan</button>}
                </>
              )}
              {status.state === 'opening_balance_pending' && (
                <>
                  <p>Impor saldo awal dengan debit dan kredit yang sama. Jurnal transaksi dapat dibukukan setelah impor berhasil.</p>
                  {canImport ? (
                    <Link href={`/finance/import-export?type=opening-balance&date=${status.start_date ?? ''}`} className="erp-btn erp-btn-primary justify-self-start">Impor saldo awal</Link>
                  ) : <p className="erp-topbar-sub">Impor saldo awal memerlukan izin membuat data di menu Impor & Ekspor.</p>}
                </>
              )}
              {status.state === 'active' && (
                <>
                  <p>Pembukuan aktif. Jurnal dapat dicatat pada periode fiskal yang terbuka.</p>
                  {status.hotel_business_date && hasPermission('/hotel/night-audit', 'read') && (
                    <Link className="erp-btn erp-btn-secondary justify-self-start" href="/hotel/night-audit">Buka Night Audit</Link>
                  )}
                </>
              )}
              {status.state === 'existing' && <p>Organisasi sudah memiliki jurnal. Pengaturan pajak dan pemetaan akun tetap dapat ditinjau.</p>}
            </>
          )}
        </form>
        <form className="mt-5! flex flex-wrap items-end gap-3 border-t border-[var(--border)] pt-4!" onSubmit={event => {
          event.preventDefault();
          void save(() => api.put(endpoint, { purchase_approval_threshold: threshold }), 'Batas persetujuan pembelian tersimpan.');
        }}>
          <label className="erp-field">
            <span className="erp-label">Pesanan pembelian mulai nilai ini perlu disetujui (Rp)</span>
            <input className="erp-input" type="number" min="0" step="any" required value={threshold} disabled={disabled} onChange={event => setThreshold(event.target.value)} />
          </label>
          {canUpdate && <button className="erp-btn" disabled={working || Number(threshold) === Number(config.accounting_config.purchase_approval_threshold)}>Simpan batas</button>}
        </form>
        {working && <p className="erp-topbar-sub mt-3!" role="status">Menyimpan…</p>}
        {error && <p className="mt-3! text-[var(--danger)]" role="alert">{error}</p>}
        {notice && <p className="mt-3! text-[var(--success)]" role="status">{notice}</p>}
      </section>
    </div>
  );
}

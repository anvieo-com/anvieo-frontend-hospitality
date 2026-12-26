'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, type FinanceDocument, type FinanceDocumentItem, type FinanceDocumentPath } from '@/lib/accountingApi';
import { apiErrorMessage } from '@/lib/api';
import { fmtCurrency } from '@/lib/styles';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2 } from '@/components/Select2';
import FinanceGrid from './FinanceGrid';
import { FinanceWorkflowNav } from './FinanceWorkflow';
import { orderStatusLabel } from './orderStatus';
import InventoryInvoiceForm from './InventoryInvoiceForm';
import { withholdingTypes } from './withholding';

interface Product { id: string; sku: string; name: string; sale_price: string; cost_price: string }
interface Named { id: string; code: string; name: string }
interface CashAccount { id: string; account_code: string; account_name: string }
interface Source {
  id: string; number: string; partner_id: string; partner_name: string; warehouse_id?: string | null;
  remaining_amount?: string | null; items: FinanceDocumentItem[];
}
interface Line { product: string; quantity: string; price: string; limit?: string }

interface DocumentConfig {
  path: FinanceDocumentPath;
  menu: string;
  title: string;
  dateLabel: string;
  dateField: string;
  numberField: string;
  /** Dokumen asal yang dapat dipilih. */
  source?: { label: string; field: string; required?: boolean; load: () => Promise<Source[]> };
  /** Kolom harga pada baris barang; null berarti harga ditentukan server. */
  price?: { field: 'unit_price' | 'unit_cost'; label: string } | null;
  warehouse?: boolean;
  invoice?: boolean;
  payment?: string;
  returns?: boolean;
  hint: string;
}

const documents = {
  'purchases/penerimaan': {
    path: '/purchases/receipts', menu: '/finance/purchases/penerimaan', title: 'Penerimaan Barang',
    dateLabel: 'Tanggal terima', dateField: 'receipt_date', numberField: 'receipt_number',
    source: {
      label: 'Pesanan pembelian', field: 'po_id',
      load: async () => (await api.listPurchaseOrders()).filter(order => ['APPROVED', 'PARTIAL'].includes(order.status)),
    },
    price: { field: 'unit_cost', label: 'Harga pokok satuan' }, warehouse: true,
    hint: 'Menambah stok dan mencatat hutang yang belum ditagih pemasok.',
  },
  'purchases/faktur': {
    path: '/purchases/invoices', menu: '/finance/purchases/faktur', title: 'Faktur Pembelian',
    dateLabel: 'Tanggal faktur', dateField: 'invoice_date', numberField: 'invoice_number',
    source: { label: 'Penerimaan barang', field: 'receipt_id', load: () => api.listDocuments('/purchases/receipts', { open_only: true }) },
    price: { field: 'unit_price', label: 'Harga satuan' }, invoice: true,
    hint: 'Memindahkan hutang belum ditagih menjadi hutang usaha beserta PPN Masukan.',
  },
  'purchases/pelunasan': {
    path: '/purchases/payments', menu: '/finance/purchases/pelunasan', title: 'Pelunasan Hutang',
    dateLabel: 'Tanggal bayar', dateField: 'payment_date', numberField: 'payment_number',
    source: { label: 'Faktur pembelian', field: 'invoice_id', required: true, load: () => api.listDocuments('/purchases/invoices', { open_only: true }) },
    payment: 'amount_paid', hint: 'Mengurangi hutang faktur dan saldo kas atau bank.',
  },
  'purchases/retur': {
    path: '/purchases/returns', menu: '/finance/purchases/retur', title: 'Retur Pembelian',
    dateLabel: 'Tanggal retur', dateField: 'return_date', numberField: 'return_number',
    source: { label: 'Penerimaan barang', field: 'receipt_id', load: () => api.listDocuments('/purchases/receipts') },
    price: { field: 'unit_cost', label: 'Harga satuan' }, warehouse: true, returns: true,
    hint: 'Mengurangi stok dan hutang. PPN Masukan ikut dibalik bila penerimaannya sudah difakturkan.',
  },
  'sales/surat-jalan': {
    path: '/sales/deliveries', menu: '/finance/sales/surat-jalan', title: 'Surat Jalan',
    dateLabel: 'Tanggal kirim', dateField: 'delivery_date', numberField: 'do_number',
    source: {
      label: 'Pesanan penjualan', field: 'so_id',
      load: async () => (await api.listSalesOrders()).filter(order => !['DELIVERED', 'INVOICED', 'CANCELLED'].includes(order.status)),
    },
    price: null, warehouse: true,
    hint: 'Mengeluarkan stok. Harga pokoknya dihitung otomatis dan menjadi HPP saat faktur dibuat.',
  },
  'sales/faktur': {
    path: '/sales/invoices', menu: '/finance/sales/faktur', title: 'Faktur Penjualan',
    dateLabel: 'Tanggal faktur', dateField: 'invoice_date', numberField: 'invoice_number',
    source: { label: 'Surat jalan', field: 'delivery_id', load: () => api.listDocuments('/sales/deliveries', { open_only: true }) },
    price: { field: 'unit_price', label: 'Harga satuan' }, invoice: true,
    hint: 'Mencatat pendapatan dan piutang. Pilih surat jalan supaya HPP-nya ikut diakui.',
  },
  'sales/penerimaan': {
    path: '/sales/receipts', menu: '/finance/sales/penerimaan', title: 'Penerimaan Piutang',
    dateLabel: 'Tanggal terima', dateField: 'receipt_date', numberField: 'receipt_number',
    source: { label: 'Faktur penjualan', field: 'invoice_id', required: true, load: () => api.listDocuments('/sales/invoices', { open_only: true }) },
    payment: 'amount_received', hint: 'Mengurangi piutang faktur dan menambah saldo kas atau bank.',
  },
  'sales/retur': {
    path: '/sales/returns', menu: '/finance/sales/retur', title: 'Retur Penjualan',
    dateLabel: 'Tanggal retur', dateField: 'return_date', numberField: 'return_number',
    source: { label: 'Faktur penjualan', field: 'invoice_id', load: () => api.listDocuments('/sales/invoices') },
    price: { field: 'unit_price', label: 'Harga satuan' }, warehouse: true, returns: true,
    hint: 'Mengembalikan barang ke stok, membalik HPP dan PPN Keluaran, serta mengurangi piutang.',
  },
} satisfies Record<string, DocumentConfig>;

export type FinanceDocumentKind = keyof typeof documents;

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
const blankLine = (): Line => ({ product: '', quantity: '1', price: '' });
const reasons = ['Barang rusak', 'Cacat produksi', 'Salah kirim', 'Jumlah berlebih', 'Kedaluwarsa'];

function blankForm() {
  return {
    source: '', partner: '', warehouse: '', date: today(), due: '', tax: '', salesperson: '',
    bank: '', amount: '', discount: '', reason: '',
    pph: '', pphBase: '', pphRate: '', pphCertificate: '', notes: '', lines: [blankLine()],
  };
}

type PaymentForm = ReturnType<typeof blankForm>;
const withheldTax = (form: PaymentForm) => (form.pph ? Math.floor(Number(form.pphBase) * Number(form.pphRate) / 100) : 0);

export default function FinanceDocumentsPage({ kind }: { kind: FinanceDocumentKind }) {
  const config: DocumentConfig = documents[kind];
  const workflow = kind.startsWith('purchases') ? 'purchases' : 'sales';
  const purchasing = workflow === 'purchases';
  const partnerLabel = purchasing ? 'Pemasok' : 'Pelanggan';
  const pagePermissions = usePerm(config.menu);
  const workflowPermissions = usePerm(`/finance/${workflow}`);
  const canCreate = pagePermissions.canCreate || workflowPermissions.canCreate;

  const [rows, setRows] = useState<FinanceDocument[]>([]);
  const [selected, setSelected] = useState<FinanceDocument | null>(null);
  const [form, setForm] = useState<ReturnType<typeof blankForm> | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [partners, setPartners] = useState<Named[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Named[]>([]);
  const [banks, setBanks] = useState<CashAccount[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [inventoryInvoice, setInventoryInvoice] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await api.listDocuments(config.path));
    } catch (err) {
      setError(apiErrorMessage(err, `Gagal memuat ${config.title.toLowerCase()}.`));
    } finally {
      setLoading(false);
    }
  }, [config]);

  useEffect(() => { void load(); }, [load]);

  async function openForm() {
    setLoading(true);
    setError('');
    setFormError('');
    setNotice('');
    try {
      const [sourceList, partnerList, productList, warehouseList, bankList] = await Promise.all([
        config.source ? config.source.load() : [],
        api.listPartners(purchasing ? 'VENDOR' : 'CUSTOMER'),
        config.payment ? [] : api.listProducts(),
        config.warehouse ? api.listWarehouses() : [],
        config.payment ? api.listCashBankAccounts() : [],
      ]);
      setSources(sourceList);
      setPartners(partnerList);
      setProducts(productList);
      setWarehouses(warehouseList);
      setBanks(bankList);
      setForm({ ...blankForm(), warehouse: warehouseList.length === 1 ? warehouseList[0].id : '' });
    } catch (err) {
      setError(apiErrorMessage(err, 'Data untuk formulir gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }

  function chooseSource(id: string) {
    if (!form) return;
    const source = sources.find(item => item.id === id);
    if (!source) {
      setForm({ ...form, source: '', partner: '', amount: '', lines: [blankLine()] });
      return;
    }
    const lines = source.items
      .filter(item => !config.returns || Number(item.returnable_qty ?? item.qty) > 0)
      .map(item => ({
        product: item.product_id,
        // Retur: jumlah diisi pengguna per barang, supaya tidak seluruh dokumen teretur tanpa sengaja.
        quantity: config.returns ? '' : String(Number(item.qty)),
        price: String(Number(item.unit_price)),
        limit: config.returns ? String(Number(item.returnable_qty ?? item.qty)) : undefined,
      }));
    setForm({
      ...form, source: id, partner: source.partner_id,
      warehouse: source.warehouse_id ?? form.warehouse,
      amount: config.payment ? String(Number(source.remaining_amount ?? 0)) : '',
      lines: lines.length ? lines : [blankLine()],
    });
  }

  function changeLine(index: number, change: Partial<Line>) {
    if (form) setForm({ ...form, lines: form.lines.map((line, i) => (i === index ? { ...line, ...change } : line)) });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form || saving) return;
    const lines = form.lines.filter(line => line.product && Number(line.quantity) > 0);
    if (config.source?.required && !form.source) {
      setFormError(`Pilih ${config.source.label.toLowerCase()} lebih dulu.`);
      return;
    }
    if (!config.payment && (!form.partner || !lines.length || (config.price && lines.some(line => line.price === '')))) {
      setFormError(`Lengkapi ${partnerLabel.toLowerCase()} dan isi minimal satu barang dengan jumlah${config.price ? ' dan harga' : ''}.`);
      return;
    }
    const payload: Record<string, unknown> = { [config.dateField]: form.date, notes: form.notes || null };
    if (config.source && form.source) payload[config.source.field] = form.source;
    if (config.payment) {
      payload.bank_account_id = form.bank;
      payload[config.payment] = form.amount || '0';
      payload.discount_amount = form.discount || '0';
      if (form.pph) {
        payload.withholding = {
          tax_type: form.pph, base_amount: form.pphBase, rate: form.pphRate, certificate_number: form.pphCertificate || null,
        };
      }
    } else {
      payload[purchasing ? 'vendor_id' : 'customer_id'] = form.partner;
      payload.items = lines.map(line => ({
        product_id: line.product, qty: line.quantity, ...(config.price ? { [config.price.field]: line.price } : {}),
      }));
      if (config.warehouse) payload.warehouse_id = form.warehouse;
      if (config.returns) payload.reason_code = form.reason;
      if (config.invoice) {
        payload.due_date = form.due || null;
        payload.tax_rate = form.tax === '' ? null : form.tax;
        if (!purchasing) payload.salesman_name = form.salesperson || null;
      }
    }
    setSaving(true);
    setFormError('');
    try {
      const result = await api.createDocument(config.path, payload);
      setNotice(`${config.title} ${result[config.numberField] ?? ''} tersimpan dan terjurnal.`);
      setForm(null);
      setQuery('');
      await load();
    } catch (err) {
      setFormError(apiErrorMessage(err, `${config.title} gagal disimpan.`));
    } finally {
      setSaving(false);
    }
  }

  const search = query.trim().toLowerCase();
  const filtered = rows.filter(row => (
    [row.number, row.partner_name, row.source_number ?? '', row.notes ?? ''].some(value => value.toLowerCase().includes(search))
  ));
  const subtotal = form ? form.lines.reduce((total, line) => total + Number(line.quantity) * Number(line.price), 0) : 0;
  const chosen = form && sources.find(source => source.id === form.source);
  const withheld = form ? withheldTax(form) : 0;

  /** Jumlah ikut berkurang sebesar potongan dan PPh, kecuali sudah diubah sendiri oleh pengguna. */
  function changeDeduction(change: Partial<PaymentForm>) {
    if (!form) return;
    const full = (values: PaymentForm) => Number(chosen?.remaining_amount ?? 0) - Number(values.discount) - withheldTax(values);
    const next = { ...form, ...change };
    setForm(Number(form.amount) === full(form) ? { ...next, amount: String(Math.max(full(next), 0)) } : next);
  }
  const showRemaining = Boolean(config.invoice);
  const totalLabel = kind === 'sales/surat-jalan' ? 'Harga pokok' : 'Total';
  const columns = showRemaining ? 8 : 7;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text={`Memuat ${config.title.toLowerCase()}…`} />
      <header className="erp-topbar">
        <div>
          <h1 className="erp-topbar-title">{config.title}</h1>
          <p className="erp-topbar-sub">{config.hint}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="erp-btn" disabled={loading} onClick={() => void load()}>Muat ulang</button>
          {canCreate && kind === 'purchases/faktur' && <button type="button" className="erp-btn" disabled={loading} onClick={() => { setNotice(''); setInventoryInvoice(true); }}>Faktur dari penerimaan gudang</button>}
          {canCreate && <button type="button" className="erp-btn erp-btn-primary" disabled={loading} onClick={() => void openForm()}>Catat {config.title.toLowerCase()}</button>}
        </div>
      </header>
      <div className="erp-scroll">
        <FinanceWorkflowNav workflow={workflow} />
        <div className="erp-form-row mb-4">
          <label className="erp-field">
            <span className="erp-label">Cari</span>
            <input className="erp-input" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nomor, nama, atau catatan" />
          </label>
        </div>
        {error && <p className="erp-hint mb-3" role="alert">{error}</p>}
        {notice && <p className="erp-hint mb-3" role="status">{notice}</p>}
        {(!error || rows.length > 0) && <div className="erp-card">
          <FinanceGrid rows={filtered} label={config.title} filterKey={search}>
            {pageRows => <table className="erp-table">
              <thead><tr>
                <th>Nomor</th><th>Tanggal</th><th>{partnerLabel}</th><th>{config.source?.label ?? 'Asal'}</th>
                <th className="text-right">{totalLabel}</th>{showRemaining && <th className="text-right">Sisa</th>}<th>Status</th><th>Aksi</th>
              </tr></thead>
              <tbody>
                {!pageRows.length && <tr><td colSpan={columns}>{search ? 'Tidak ada data yang cocok.' : `Belum ada ${config.title.toLowerCase()}.`}</td></tr>}
                {pageRows.map(row => <tr key={row.id}>
                  <td className="font-semibold">{row.number}</td><td className="whitespace-nowrap">{row.date}</td><td>{row.partner_name}</td>
                  <td>{row.source_number ?? '—'}</td>
                  <td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(row.total_amount)}</td>
                  {showRemaining && <td className="text-right tabular-nums whitespace-nowrap">{fmtCurrency(row.remaining_amount ?? 0)}</td>}
                  <td><span className="chip">{orderStatusLabel(row.status)}</span></td>
                  <td><button type="button" className="erp-btn erp-btn-sm" onClick={() => setSelected(row)}>Rincian</button></td>
                </tr>)}
              </tbody>
            </table>}
          </FinanceGrid>
        </div>}
      </div>

      {form && <div className="erp-modal-overlay">
        <section className="erp-modal" style={{ maxWidth: config.payment ? 600 : 860 }} role="dialog" aria-modal="true" aria-labelledby="finance-document-form">
          <div className="erp-modal-header"><h2 id="finance-document-form" className="erp-modal-title">Catat {config.title}</h2></div>
          <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div className="erp-modal-body flex flex-col gap-4">
              {config.source && <div className="erp-field">
                <span className="erp-label">{config.source.label}{config.source.required ? '' : ' (opsional)'}</span>
                <Select2
                  allowClear={!config.source.required} value={form.source} onChange={chooseSource}
                  placeholder={sources.length ? `Pilih ${config.source.label.toLowerCase()}` : `Tidak ada ${config.source.label.toLowerCase()} yang bisa dipilih`}
                  options={sources.map(source => ({
                    value: source.id, label: `${source.number} · ${source.partner_name}`,
                    subLabel: source.remaining_amount != null ? `Sisa ${fmtCurrency(source.remaining_amount)}` : undefined,
                  }))}
                />
              </div>}
              {!config.payment && <label className="erp-field"><span className="erp-label">{partnerLabel}</span>
                <select required disabled={Boolean(form.source)} className="erp-select" value={form.partner} onChange={e => setForm({ ...form, partner: e.target.value })}>
                  <option value="">Pilih {partnerLabel.toLowerCase()}</option>
                  {partners.map(partner => <option key={partner.id} value={partner.id}>{partner.code} · {partner.name}</option>)}
                </select>
              </label>}
              <div className="erp-two-col-grid">
                <label className="erp-field"><span className="erp-label">{config.dateLabel}</span><input type="date" required className="erp-input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
                {config.warehouse && <label className="erp-field"><span className="erp-label">Gudang</span>
                  <select required className="erp-select" value={form.warehouse} onChange={e => setForm({ ...form, warehouse: e.target.value })}>
                    <option value="">Pilih gudang</option>
                    {warehouses.map(warehouse => <option key={warehouse.id} value={warehouse.id}>{warehouse.code} · {warehouse.name}</option>)}
                  </select>
                </label>}
                {config.invoice && <>
                  <label className="erp-field"><span className="erp-label">Jatuh tempo (kosong = 30 hari)</span><input type="date" min={form.date} className="erp-input" value={form.due} onChange={e => setForm({ ...form, due: e.target.value })} /></label>
                  <label className="erp-field"><span className="erp-label">PPN % (kosong = tarif organisasi)</span><input type="number" min="0" max="100" step="0.01" className="erp-input" value={form.tax} onChange={e => setForm({ ...form, tax: e.target.value })} /></label>
                  {!purchasing && <label className="erp-field"><span className="erp-label">Salesperson</span><input className="erp-input" value={form.salesperson} onChange={e => setForm({ ...form, salesperson: e.target.value })} /></label>}
                </>}
                {config.returns && <label className="erp-field"><span className="erp-label">Alasan</span>
                  <input required maxLength={50} list="finance-return-reasons" className="erp-input" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} />
                  <datalist id="finance-return-reasons">{reasons.map(reason => <option key={reason} value={reason} />)}</datalist>
                </label>}
                {config.payment && <>
                  <label className="erp-field"><span className="erp-label">Akun kas / bank</span>
                    <select required className="erp-select" value={form.bank} onChange={e => setForm({ ...form, bank: e.target.value })}>
                      <option value="">Pilih akun</option>
                      {banks.map(account => <option key={account.id} value={account.id}>{account.account_code} · {account.account_name}</option>)}
                    </select>
                  </label>
                  <label className="erp-field"><span className="erp-label">Jumlah (Rp)</span><input required type="number" min="0" step="any" className="erp-input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></label>
                  <label className="erp-field"><span className="erp-label">Potongan pelunasan (Rp)</span><input type="number" min="0" step="any" className="erp-input" value={form.discount} onChange={e => changeDeduction({ discount: e.target.value })} /></label>
                </>}
              </div>
              {config.payment && <fieldset className="flex flex-col gap-3">
                <legend className="erp-label">{purchasing ? 'PPh yang kita potong dari pemasok' : 'PPh kita yang dipotong pelanggan'}</legend>
                <div className="erp-two-col-grid">
                  <label className="erp-field"><span className="erp-label">Jenis PPh</span>
                    <select className="erp-select" value={form.pph} onChange={e => changeDeduction({
                      pph: e.target.value, pphRate: withholdingTypes.find(type => type.value === e.target.value)?.rate ?? '',
                    })}>
                      <option value="">Tidak ada pemotongan</option>
                      {withholdingTypes.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}
                    </select>
                  </label>
                  {form.pph && <>
                    <label className="erp-field"><span className="erp-label">Dasar pengenaan, sebelum PPN (Rp)</span><input required type="number" min="1" step="any" className="erp-input" value={form.pphBase} onChange={e => changeDeduction({ pphBase: e.target.value })} /></label>
                    <label className="erp-field"><span className="erp-label">Tarif (%)</span><input required type="number" min="0.01" max="100" step="any" className="erp-input" value={form.pphRate} onChange={e => changeDeduction({ pphRate: e.target.value })} /></label>
                    <label className="erp-field"><span className="erp-label">Nomor bukti potong (boleh menyusul)</span><input maxLength={60} className="erp-input" value={form.pphCertificate} onChange={e => setForm({ ...form, pphCertificate: e.target.value })} /></label>
                  </>}
                </div>
              </fieldset>}
              {config.payment && chosen && <p className="erp-hint">Sisa faktur {fmtCurrency(chosen.remaining_amount ?? 0)}. Jumlah yang {purchasing ? 'dibayar' : 'diterima'}, potongan{withheld ? `, dan PPh ${fmtCurrency(withheld)}` : ''} tidak boleh melebihinya.</p>}
              {!config.payment && <fieldset className="flex flex-col gap-3">
                <legend className="erp-label">Barang</legend>
                {form.lines.map((line, index) => <div key={index} className="flex flex-wrap items-end gap-2">
                  <div className="erp-field" style={{ flex: '2 1 220px' }}><span className="erp-label">Barang {index + 1}</span><Select2
                    options={products.map(product => ({ value: product.id, label: `${product.sku} · ${product.name}` }))}
                    disabled={Boolean(line.limit)} value={line.product} placeholder="Cari barang" onChange={id => {
                      const product = products.find(item => item.id === id);
                      changeLine(index, { product: id, price: String(Number((purchasing ? product?.cost_price : product?.sale_price) ?? 0)) });
                    }}
                  /></div>
                  <label className="erp-field" style={{ flex: '1 1 110px' }}><span className="erp-label">Jumlah{line.limit ? ` (maks. ${line.limit})` : ''}</span>
                    <input type="number" min="0" max={line.limit} step="any" className="erp-input" value={line.quantity} onChange={e => changeLine(index, { quantity: e.target.value })} /></label>
                  {config.price && <label className="erp-field" style={{ flex: '1 1 140px' }}><span className="erp-label">{config.price.label}</span>
                    <input type="number" min="0" step="any" className="erp-input" value={line.price} onChange={e => changeLine(index, { price: e.target.value })} /></label>}
                  <button type="button" className="erp-btn" disabled={form.lines.length === 1} onClick={() => setForm({ ...form, lines: form.lines.filter((_, i) => i !== index) })}>Hapus</button>
                </div>)}
                {!(config.returns && form.source) && <button type="button" className="erp-btn self-start" onClick={() => setForm({ ...form, lines: [...form.lines, blankLine()] })}>Tambah barang</button>}
                {config.price && <p className="erp-hint">Subtotal {fmtCurrency(subtotal)}{config.invoice ? ', sebelum PPN' : ''}{config.returns ? '. PPN faktur asalnya ikut diperhitungkan saat disimpan' : ''}</p>}
              </fieldset>}
              <label className="erp-field"><span className="erp-label">Catatan</span><textarea className="erp-textarea" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label>
              {formError && <p role="alert">{formError}</p>}
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" disabled={saving} onClick={() => setForm(null)}>Batal</button>
              <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
            </div>
          </form>
        </section>
      </div>}

      {inventoryInvoice && <InventoryInvoiceForm onClose={() => setInventoryInvoice(false)} onSaved={number => {
        setInventoryInvoice(false);
        setNotice(`Faktur Pembelian ${number} tersimpan dan terjurnal.`);
        setQuery('');
        void load();
      }} />}

      {selected && <div className="erp-modal-overlay">
        <section className="erp-modal" style={{ maxWidth: 720 }} role="dialog" aria-modal="true" aria-labelledby="finance-document-detail">
          <div className="erp-modal-header"><h2 id="finance-document-detail" className="erp-modal-title">{selected.number}</h2></div>
          <div className="erp-modal-body flex flex-col gap-4">
            <dl className="erp-two-col-grid">
              <div><dt className="erp-label">{partnerLabel}</dt><dd>{selected.partner_name}</dd></div>
              <div><dt className="erp-label">{config.dateLabel}</dt><dd>{selected.date}</dd></div>
              {selected.due_date && <div><dt className="erp-label">Jatuh tempo</dt><dd>{selected.due_date}</dd></div>}
              {selected.source_number && <div><dt className="erp-label">{config.source?.label}</dt><dd>{selected.source_number}</dd></div>}
              {showRemaining && <div><dt className="erp-label">PPN</dt><dd>{fmtCurrency(selected.tax_amount)}</dd></div>}
              <div><dt className="erp-label">{totalLabel}</dt><dd>{fmtCurrency(selected.total_amount)}</dd></div>
              {showRemaining && <div><dt className="erp-label">Sisa</dt><dd>{fmtCurrency(selected.remaining_amount ?? 0)}</dd></div>}
              <div><dt className="erp-label">Status</dt><dd>{orderStatusLabel(selected.status)}</dd></div>
              {selected.notes && <div><dt className="erp-label">Catatan</dt><dd>{selected.notes}</dd></div>}
            </dl>
            {selected.items.length > 0 && <table className="erp-table">
              <thead><tr><th>Barang</th><th className="text-right">Jumlah</th><th className="text-right">Harga satuan</th></tr></thead>
              <tbody>{selected.items.map((item, index) => <tr key={index}>
                <td>{item.sku} · {item.product_name}</td><td className="text-right tabular-nums">{Number(item.qty)}</td>
                <td className="text-right tabular-nums">{fmtCurrency(item.unit_price)}</td>
              </tr>)}</tbody>
            </table>}
          </div>
          <div className="erp-modal-footer"><button type="button" className="erp-btn" onClick={() => setSelected(null)}>Tutup</button></div>
        </section>
      </div>}
    </div>
  );
}

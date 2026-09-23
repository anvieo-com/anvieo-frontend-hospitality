'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { ArrowLeft, Save, Search, X } from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Option { id: string; label: string; sub?: string }

function SearchSelect({
  label, placeholder, options, loading, value, onChange,
}: {
  label: string;
  placeholder: string;
  options: Option[];
  loading?: boolean;
  value: Option | null;
  onChange: (o: Option | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const filtered = options.filter(o =>
    !query.trim() ||
    o.label.toLowerCase().includes(query.toLowerCase()) ||
    (o.sub || '').toLowerCase().includes(query.toLowerCase())
  ).slice(0, 30);

  return (
    <div className="erp-field" ref={ref} style={{ position: 'relative' }}>
      <label className="erp-label">{label}</label>
      {value ? (
        <div className="erp-input" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 12.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value.label}</span>
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', display: 'flex' }} onClick={() => onChange(null)}>
            <X size={13} />
          </button>
        </div>
      ) : (
        <div className="erp-input" style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }} onClick={() => setOpen(true)}>
          <Search size={13} style={{ color: '#94a3b8', flexShrink: 0 }} />
          <input
            style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: 12.5 }}
            placeholder={placeholder}
            value={open ? query : ''}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => setOpen(true)}
          />
        </div>
      )}
      {open && !value && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, marginTop: 4,
          background: 'var(--erp-surface, #fff)', border: '1px solid var(--erp-border, #e2e8f0)',
          borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', maxHeight: 240, overflowY: 'auto',
        }} data-keep-color>
          {loading ? (
            <div style={{ padding: 12, fontSize: 12, color: '#94a3b8' }}>Memuat...</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 12, fontSize: 12, color: '#94a3b8' }}>Tidak ada hasil</div>
          ) : filtered.map(o => (
            <div key={o.id}
              onClick={() => { onChange(o); setOpen(false); setQuery(''); }}
              style={{ padding: '9px 12px', cursor: 'pointer', borderBottom: '1px solid var(--erp-border, #f1f5f9)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--erp-brand-light, #f1f5f9)')}
              onMouseLeave={e => (e.currentTarget.style.background = '')}
            >
              <div style={{ fontSize: 12.5, fontWeight: 700 }}>{o.label}</div>
              {o.sub && <div style={{ fontSize: 11, color: '#94a3b8' }}>{o.sub}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const DEAL_TYPES = [
  { value: 'product', label: 'Produk' },
  { value: 'service', label: 'Layanan' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'subscription', label: 'Langganan' },
];

export default function CreateOpportunityPage() {
  const router = useRouter();
  const { can } = useCrmPerm('opportunities');
  const canCreate = can('create');

  const [loadingMasters, setLoadingMasters] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [contacts, setContacts] = useState<Option[]>([]);
  const [companies, setCompanies] = useState<Option[]>([]);
  const [reps, setReps] = useState<Option[]>([]);
  const [currencies, setCurrencies] = useState<Option[]>([]);
  const [stages, setStages] = useState<any[]>([]);

  const [selContact, setSelContact] = useState<Option | null>(null);
  const [selCompany, setSelCompany] = useState<Option | null>(null);
  const [selOwner, setSelOwner] = useState<Option | null>(null);

  const [form, setForm] = useState({
    name: '',
    deal_type: 'product',
    expected_revenue: '',
    currency_id: '',
    expected_close_date: '',
    stage_id: '',
    description: '',
    tags: '',
  });

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    const toOpts = (rows: any[], labelKey = 'name'): Option[] =>
      (rows || []).map((r: any) => ({ id: r.id, label: r.name || r.full_name || r.first_name || String(r.id), sub: r.company_name || r.email || r.work }));
    Promise.all([
      api.get('/crm/masters/contacts?limit=200').catch(() => ({ data: [] })),
      api.get('/crm/masters/companies?limit=200').catch(() => ({ data: [] })),
      api.get('/crm/masters/sales-reps').catch(() => ({ data: [] })),
      api.get('/crm/masters/currencies').catch(() => ({ data: [] })),
      api.get('/crm/opportunities/stages').catch(() => ({ data: [] })),
    ]).then(([c, co, r, cur, st]) => {
      setContacts(toOpts(c.data));
      setCompanies(toOpts(co.data));
      setReps(toOpts(r.data));
      setCurrencies((cur.data || []).map((x: any) => ({ id: x.id, label: `${x.code || x.name}${x.symbol ? ` (${x.symbol})` : ''}` })));
      const stList: any[] = st.data || [];
      setStages(stList);
      const first = stList.slice().sort((a, b) => (a.sequence || 0) - (b.sequence || 0))[0];
      if (first) set('stage_id', first.id);
    }).finally(() => setLoadingMasters(false));
  }, []);

  const handleSave = async () => {
    if (!form.name.trim()) return notify('Nama deal wajib diisi', false);
    if (!form.expected_revenue || Number(form.expected_revenue) <= 0) return notify('Nilai deal harus lebih dari 0', false);
    if (!selCompany && !selContact) return notify('Pilih perusahaan atau kontak minimal satu', false);
    setSaving(true);
    try {
      const payload: any = {
        name: form.name.trim(),
        contact_id: selContact?.id || null,
        company_id: selCompany?.id || null,
        deal_type: form.deal_type,
        expected_revenue: Number(form.expected_revenue),
        currency_id: form.currency_id || null,
        expected_close_date: form.expected_close_date || null,
        stage_id: form.stage_id || null,
        owner_id: selOwner?.id || null,
        description: form.description.trim() || null,
        tags: form.tags.trim() ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      };
      const res = await api.post('/crm/opportunities', payload);
      notify('Deal berhasil dibuat');
      router.push(`/crm/opportunities/${res.data?.id || ''}`);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan deal', false); }
    finally { setSaving(false); }
  };

  if (!canCreate) {
    return (
      <div className="erp-page"><div className="erp-scroll">
        <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626', fontWeight: 700 }}>
          Anda tidak memiliki izin untuk menambah deal.
        </div>
      </div></div>
    );
  }

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/opportunities')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">Tambah Deal</div>
            <div className="erp-topbar-sub">Daftarkan peluang penjualan baru</div>
          </div>
        </div>
        <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
          <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Deal'}
        </button>
      </div>

      <div className="erp-scroll">
        <LoadingOverlay loading={loadingMasters} />
        <div className="erp-card" style={{ padding: 24, maxWidth: 860 }}>
          <div className="erp-form-row">
            <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
              <label className="erp-label">Nama Deal *</label>
              <input className="erp-input" value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="cth. Pengadaan 50 Unit Server 2026" />
            </div>
          </div>

          <div className="erp-form-row">
            <SearchSelect
              label="Kontak"
              placeholder="Cari kontak..."
              options={contacts}
              value={selContact}
              onChange={o => {
                setSelContact(o);
                // auto-link company of the contact when known
                if (o?.sub && !selCompany) {
                  const match = companies.find(c => c.label.toLowerCase() === o.sub!.toLowerCase());
                  if (match) setSelCompany(match);
                }
              }}
            />
            <SearchSelect label="Perusahaan" placeholder="Cari perusahaan..." options={companies} value={selCompany} onChange={setSelCompany} />
          </div>

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Tipe Deal</label>
              <select className="erp-select" value={form.deal_type} onChange={e => set('deal_type', e.target.value)}>
                {DEAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="erp-field">
              <label className="erp-label">Nilai Deal (Expected Revenue) *</label>
              <input className="erp-input" type="number" min={0} value={form.expected_revenue}
                onChange={e => set('expected_revenue', e.target.value)} placeholder="cth. 250000000" />
            </div>
            <div className="erp-field" style={{ minWidth: 130 }}>
              <label className="erp-label">Mata Uang</label>
              <select className="erp-select" value={form.currency_id} onChange={e => set('currency_id', e.target.value)}>
                <option value="">IDR (Default)</option>
                {currencies.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
          </div>

          <div className="erp-form-row">
            <div className="erp-field">
              <label className="erp-label">Target Close</label>
              <input className="erp-input" type="date" value={form.expected_close_date}
                onChange={e => set('expected_close_date', e.target.value)} />
            </div>
            <div className="erp-field">
              <label className="erp-label">Tahap Awal</label>
              <select className="erp-select" value={form.stage_id} onChange={e => set('stage_id', e.target.value)}>
                {stages.slice().sort((a, b) => (a.sequence || 0) - (b.sequence || 0)).map(s => (
                  <option key={s.id} value={s.id}>{s.name} ({s.probability ?? 0}%)</option>
                ))}
              </select>
            </div>
          </div>

          <div className="erp-form-row">
            <SearchSelect label="Owner (Sales)" placeholder="Cari karyawan / sales..." options={reps} value={selOwner} onChange={setSelOwner} />
            <div className="erp-field">
              <label className="erp-label">Tag (pisahkan dengan koma)</label>
              <input className="erp-input" value={form.tags} onChange={e => set('tags', e.target.value)}
                placeholder="cth. prioritas, tender, repeat-order" />
            </div>
          </div>

          <div className="erp-field" style={{ marginBottom: 8 }}>
            <label className="erp-label">Deskripsi</label>
            <textarea className="erp-textarea" rows={4} value={form.description}
              onChange={e => set('description', e.target.value)}
              placeholder="Konteks, kebutuhan pelanggan, langkah berikutnya..." />
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="erp-btn" onClick={() => router.push('/crm/opportunities')}>Batal</button>
            <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Deal'}
            </button>
          </div>
        </div>
      </div>
</div>
  );
}

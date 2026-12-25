'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Save, Users } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SearchFilterBar,
  SectionCard,
  SimpleModal,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from '../components/SpaPrimitives';
import { SpaCustomer, extractErrorMessage, formatIdr } from '../components/spaTypes';

export default function SpaCustomersPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [customers, setCustomers] = useState<SpaCustomer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({ customer_code: '', full_name: '', phone: '', allergies: '', photo_consent: false, marketing_consent: true });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<SpaCustomer[]>(`/spa-wellness/customers?outlet_id=${selectedOutletId}`);
      setCustomers(res || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => c.full_name.toLowerCase().includes(q) || c.phone.includes(q) || c.customer_code.toLowerCase().includes(q));
  }, [customers, search]);

  return (
    <SpaShell
      title="Data Customer & Rekam Kesehatan"
      subtitle="Alergi, kondisi kesehatan, poin loyalitas & consent foto/marketing terpisah"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={<button type="button" onClick={() => setOpenAdd(true)} className={btnPrimaryCls}><Plus size={14} /> Tambah Customer Baru</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SearchFilterBar search={search} onSearchChange={setSearch} placeholder="Cari kode, nama, atau nomor HP customer..." />

      <SectionCard title={`Direktori Customer (${filtered.length})`} icon={<Users size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {filtered.length} customer</span>}>
        {filtered.length === 0 ? <EmptyState message="Belum ada data customer." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ minWidth: 200 }}>Customer & Kontak</th>
                <th style={{ minWidth: 160 }}>Alergi / Kesehatan</th>
                <th style={{ minWidth: 180 }}>Tier, Poin & Wallet</th>
                <th style={{ width: 170, textAlign: 'center' }}>Consent</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{c.full_name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                      <span style={{ fontFamily: 'monospace', color: 'var(--brand)', fontWeight: 600 }}>{c.customer_code}</span> · {c.phone}
                    </div>
                  </td>
                  <td style={{ color: c.allergies ? 'var(--danger)' : 'var(--text-sub)', fontWeight: c.allergies ? 600 : 400 }}>{c.allergies || '-'}</td>
                  <td>{c.tier} · {c.loyalty_points} pts · {formatIdr(c.wallet_balance)}</td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', gap: 4 }}>
                      <StatusBadge status={c.photo_consent ? 'FOTO:YA' : 'FOTO:NO'} />
                      <StatusBadge status={c.marketing_consent ? 'WA:YA' : 'WA:NO'} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openAdd} title="Tambah Customer Baru" onClose={() => setOpenAdd(false)} variant="drawer">
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/customers', { ...form, outlet_id: selectedOutletId });
            setOpenAdd(false); setSuccess('Customer ditambahkan.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-form-row">
            <ErpField label="Kode Customer *"><input required placeholder="CUST-01" value={form.customer_code} onChange={(e) => setForm({ ...form, customer_code: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Nama Lengkap *"><input required placeholder="Ibu Putri" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <ErpField label="No. WhatsApp *"><input required placeholder="0812..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} /></ErpField>
          <ErpField label="Alergi / Catatan Kesehatan"><input placeholder="Opsional (misal alergi lavender)" value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} className={inputCls} /></ErpField>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
            <input type="checkbox" checked={form.photo_consent} onChange={(e) => setForm({ ...form, photo_consent: e.target.checked })} />
            <span>Setuju foto dokumentasi before/after</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
            <input type="checkbox" checked={form.marketing_consent} onChange={(e) => setForm({ ...form, marketing_consent: e.target.checked })} />
            <span>Setuju pesan pengingat & promo WhatsApp</span>
          </label>
          <div className="erp-drawer-footer" style={{ margin: '12px -24px -24px', padding: '16px 24px' }}>
            <button type="button" onClick={() => setOpenAdd(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Customer Baru</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

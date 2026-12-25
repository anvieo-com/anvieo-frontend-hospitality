'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Save, Tag } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SectionCard,
  SimpleModal,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { extractErrorMessage } from '../components/spaTypes';

interface PromoRow { id: string; code: string; name: string; promo_type: string; discount_value: number; borne_by: string; quota_total?: number | null; quota_used: number; }

export default function SpaPromosPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [promos, setPromos] = useState<PromoRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', promo_type: 'PERCENT', discount_value: '20', borne_by: 'pusat' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<PromoRow[]>(`/spa-wellness/promos?outlet_id=${selectedOutletId}`);
      setPromos(res || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <SpaShell
      title="Promo & Voucher (Penanggung Diskon K2)"
      subtitle="Diskon pusat pakai basis Gross sebelum diskon agar terapis tidak dirugikan"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={<button type="button" onClick={() => setOpenAdd(true)} className={btnPrimaryCls}><Plus size={14} /> Tambah Promo Baru</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard title={`Daftar Promo & Voucher (${promos.length})`} icon={<Tag size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {promos.length} promo</span>}>
        {promos.length === 0 ? <EmptyState message="Belum ada promo atau voucher." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th>Kode & Nama Promo</th>
                <th style={{ width: 130, textAlign: 'right' }}>Nilai Diskon</th>
                <th style={{ width: 130, textAlign: 'center' }}>Dibiayai Oleh</th>
                <th style={{ width: 130, textAlign: 'center' }}>Kuota</th>
              </tr>
            </thead>
            <tbody>
              {promos.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{p.code}</span> — {p.name}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>{p.discount_value}{p.promo_type === 'PERCENT' ? '%' : ' Rp'}</td>
                  <td style={{ textAlign: 'center' }}><StatusBadge status={p.borne_by.toUpperCase()} /></td>
                  <td style={{ textAlign: 'center' }}>{p.quota_used} / {p.quota_total ?? '∞'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openAdd} title="Tambah Promo Baru" onClose={() => setOpenAdd(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            const now = Date.now();
            await api.post('/spa-wellness/promos', {
              outlet_id: selectedOutletId,
              code: form.code.toUpperCase(),
              name: form.name,
              promo_type: form.promo_type,
              discount_value: Number(form.discount_value),
              borne_by: form.borne_by,
              outlet_share_pct: form.borne_by === 'pusat' ? 0 : 100,
              pusat_share_pct: form.borne_by === 'pusat' ? 100 : 0,
              valid_from: new Date(now).toISOString(),
              valid_to: new Date(now + 30 * 86400 * 1000).toISOString(),
            });
            setOpenAdd(false); setSuccess('Promo berhasil dibuat.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-form-row">
            <ErpField label="Kode Promo *"><input required placeholder="PUSAT20" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Nama Promo *"><input required placeholder="Promo Akhir Bulan" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-form-row">
            <ErpField label="Tipe Diskon">
              <select value={form.promo_type} onChange={(e) => setForm({ ...form, promo_type: e.target.value })} className={selectCls}>
                <option value="PERCENT">Persentase (%)</option><option value="FIXED">Nominal Tetap (Rp)</option>
              </select>
            </ErpField>
            <ErpField label="Nilai Diskon *"><input type="number" required value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <ErpField label="Dibiayai Oleh (K2)">
            <select value={form.borne_by} onChange={(e) => setForm({ ...form, borne_by: e.target.value })} className={selectCls}>
              <option value="pusat">Pusat (Terapis pakai harga Gross sebelum diskon)</option>
              <option value="outlet">Outlet (Terapis pakai NET setelah diskon)</option>
            </select>
          </ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setOpenAdd(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Promo Baru</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

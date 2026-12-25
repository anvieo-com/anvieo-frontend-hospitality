'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FileText, Plus, Save } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SectionCard,
  SimpleModal,
  btnPrimaryCls,
  btnSecondaryCls,
  btnSmPrimaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { SpaCategory, SpaService, extractErrorMessage, formatIdr } from '../components/spaTypes';

interface InvItem { id: string; name: string; unit_of_use: string; }
interface RecipeRow { id: string; version: number; item_id: string; qty_per_session: number; unit_of_use: string; }

export default function SpaRecipesPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [services, setServices] = useState<SpaService[]>([]);
  const [categories, setCategories] = useState<SpaCategory[]>([]);
  const [items, setItems] = useState<InvItem[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [recipes, setRecipes] = useState<RecipeRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<'cat' | 'svc' | 'recipe' | null>(null);
  const [cForm, setCForm] = useState({ code: '', name: '' });
  const [sForm, setSForm] = useState({ category_id: '', code: '', name: '', duration_minutes: 60, buffer_minutes: 15, base_price: '250000', requires_size_factor: true });
  const [rForm, setRForm] = useState({ item_id: '', qty_per_session: '20', unit_of_use: 'ml' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, c, it] = await Promise.all([
        api.get<SpaService[]>('/spa-wellness/services'),
        api.get<SpaCategory[]>('/spa-wellness/categories'),
        selectedOutletId ? api.get<InvItem[]>(`/spa-wellness/inventory/items?outlet_id=${selectedOutletId}`) : Promise.resolve([]),
      ]);
      setServices(s || []);
      setCategories(c || []);
      setItems(it || []);
      if (!selectedServiceId && s?.length) setSelectedServiceId(s[0].id);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId, selectedServiceId]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!selectedServiceId) { setRecipes([]); return; }
    api.get<RecipeRow[]>(`/spa-wellness/services/${selectedServiceId}/recipes`).then(setRecipes).catch(() => setRecipes([]));
  }, [selectedServiceId]);

  return (
    <SpaShell
      title="Layanan & Resep BOM Berversi"
      subtitle="Master kategori, katalog layanan treatment & formula BOM terkunci per versi"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setModal('cat')} className={btnSecondaryCls}><Plus size={14} /> Tambah Kategori</button>
          <button type="button" onClick={() => setModal('svc')} className={btnPrimaryCls}><Plus size={14} /> Tambah Layanan Baru</button>
        </div>
      }
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <div className="erp-two-col-grid">
        <SectionCard title={`Katalog Layanan (${services.length})`} icon={<FileText size={14} />} flushTable>
          {services.length === 0 ? <EmptyState message="Belum ada layanan." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Layanan & Durasi</th><th style={{ textAlign: 'right' }}>Harga Dasar</th></tr></thead>
              <tbody>
                {services.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedServiceId(s.id)}
                    style={{
                      cursor: 'pointer',
                      background: selectedServiceId === s.id ? 'var(--brand-light)' : undefined,
                    }}
                  >
                    <td>
                      <div style={{ fontWeight: 700 }}><span style={{ fontFamily: 'monospace', color: 'var(--brand)' }}>{s.code}</span> — {s.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{s.duration_minutes}m + buffer {s.buffer_minutes}m · BOM v{s.recipe_version}</div>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>{formatIdr(s.base_price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        <SectionCard
          title="Komposisi Resep BOM"
          subtitle="Klik baris layanan di kiri untuk melihat / memperbarui versi BOM"
          icon={<FileText size={14} />}
          flushTable
          action={selectedServiceId && (
            <button type="button" onClick={() => setModal('recipe')} className={btnSmPrimaryCls}>
              <FileText size={12} /> Set Versi BOM Baru
            </button>
          )}
        >
          {recipes.length === 0 ? <EmptyState message="Belum ada resep BOM untuk layanan terpilih." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Versi</th><th>Bahan</th><th style={{ textAlign: 'right' }}>Takaran / Sesi</th></tr></thead>
              <tbody>
                {recipes.map((r) => {
                  const it = items.find((x) => x.id === r.item_id);
                  return (
                    <tr key={r.id}>
                      <td><span className="chip chip-info">v{r.version}</span></td>
                      <td style={{ fontWeight: 600 }}>{it?.name || r.item_id.slice(0, 8)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{r.qty_per_session} {r.unit_of_use}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>

      <SimpleModal open={modal === 'cat'} title="Tambah Kategori Layanan" onClose={() => setModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try { await api.post('/spa-wellness/categories', cForm); setModal(null); setSuccess('Kategori dibuat.'); await loadData(); } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Kode Kategori *"><input required placeholder="MASSAGE" value={cForm.code} onChange={(e) => setCForm({ ...cForm, code: e.target.value })} className={inputCls} /></ErpField>
          <ErpField label="Nama Kategori *"><input required placeholder="Body Massage" value={cForm.name} onChange={(e) => setCForm({ ...cForm, name: e.target.value })} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Kategori</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'svc'} title="Tambah Layanan Treatment Baru" onClose={() => setModal(null)} variant="drawer">
        <form onSubmit={async (e) => {
          e.preventDefault();
          try { await api.post('/spa-wellness/services', { ...sForm, base_price: Number(sForm.base_price) }); setModal(null); setSuccess('Layanan dibuat.'); await loadData(); } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Kategori *">
            <select required value={sForm.category_id} onChange={(e) => setSForm({ ...sForm, category_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Kategori --</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Kode Layanan *"><input required placeholder="SVC-01" value={sForm.code} onChange={(e) => setSForm({ ...sForm, code: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Nama Layanan *"><input required placeholder="Balinese Massage 60m" value={sForm.name} onChange={(e) => setSForm({ ...sForm, name: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-form-row">
            <ErpField label="Durasi (menit)"><input type="number" value={sForm.duration_minutes} onChange={(e) => setSForm({ ...sForm, duration_minutes: Number(e.target.value) })} className={inputCls} /></ErpField>
            <ErpField label="Buffer (menit)"><input type="number" value={sForm.buffer_minutes} onChange={(e) => setSForm({ ...sForm, buffer_minutes: Number(e.target.value) })} className={inputCls} /></ErpField>
            <ErpField label="Harga Dasar (Rp)"><input type="number" value={sForm.base_price} onChange={(e) => setSForm({ ...sForm, base_price: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-drawer-footer" style={{ margin: '12px -24px -24px', padding: '16px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Layanan Baru</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'recipe'} title="Set Resep BOM Layanan" onClose={() => setModal(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post(`/spa-wellness/services/${selectedServiceId}/recipes`, [{ item_id: rForm.item_id, qty_per_session: Number(rForm.qty_per_session), unit_of_use: rForm.unit_of_use }]);
            setModal(null); setSuccess('Versi resep BOM baru aktif.'); await loadData();
            const rec = await api.get<RecipeRow[]>(`/spa-wellness/services/${selectedServiceId}/recipes`);
            setRecipes(rec || []);
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Item Bahan *">
            <select required value={rForm.item_id} onChange={(e) => setRForm({ ...rForm, item_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Item --</option>
              {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit_of_use})</option>)}
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Takaran per Sesi *"><input type="number" step="0.01" required value={rForm.qty_per_session} onChange={(e) => setRForm({ ...rForm, qty_per_session: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Satuan Pakai *"><input required placeholder="ml / gr" value={rForm.unit_of_use} onChange={(e) => setRForm({ ...rForm, unit_of_use: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Versi BOM</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}

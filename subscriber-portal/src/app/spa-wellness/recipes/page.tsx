'use client';

import { useState } from 'react';
import { FlaskConical, FolderTree, Ruler, Sparkles } from 'lucide-react';
import { Code, CrudPanel, Sub, Tabs } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { FeedbackBanner, btnSmSecondaryCls } from '../components/SpaPrimitives';
import { SpaCategory, SpaService, SpaSkill, formatIdr } from '../components/spaTypes';
import { asOptions, nameOf, useSpaLists } from '../components/useSpaLists';
import { RecipeEditor, StockItem } from './RecipeEditor';

type Service = SpaService & { is_active: boolean };
interface SizeFactor { id: string; service_id: string | null; size_code: string; multiplier: number; requires_manager_approval_if_upgraded: boolean }
const menu = '/spa-wellness/recipes';
const roomTypes = [{ value: 'single', label: 'Single' }, { value: 'couple', label: 'Couple' }, { value: 'vip', label: 'VIP' }, { value: 'hair_station', label: 'Kursi rambut' }];

export default function SpaRecipesPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [tab, setTab] = useState('services');
  const [version, setVersion] = useState(0);
  const [recipe, setRecipe] = useState<Service | null>(null);
  const [message, setMessage] = useState('');
  const reload = () => setVersion(v => v + 1);
  const { lists, error } = useSpaLists<{ categories: SpaCategory[]; skills: SpaSkill[]; services: SpaService[]; items: StockItem[] }>(
    { categories: 'categories', skills: 'skills', services: 'services', items: selectedOutletId && 'inventory/items?outlet_id=' + selectedOutletId }, version);

  return <SpaShell title="Treatment dan resep" subtitle="Harga, durasi, dan bahan tiap treatment" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={selectOutlet} onRefreshOutlets={refreshOutlets} onRefreshPage={reload}>
    <FeedbackBanner error={error} success={message} onClear={() => setMessage('')}/>
    <Tabs value={tab} onChange={setTab} tabs={[{ value: 'services', label: 'Treatment' }, { value: 'categories', label: 'Kategori' }, { value: 'sizes', label: 'Faktor ukuran' }]}/>
    {tab === 'services' && <CrudPanel<Service> resource="services" menu={menu} noun="Treatment" title="Daftar treatment" icon={<Sparkles size={14}/>} version={version}
      defaults={{ duration_minutes: '60', buffer_minutes: '15', required_room_type: 'single', noshow_forfeit_percent: '50', deposit_amount: '0', category_id: lists.categories[0]?.id || '' }}
      search={s => s.code + ' ' + s.name + ' ' + nameOf(lists.categories, s.category_id)}
      fields={[
        { name: 'code', label: 'Kode', required: true, placeholder: 'MSG-60' },
        { name: 'name', label: 'Nama treatment', required: true },
        { name: 'category_id', label: 'Kategori', type: 'select', required: true, options: asOptions(lists.categories) },
        { name: 'base_price', label: 'Harga (Rp)', type: 'number', required: true },
        { name: 'duration_minutes', label: 'Durasi standar (menit)', type: 'number', min: 5, step: 5, required: true, hint: 'Dipakai sebagai durasi awal di POS dan kalender.' },
        { name: 'extension_price_30min', label: 'Tambahan per 30 menit (Rp)', type: 'number', hint: 'Kosong berarti sebanding dengan harga standar. Isi 0 bila gratis.' },
        { name: 'buffer_minutes', label: 'Jeda setelahnya (menit)', type: 'number', step: 5, required: true },
        { name: 'required_room_type', label: 'Jenis ruangan', type: 'select', required: true, options: roomTypes },
        { name: 'required_skill_ids', label: 'Keahlian yang dibutuhkan', type: 'multi', options: asOptions(lists.skills) },
        { name: 'is_pair_service', label: 'Dikerjakan dua terapis untuk satu tamu', type: 'checkbox' },
        { name: 'is_couple_service', label: 'Untuk dua tamu sekaligus', type: 'checkbox' },
        { name: 'requires_size_factor', label: 'Bahan mengikuti ukuran tamu', type: 'checkbox' },
        { name: 'deposit_required', label: 'Wajib DP', type: 'checkbox' },
        { name: 'deposit_amount', label: 'Nominal DP (Rp)', type: 'number', required: true, when: f => Boolean(f.deposit_required) },
        { name: 'noshow_forfeit_percent', label: 'Hangus bila tidak datang (%)', type: 'percent', required: true },
        { name: 'repeat_interval_days', label: 'Ingatkan ulang setelah (hari)', type: 'number', min: 1, step: 1 },
        { name: 'description', label: 'Keterangan', type: 'textarea', wide: true },
      ]}
      rowActions={s => <button type="button" className={btnSmSecondaryCls} onClick={() => setRecipe(s)}><FlaskConical size={12}/> Resep</button>}
      columns={[
        { label: 'Treatment', render: s => <><strong>{s.name}</strong><Sub><Code>{s.code}</Code> · {nameOf(lists.categories, s.category_id)}</Sub></> },
        { label: 'Durasi', render: s => <>{s.duration_minutes} menit<Sub>jeda {s.buffer_minutes} menit</Sub></> },
        { label: 'Harga', align: 'right', render: s => <><strong>{formatIdr(s.base_price)}</strong><Sub>+30 menit {s.extension_price_30min == null ? 'sebanding' : formatIdr(s.extension_price_30min)}</Sub></> },
        { label: 'Keahlian', render: s => s.required_skill_ids?.map(id => nameOf(lists.skills, id)).join(', ') || '-' },
        { label: 'Resep', align: 'center', render: s => 'v' + s.recipe_version },
      ]}/>}
    {tab === 'categories' && <CrudPanel<SpaCategory & { is_active: boolean }> resource="categories" menu={menu} noun="Kategori" title="Kategori treatment" icon={<FolderTree size={14}/>} version={version} onChanged={reload}
      defaults={{ sort_order: String(lists.categories.length + 1) }}
      fields={[{ name: 'code', label: 'Kode', required: true }, { name: 'name', label: 'Nama', required: true }, { name: 'sort_order', label: 'Urutan tampil', type: 'number', step: 1, required: true }, { name: 'description', label: 'Keterangan', type: 'textarea', wide: true }]}
      columns={[{ label: 'Kategori', render: c => <><strong>{c.name}</strong><Sub><Code>{c.code}</Code></Sub></> }, { label: 'Keterangan', render: c => c.description || '-' }, { label: 'Urutan', align: 'center', render: c => c.sort_order }]}/>}
    {tab === 'sizes' && <CrudPanel<SizeFactor> resource="size-factors" menu={menu} noun="Ukuran" title="Faktor ukuran" subtitle="Pengali takaran bahan, dipilih saat check-in" icon={<Ruler size={14}/>} version={version}
      defaults={{ multiplier: '1' }} removeNote="Pilihan ukuran ini hilang dari check-in. Booking lama tidak berubah."
      fields={[
        { name: 'size_code', label: 'Ukuran', required: true, placeholder: 'M' },
        { name: 'multiplier', label: 'Pengali', type: 'number', min: 0.01, required: true, hint: '1 = takaran resep, 1,3 = 30% lebih banyak.' },
        { name: 'service_id', label: 'Khusus treatment', type: 'select', placeholder: 'Semua treatment', options: asOptions(lists.services) },
        { name: 'requires_manager_approval_if_upgraded', label: 'Naik ke ukuran ini perlu persetujuan manajer', type: 'checkbox' },
      ]}
      columns={[
        { label: 'Ukuran', render: s => <strong>{s.size_code}</strong> },
        { label: 'Berlaku untuk', render: s => s.service_id ? nameOf(lists.services, s.service_id) : 'Semua treatment' },
        { label: 'Pengali', align: 'right', render: s => s.multiplier + '×' },
        { label: 'Persetujuan', align: 'center', render: s => s.requires_manager_approval_if_upgraded ? 'Manajer' : '-' },
      ]}/>}
    {recipe && <RecipeEditor service={recipe} items={lists.items} onClose={() => setRecipe(null)} onSaved={() => { setMessage('Resep ' + recipe.name + ' diperbarui.'); setRecipe(null); reload(); }}/>}
  </SpaShell>;
}

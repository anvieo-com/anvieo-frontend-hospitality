'use client';

import { useState } from 'react';
import { Award, BadgePercent, DoorOpen, GraduationCap, Upload, UserCheck, Users } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { Code, CrudPanel, Field, Form, Sub, Tabs } from '../components/CrudPanel';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, FeedbackBanner, SectionCard, StatusBadge, TherapistAvatar, btnSmSecondaryCls, fileToAvatarDataUrl, selectCls } from '../components/SpaPrimitives';
import { HrmEmployeeOption, SpaCategory, SpaRoom, SpaSkill, SpaTherapist, SpaTherapistLevel } from '../components/spaTypes';
import { localTime } from '../components/outletTime';
import { asOptions, nameOf, useSpaLists } from '../components/useSpaLists';

type Therapist = SpaTherapist & { skill_ids: string[] };
interface Rate { id: string; outlet_id: string | null; level_id: string; category_id: string; rate_percent: number; effective_from: string; effective_to: string | null }
type Named<T> = T & { is_active: boolean };

const menu = '/spa-wellness/therapists';
const roomTypes = [{ value: 'single', label: 'Single' }, { value: 'couple', label: 'Couple' }, { value: 'vip', label: 'VIP' }, { value: 'hair_station', label: 'Kursi rambut' }];
const tabs = [
  { value: 'people', label: 'Terapis' }, { value: 'skills', label: 'Keahlian' }, { value: 'levels', label: 'Level' },
  { value: 'rates', label: 'Tarif komisi' }, { value: 'rooms', label: 'Ruangan dan bed' }, { value: 'hr', label: 'Karyawan HR' },
];

function Photo({ form, patch }: { form: Form; patch: (next: Form) => void }) {
  const [error, setError] = useState('');
  return <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
    <TherapistAvatar name={String(form.full_name || 'Terapis')} avatarUrl={String(form.avatar_url || '')} size={56}/>
    <label className={btnSmSecondaryCls} style={{ cursor: 'pointer' }}><Upload size={12}/> Unggah foto
      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        try { patch({ avatar_url: await fileToAvatarDataUrl(file, 192) }); setError(''); } catch (err) { setError(apiErrorMessage(err, 'Foto tidak dapat dibaca.')); }
      }}/></label>
    {form.avatar_url && <button type="button" className={btnSmSecondaryCls} onClick={() => patch({ avatar_url: '' })}>Hapus foto</button>}
    {error && <span className="erp-hint">{error}</span>}
  </div>;
}

export default function SpaTherapistsPage() {
  const { outlets, selectedOutletId, selectedOutlet, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [tab, setTab] = useState('people');
  const [version, setVersion] = useState(0);
  const reload = () => setVersion(v => v + 1);
  const { lists, error } = useSpaLists<{ levels: SpaTherapistLevel[]; categories: SpaCategory[]; skills: SpaSkill[]; staff: HrmEmployeeOption[] }>(
    { levels: 'therapist-levels', categories: 'categories', skills: 'skills', staff: 'hrm-employees' }, version);
  const today = localTime(new Date(), selectedOutlet?.timezone || 'Asia/Jakarta').slice(0, 10);

  const people: Field[] = [
    { name: 'avatar_url', label: 'Foto', wide: true, render: (form, patch) => <Photo form={form} patch={patch}/> },
    { name: 'hrm_employee_id', label: 'Ambil dari karyawan HR', only: 'new', wide: true, hint: 'Biarkan kosong untuk membuat karyawan baru di HR.', render: (form, patch) =>
      <select className={selectCls} aria-label="Ambil dari karyawan HR" value={String(form.hrm_employee_id || '')} onChange={e => {
        const person = lists.staff.find(s => s.id === e.target.value);
        patch(person ? { hrm_employee_id: person.id, employee_code: person.emp_number, full_name: person.name, phone: person.mobile || '', email: person.email || '', avatar_url: person.foto || '' } : { hrm_employee_id: '' });
      }}>
        <option value="">Karyawan baru</option>
        {lists.staff.filter(s => s.active).map(s => <option key={s.id} value={s.id}>{s.emp_number} · {s.name} ({s.work})</option>)}
      </select> },
    { name: 'employee_code', label: 'Kode terapis', required: true, fixed: true, placeholder: 'TH-005' },
    { name: 'full_name', label: 'Nama lengkap', required: true },
    { name: 'phone', label: 'Nomor HP', type: 'tel' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'level_id', label: 'Level', type: 'select', required: true, options: asOptions(lists.levels) },
    { name: 'status', label: 'Status', type: 'select', only: 'edit', required: true, options: [{ value: 'ACTIVE', label: 'Aktif' }, { value: 'INACTIVE', label: 'Nonaktif' }] },
    { name: 'skill_ids', label: 'Keahlian', type: 'multi', options: asOptions(lists.skills), hint: 'Treatment hanya bisa dipesan ke terapis yang menguasai keahliannya.' },
    { name: 'employment_status', label: 'Hubungan kerja', type: 'select', required: true, options: [{ value: 'karyawan', label: 'Karyawan (gaji dan komisi)' }, { value: 'mitra', label: 'Mitra (komisi saja)' }] },
    { name: 'join_date', label: 'Tanggal bergabung', type: 'date' },
    { name: 'base_salary', label: 'Gaji pokok (Rp)', type: 'number', when: f => f.employment_status === 'karyawan' },
    { name: 'payout_bank_name', label: 'Bank pencairan komisi' },
    { name: 'payout_account_number', label: 'Nomor rekening' },
    { name: 'payout_account_holder', label: 'Atas nama' },
  ];

  return <SpaShell title="Terapis dan ruangan" subtitle="Terapis, keahlian, komisi, dan bed" outlets={outlets} selectedOutletId={selectedOutletId}
    onSelectOutlet={selectOutlet} onRefreshOutlets={refreshOutlets} onRefreshPage={reload}>
    <FeedbackBanner error={error}/>
    <Tabs tabs={tabs} value={tab} onChange={setTab}/>

    {selectedOutletId && tab === 'people' && <CrudPanel<Therapist> key={'p' + selectedOutletId} resource="therapists" menu={menu} noun="Terapis" title="Daftar terapis" icon={<UserCheck size={14}/>}
      version={version} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId, sync_to_hrm: true }} fields={people}
      defaults={{ employment_status: 'karyawan', join_date: today, base_salary: '0', level_id: lists.levels[0]?.id || '' }}
      update={(id, values) => api.put('/spa-wellness/therapists/' + id, values)}
      removeNote="Terapis yang sudah punya booking atau komisi tidak bisa dihapus. Ubah statusnya menjadi Nonaktif."
      search={t => [t.full_name, t.employee_code, t.phone].join(' ')}
      columns={[
        { label: 'Terapis', render: t => <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><TherapistAvatar name={t.full_name} avatarUrl={t.avatar_url} size={36}/>
          <div><strong>{t.full_name}</strong><Sub><Code>{t.employee_code}</Code>{t.phone && ' · ' + t.phone}</Sub></div></div> },
        { label: 'Level', render: t => <>{nameOf(lists.levels, t.level_id)}<Sub>{t.employment_status === 'mitra' ? 'Mitra' : 'Karyawan'}</Sub></> },
        { label: 'Keahlian', render: t => t.skill_ids?.map(id => nameOf(lists.skills, id)).join(', ') || <Sub>Belum diisi</Sub> },
        { label: 'Data HR', align: 'center', render: t => <span className={'chip ' + (t.is_hrm_synced ? 'chip-success' : 'chip-warning')}>{t.is_hrm_synced ? 'Tertaut' : 'Belum tertaut'}</span> },
        { label: 'Status', align: 'center', render: t => <StatusBadge status={t.status}/> },
      ]}/>}

    {tab === 'skills' && <CrudPanel<Named<SpaSkill>> resource="skills" menu={menu} noun="Keahlian" title="Keahlian" icon={<GraduationCap size={14}/>} version={version} onChanged={reload}
      fields={[{ name: 'code', label: 'Kode', required: true }, { name: 'name', label: 'Nama', required: true }, { name: 'description', label: 'Keterangan', type: 'textarea', wide: true }]}
      columns={[{ label: 'Keahlian', render: s => <><strong>{s.name}</strong><Sub><Code>{s.code}</Code></Sub></> }, { label: 'Keterangan', render: s => s.description || '-' }]}/>}

    {tab === 'levels' && <CrudPanel<Named<SpaTherapistLevel>> resource="therapist-levels" menu={menu} noun="Level" title="Level terapis" icon={<Award size={14}/>} version={version} onChanged={reload}
      defaults={{ rank_order: String(lists.levels.length + 1) }}
      fields={[{ name: 'code', label: 'Kode', required: true, placeholder: 'SENIOR' }, { name: 'name', label: 'Nama', required: true }, { name: 'rank_order', label: 'Urutan', type: 'number', step: 1, min: 1, required: true }]}
      columns={[{ label: 'Level', render: l => <><strong>{l.name}</strong><Sub><Code>{l.code}</Code></Sub></> }, { label: 'Urutan', align: 'center', render: l => l.rank_order }]}/>}

    {selectedOutletId && tab === 'rates' && <CrudPanel<Rate> key={'c' + selectedOutletId} resource="commission-rates" menu={menu} noun="Tarif" title="Tarif komisi" icon={<BadgePercent size={14}/>}
      subtitle="Sesi memakai tarif yang berlaku saat perawatan dimulai" version={version} query={{ outlet_id: selectedOutletId }}
      defaults={{ effective_from: today, outlet_id: selectedOutletId }} removeNote="Komisi yang sudah tercatat tidak berubah. Untuk mengganti tarif mulai tanggal tertentu, isi tanggal akhirnya lalu buat tarif baru."
      search={r => nameOf(lists.levels, r.level_id) + ' ' + nameOf(lists.categories, r.category_id)}
      fields={[
        { name: 'level_id', label: 'Level', type: 'select', required: true, options: asOptions(lists.levels) },
        { name: 'category_id', label: 'Kategori treatment', type: 'select', required: true, options: asOptions(lists.categories) },
        { name: 'rate_percent', label: 'Komisi (%)', type: 'percent', required: true },
        { name: 'outlet_id', label: 'Berlaku di', type: 'select', placeholder: 'Semua outlet', options: outlets.map(o => ({ value: o.id, label: o.name })) },
        { name: 'effective_from', label: 'Mulai berlaku', type: 'date', required: true },
        { name: 'effective_to', label: 'Berakhir', type: 'date', hint: 'Kosongkan bila masih berlaku.' },
      ]}
      columns={[
        { label: 'Level dan kategori', render: r => <><strong>{nameOf(lists.levels, r.level_id)}</strong><Sub>{nameOf(lists.categories, r.category_id)}{!r.outlet_id && ' · semua outlet'}</Sub></> },
        { label: 'Komisi', align: 'right', render: r => <strong>{r.rate_percent}%</strong> },
        { label: 'Masa berlaku', render: r => r.effective_from + (r.effective_to ? ' s/d ' + r.effective_to : ' dan seterusnya') },
      ]}/>}

    {selectedOutletId && tab === 'rooms' && <CrudPanel<Named<SpaRoom> & { floor?: string; amenities?: string[] }> key={'m' + selectedOutletId} resource="rooms" menu={menu} noun="Ruangan" title="Ruangan dan bed" icon={<DoorOpen size={14}/>}
      version={version} query={{ outlet_id: selectedOutletId }} fixed={{ outlet_id: selectedOutletId }} defaults={{ room_type: 'single', bed_count: '1' }}
      fields={[
        { name: 'code', label: 'Kode', required: true, placeholder: 'RM-01' },
        { name: 'name', label: 'Nama ruangan', required: true },
        { name: 'room_type', label: 'Jenis', type: 'select', required: true, options: roomTypes },
        { name: 'bed_count', label: 'Jumlah bed', type: 'number', min: 1, step: 1, required: true },
        { name: 'floor', label: 'Lantai' },
        { name: 'status', label: 'Status', type: 'select', only: 'edit', required: true, options: [{ value: 'available', label: 'Tersedia' }, { value: 'maintenance', label: 'Perbaikan' }, { value: 'inactive', label: 'Tidak dipakai' }] },
        { name: 'amenities', label: 'Fasilitas', type: 'tags', wide: true, hint: 'Pisahkan dengan koma.' },
      ]}
      columns={[
        { label: 'Ruangan', render: r => <><strong>{r.name}</strong><Sub><Code>{r.code}</Code>{r.floor && ' · ' + r.floor}</Sub></> },
        { label: 'Jenis', render: r => roomTypes.find(t => t.value === r.room_type)?.label || r.room_type },
        { label: 'Bed', align: 'center', render: r => r.bed_count },
        { label: 'Fasilitas', render: r => r.amenities?.join(', ') || '-' },
        { label: 'Status', align: 'center', render: r => <StatusBadge status={r.status}/> },
      ]}/>}

    {tab === 'hr' && <SectionCard title={'Karyawan HR (' + lists.staff.length + ')'} subtitle="Hanya untuk dilihat. Ubah datanya di menu Human Resource." icon={<Users size={14}/>} flushTable>
      {lists.staff.length === 0 ? <EmptyState message="Belum ada karyawan di HR."/> : <table className="erp-table erp-table-compact">
        <thead><tr><th>Karyawan</th><th>Bagian</th><th>Kontak</th><th style={{ textAlign: 'center' }}>Status</th></tr></thead>
        <tbody>{lists.staff.map(s => <tr key={s.id}>
          <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><TherapistAvatar name={s.name} avatarUrl={s.foto} size={30}/><div><strong>{s.name}</strong><Sub><Code>{s.emp_number}</Code></Sub></div></div></td>
          <td>{s.work}</td><td>{s.mobile || s.email || '-'}</td><td style={{ textAlign: 'center' }}><StatusBadge status={s.active ? 'ACTIVE' : 'INACTIVE'}/></td>
        </tr>)}</tbody></table>}
    </SectionCard>}
  </SpaShell>;
}

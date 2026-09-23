'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  MapPin, Plus, Save, Trash2, Loader2, Search, Building2, 
  ChevronRight, ChevronDown, Map as MapIcon, Phone, Hash, CheckCircle, AlertCircle,
  Globe, X, AlertTriangle, CheckCircle2, Info, Layers, UserPlus, Home,
  Mail, Key, Star, Coffee, Utensils, Sparkles, ArrowUpRight,
  CheckSquare, Square, MinusSquare, Pencil, Lock, ShieldAlert, ShieldCheck
} from 'lucide-react';
import Link from 'next/link';
import { dataApi as api } from '@/lib/dataApi';
import dynamic from 'next/dynamic';
import Select from 'react-select';
import LoadingOverlay from "@/components/LoadingOverlay";
import UserFormDrawer from '@/components/UserFormDrawer';
import { usePerm } from '@/components/PermissionGate';
import { resolveWilayah as sharedResolveWilayah, resolveCabang as sharedResolveCabang } from '@/lib/branchHierarchy';

const BranchMap = dynamic(() => import('@/components/BranchMap'), {
  ssr: false,
  loading: () => (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-hover)', borderRadius: 8, border: '1px solid var(--border)' }}>
      <Loader2 className="erp-spin" size={24} style={{ color: 'var(--brand)' }} />
    </div>
  )
});

interface Branch {
  id: string;
  name: string;
  code: string;
  address: string;
  phone: string;
  wilayah_id: string;
  id_prov: string;
  id_kab_kota: string;
  id_kec: string;
  id_desa: string;
  jenis_bisnis: string;
  is_main_branch: boolean;
  is_active: boolean;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  npwp?: string;

  // Operational status (Active operations protect against deletion and key editing)
  is_operational?: boolean;
  operational_reasons?: string[];

  // Hospitality Industry Fields (Hotel, Resto, Villa, Apartemen, etc.)
  hospitality_type?: string;
  star_rating?: number;
  tdup_license?: string;
  email?: string;
  website?: string;
  check_in_time?: string;
  check_out_time?: string;
  total_floors?: number;
  total_rooms?: number;
  max_guests_capacity?: number;
  table_count?: number;
  amenities?: string[];
  hospitality_config?: any;
}


interface GeoItem { code: string; name: string; }

type TreeNodeType = 'jenis' | 'kanwil' | 'kancab' | 'gudang' | 'branch';

const JENIS_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  'Hotel':                   { bg: 'rgba(59, 130, 246, 0.08)', color: '#3b82f6', border: '#bfdbfe' },
  'Resort & Spa':            { bg: 'rgba(14, 165, 233, 0.08)', color: '#0ea5e9', border: '#bae6fd' },
  'Villa & Residence':       { bg: 'rgba(16, 185, 129, 0.08)', color: '#10b981', border: '#a7f3d0' },
  'Restoran, Cafe & Bar':    { bg: 'rgba(245, 158, 11, 0.08)', color: '#f59e0b', border: '#fde68a' },
  'Apartemen & Condotel':    { bg: 'rgba(139, 92, 246, 0.08)', color: '#8b5cf6', border: '#ddd6fe' },
  'Hostel & Guest House':    { bg: 'rgba(236, 72, 153, 0.08)', color: '#ec4899', border: '#fbcfe8' },
  'Glamping & Eco Lodge':    { bg: 'rgba(20, 184, 166, 0.08)', color: '#14b8a6', border: '#99f6e4' },
  'Convention & Event Hall': { bg: 'rgba(99, 102, 241, 0.08)', color: '#6366f1', border: '#c7d2fe' },
  'Hotel & Resort':          { bg: 'rgba(59, 130, 246, 0.08)', color: '#3b82f6', border: '#bfdbfe' },
};

export const getHospitalityIcon = (type?: string, jenis?: string) => {
  const t = (type || jenis || '').toLowerCase();
  if (t.includes('resort') || t.includes('spa')) return <Star size={13} style={{ color: '#0ea5e9' }} />;
  if (t.includes('villa')) return <Home size={13} style={{ color: '#10b981' }} />;
  if (t.includes('resto') || t.includes('cafe') || t.includes('bar') || t.includes('dining')) return <Utensils size={13} style={{ color: '#f59e0b' }} />;
  if (t.includes('apart') || t.includes('condo')) return <Layers size={13} style={{ color: '#8b5cf6' }} />;
  if (t.includes('hostel') || t.includes('guest')) return <Coffee size={13} style={{ color: '#ec4899' }} />;
  if (t.includes('glamp') || t.includes('camp')) return <Sparkles size={13} style={{ color: '#14b8a6' }} />;
  return <Building2 size={13} style={{ color: 'var(--brand)' }} />;
};

export const HOSPITALITY_TYPES = [
  { value: 'hotel', label: 'Hotel (Boutique / City / Business Hotel)' },
  { value: 'resort', label: 'Resort & Spa (Luxury Tropical Resort)' },
  { value: 'villa', label: 'Villa (Private Pool Villa Complex)' },
  { value: 'apartemen', label: 'Apartemen & Condotel (Serviced Residence)' },
  { value: 'resto', label: 'Restoran & Cafe (Dining / Beach Club / Lounge)' },
  { value: 'glamping', label: 'Glamping & Eco Tourism' },
];

export const HOSPITALITY_AMENITIES = [
  { id: 'swimming_pool', label: 'Kolam Renang / Infinity Pool', icon: '🏊' },
  { id: 'spa', label: 'Spa & Wellness Center', icon: '💆' },
  { id: 'gym', label: 'Fitness Center / Gym', icon: '🏋️' },
  { id: 'restaurant', label: 'Restoran & Fine Dining', icon: '🍽️' },
  { id: 'bar_lounge', label: 'Bar, Lounge & Cafe', icon: '🍸' },
  { id: 'free_wifi', label: 'High-Speed Wi-Fi', icon: '📶' },
  { id: 'beach_access', label: 'Akses Pantai Langsung', icon: '🏖️' },
  { id: 'meeting_room', label: 'Ballroom & Ruang Rapat', icon: '👔' },
  { id: 'parking', label: 'Parkir Luas & Valet', icon: '🅿️' },
  { id: 'kitchenette', label: 'Dapur Pribadi / Kitchenette', icon: '🍳' },
  { id: 'front_desk_24h', label: 'Resepsionis 24 Jam', icon: '🛎️' },
  { id: 'shuttle_service', label: 'Shuttle Bandara / Transport', icon: '🚐' },
  { id: 'room_service', label: 'Room Service 24 Jam', icon: '🍴' },
  { id: 'kids_club', label: 'Kids Club & Playground', icon: '🎠' },
];

const selectCustomStyles = {
  control: (base: any, state: any) => ({
    ...base, borderColor: state.isFocused ? 'var(--brand)' : 'var(--border, #cbd5e1)',
    '&:hover': { borderColor: state.isFocused ? 'var(--brand)' : 'var(--border-hover, #94a3b8)' },
    boxShadow: 'none', fontSize: 12, minHeight: '34px', borderRadius: '6px', backgroundColor: 'var(--surface)',
  }),
  valueContainer: (base: any) => ({ ...base, padding: '0 8px' }),
  option: (base: any, state: any) => ({
    ...base, backgroundColor: state.isSelected ? 'var(--brand)' : state.isFocused ? 'var(--brand-light)' : 'transparent',
    color: state.isSelected ? 'white' : 'var(--text-main)', fontSize: 12, cursor: 'pointer',
    '&:active': { backgroundColor: 'var(--brand)' }
  }),
  placeholder: (base: any) => ({ ...base, color: 'var(--text-faint)', fontSize: 12 }),
  singleValue: (base: any) => ({ ...base, color: 'var(--text-main)', fontSize: 12 }),
  menuPortal: (base: any) => ({ ...base, zIndex: 99999 })
};

export default function BranchesPage() {
  const { canCreate, canUpdate, canDelete, canPrint } = usePerm('/settings/branches');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [allBranches, setAllBranches] = useState<Branch[]>([]);
  const [jenisBisnisList, setJenisBisnisList] = useState<{id: string; code: string; name: string; color?: string; is_active: boolean}[]>([]);
  const [activeItem, setActiveItem] = useState<Branch | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<'detail' | 'hospitality' | 'akses'>('detail');

  const [users, setUsers] = useState<any[]>([]);
  const [initialUsers, setInitialUsers] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [selectedAddUser, setSelectedAddUser] = useState<any>(null);
  const [selectedAddGroup, setSelectedAddGroup] = useState<any>(null);

  const [formData, setFormData] = useState<Partial<Branch>>({
    name: '', code: '', address: '', phone: '', wilayah_id: '',
    is_main_branch: false, is_active: true,
    latitude: undefined, longitude: undefined, timezone: 'Asia/Jakarta',
    jenis_bisnis: 'Hotel & Resort', npwp: '',
    id_prov: '', id_kab_kota: '', id_kec: '', id_desa: '',
    hospitality_type: 'hotel',
    star_rating: 5,
    tdup_license: '',
    email: '',
    website: '',
    check_in_time: '14:00',
    check_out_time: '12:00',
    total_floors: 1,
    total_rooms: 0,
    max_guests_capacity: 0,
    table_count: 0,
    amenities: [],
    hospitality_config: {}
  });

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const triggerToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const [allProvincesDropdown, setAllProvincesDropdown] = useState<GeoItem[]>([]);
  const [formKabKotas, setFormKabKotas] = useState<GeoItem[]>([]);
  const [formKecamatans, setFormKecamatans] = useState<GeoItem[]>([]);
  const [formDesas, setFormDesas] = useState<GeoItem[]>([]);

  const [orgLogoBase64, setOrgLogoBase64] = useState<string>('');
  const [branchLogoBase64, setBranchLogoBase64] = useState<string>('');
  const [branchLogoChanged, setBranchLogoChanged] = useState(false);
  const [branchLogoFileName, setBranchLogoFileName] = useState<string>('');
  const branchLogoInputRef = useRef<HTMLInputElement | null>(null);

  const [showUserAccessSlider, setShowUserAccessSlider] = useState(false);
  const [userAccessSaving, setUserAccessSaving] = useState(false);
  const [drawerGeo, setDrawerGeo] = useState<{ provinces: any[]; kabupatens: any[]; kecamatans: [] | any[]; desas: [] | any[] }>({ provinces: [], kabupatens: [], kecamatans: [], desas: [] });

  // ── Modals State for Tambah Wilayah & Tambah Cabang ──
  const [isAddWilayahModalOpen, setIsAddWilayahModalOpen] = useState(false);
  const [isWilayahSaving, setIsWilayahSaving] = useState(false);
  const [addWilayahForm, setAddWilayahForm] = useState({
    jenis_bisnis: 'Hotel & Resort',
    wilayah_type: 'province' as 'province' | 'custom',
    selected_prov: '',
    custom_wilayah_name: '',
    cabang_name: 'Cabang Utama',
    unit_name: '',
    unit_code: ''
  });

  const [isAddCabangModalOpen, setIsAddCabangModalOpen] = useState(false);
  const [isCabangSaving, setIsCabangSaving] = useState(false);
  const [cabangKabKotas, setCabangKabKotas] = useState<GeoItem[]>([]);
  const [addCabangForm, setAddCabangForm] = useState({
    jenis_bisnis: 'Hotel & Resort',
    wilayah_key: '',
    wilayah_name: '',
    cabang_name: '',
    selected_kab_kota: '',
    unit_name: '',
    unit_code: ''
  });

  // ── Hierarchy Checkbox & Bulk Actions ──
  const [selectedBranchIds, setSelectedBranchIds] = useState<Set<string>>(new Set());

  // ── Edit Group Modals (Wilayah & Cabang) ──
  const [editWilayahModal, setEditWilayahModal] = useState<{
    isOpen: boolean;
    oldName: string;
    newName: string;
    idProv?: string;
    branchesCount: number;
    isSaving: boolean;
  }>({ isOpen: false, oldName: '', newName: '', branchesCount: 0, isSaving: false });

  const [editCabangModal, setEditCabangModal] = useState<{
    isOpen: boolean;
    oldName: string;
    newName: string;
    wilayahName: string;
    branchesCount: number;
    isSaving: boolean;
  }>({ isOpen: false, oldName: '', newName: '', wilayahName: '', branchesCount: 0, isSaving: false });

  // ── Delete Confirmation & Operational Protection Modal ──
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    isOpen: boolean;
    branches: Branch[];
    operationalBranches: Branch[];
    cleanBranches: Branch[];
    isDeleting: boolean;
  }>({ isOpen: false, branches: [], operationalBranches: [], cleanBranches: [], isDeleting: false });

  const handleOpenAddWilayahModal = (defaultJenis?: string) => {

    const jb = defaultJenis || (jenisBisnisList[0]?.name || 'Hotel & Resort');
    setAddWilayahForm({
      jenis_bisnis: jb,
      wilayah_type: 'province',
      selected_prov: allProvincesDropdown[0]?.code || '32',
      custom_wilayah_name: '',
      cabang_name: 'Cabang Utama',
      unit_name: '',
      unit_code: ''
    });
    setIsAddWilayahModalOpen(true);
  };

  const handleOpenAddCabangModal = async (defaultJenis?: string, wilKey?: string, wilName?: string) => {
    const jb = defaultJenis || (jenisBisnisList[0]?.name || 'Hotel & Resort');
    const wKey = wilKey || '32';
    const wName = wilName || 'Wilayah Jawa Barat';
    setAddCabangForm({
      jenis_bisnis: jb,
      wilayah_key: wKey,
      wilayah_name: wName,
      cabang_name: '',
      selected_kab_kota: '',
      unit_name: '',
      unit_code: ''
    });
    setIsAddCabangModalOpen(true);
    if (wKey && wKey !== 'utama') {
      try {
        const kabs = await api.get(`/hrm/geo/kabupaten-kota?province_code=${wKey}`);
        setCabangKabKotas(kabs || []);
      } catch {
        setCabangKabKotas([]);
      }
    } else {
      setCabangKabKotas([]);
    }
  };

  // ── Build Tree: Jenis Bisnis > Wilayah > Cabang > Bisnis (Hospitality Hierarchy) ──
  type CabangNode = {
    key: string;
    name: string;
    branches: Branch[];
  };

  type WilayahNode = {
    key: string;
    name: string;
    cabang: Record<string, CabangNode>;
    totalBranches: number;
  };

  type JenisNode = {
    id: string;
    code: string;
    name: string;
    color: string;
    wilayah: Record<string, WilayahNode>;
    totalBranches: number;
  };

  const resolveWilayah = (b: Branch): { key: string; name: string } => {
    return sharedResolveWilayah(b as any, allProvincesDropdown);
  };

  const resolveCabang = (b: Branch): { key: string; name: string } => {
    return sharedResolveCabang(b as any, formKabKotas);
  };

  const treeData = React.useMemo(() => {
    const filtered = search
      ? allBranches.filter(b => b.name.toLowerCase().includes(search.toLowerCase()) || b.code?.toLowerCase().includes(search.toLowerCase()) || b.jenis_bisnis?.toLowerCase().includes(search.toLowerCase()))
      : allBranches;

    // Group branches by normalized jenis_bisnis
    const branchesByJenis: Record<string, Branch[]> = {};
    for (const b of filtered) {
      const jbRaw = (b.jenis_bisnis || '').trim();
      let matchedKey = jbRaw.toUpperCase();
      const foundInMaster = jenisBisnisList.find(j => 
        j.name.trim().toUpperCase() === matchedKey || 
        j.code.trim().toUpperCase() === matchedKey ||
        (matchedKey.includes('HOTEL') && j.code === 'HOTEL') ||
        (matchedKey.includes('RESORT') && j.code === 'RESORT')
      );
      if (foundInMaster) {
        matchedKey = foundInMaster.name.trim().toUpperCase();
      }
      if (!branchesByJenis[matchedKey]) branchesByJenis[matchedKey] = [];
      branchesByJenis[matchedKey].push(b);
    }

    const result: JenisNode[] = [];

    // Master list first — HANYA MUNCULKAN JENIS BISNIS YANG MEMILIKI UNIT BISNIS (matchingBranches.length > 0)
    for (const jb of jenisBisnisList) {
      const jbKey = jb.name.trim().toUpperCase();
      const matchingBranches = branchesByJenis[jbKey] || [];
      if (matchingBranches.length === 0) continue; // Hapus / jangan tampilkan jenis bisnis tanpa bisnis

      const defaultColor = JENIS_COLORS[jb.name]?.color || jb.color || '#3b82f6';
      const wilayahMap: Record<string, WilayahNode> = {};

      for (const b of matchingBranches) {
        const wil = resolveWilayah(b);
        if (!wilayahMap[wil.key]) {
          wilayahMap[wil.key] = { key: wil.key, name: wil.name, cabang: {}, totalBranches: 0 };
        }
        const cab = resolveCabang(b);
        if (!wilayahMap[wil.key].cabang[cab.key]) {
          wilayahMap[wil.key].cabang[cab.key] = { key: cab.key, name: cab.name, branches: [] };
        }
        wilayahMap[wil.key].cabang[cab.key].branches.push(b);
        wilayahMap[wil.key].totalBranches++;
      }

      result.push({
        id: jb.id,
        code: jb.code,
        name: jb.name,
        color: defaultColor,
        wilayah: wilayahMap,
        totalBranches: matchingBranches.length,
      });
    }

    // Append any extra jenis_bisnis that wasn't matched in master (only if branches exist)
    for (const [jbKey, branches] of Object.entries(branchesByJenis)) {
      if (branches.length === 0) continue;
      const existsInMaster = jenisBisnisList.some(jb => jb.name.trim().toUpperCase() === jbKey);
      if (existsInMaster) continue;
      const displayName = branches[0]?.jenis_bisnis || 'Hospitality Lainnya';
      const wilayahMap: Record<string, WilayahNode> = {};
      for (const b of branches) {
        const wil = resolveWilayah(b);
        if (!wilayahMap[wil.key]) {
          wilayahMap[wil.key] = { key: wil.key, name: wil.name, cabang: {}, totalBranches: 0 };
        }
        const cab = resolveCabang(b);
        if (!wilayahMap[wil.key].cabang[cab.key]) {
          wilayahMap[wil.key].cabang[cab.key] = { key: cab.key, name: cab.name, branches: [] };
        }
        wilayahMap[wil.key].cabang[cab.key].branches.push(b);
        wilayahMap[wil.key].totalBranches++;
      }
      result.push({
        id: `extra_${jbKey}`,
        code: displayName,
        name: displayName,
        color: '#6366f1',
        wilayah: wilayahMap,
        totalBranches: branches.length,
      });
    }

    return result;
  }, [jenisBisnisList, allBranches, search, allProvincesDropdown, formKabKotas]);

  // Auto-expand all nodes on first load or data update
  useEffect(() => {
    if (treeData.length > 0 && Object.keys(expanded).length === 0) {
      const autoExpand: Record<string, boolean> = {};
      for (const jb of treeData) {
        autoExpand[`jenis_${jb.id}`] = true;
        for (const wKey of Object.keys(jb.wilayah)) {
          autoExpand[`wil_${jb.id}_${wKey}`] = true;
          for (const cKey of Object.keys(jb.wilayah[wKey].cabang)) {
            autoExpand[`cab_${jb.id}_${wKey}_${cKey}`] = true;
          }
        }
      }
      setExpanded(autoExpand);
    }
  }, [treeData]);

  const activeBranchId = activeItem ? activeItem.id : (isAdding ? 'new-branch' : '');
  const usersWithAccess = React.useMemo(() => {
    if (!activeBranchId) return [];
    return users.filter(u => u.accessible_branches?.some((bid: any) => String(bid).toLowerCase() === String(activeBranchId).toLowerCase()));
  }, [users, activeBranchId]);

  // ── Load Data ──
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [branches, geoProvs, jbList] = await Promise.all([
          api.get('/organization/branches'),
          api.get('/hrm/geo/provinsi').catch(() => []),
          api.get('/workspace/settings/jenis-bisnis').catch(() => []),
        ]);
        setAllBranches(branches || []);
        setAllProvincesDropdown(geoProvs || []);
        setJenisBisnisList(jbList || []);
        try {
          const me = await api.get('/auth/me');
          const [usersData, groupsData] = await Promise.all([
            api.get(`/users/tenant/${me.tenant_id}`).catch(() => []),
            api.get('/workspace/groups').catch(() => [])
          ]);
          setUsers(usersData);
          setInitialUsers(JSON.parse(JSON.stringify(usersData)));
          setGroups(groupsData);
        } catch { /* ignore */ }
      } catch (err: any) {
        triggerToast(err.message || 'Gagal memuat data', 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // ── Cascading geo dropdowns for form ──
  useEffect(() => {
    const loadKabKota = async () => {
      if (!formData.id_prov) { setFormKabKotas([]); return; }
      try { setFormKabKotas(await api.get(`/hrm/geo/kabupaten-kota?province_code=${formData.id_prov}`)); } catch { setFormKabKotas([]); }
    };
    loadKabKota();
  }, [formData.id_prov]);

  useEffect(() => {
    const loadKec = async () => {
      if (!formData.id_kab_kota) { setFormKecamatans([]); return; }
      try { setFormKecamatans(await api.get(`/hrm/geo/kecamatan?kab_kota_code=${formData.id_kab_kota}`)); } catch { setFormKecamatans([]); }
    };
    loadKec();
  }, [formData.id_kab_kota]);

  useEffect(() => {
    const loadDesa = async () => {
      if (!formData.id_kec) { setFormDesas([]); return; }
      try { setFormDesas(await api.get(`/hrm/geo/desa?kec_code=${formData.id_kec}`)); } catch { setFormDesas([]); }
    };
    loadDesa();
  }, [formData.id_kec]);

  useEffect(() => {
    if (activeItem && !isAdding) setFormData(activeItem);
  }, [activeItem, isAdding]);

  // ── Tree toggle ──
  const toggleExpand = (key: string) => {
    setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectBranch = (b: Branch) => {
    setActiveItem(b);
    setIsAdding(false);
    setActiveTab('detail');
  };

  // ── Save ──
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) { triggerToast('Nama wajib diisi!', 'error'); return; }
    setSaving(true);
    const payload: any = {
      ...formData,
      wilayah_id: formData.wilayah_id || null,
      id_prov: formData.id_prov || null,
      id_kab_kota: formData.id_kab_kota || null,
      id_kec: formData.id_kec || null,
      id_desa: formData.id_desa || null,
      npwp: formData.npwp || null
    };
    try {
      let saved: any;
      if (isAdding) {
        saved = await api.post('/organization/branches', payload);
        setAllBranches(prev => [...prev, saved]);
        setActiveItem(saved);
        setIsAdding(false);
      } else if (activeItem) {
        saved = await api.put(`/organization/branches/${activeItem.id}`, payload);
        setAllBranches(prev => prev.map(b => b.id === saved.id ? saved : b));
        setActiveItem(saved);
      }
      if (saved) {
        const userUpdates = users.map(async (u) => {
          const iu = initialUsers.find(i => i.id === u.id);
          if (!iu) return;
          let cur = u.accessible_branches || [];
          if (cur.some((id: any) => String(id).toLowerCase() === 'new-branch')) {
            cur = [...cur.filter((id: any) => String(id).toLowerCase() !== 'new-branch'), saved.id];
            u.accessible_branches = cur;
          }
          const init = iu.accessible_branches || [];
          const hasNow = cur.some((id: any) => String(id).toLowerCase() === String(saved.id).toLowerCase());
          const hadBefore = init.some((id: any) => String(id).toLowerCase() === String(saved.id).toLowerCase());
          if (hasNow !== hadBefore || u.group_id !== iu.group_id) {
            const p: any = {};
            if (hasNow !== hadBefore) p.accessible_branches = cur;
            if (u.group_id !== iu.group_id) { p.group_id = u.group_id || null; p.group_ids = u.group_id ? [u.group_id] : []; }
            await api.put(`/users/${u.id}`, p);
          }
        });
        await Promise.all(userUpdates);
        setUsers([...users]);
        setInitialUsers(JSON.parse(JSON.stringify(users)));
      }
      triggerToast('Cabang berhasil disimpan!');
    } catch (err: any) {
      triggerToast(err.message || 'Gagal menyimpan', 'error');
    } finally { setSaving(false); }
  };

  // ── Hierarchy Selection Helpers ──
  const getWilayahBranches = (wNode: WilayahNode): Branch[] => {
    return Object.values(wNode.cabang).flatMap(c => c.branches);
  };

  const getCabangBranches = (cNode: CabangNode): Branch[] => {
    return cNode.branches;
  };

  const isBranchSelected = (id: string): boolean => {
    return selectedBranchIds.has(id);
  };

  const toggleSelectBranch = (id: string) => {
    setSelectedBranchIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getCabangSelectionState = (branches: Branch[]): 'all' | 'some' | 'none' => {
    if (!branches.length) return 'none';
    const count = branches.filter(b => selectedBranchIds.has(b.id)).length;
    if (count === 0) return 'none';
    if (count === branches.length) return 'all';
    return 'some';
  };

  const toggleSelectCabang = (branches: Branch[]) => {
    setSelectedBranchIds(prev => {
      const next = new Set(prev);
      const allSelected = branches.every(b => next.has(b.id));
      if (allSelected) {
        branches.forEach(b => next.delete(b.id));
      } else {
        branches.forEach(b => next.add(b.id));
      }
      return next;
    });
  };

  const getWilayahSelectionState = (wNode: WilayahNode): 'all' | 'some' | 'none' => {
    const branches = getWilayahBranches(wNode);
    if (!branches.length) return 'none';
    const count = branches.filter(b => selectedBranchIds.has(b.id)).length;
    if (count === 0) return 'none';
    if (count === branches.length) return 'all';
    return 'some';
  };

  const toggleSelectWilayah = (wNode: WilayahNode) => {
    const branches = getWilayahBranches(wNode);
    setSelectedBranchIds(prev => {
      const next = new Set(prev);
      const allSelected = branches.every(b => next.has(b.id));
      if (allSelected) {
        branches.forEach(b => next.delete(b.id));
      } else {
        branches.forEach(b => next.add(b.id));
      }
      return next;
    });
  };

  const renderCheckbox = (state: 'all' | 'some' | 'none', onToggle: (e: React.MouseEvent) => void, title?: string) => {
    return (
      <span
        onClick={(e) => {
          e.stopPropagation();
          onToggle(e);
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          padding: '2px',
          color: state === 'all' || state === 'some' ? 'var(--brand)' : 'var(--text-faint)',
          transition: 'color 0.15s ease'
        }}
        title={title || 'Pilih item'}
      >
        {state === 'all' ? (
          <CheckSquare size={14} style={{ color: 'var(--brand)' }} />
        ) : state === 'some' ? (
          <MinusSquare size={14} style={{ color: 'var(--brand)' }} />
        ) : (
          <Square size={14} />
        )}
      </span>
    );
  };

  // ── Hierarchy Action Handlers (Edit, Delete, Bulk) ──
  const handleOpenEditWilayah = (wNode: WilayahNode) => {
    const branches = getWilayahBranches(wNode);
    setEditWilayahModal({
      isOpen: true,
      oldName: wNode.name,
      newName: wNode.name,
      idProv: wNode.key !== 'utama' ? wNode.key : undefined,
      branchesCount: branches.length,
      isSaving: false
    });
  };

  const handleSaveEditWilayah = async () => {
    if (!editWilayahModal.newName.trim()) {
      triggerToast('Nama Wilayah tidak boleh kosong', 'error');
      return;
    }
    setEditWilayahModal(prev => ({ ...prev, isSaving: true }));
    try {
      await api.put('/organization/branches/rename-group', {
        level: 'wilayah',
        old_name: editWilayahModal.oldName,
        new_name: editWilayahModal.newName.trim(),
        id_prov: editWilayahModal.idProv
      });
      setAllBranches(prev => prev.map(b => {
        const wil = resolveWilayah(b);
        if (wil.name === editWilayahModal.oldName || (editWilayahModal.idProv && b.id_prov === editWilayahModal.idProv)) {
          return {
            ...b,
            hospitality_config: {
              ...(b.hospitality_config || {}),
              wilayah_name: editWilayahModal.newName.trim()
            }
          };
        }
        return b;
      }));
      triggerToast(`Nama wilayah berhasil diubah menjadi "${editWilayahModal.newName.trim()}"!`);
      setEditWilayahModal({ isOpen: false, oldName: '', newName: '', branchesCount: 0, isSaving: false });
    } catch (err: any) {
      triggerToast(err.message || 'Gagal mengubah nama wilayah', 'error');
      setEditWilayahModal(prev => ({ ...prev, isSaving: false }));
    }
  };

  const handleOpenEditCabang = (cNode: CabangNode, wilayahName?: string) => {
    setEditCabangModal({
      isOpen: true,
      oldName: cNode.name,
      newName: cNode.name,
      wilayahName: wilayahName || '',
      branchesCount: cNode.branches.length,
      isSaving: false
    });
  };

  const handleSaveEditCabang = async () => {
    if (!editCabangModal.newName.trim()) {
      triggerToast('Nama Cabang tidak boleh kosong', 'error');
      return;
    }
    setEditCabangModal(prev => ({ ...prev, isSaving: true }));
    try {
      await api.put('/organization/branches/rename-group', {
        level: 'cabang',
        old_name: editCabangModal.oldName,
        new_name: editCabangModal.newName.trim()
      });
      setAllBranches(prev => prev.map(b => {
        const cab = resolveCabang(b);
        if (cab.name === editCabangModal.oldName) {
          return {
            ...b,
            hospitality_config: {
              ...(b.hospitality_config || {}),
              cabang_name: editCabangModal.newName.trim()
            }
          };
        }
        return b;
      }));
      triggerToast(`Nama cabang berhasil diubah menjadi "${editCabangModal.newName.trim()}"!`);
      setEditCabangModal({ isOpen: false, oldName: '', newName: '', wilayahName: '', branchesCount: 0, isSaving: false });
    } catch (err: any) {
      triggerToast(err.message || 'Gagal mengubah nama cabang', 'error');
      setEditCabangModal(prev => ({ ...prev, isSaving: false }));
    }
  };

  const handleTriggerDeleteBranches = (branches: Branch[]) => {
    if (!branches || branches.length === 0) return;
    const operational = branches.filter(b => b.is_operational || b.is_main_branch);
    const clean = branches.filter(b => !b.is_operational && !b.is_main_branch);
    setDeleteConfirmModal({
      isOpen: true,
      branches,
      operationalBranches: operational,
      cleanBranches: clean,
      isDeleting: false
    });
  };

  const handleExecuteDelete = async (targets: Branch[]) => {
    if (!targets || targets.length === 0) return;
    setDeleteConfirmModal(prev => ({ ...prev, isDeleting: true }));
    try {
      const ids = targets.map(b => b.id);
      const res = await api.post('/organization/branches/batch-delete', {
        branch_ids: ids,
        clean_only: true
      });
      const deletedIds: string[] = res.deleted_ids || ids;

      setAllBranches(prev => prev.filter(b => !deletedIds.includes(b.id)));
      setSelectedBranchIds(prev => {
        const next = new Set(prev);
        deletedIds.forEach(id => next.delete(id));
        return next;
      });

      if (activeItem && deletedIds.includes(activeItem.id)) {
        setActiveItem(null);
      }

      setDeleteConfirmModal({
        isOpen: false,
        branches: [],
        operationalBranches: [],
        cleanBranches: [],
        isDeleting: false
      });

      triggerToast(`${deletedIds.length} unit cabang berhasil dihapus!`);
    } catch (err: any) {
      triggerToast(err.message || 'Gagal menghapus cabang', 'error');
      setDeleteConfirmModal(prev => ({ ...prev, isDeleting: false }));
    }
  };

  const handleBulkDelete = () => {
    const selectedBranches = allBranches.filter(b => selectedBranchIds.has(b.id));
    if (!selectedBranches.length) return;
    handleTriggerDeleteBranches(selectedBranches);
  };

  const handleDelete = async () => {
    if (!activeItem) return;
    handleTriggerDeleteBranches([activeItem]);
  };


  const handleAddBranch = (jenis?: string, prov?: string, kabKota?: string, cabangName?: string, wilayahName?: string) => {
    setIsAdding(true);
    setActiveItem(null);
    setActiveTab('detail');
    const defaultJb = jenis || (jenisBisnisList[0]?.name || 'Hotel');
    const jbLower = defaultJb.toLowerCase();
    const hospType = jbLower.includes('resort') ? 'resort' :
                     jbLower.includes('villa') ? 'villa' :
                     jbLower.includes('resto') ? 'resto' :
                     jbLower.includes('apart') ? 'apartemen' :
                     jbLower.includes('glamp') ? 'glamping' : 'hotel';

    setFormData({
      name: '', code: '', address: '', phone: '',
      id_prov: prov || '', id_kab_kota: kabKota || '', id_kec: '', id_desa: '',
      jenis_bisnis: defaultJb, is_main_branch: false, is_active: true,
      timezone: 'Asia/Jakarta', npwp: '',
      hospitality_type: hospType,
      star_rating: 5,
      tdup_license: '',
      email: '',
      website: '',
      check_in_time: '14:00',
      check_out_time: '12:00',
      total_floors: 1,
      total_rooms: 10,
      max_guests_capacity: 20,
      table_count: 0,
      amenities: ['free_wifi', 'front_desk_24h', 'parking'],
      hospitality_config: {
        ...(cabangName ? { cabang_name: cabangName } : {}),
        ...(wilayahName ? { wilayah_name: wilayahName } : {})
      }
    });
  };

  const handleSaveAddWilayah = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addWilayahForm.unit_name.trim()) {
      triggerToast('Nama Unit Properti perdana wajib diisi', 'error');
      return;
    }
    setIsWilayahSaving(true);
    try {
      const provItem = allProvincesDropdown.find(p => p.code === addWilayahForm.selected_prov);
      const wilName = addWilayahForm.wilayah_type === 'custom' && addWilayahForm.custom_wilayah_name.trim()
        ? addWilayahForm.custom_wilayah_name.trim()
        : (provItem ? `Wilayah ${provItem.name}` : 'Wilayah Baru');
      const cabName = addWilayahForm.cabang_name.trim() || 'Cabang Utama';

      const payload = {
        name: addWilayahForm.unit_name.trim(),
        code: addWilayahForm.unit_code.trim() || undefined,
        jenis_bisnis: addWilayahForm.jenis_bisnis,
        id_prov: addWilayahForm.selected_prov || undefined,
        is_active: true,
        is_main_branch: false,
        hospitality_config: {
          wilayah_name: wilName,
          cabang_name: cabName
        }
      };

      const res = await api.post('/organization/branches', payload);
      const saved = res.id ? res : { ...payload, id: 'b_' + Date.now() };
      setAllBranches(prev => [...prev, saved]);
      setActiveItem(saved);
      setIsAdding(false);
      setIsAddWilayahModalOpen(false);
      triggerToast(`Wilayah "${wilName}" dan Unit "${saved.name}" berhasil dibuat!`);
    } catch (err: any) {
      triggerToast(err.message || 'Gagal membuat wilayah baru', 'error');
    } finally {
      setIsWilayahSaving(false);
    }
  };

  const handleSaveAddCabang = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addCabangForm.cabang_name.trim()) {
      triggerToast('Nama Cabang wajib diisi', 'error');
      return;
    }
    if (!addCabangForm.unit_name.trim()) {
      triggerToast('Nama Unit Properti perdana wajib diisi', 'error');
      return;
    }
    setIsCabangSaving(true);
    try {
      const cName = addCabangForm.cabang_name.trim().startsWith('Cabang ') 
        ? addCabangForm.cabang_name.trim() 
        : `Cabang ${addCabangForm.cabang_name.trim()}`;

      const payload = {
        name: addCabangForm.unit_name.trim(),
        code: addCabangForm.unit_code.trim() || undefined,
        jenis_bisnis: addCabangForm.jenis_bisnis,
        id_prov: addCabangForm.wilayah_key !== 'utama' ? addCabangForm.wilayah_key : undefined,
        id_kab_kota: addCabangForm.selected_kab_kota || undefined,
        is_active: true,
        is_main_branch: false,
        hospitality_config: {
          wilayah_name: addCabangForm.wilayah_name,
          cabang_name: cName
        }
      };

      const res = await api.post('/organization/branches', payload);
      const saved = res.id ? res : { ...payload, id: 'b_' + Date.now() };
      setAllBranches(prev => [...prev, saved]);
      setActiveItem(saved);
      setIsAdding(false);
      setIsAddCabangModalOpen(false);
      triggerToast(`Cabang "${cName}" dan Unit "${saved.name}" berhasil dibuat!`);
    } catch (err: any) {
      triggerToast(err.message || 'Gagal membuat cabang baru', 'error');
    } finally {
      setIsCabangSaving(false);
    }
  };

  // ── User Access ──
  const handleAddUserAccess = () => {
    if (!selectedAddUser || !activeBranchId) return;
    const uid = selectedAddUser.value;
    const gid = selectedAddGroup?.value || null;
    const gname = selectedAddGroup ? selectedAddGroup.label : '';
    setUsers(prev => prev.map(u => {
      if (u.id === uid) {
        const cur = u.accessible_branches || [];
        return {
          ...u,
          accessible_branches: cur.some((bid: any) => String(bid).toLowerCase() === String(activeBranchId).toLowerCase()) ? cur : [...cur, activeBranchId],
          group_id: gid || u.group_id,
          group_ids: gid ? [gid] : (u.group_ids || []),
          groups: gid ? [{ id: gid, name: gname }] : (u.groups || [])
        };
      }
      return u;
    }));
    setSelectedAddUser(null);
    setSelectedAddGroup(null);
  };

  const handleRemoveUserAccess = (uid: string) => {
    if (!activeBranchId) return;
    setUsers(prev => prev.map(u => {
      if (u.id === uid) return { ...u, accessible_branches: (u.accessible_branches || []).filter((bid: any) => String(bid).toLowerCase() !== String(activeBranchId).toLowerCase()) };
      return u;
    }));
  };

  const handleToggleUserGroup = (uid: string, gid: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id !== uid) return u;
      const cur = u.group_ids || [];
      const next = cur.includes(gid) ? cur.filter((id: string) => id !== gid) : [...cur, gid];
      return { ...u, group_id: next[0] || null, group_ids: next, groups: next.map((id: string) => ({ id, name: groups.find((g: any) => g.id === id)?.name || id })) };
    }));
  };

  const openUserAccessSlider = async () => {
    if (!activeItem) return;
    setShowUserAccessSlider(true);
    try {
      const provs = await api.get('/hrm/geo/provinsi').catch(() => []);
      setDrawerGeo(prev => ({ ...prev, provinces: provs || [] }));
    } catch {}
  };

  const handleUserAccessSubmit = async (data: any) => {
    setUserAccessSaving(true);
    try {
      const res = await api.post('/users', {
        full_name: data.full_name, email: data.email,
        phone: data.phone || null,
        password: data.password, group_ids: data.group_ids.filter((id: string) => id),
        branch_id: data.branch_id || activeItem?.id,
        accessible_branches: data.accessible_branches.filter((id: string) => id),
        id_prov: data.id_provinsi || null, id_kab_kota: data.id_kab_kota || null,
        id_kec: data.id_kecamatan || null, id_desa: data.id_desa || null
      });
      if (res.id || res.success) {
        triggerToast('User berhasil ditambahkan');
        setShowUserAccessSlider(false);
        const me = await api.get('/auth/me');
        setUsers(await api.get(`/users/tenant/${me.tenant_id}`).catch(() => []));
        setInitialUsers(JSON.parse(JSON.stringify(users)));
      }
    } catch (e: any) { triggerToast(e.message || 'Gagal', 'error'); }
    finally { setUserAccessSaving(false); }
  };

  // ── Render tree node ──
  const renderNode = (key: string, label: string, sublabel: string | undefined, icon: React.ReactNode, depth: number, onClick?: () => void, isSelected?: boolean, onAdd?: () => void, addLabel?: string, color?: string) => {
    const isExpanded = !!expanded[key];
    return (
      <div key={key}>
        <div onClick={onClick} style={{
          padding: `7px 12px 7px ${12 + depth * 16}px`,
          borderBottom: '1px solid var(--border)',
          cursor: 'pointer',
          background: isSelected ? 'var(--brand-light)' : 'transparent',
          borderLeft: isSelected ? '3px solid var(--brand)' : '3px solid transparent',
          display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.15s'
        }}>
          <span onClick={(e) => { e.stopPropagation(); toggleExpand(key); }} style={{ width: 16, height: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, cursor: 'pointer', color: 'var(--text-faint)' }}>
            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 18, height: 18, flexShrink: 0, color }}>{icon}</span>
          <span style={{ fontWeight: depth === 0 ? 700 : 600, fontSize: depth === 0 ? 12 : 11.5, color: isSelected ? 'var(--brand)' : (color || 'var(--text-main)'), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: '18px' }}>{label}</span>
          {sublabel && <span style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'monospace', opacity: 0.6, marginLeft: 4 }}>{sublabel}</span>}
        </div>
      </div>
    );
  };

  // ── MAIN RENDER ──
  return (
    <div className="erp-page relative" style={{ flexDirection: 'row' }}>
      <LoadingOverlay loading={loading} text="Memuat data cabang..." />

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px', borderRadius: 12, backgroundColor: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: toast.type === 'success' ? '1px solid #bbf7d0' : '1px solid #fecaca', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
          {toast.type === 'success' ? <CheckCircle size={18} color="#16a34a" /> : <AlertCircle size={18} color="#dc2626" />}
          <span style={{ fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>{toast.message}</span>
          <button onClick={() => setToast(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-faint)' }}><X size={14} /></button>
        </div>
      )}

      {/* ── SIDEBAR: TREE ── */}
      <div style={{ width: 340, borderRight: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Daftar Unit Bisnis</h2>
              <div style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>Hospitality Directory</div>
            </div>
            {canCreate && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button 
                  type="button"
                  className="erp-btn erp-btn-primary" 
                  style={{ height: 28, padding: '0 9px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5 }} 
                  onClick={() => handleAddBranch()}
                  title="Tambah Unit Bisnis / Properti Baru"
                >
                  <Plus size={12} />
                  <span>+ Tambah Unit</span>
                </button>
              </div>
            )}
          </div>

          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-faint)' }} />
            <input 
              className="erp-input" 
              style={{ paddingLeft: 32, width: '100%' }} 
              placeholder="Cari hotel, resto, villa, kode..." 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
            />
          </div>

          {/* ── BULK ACTION BAR ── */}
          {selectedBranchIds.size > 0 && (
            <div style={{
              marginTop: 10,
              padding: '8px 10px',
              borderRadius: 6,
              background: 'var(--brand-light)',
              border: '1px solid var(--brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              animation: 'fadeIn 0.2s ease'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, color: 'var(--brand)' }}>
                <CheckSquare size={14} />
                <span>{selectedBranchIds.size} unit dipilih</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 24, padding: '0 6px', fontSize: 10.5 }}
                  onClick={() => setSelectedBranchIds(new Set())}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-danger"
                  style={{ height: 24, padding: '0 8px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  onClick={handleBulkDelete}
                >
                  <Trash2 size={11} />
                  <span>Hapus Terpilih</span>
                </button>
              </div>
            </div>
          )}
        </div>


        <div style={{ flex: 1, overflowY: 'auto' }}>
          {treeData.map((jbNode) => {
            const jenisKey = `jenis_${jbNode.id}`;
            const isJenisExpanded = expanded[jenisKey] ?? true;
            const jenisColor = jbNode.color;
            const JbIcon = getHospitalityIcon(jbNode.name, jbNode.code);

            return (
              <div key={jbNode.id}>
                {/* ── TINGKAT 1: JENIS BISNIS HOSPITALITY ── */}
                <div 
                  onClick={() => toggleExpand(jenisKey)} 
                  style={{
                    padding: '8px 12px', 
                    borderBottom: '1px solid var(--border)', 
                    cursor: 'pointer',
                    background: JENIS_COLORS[jbNode.name]?.bg || `${jenisColor}10`, 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 6,
                  }}
                >
                  <span style={{ width: 16, height: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)' }}>
                    {isJenisExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    {JbIcon}
                  </div>
                  <span style={{ fontWeight: 700, fontSize: 12, color: jenisColor, flex: 1 }}>
                    {jbNode.name}
                  </span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ 
                      fontSize: 10, 
                      fontWeight: 600,
                      color: 'var(--text-sub)', 
                      background: 'var(--surface)', 
                      padding: '1px 7px', 
                      borderRadius: 10, 
                      border: '1px solid var(--border)' 
                    }}>
                      {jbNode.totalBranches} unit
                    </span>
                    {canCreate && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleOpenAddWilayahModal(jbNode.name); }}
                        style={{
                          border: '1px solid var(--border)',
                          background: 'var(--surface)',
                          padding: '1px 6px',
                          borderRadius: 4,
                          fontSize: 10,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          color: 'var(--brand)',
                          fontWeight: 600
                        }}
                        title={`Tambah Wilayah Baru di ${jbNode.name}`}
                      >
                        <Plus size={10} />
                        <span>Wilayah</span>
                      </button>
                    )}
                  </div>
                </div>

                {isJenisExpanded && (
                  <>
                    {/* ── TINGKAT 2: WILAYAH / DESTINASI REGIONAL ── */}
                    {Object.values(jbNode.wilayah).map((wNode) => {
                      const wilKey = `wil_${jbNode.id}_${wNode.key}`;
                      const isWilExpanded = expanded[wilKey] ?? true;
                      const wilBranches = getWilayahBranches(wNode);
                      const wilState = getWilayahSelectionState(wNode);

                      return (
                        <div key={wilKey}>
                          <div 
                            onClick={() => toggleExpand(wilKey)} 
                            style={{
                              padding: '7px 10px 7px 16px', 
                              borderBottom: '1px solid var(--border)', 
                              cursor: 'pointer',
                              background: 'var(--surface-hover)',
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: 6,
                            }}
                          >
                            {renderCheckbox(wilState, () => toggleSelectWilayah(wNode), `Pilih seluruh unit di ${wNode.name}`)}
                            <span style={{ width: 14, height: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)' }}>
                              {isWilExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                            </span>
                            <MapPin size={12} style={{ color: 'var(--brand)', flexShrink: 0 }} />
                            <span style={{ fontWeight: 700, fontSize: 11.5, color: 'var(--text-main)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {wNode.name}
                            </span>
                            <span style={{ fontSize: 9.5, color: 'var(--text-faint)', background: 'var(--surface)', padding: '1px 5px', borderRadius: 4, border: '1px solid var(--border)' }}>
                              {wNode.totalBranches}
                            </span>

                            {/* Wilayah Action Buttons */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginLeft: 2 }}>
                              {canCreate && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); handleOpenAddCabangModal(jbNode.name, wNode.key, wNode.name); }}
                                  style={{ border: 'none', background: 'transparent', padding: '2px 3px', cursor: 'pointer', color: '#0ea5e9', borderRadius: 3 }}
                                  title={`Tambah Cabang Baru di ${wNode.name}`}
                                >
                                  <Plus size={12} />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleOpenEditWilayah(wNode); }}
                                style={{ border: 'none', background: 'transparent', padding: '2px 3px', cursor: 'pointer', color: 'var(--text-sub)', borderRadius: 3 }}
                                title={`Ubah Nama Wilayah "${wNode.name}"`}
                              >
                                <Pencil size={11} />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleTriggerDeleteBranches(wilBranches); }}
                                style={{ border: 'none', background: 'transparent', padding: '2px 3px', cursor: 'pointer', color: '#ef4444', borderRadius: 3 }}
                                title={`Hapus Wilayah "${wNode.name}" & seluruh cabang di bawahnya`}
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          </div>

                          {/* ── TINGKAT 3: CABANG (DI BAWAH WILAYAH) ── */}
                          {isWilExpanded && (
                            <>
                              {Object.values(wNode.cabang).map((cNode) => {
                                const cabKey = `cab_${jbNode.id}_${wNode.key}_${cNode.key}`;
                                const isCabExpanded = expanded[cabKey] ?? true;
                                const cabState = getCabangSelectionState(cNode.branches);

                                return (
                                  <div key={cabKey}>
                                    <div 
                                      onClick={() => toggleExpand(cabKey)} 
                                      style={{
                                        padding: '6px 10px 6px 28px', 
                                        borderBottom: '1px solid var(--border)', 
                                        cursor: 'pointer',
                                        background: 'var(--surface)',
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        gap: 6,
                                      }}
                                    >
                                      {renderCheckbox(cabState, () => toggleSelectCabang(cNode.branches), `Pilih seluruh unit di ${cNode.name}`)}
                                      <span style={{ width: 12, height: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)' }}>
                                        {isCabExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                                      </span>
                                      <Building2 size={11} style={{ color: '#0ea5e9', flexShrink: 0 }} />
                                      <span style={{ fontWeight: 600, fontSize: 11, color: 'var(--text-main)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {cNode.name}
                                      </span>
                                      <span style={{ fontSize: 9, color: 'var(--text-faint)', background: 'var(--surface-hover)', padding: '1px 4px', borderRadius: 3, border: '1px solid var(--border)' }}>
                                        {cNode.branches.length}
                                      </span>

                                      {/* Cabang Action Buttons */}
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginLeft: 2 }}>
                                        {canCreate && (
                                          <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); handleAddBranch(jbNode.name, wNode.key !== 'utama' ? wNode.key : undefined, cNode.key, cNode.name, wNode.name); }}
                                            style={{ border: 'none', background: 'transparent', padding: '2px 3px', cursor: 'pointer', color: 'var(--brand)', borderRadius: 3 }}
                                            title={`Tambah Unit di ${cNode.name}`}
                                          >
                                            <Plus size={11} />
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); handleOpenEditCabang(cNode, wNode.name); }}
                                          style={{ border: 'none', background: 'transparent', padding: '2px 3px', cursor: 'pointer', color: 'var(--text-sub)', borderRadius: 3 }}
                                          title={`Ubah Nama Cabang "${cNode.name}"`}
                                        >
                                          <Pencil size={11} />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); handleTriggerDeleteBranches(cNode.branches); }}
                                          style={{ border: 'none', background: 'transparent', padding: '2px 3px', cursor: 'pointer', color: '#ef4444', borderRadius: 3 }}
                                          title={`Hapus Cabang "${cNode.name}" & seluruh unit di bawahnya`}
                                        >
                                          <Trash2 size={11} />
                                        </button>
                                      </div>
                                    </div>

                                    {/* ── TINGKAT 4: UNIT BISNIS / PROPERTI ── */}
                                    {isCabExpanded && (
                                      <>
                                        {cNode.branches.map((b) => {
                                          const isSelected = activeItem?.id === b.id;
                                          const isChecked = isBranchSelected(b.id);
                                          const BranchIcon = getHospitalityIcon(b.hospitality_type, b.jenis_bisnis);

                                          return (
                                            <div 
                                              key={b.id} 
                                              onClick={() => handleSelectBranch(b)} 
                                              style={{
                                                padding: '7px 10px 7px 42px', 
                                                borderBottom: '1px solid var(--border)', 
                                                cursor: 'pointer',
                                                background: isSelected ? 'var(--brand-light)' : 'transparent',
                                                borderLeft: isSelected ? '3px solid var(--brand)' : '3px solid transparent',
                                                display: 'flex', 
                                                alignItems: 'center', 
                                                gap: 7,
                                                transition: 'background 0.15s ease'
                                              }}
                                            >
                                              {renderCheckbox(isChecked ? 'all' : 'none', () => toggleSelectBranch(b.id), `Pilih unit ${b.name}`)}
                                              <div style={{ flexShrink: 0 }}>
                                                {BranchIcon}
                                              </div>
                                              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                                                <span style={{ 
                                                  fontWeight: isSelected ? 700 : 600, 
                                                  fontSize: 11.5, 
                                                  color: isSelected ? 'var(--brand)' : 'var(--text-main)', 
                                                  whiteSpace: 'nowrap', 
                                                  overflow: 'hidden', 
                                                  textOverflow: 'ellipsis',
                                                  lineHeight: 1.3
                                                }}>
                                                  {b.name}
                                                </span>
                                                {b.code && (
                                                  <span style={{ 
                                                    fontSize: 9.5, 
                                                    color: 'var(--text-faint)', 
                                                    fontFamily: 'monospace', 
                                                    opacity: 0.85,
                                                    marginTop: 1,
                                                    lineHeight: 1
                                                  }}>
                                                    {b.code}
                                                  </span>
                                                )}
                                              </div>

                                              {/* Unit Action Icons */}
                                              <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                                                {b.is_operational ? (
                                                  <span title={`Operasional Aktif (${(b.operational_reasons || []).join(', ') || 'Data Aktif'}) - Terkunci`}>
                                                    <Lock size={12} style={{ color: '#dc2626' }} />
                                                  </span>
                                                ) : (
                                                  <span 
                                                    style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} 
                                                    title="Unit Baru (Belum Beroperasional - Dapat Dihapus/Diedit Bebas)" 
                                                  />
                                                )}
                                                <button
                                                  type="button"
                                                  onClick={(e) => { e.stopPropagation(); handleSelectBranch(b); }}
                                                  style={{ border: 'none', background: 'transparent', padding: '2px 4px', cursor: 'pointer', color: 'var(--text-sub)' }}
                                                  title="Edit Detail Unit"
                                                >
                                                  <Pencil size={11} />
                                                </button>
                                                {b.is_operational ? (
                                                  <button
                                                    type="button"
                                                    disabled
                                                    style={{ border: 'none', background: 'transparent', padding: '2px 4px', cursor: 'not-allowed', color: 'var(--text-faint)', opacity: 0.4 }}
                                                    title="Tidak dapat dihapus: cabang telah memiliki data operasional aktif"
                                                  >
                                                    <Trash2 size={11} />
                                                  </button>
                                                ) : (
                                                  <button
                                                    type="button"
                                                    onClick={(e) => { e.stopPropagation(); handleTriggerDeleteBranches([b]); }}
                                                    style={{ border: 'none', background: 'transparent', padding: '2px 4px', cursor: 'pointer', color: '#ef4444' }}
                                                    title="Hapus Unit Ini"
                                                  >
                                                    <Trash2 size={11} />
                                                  </button>
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })}

                                        {/* Action Tambah Unit Properti di Cabang ini */}
                                        {canCreate && (
                                          <div 
                                            onClick={() => handleAddBranch(jbNode.name, wNode.key !== 'utama' ? wNode.key : undefined, cNode.key, cNode.name, wNode.name)} 
                                            style={{ 
                                              padding: '5px 12px 5px 46px', 
                                              fontSize: 10, 
                                              color: 'var(--brand)', 
                                              cursor: 'pointer', 
                                              display: 'flex', 
                                              alignItems: 'center', 
                                              gap: 5, 
                                              borderBottom: '1px solid var(--border)',
                                              background: 'transparent'
                                            }}
                                            title={`Tambah unit bisnis di ${cNode.name}`}
                                          >
                                            <Plus size={10} /> 
                                            <span>Tambah Unit di {cNode.name}</span>
                                          </div>
                                        )}
                                      </>
                                    )}
                                  </div>
                                );
                              })}

                              {/* Action Tambah Cabang Baru di Wilayah ini */}
                              {canCreate && (
                                <div 
                                  onClick={() => handleOpenAddCabangModal(jbNode.name, wNode.key, wNode.name)} 
                                  style={{ 
                                    padding: '6px 12px 6px 32px', 
                                    fontSize: 10.5, 
                                    color: '#0ea5e9', 
                                    cursor: 'pointer', 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    gap: 5, 
                                    borderBottom: '1px solid var(--border)',
                                    background: 'transparent'
                                  }}
                                  title={`Tambah cabang di ${wNode.name}`}
                                >
                                  <Plus size={11} /> 
                                  <span>Tambah Cabang di {wNode.name}</span>
                                </div>
                              )}

                              {/* Action Tambah Unit Properti di Wilayah ini */}
                              {canCreate && (
                                <div 
                                  onClick={() => handleAddBranch(jbNode.name, wNode.key !== 'utama' ? wNode.key : undefined, undefined, undefined, wNode.name)} 
                                  style={{ 
                                    padding: '6px 12px 6px 32px', 
                                    fontSize: 10.5, 
                                    color: 'var(--text-sub)', 
                                    cursor: 'pointer', 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    gap: 5, 
                                    borderBottom: '1px solid var(--border)',
                                    background: 'transparent'
                                  }}
                                  title={`Tambah unit bisnis di ${wNode.name}`}
                                >
                                  <Plus size={11} /> 
                                  <span>Tambah Unit di {wNode.name}</span>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}


                    {/* Action Tambah Wilayah Baru di Jenis Bisnis ini */}
                    {canCreate && (
                      <div 
                        onClick={() => handleOpenAddWilayahModal(jbNode.name)} 
                        style={{ 
                          padding: '6px 12px 6px 20px', 
                          fontSize: 10.5, 
                          color: 'var(--brand)', 
                          cursor: 'pointer', 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: 5, 
                          borderBottom: '1px solid var(--border)',
                          background: 'transparent'
                        }}
                        title={`Tambah wilayah baru untuk ${jbNode.name}`}
                      >
                        <Plus size={11} /> 
                        <span>Tambah Wilayah di {jbNode.name}</span>
                      </div>
                    )}

                    {/* Quick add jika jenis bisnis belum memiliki unit */}
                    {Object.keys(jbNode.wilayah).length === 0 && canCreate && (
                      <div 
                        onClick={() => handleAddBranch(jbNode.name)} 
                        style={{ 
                          padding: '8px 12px 8px 30px', 
                          fontSize: 11, 
                          color: 'var(--brand)', 
                          cursor: 'pointer', 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: 6, 
                          borderBottom: '1px solid var(--border)' 
                        }}
                      >
                        <Plus size={12} /> 
                        <span>Tambah Unit {jbNode.name} Pertama</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}

          {allBranches.length === 0 && !loading && (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-faint)' }}>
              <Building2 size={48} style={{ opacity: 0.1, marginBottom: 12 }} />
              <p style={{ fontSize: 13 }}>Belum ada cabang</p>
            </div>
          )}
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="erp-scroll" style={{ background: 'var(--bg)', padding: '24px' }}>
        {(activeItem || isAdding) ? (
          <div style={{ maxWidth: 800, margin: '0 auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{isAdding ? 'Tambah Unit Properti Baru' : activeItem?.name}</h1>
                  {!isAdding && activeItem?.is_operational && (
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      background: 'rgba(239, 68, 68, 0.1)',
                      color: '#dc2626',
                      padding: '2px 8px',
                      borderRadius: 12,
                      fontSize: 10.5,
                      fontWeight: 700,
                      border: '1px solid rgba(239, 68, 68, 0.25)'
                    }}>
                      <Lock size={11} />
                      <span>Operasional Aktif</span>
                    </span>
                  )}
                  {!isAdding && !activeItem?.is_operational && (
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      background: 'rgba(34, 197, 94, 0.1)',
                      color: '#16a34a',
                      padding: '2px 8px',
                      borderRadius: 12,
                      fontSize: 10.5,
                      fontWeight: 700,
                      border: '1px solid rgba(34, 197, 94, 0.25)'
                    }}>
                      <Sparkles size={11} />
                      <span>Belum Beroperasional</span>
                    </span>
                  )}
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: '4px 0 0' }}>{isAdding ? 'Masukkan detail operasional unit baru' : `ID: ${activeItem?.id} • Kode: ${activeItem?.code || '-'}`}</p>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                {canDelete && !isAdding && (
                  activeItem?.is_operational ? (
                    <button
                      type="button"
                      className="erp-btn"
                      disabled
                      style={{ opacity: 0.6, cursor: 'not-allowed', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                      title={`Tidak dapat dihapus: telah memiliki data operasional (${(activeItem.operational_reasons || []).join(', ') || 'Data Aktif'})`}
                    >
                      <Lock size={13} color="#dc2626" />
                      <span>Hapus (Terkunci)</span>
                    </button>
                  ) : (
                    <button className="erp-btn erp-btn-danger" onClick={handleDelete}>
                      <Trash2 size={14} /> Hapus
                    </button>
                  )
                )}
                <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                  {saving ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />} Simpan
                </button>
              </div>
            </div>

            {/* Operational status alert banner */}
            {!isAdding && activeItem?.is_operational && (
              <div style={{
                padding: '12px 16px',
                borderRadius: 8,
                marginBottom: 16,
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12
              }}>
                <ShieldAlert size={18} style={{ color: '#dc2626', marginTop: 2, flexShrink: 0 }} />
                <div style={{ flex: 1, fontSize: 12.5 }}>
                  <div style={{ fontWeight: 700, color: '#b91c1c' }}>Proteksi Operasional Aktif (Terkunci)</div>
                  <div style={{ color: 'var(--text-main)', marginTop: 3, lineHeight: 1.4 }}>
                    Unit cabang ini sudah memiliki catatan operasional: <strong>{(activeItem.operational_reasons || []).join(', ') || 'Aktivitas terdaftar'}</strong>. 
                    Demi integritas audit dan pembukuan, cabang ini <strong>tidak dapat dihapus</strong> dan kode unit tidak dapat diubah. Anda tetap dapat memperbarui nama display, kontak, fasilitas, dan detail profil operasional lainnya.
                  </div>
                </div>
              </div>
            )}

            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '2px solid var(--border)', marginBottom: 20, gap: 20 }}>
              {[
                { id: 'detail', label: 'Detail & Wilayah Cabang', icon: Building2 },
                { id: 'hospitality', label: 'Operasional & Parameter Hospitality', icon: Star, iconColor: '#eab308' },
                { id: 'akses', label: 'Akses Pengguna', icon: UserPlus }
              ].map(t => {
                const TabIcon = t.icon;
                const isCurrent = activeTab === t.id;
                return (
                  <button key={t.id} type="button" onClick={() => setActiveTab(t.id as any)} style={{
                    padding: '12px 6px', fontWeight: 600, fontSize: 13.5,
                    color: isCurrent ? 'var(--brand)' : 'var(--text-sub)',
                    border: 'none', background: 'none',
                    borderBottom: isCurrent ? '3px solid var(--brand)' : '3px solid transparent',
                    marginBottom: -2, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s'
                  }}>
                    <TabIcon size={16} style={{ color: t.iconColor || (isCurrent ? 'var(--brand)' : 'inherit') }} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: DETAIL & LOKASI CABANG */}
            {activeTab === 'detail' && (
              <>
                <div className="erp-card">
                  <div className="erp-card-header">
                    <span className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                      <Building2 size={14} /> Informasi Utama Unit Cabang
                    </span>
                  </div>
                  <div style={{ padding: 20 }}>
                    {/* Row 1: Nama & Kode (2 Kolom) */}
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Nama Cabang / Unit Properti *</label>
                        <input className="erp-input" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Contoh: Royal Heritage Resort & Spa Bali" />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">
                          Kode Cabang / Unit *
                          {!isAdding && activeItem?.is_operational && (
                            <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 600, marginLeft: 6 }}>🔒 (Terkunci)</span>
                          )}
                        </label>
                        <input 
                          className="erp-input" 
                          value={formData.code || ''} 
                          onChange={e => setFormData({...formData, code: e.target.value})} 
                          placeholder="Contoh: RH-BALI" 
                          disabled={!isAdding && !!activeItem?.is_operational}
                          style={!isAdding && activeItem?.is_operational ? { background: 'var(--surface-hover)', cursor: 'not-allowed' } : {}}
                        />
                      </div>
                    </div>

                    {/* Row 2: Jenis Bisnis & No. Telepon (2 Kolom) */}
                    <div className="erp-form-row" style={{ marginTop: 16 }}>
                      <div className="erp-field">
                        <label className="erp-label">
                          Jenis Bisnis Hospitality
                          {!isAdding && activeItem?.is_operational && (
                            <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 600, marginLeft: 6 }}>🔒 (Terkunci)</span>
                          )}
                        </label>
                        <Select
                          options={jenisBisnisList.filter(jb => jb.is_active).map(jb => ({ value: jb.name, label: jb.name }))}
                          value={jenisBisnisList.filter(jb => jb.is_active).map(jb => ({ value: jb.name, label: jb.name })).find(o => o.value === formData.jenis_bisnis) || null}
                          onChange={o => setFormData({...formData, jenis_bisnis: o?.value || ''})}
                          isSearchable
                          isClearable={isAdding || !activeItem?.is_operational}
                          isDisabled={!isAdding && !!activeItem?.is_operational}
                          placeholder="Pilih Jenis Bisnis..."
                          styles={selectCustomStyles}
                          menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                          menuPosition="fixed"
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">No. Telepon Kantor / Front Desk</label>
                        <input className="erp-input" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="0361-8499201" />
                      </div>
                    </div>

                    {/* Row 3: Email Kontak & Zona Waktu (2 Kolom) */}
                    <div className="erp-form-row" style={{ marginTop: 16 }}>
                      <div className="erp-field">
                        <label className="erp-label">Email Operasional Utama</label>
                        <input className="erp-input" type="email" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="info@royalheritagebali.com" />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Zona Waktu (Timezone)</label>
                        <select className="erp-select" value={formData.timezone || 'Asia/Jakarta'} onChange={e => setFormData({...formData, timezone: e.target.value})}>
                          <option value="Asia/Jakarta">WIB (Waktu Indonesia Barat - UTC+7)</option>
                          <option value="Asia/Makassar">WITA (Waktu Indonesia Tengah - UTC+8)</option>
                          <option value="Asia/Jayapura">WIT (Waktu Indonesia Timur - UTC+9)</option>
                        </select>
                      </div>
                    </div>

                    {/* Row 4: Status (2 Kolom) */}
                    <div className="erp-form-row" style={{ marginTop: 16 }}>
                      <div className="erp-field" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <input 
                          type="checkbox" 
                          id="is_main_branch" 
                          checked={formData.is_main_branch || false} 
                          onChange={e => setFormData({...formData, is_main_branch: e.target.checked})} 
                          disabled={!isAdding && !!activeItem?.is_main_branch}
                        />
                        <label htmlFor="is_main_branch" className="erp-label" style={{ marginBottom: 0, cursor: 'pointer' }}>
                          Cabang Utama (Headquarters)
                          {!isAdding && activeItem?.is_main_branch && (
                            <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 600, marginLeft: 6 }}>🔒 (Terkunci)</span>
                          )}
                        </label>
                      </div>
                      <div className="erp-field" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <input type="checkbox" id="is_active" checked={formData.is_active ?? true} onChange={e => setFormData({...formData, is_active: e.target.checked})} />
                        <label htmlFor="is_active" className="erp-label" style={{ marginBottom: 0, cursor: 'pointer' }}>Status Aktif</label>
                      </div>
                    </div>
                  </div>
                </div>


                <div className="erp-card" style={{ marginTop: 20 }}>
                  <div className="erp-card-header">
                    <span className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                      <MapPin size={14} /> Lokasi & Wilayah Geografis
                    </span>
                  </div>
                  <div style={{ padding: 20 }}>
                    {/* Alamat Lengkap */}
                    <div className="erp-field">
                      <label className="erp-label">Alamat Lengkap</label>
                      <textarea className="erp-input" style={{ height: 'auto', paddingTop: 8 }} rows={2} value={formData.address || ''} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Jl. Raya Utama No. 88..." />
                    </div>

                    {/* Nama Cabang & Wilayah Kustom */}
                    <div className="erp-form-row" style={{ marginTop: 16 }}>
                      <div className="erp-field">
                        <label className="erp-label">Nama Cabang / Kantor Cabang (Hierarki)</label>
                        <input 
                          className="erp-input" 
                          placeholder="Contoh: Cabang Bogor, Cabang Jasinga, Cabang Ubud"
                          value={formData.hospitality_config?.cabang_name || ''} 
                          onChange={e => setFormData(prev => ({ 
                            ...prev, 
                            hospitality_config: { ...(prev.hospitality_config || {}), cabang_name: e.target.value } 
                          }))} 
                        />
                        <span style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>
                          Menentukan cabang tempat unit properti ini bernaung di struktur hierarki.
                        </span>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Nama Wilayah Regional (Opsional Kustom)</label>
                        <input 
                          className="erp-input" 
                          placeholder="Contoh: Wilayah Jawa Barat, Wilayah Bali"
                          value={formData.hospitality_config?.wilayah_name || ''} 
                          onChange={e => setFormData(prev => ({ 
                            ...prev, 
                            hospitality_config: { ...(prev.hospitality_config || {}), wilayah_name: e.target.value } 
                          }))} 
                        />
                        <span style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>
                          Secara default otomatis mengikuti nama Provinsi di bawah jika dikosongkan.
                        </span>
                      </div>
                    </div>

                    {/* Provinsi & Kabupaten/Kota (2 Kolom) */}
                    <div className="erp-form-row" style={{ marginTop: 16 }}>
                      <div className="erp-field">
                        <label className="erp-label">Provinsi</label>
                        <Select options={allProvincesDropdown.map(p => ({ value: p.code, label: p.name }))} value={allProvincesDropdown.map(p => ({ value: p.code, label: p.name })).find(o => o.value === formData.id_prov) || null} onChange={o => setFormData(prev => ({ ...prev, id_prov: o?.value || '', id_kab_kota: '', id_kec: '', id_desa: '' }))} isSearchable isClearable placeholder="Pilih Provinsi..." styles={selectCustomStyles} menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined} menuPosition="fixed" />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Kabupaten / Kota</label>
                        <Select options={formKabKotas.map(k => ({ value: k.code, label: k.name }))} value={formKabKotas.map(k => ({ value: k.code, label: k.name })).find(o => o.value === formData.id_kab_kota) || null} onChange={o => setFormData(prev => ({ ...prev, id_kab_kota: o?.value || '', id_kec: '', id_desa: '' }))} isSearchable isClearable placeholder="Pilih Kab/Kota..." styles={selectCustomStyles} menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined} menuPosition="fixed" isDisabled={!formData.id_prov} />
                      </div>
                    </div>

                    {/* Kecamatan & Desa/Kelurahan (2 Kolom) */}
                    <div className="erp-form-row" style={{ marginTop: 16 }}>
                      <div className="erp-field">
                        <label className="erp-label">Kecamatan</label>
                        <Select options={formKecamatans.map(k => ({ value: k.code, label: k.name }))} value={formKecamatans.map(k => ({ value: k.code, label: k.name })).find(o => o.value === formData.id_kec) || null} onChange={o => setFormData(prev => ({ ...prev, id_kec: o?.value || '', id_desa: '' }))} isSearchable isClearable placeholder="Pilih Kecamatan..." styles={selectCustomStyles} menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined} menuPosition="fixed" isDisabled={!formData.id_kab_kota} />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Desa / Kelurahan</label>
                        <Select options={formDesas.map(d => ({ value: d.code, label: d.name }))} value={formDesas.map(d => ({ value: d.code, label: d.name })).find(o => o.value === formData.id_desa) || null} onChange={o => setFormData(prev => ({ ...prev, id_desa: o?.value || '' }))} isSearchable isClearable placeholder="Pilih Desa/Kelurahan..." styles={selectCustomStyles} menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined} menuPosition="fixed" isDisabled={!formData.id_kec} />
                      </div>
                    </div>

                    {/* NPWP & Koordinat (2 Kolom) */}
                    <div className="erp-form-row" style={{ marginTop: 16 }}>
                      <div className="erp-field">
                        <label className="erp-label">NPWP Badan Usaha Cabang</label>
                        <input className="erp-input" value={formData.npwp || ''} onChange={e => setFormData(prev => ({ ...prev, npwp: e.target.value }))} placeholder="01.234.567.8-901.000" />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Koordinat GPS (Latitude, Longitude)</label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <input className="erp-input" type="number" step="any" placeholder="Latitude" value={formData.latitude ?? ''} onChange={e => setFormData({...formData, latitude: e.target.value === '' ? undefined : parseFloat(e.target.value)})} />
                          <input className="erp-input" type="number" step="any" placeholder="Longitude" value={formData.longitude ?? ''} onChange={e => setFormData({...formData, longitude: e.target.value === '' ? undefined : parseFloat(e.target.value)})} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Leaflet Map Card */}
                <div style={{ height: 320, marginTop: 20, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <BranchMap latitude={formData.latitude} longitude={formData.longitude} timezone={formData.timezone} onLocationChange={(lat, lng, tz) => setFormData(prev => ({ ...prev, latitude: lat, longitude: lng, timezone: tz }))} />
                </div>
              </>
            )}

            {/* TAB 2: OPERASIONAL & PARAMETER HOSPITALITY (1 DEDICATED TAB - 2 KOLOM MAKSIMAL) */}
            {activeTab === 'hospitality' && (
              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                    <Star size={15} style={{ color: '#eab308' }} />
                    Operasional & Parameter Hospitality (Hotel, Resto, Villa, Apartemen)
                  </span>
                  <Link 
                    href="/hotel/configuration/property-info" 
                    style={{ fontSize: 11.5, color: 'var(--brand)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
                  >
                    <span>Buka di Hotel Configuration</span>
                    <ArrowUpRight size={13} />
                  </Link>
                </div>

                <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 24 }}>
                  {/* Bagian 1: Klasifikasi & Legalitas Properti (2 Kolom) */}
                  <div>
                    <h4 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Building2 size={14} style={{ color: 'var(--brand)' }} />
                      1. Klasifikasi & Legalitas Usaha
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
                      <div className="erp-field">
                        <label className="erp-label">Jenis Properti / Unit Usaha *</label>
                        <select 
                          className="erp-select" 
                          value={formData.hospitality_type || 'hotel'} 
                          onChange={e => setFormData({ ...formData, hospitality_type: e.target.value })}
                        >
                          {HOSPITALITY_TYPES.map(ht => (
                            <option key={ht.value} value={ht.value}>{ht.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Klasifikasi Bintang / Rating</label>
                        <select 
                          className="erp-select" 
                          value={formData.star_rating ?? 5} 
                          onChange={e => setFormData({ ...formData, star_rating: parseInt(e.target.value) })}
                        >
                          <option value={5}>⭐⭐⭐⭐⭐ (5 Bintang / Luxury Resort)</option>
                          <option value={4}>⭐⭐⭐⭐ (4 Bintang / First Class)</option>
                          <option value={3}>⭐⭐⭐ (3 Bintang / Midscale)</option>
                          <option value={2}>⭐⭐ (2 Bintang / Economy)</option>
                          <option value={1}>⭐ (1 Bintang / Budget)</option>
                          <option value={0}>Non-Bintang / Boutique / Diamond</option>
                        </select>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Brand / Hotel Chain Name</label>
                        <input 
                          className="erp-input" 
                          placeholder="Contoh: Royal Heritage Hotels"
                          value={formData.hospitality_config?.brand || ''} 
                          onChange={e => setFormData({ 
                            ...formData, 
                            hospitality_config: { ...(formData.hospitality_config || {}), brand: e.target.value } 
                          })} 
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Nomor Izin TDUP / NIB Pariwisata</label>
                        <input 
                          className="erp-input" 
                          placeholder="Contoh: TDUP/551.1/0492/DISPAR/2024"
                          value={formData.tdup_license || ''} 
                          onChange={e => setFormData({ ...formData, tdup_license: e.target.value })} 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bagian 2: Standar Waktu & Kontak Layanan (2 Kolom) */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
                    <h4 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Coffee size={14} style={{ color: '#0ea5e9' }} />
                      2. Standar Waktu & Kontak Reservasi
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
                      <div className="erp-field">
                        <label className="erp-label">Waktu Standar Check-in</label>
                        <input 
                          className="erp-input" 
                          placeholder="14:00"
                          value={formData.check_in_time || '14:00'} 
                          onChange={e => setFormData({ ...formData, check_in_time: e.target.value })} 
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Waktu Standar Check-out</label>
                        <input 
                          className="erp-input" 
                          placeholder="12:00"
                          value={formData.check_out_time || '12:00'} 
                          onChange={e => setFormData({ ...formData, check_out_time: e.target.value })} 
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Email Khusus Reservasi Tamu</label>
                        <input 
                          className="erp-input" 
                          type="email"
                          placeholder="reservation@royalheritagebali.com"
                          value={formData.hospitality_config?.reservation_email || formData.email || ''} 
                          onChange={e => setFormData({ 
                            ...formData, 
                            hospitality_config: { ...(formData.hospitality_config || {}), reservation_email: e.target.value } 
                          })} 
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Website Resmi Properti</label>
                        <input 
                          className="erp-input" 
                          placeholder="https://royalheritagebali.com"
                          value={formData.website || ''} 
                          onChange={e => setFormData({ ...formData, website: e.target.value })} 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bagian 3: Kapasitas Fisik & Fasilitas Usaha (2 Kolom) */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
                    <h4 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Layers size={14} style={{ color: '#10b981' }} />
                      3. Kapasitas Fisik & Inventaris Properti
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
                      <div className="erp-field">
                        <label className="erp-label">Jumlah Lantai Gedung</label>
                        <input 
                          className="erp-input" 
                          type="number"
                          min="1"
                          value={formData.total_floors || 1} 
                          onChange={e => setFormData({ ...formData, total_floors: parseInt(e.target.value) || 1 })} 
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Total Unit Kamar / Keys (Hotel/Villa)</label>
                        <input 
                          className="erp-input" 
                          type="number"
                          min="0"
                          value={formData.total_rooms || 0} 
                          onChange={e => setFormData({ ...formData, total_rooms: parseInt(e.target.value) || 0 })} 
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Kapasitas Tamu Maksimal (Pax)</label>
                        <input 
                          className="erp-input" 
                          type="number"
                          min="0"
                          value={formData.max_guests_capacity || 0} 
                          onChange={e => setFormData({ ...formData, max_guests_capacity: parseInt(e.target.value) || 0 })} 
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Jumlah Meja (Khusus Resto & Cafe)</label>
                        <input 
                          className="erp-input" 
                          type="number"
                          min="0"
                          value={formData.table_count || 0} 
                          onChange={e => setFormData({ ...formData, table_count: parseInt(e.target.value) || 0 })} 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bagian 4: Parameter Finansial Properti (2 Kolom) */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
                    <h4 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={14} style={{ color: '#8b5cf6' }} />
                      4. Parameter Finansial & Segmen Properti
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
                      <div className="erp-field">
                        <label className="erp-label">Mata Uang Transaksi Folio</label>
                        <select 
                          className="erp-select" 
                          value={formData.hospitality_config?.currency || 'IDR'} 
                          onChange={e => setFormData({ 
                            ...formData, 
                            hospitality_config: { ...(formData.hospitality_config || {}), currency: e.target.value } 
                          })}
                        >
                          <option value="IDR">IDR - Indonesian Rupiah (Rp)</option>
                          <option value="USD">USD - US Dollar ($)</option>
                          <option value="EUR">EUR - Euro (€)</option>
                          <option value="SGD">SGD - Singapore Dollar (S$)</option>
                          <option value="AUD">AUD - Australian Dollar (A$)</option>
                        </select>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Kategori / Segmen Pasar Properti</label>
                        <input 
                          className="erp-input" 
                          placeholder="Contoh: 5-Star Luxury Resort & Villas"
                          value={formData.hospitality_config?.category || ''} 
                          onChange={e => setFormData({ 
                            ...formData, 
                            hospitality_config: { ...(formData.hospitality_config || {}), category: e.target.value } 
                          })} 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bagian 5: Fasilitas & Amenities (2 Kolom Grid) */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
                    <label className="erp-label" style={{ marginBottom: 10, display: 'block', fontWeight: 700 }}>
                      5. Fasilitas Properti (Amenities)
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                      {HOSPITALITY_AMENITIES.map(amenity => {
                        const currentAmenities: string[] = formData.amenities || [];
                        const isChecked = currentAmenities.includes(amenity.id);
                        return (
                          <label 
                            key={amenity.id} 
                            style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: 10, 
                              padding: '10px 14px', 
                              borderRadius: 8, 
                              border: isChecked ? '1.5px solid var(--brand)' : '1px solid var(--border)',
                              background: isChecked ? 'var(--brand-light)' : 'var(--surface)',
                              cursor: 'pointer',
                              fontSize: 12.5,
                              fontWeight: isChecked ? 600 : 400,
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <input 
                              type="checkbox" 
                              checked={isChecked} 
                              onChange={e => {
                                if (e.target.checked) {
                                  setFormData({ ...formData, amenities: [...currentAmenities, amenity.id] });
                                } else {
                                  setFormData({ ...formData, amenities: currentAmenities.filter(id => id !== amenity.id) });
                                }
                              }} 
                              style={{ accentColor: '#2563eb', width: 15, height: 15 }}
                            />
                            <span style={{ fontSize: 16 }}>{amenity.icon}</span>
                            <span style={{ color: isChecked ? 'var(--brand)' : 'var(--text-main)' }}>{amenity.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'akses' && (
              <div className="erp-card">
                <div className="erp-card-header"><span className="erp-card-label"><UserPlus size={14} /> Kelola Akses Pengguna</span></div>
                <div style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24, padding: 16, background: 'var(--surface-hover)', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <button type="button" className="erp-btn erp-btn-primary" onClick={openUserAccessSlider} style={{ height: 36, display: 'flex', alignItems: 'center', gap: 6 }}><UserPlus size={16} /> Tambah User Akses</button>
                  </div>
                  {usersWithAccess.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-faint)' }}>
                      <UserPlus size={48} style={{ opacity: 0.1, marginBottom: 12 }} />
                      <div style={{ fontWeight: 600, fontSize: 14 }}>Belum ada user</div>
                    </div>
                  ) : (
                    <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                        <thead><tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                          <th style={{ padding: '12px 16px', fontWeight: 600 }}>User</th>
                          <th style={{ padding: '12px 16px', fontWeight: 600 }}>Group</th>
                          <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'center', width: 80 }}>Aksi</th>
                        </tr></thead>
                        <tbody>
                          {usersWithAccess.map(u => (
                            <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                              <td style={{ padding: '12px 16px' }}><div style={{ display: 'flex', flexDirection: 'column' }}><span style={{ fontWeight: 600 }}>{u.full_name}</span><span style={{ fontSize: 11, color: 'var(--text-faint)' }}>{u.email}</span></div></td>
                              <td style={{ padding: '12px 16px' }}><div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                {groups.map(g => { const checked = (u.group_ids || []).includes(g.id); return (
                                  <label key={g.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer', padding: '3px 8px', borderRadius: 4, background: checked ? 'var(--brand-light)' : 'var(--surface-hover)', border: checked ? '1px solid var(--brand)' : '1px solid var(--border)', color: checked ? 'var(--brand)' : 'var(--text-sub)', fontWeight: checked ? 600 : 400 }}>
                                    <input type="checkbox" checked={checked} onChange={() => handleToggleUserGroup(u.id, g.id)} style={{ accentColor: '#3b82f6', width: 12, height: 12 }} /><span>{g.name}</span>
                                  </label>
                                ); })}
                              </div></td>
                              <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                <button type="button" onClick={() => handleRemoveUserAccess(u.id)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--danger)', padding: 6, borderRadius: 4 }}><Trash2 size={16} /></button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="erp-empty" style={{ height: '100%' }}>
            <MapIcon size={64} style={{ opacity: 0.1, marginBottom: 12 }} />
            <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-sub)' }}>Pilih Cabang</span>
            <p style={{ margin: 0, fontSize: 13 }}>Gunakan navigasi pohon di sebelah kiri untuk menemukan cabang.</p>
          </div>
        )}
      </div>

      {/* User Access Drawer — same form as /settings/users */}
      <UserFormDrawer
        open={showUserAccessSlider}
        onClose={() => setShowUserAccessSlider(false)}
        onSubmit={handleUserAccessSubmit}
        editing={null}
        groups={groups}
        branches={allBranches}
        provinces={drawerGeo.provinces}
        saving={userAccessSaving}
        presetBranchId={activeItem?.id}
        presetAccessible={activeItem?.id ? [activeItem.id] : []}
        title={`Tambah User Akses — ${activeItem?.name || ''}`}
        onGeoFetch={(url) => api.get(url)}
      />
      {/* ── MODAL TAMBAH WILAYAH BARU ── */}
      {isAddWilayahModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: 'var(--surface)',
            borderRadius: 12,
            width: '100%',
            maxWidth: 520,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            border: '1px solid var(--border)',
            overflow: 'hidden'
          }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={16} color="var(--brand)" />
                <span className="erp-modal-title">Tambah Wilayah / Regional Baru</span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setIsAddWilayahModalOpen(false)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveAddWilayah}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Jenis Bisnis */}
                <div className="erp-field">
                  <label className="erp-label">Jenis Bisnis Hospitality</label>
                  <select
                    className="erp-select"
                    value={addWilayahForm.jenis_bisnis}
                    onChange={e => setAddWilayahForm({ ...addWilayahForm, jenis_bisnis: e.target.value })}
                  >
                    {jenisBisnisList.length > 0 ? (
                      jenisBisnisList.map(jb => (
                        <option key={jb.id} value={jb.name}>{jb.name}</option>
                      ))
                    ) : (
                      <>
                        <option value="Hotel">Hotel</option>
                        <option value="Resort & Spa">Resort &amp; Spa</option>
                        <option value="Villa & Residence">Villa &amp; Residence</option>
                        <option value="Restoran, Cafe & Bar">Restoran, Cafe &amp; Bar</option>
                        <option value="Apartemen & Condotel">Apartemen &amp; Condotel</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Tipe Wilayah: Provinsi Standar vs Kustom */}
                <div className="erp-field">
                  <label className="erp-label">Pilihan Wilayah / Provinsi</label>
                  <div style={{ display: 'flex', gap: 12, marginBottom: 8 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="wilayah_type"
                        checked={addWilayahForm.wilayah_type === 'province'}
                        onChange={() => setAddWilayahForm({ ...addWilayahForm, wilayah_type: 'province' })}
                        style={{ accentColor: 'var(--brand)' }}
                      />
                      <span>Pilih dari Master Provinsi</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="wilayah_type"
                        checked={addWilayahForm.wilayah_type === 'custom'}
                        onChange={() => setAddWilayahForm({ ...addWilayahForm, wilayah_type: 'custom' })}
                        style={{ accentColor: 'var(--brand)' }}
                      />
                      <span>Nama Wilayah Kustom</span>
                    </label>
                  </div>

                  {addWilayahForm.wilayah_type === 'province' ? (
                    <select
                      className="erp-select"
                      value={addWilayahForm.selected_prov}
                      onChange={e => setAddWilayahForm({ ...addWilayahForm, selected_prov: e.target.value })}
                    >
                      {allProvincesDropdown.map(p => (
                        <option key={p.code} value={p.code}>Wilayah {p.name}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="erp-input"
                      placeholder="Contoh: Wilayah Jawa Barat, Wilayah Jabodetabek, Wilayah Bali"
                      value={addWilayahForm.custom_wilayah_name}
                      onChange={e => setAddWilayahForm({ ...addWilayahForm, custom_wilayah_name: e.target.value })}
                      required={addWilayahForm.wilayah_type === 'custom'}
                    />
                  )}
                </div>

                {/* Nama Cabang Pertama */}
                <div className="erp-field">
                  <label className="erp-label">Nama Cabang Pertama di Wilayah Ini *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Cabang Bogor, Cabang Bandung, Cabang Badung"
                    value={addWilayahForm.cabang_name}
                    onChange={e => setAddWilayahForm({ ...addWilayahForm, cabang_name: e.target.value })}
                    required
                  />
                  <span style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>
                    Cabang tempat unit properti pertama bernaung di bawah wilayah ini.
                  </span>
                </div>

                {/* Nama Unit & Kode Unit */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Unit Properti Perdana *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: Grand Royal Bogor Resort"
                      value={addWilayahForm.unit_name}
                      onChange={e => setAddWilayahForm({ ...addWilayahForm, unit_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kode Unit</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: GRB-01"
                      value={addWilayahForm.unit_code}
                      onChange={e => setAddWilayahForm({ ...addWilayahForm, unit_code: e.target.value.toUpperCase() })}
                      style={{ fontFamily: 'monospace' }}
                    />
                  </div>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsAddWilayahModalOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={isWilayahSaving}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Save size={14} />
                  <span>{isWilayahSaving ? 'Menyimpan...' : 'Simpan & Buat Wilayah'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL TAMBAH CABANG BARU ── */}
      {isAddCabangModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: 'var(--surface)',
            borderRadius: 12,
            width: '100%',
            maxWidth: 520,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            border: '1px solid var(--border)',
            overflow: 'hidden'
          }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={16} color="#0ea5e9" />
                <span className="erp-modal-title">Tambah Cabang Baru</span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setIsAddCabangModalOpen(false)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveAddCabang}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Wilayah Induk */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Jenis Bisnis</label>
                    <input
                      className="erp-input"
                      value={addCabangForm.jenis_bisnis}
                      readOnly
                      style={{ background: 'var(--surface-hover)', cursor: 'not-allowed' }}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Wilayah Induk (Regional)</label>
                    <input
                      className="erp-input"
                      value={addCabangForm.wilayah_name}
                      readOnly
                      style={{ background: 'var(--surface-hover)', cursor: 'not-allowed', fontWeight: 600 }}
                    />
                  </div>
                </div>

                {/* Nama Cabang */}
                <div className="erp-field">
                  <label className="erp-label">Nama Cabang *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Cabang Bogor, Cabang Jasinga, Cabang Ubud"
                    value={addCabangForm.cabang_name}
                    onChange={e => setAddCabangForm({ ...addCabangForm, cabang_name: e.target.value })}
                    required
                  />
                  <span style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 2 }}>
                    Nama entitas cabang yang membawahi unit bisnis properti.
                  </span>
                </div>

                {/* Kabupaten / Kota Terkait jika ada */}
                {cabangKabKotas.length > 0 && (
                  <div className="erp-field">
                    <label className="erp-label">Kabupaten / Kota (Geografis)</label>
                    <select
                      className="erp-select"
                      value={addCabangForm.selected_kab_kota}
                      onChange={e => {
                        const code = e.target.value;
                        const found = cabangKabKotas.find(k => k.code === code);
                        const cleanName = found ? found.name.replace(/^(KABUPATEN|KOTA|KAB\.|KOTA)\s+/i, '') : '';
                        setAddCabangForm({
                          ...addCabangForm,
                          selected_kab_kota: code,
                          cabang_name: addCabangForm.cabang_name || (cleanName ? `Cabang ${cleanName}` : '')
                        });
                      }}
                    >
                      <option value="">-- Pilih Kab/Kota (Opsional) --</option>
                      {cabangKabKotas.map(k => (
                        <option key={k.code} value={k.code}>{k.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Nama Unit & Kode Unit */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Unit Properti Perdana *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: Villa Jasinga Sanctuary"
                      value={addCabangForm.unit_name}
                      onChange={e => setAddCabangForm({ ...addCabangForm, unit_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kode Unit</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: VJS-01"
                      value={addCabangForm.unit_code}
                      onChange={e => setAddCabangForm({ ...addCabangForm, unit_code: e.target.value.toUpperCase() })}
                      style={{ fontFamily: 'monospace' }}
                    />
                  </div>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setIsAddCabangModalOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={isCabangSaving}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Save size={14} />
                  <span>{isCabangSaving ? 'Menyimpan...' : 'Simpan & Buat Cabang'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL EDIT WILAYAH ── */}
      {editWilayahModal.isOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: 'var(--surface)',
            borderRadius: 12,
            width: '100%',
            maxWidth: 480,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            border: '1px solid var(--border)',
            overflow: 'hidden'
          }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={16} color="var(--brand)" />
                <span className="erp-modal-title">Ubah Nama Wilayah</span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setEditWilayahModal(prev => ({ ...prev, isOpen: false }))}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="erp-field">
                <label className="erp-label">Nama Wilayah Saat Ini</label>
                <input
                  className="erp-input"
                  value={editWilayahModal.oldName}
                  readOnly
                  style={{ background: 'var(--surface-hover)', cursor: 'not-allowed' }}
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">Nama Wilayah Baru *</label>
                <input
                  className="erp-input"
                  placeholder="Contoh: Wilayah Bali & Nusa Tenggara"
                  value={editWilayahModal.newName}
                  onChange={e => setEditWilayahModal({ ...editWilayahModal, newName: e.target.value })}
                  autoFocus
                />
                <span style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 3 }}>
                  Perubahan nama wilayah ini akan disinkronisasi ke <strong>{editWilayahModal.branchesCount} unit properti</strong> di bawah wilayah ini.
                </span>
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setEditWilayahModal(prev => ({ ...prev, isOpen: false }))}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                disabled={editWilayahModal.isSaving}
                onClick={handleSaveEditWilayah}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {editWilayahModal.isSaving ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />}
                <span>{editWilayahModal.isSaving ? 'Menyimpan...' : 'Simpan Nama Wilayah'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL EDIT CABANG ── */}
      {editCabangModal.isOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: 'var(--surface)',
            borderRadius: 12,
            width: '100%',
            maxWidth: 480,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            border: '1px solid var(--border)',
            overflow: 'hidden'
          }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={16} color="#0ea5e9" />
                <span className="erp-modal-title">Ubah Nama Cabang</span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setEditCabangModal(prev => ({ ...prev, isOpen: false }))}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {editCabangModal.wilayahName && (
                <div className="erp-field">
                  <label className="erp-label">Wilayah Induk</label>
                  <input
                    className="erp-input"
                    value={editCabangModal.wilayahName}
                    readOnly
                    style={{ background: 'var(--surface-hover)', cursor: 'not-allowed' }}
                  />
                </div>
              )}

              <div className="erp-field">
                <label className="erp-label">Nama Cabang Saat Ini</label>
                <input
                  className="erp-input"
                  value={editCabangModal.oldName}
                  readOnly
                  style={{ background: 'var(--surface-hover)', cursor: 'not-allowed' }}
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">Nama Cabang Baru *</label>
                <input
                  className="erp-input"
                  placeholder="Contoh: Cabang Sanur & Denpasar"
                  value={editCabangModal.newName}
                  onChange={e => setEditCabangModal({ ...editCabangModal, newName: e.target.value })}
                  autoFocus
                />
                <span style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 3 }}>
                  Perubahan nama cabang ini akan disinkronisasi ke <strong>{editCabangModal.branchesCount} unit properti</strong> di bawah cabang ini.
                </span>
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setEditCabangModal(prev => ({ ...prev, isOpen: false }))}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                disabled={editCabangModal.isSaving}
                onClick={handleSaveEditCabang}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {editCabangModal.isSaving ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />}
                <span>{editCabangModal.isSaving ? 'Menyimpan...' : 'Simpan Nama Cabang'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL KONFIRMASI HAPUS & PROTEKSI OPERASIONAL ── */}
      {deleteConfirmModal.isOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: 'var(--surface)',
            borderRadius: 12,
            width: '100%',
            maxWidth: 520,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            border: '1px solid var(--border)',
            overflow: 'hidden'
          }}>
            <div className="erp-modal-header" style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid var(--border)',
              background: deleteConfirmModal.operationalBranches.length > 0 ? 'rgba(239, 68, 68, 0.06)' : 'var(--surface)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {deleteConfirmModal.operationalBranches.length > 0 ? (
                  <ShieldAlert size={18} color="#dc2626" />
                ) : (
                  <Trash2 size={18} color="#dc2626" />
                )}
                <span className="erp-modal-title" style={{ fontWeight: 700, color: deleteConfirmModal.operationalBranches.length > 0 ? '#b91c1c' : 'var(--text-main)' }}>
                  {deleteConfirmModal.operationalBranches.length > 0
                    ? 'Proteksi Operasional: Unit Terkunci'
                    : 'Konfirmasi Hapus Unit Properti'}
                </span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setDeleteConfirmModal(prev => ({ ...prev, isOpen: false }))}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Scenario 1: Ada unit yang beroperasional */}
              {deleteConfirmModal.operationalBranches.length > 0 && (
                <div style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#b91c1c', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Lock size={14} />
                    <span>{deleteConfirmModal.operationalBranches.length} unit tidak dapat dihapus (Operasional Aktif):</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                    {deleteConfirmModal.operationalBranches.map(b => (
                      <div key={b.id} style={{ fontSize: 11.5, background: 'var(--surface)', padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{b.name} ({b.code || 'Tanpa Kode'})</div>
                        <div style={{ fontSize: 10.5, color: '#b91c1c', marginTop: 2 }}>
                          {(b.operational_reasons || []).join(', ') || 'Memiliki data operasional / Cabang Utama'}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                    Demi integritas audit dan pembukuan, cabang yang telah memiliki data operasional tidak dapat dihapus dari sistem.
                  </div>
                </div>
              )}

              {/* Unit yang bersih / belum beroperasional */}
              {deleteConfirmModal.cleanBranches.length > 0 && (
                <div style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  background: 'var(--surface-hover)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={14} color="#16a34a" />
                    <span>{deleteConfirmModal.cleanBranches.length} unit baru (belum beroperasional):</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 140, overflowY: 'auto' }}>
                    {deleteConfirmModal.cleanBranches.map(b => (
                      <div key={b.id} style={{ fontSize: 11.5, color: 'var(--text-sub)', padding: '4px 8px', background: 'var(--surface)', borderRadius: 4, border: '1px solid var(--border)' }}>
                        • <strong>{b.name}</strong> {b.code && `(${b.code})`}
                      </div>
                    ))}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    Unit-unit di atas belum memiliki aktivitas transaksi/karyawan dan dapat dihapus dengan aman.
                  </div>
                </div>
              )}

              {/* Scenario 3: Semua unit yang dipilih bersih */}
              {deleteConfirmModal.operationalBranches.length === 0 && (
                <div style={{ fontSize: 13, color: 'var(--text-main)', lineHeight: 1.5 }}>
                  Apakah Anda yakin ingin menghapus <strong>{deleteConfirmModal.branches.length} unit cabang</strong> ini secara permanen?
                  Tindakan ini tidak dapat dibatalkan.
                </div>
              )}
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setDeleteConfirmModal(prev => ({ ...prev, isOpen: false }))}
              >
                {deleteConfirmModal.operationalBranches.length > 0 && deleteConfirmModal.cleanBranches.length === 0 ? 'Tutup' : 'Batal'}
              </button>

              {deleteConfirmModal.cleanBranches.length > 0 && (
                <button
                  type="button"
                  className="erp-btn erp-btn-danger"
                  disabled={deleteConfirmModal.isDeleting}
                  onClick={() => handleExecuteDelete(deleteConfirmModal.cleanBranches)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  {deleteConfirmModal.isDeleting ? <Loader2 className="erp-spin" size={14} /> : <Trash2 size={14} />}
                  <span>
                    {deleteConfirmModal.isDeleting
                      ? 'Menghapus...'
                      : deleteConfirmModal.operationalBranches.length > 0
                        ? `Hapus Hanya ${deleteConfirmModal.cleanBranches.length} Unit Belum Operasional`
                        : `Ya, Hapus (${deleteConfirmModal.cleanBranches.length} Unit)`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


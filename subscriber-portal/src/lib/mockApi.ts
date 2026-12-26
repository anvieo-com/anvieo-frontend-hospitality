import {
  MOCK_PROVINSI,
  MOCK_KAB_KOTA,
  MOCK_KECAMATAN,
  MOCK_DESA,
  MOCK_BRANCHES,
  MOCK_WAREHOUSES,
  MOCK_GROUPS,
  MOCK_USERS,
} from './mockData';

const MOCK_DELAY = 200;
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function parseQueryParams(endpoint: string): Record<string, string> {
  const qIndex = endpoint.indexOf('?');
  if (qIndex === -1) return {};
  const params = new URLSearchParams(endpoint.substring(qIndex + 1));
  const result: Record<string, string> = {};
  params.forEach((v, k) => { result[k] = v; });
  return result;
}

function basePath(endpoint: string): string {
  const qIndex = endpoint.indexOf('?');
  return qIndex === -1 ? endpoint : endpoint.substring(0, qIndex);
}

const MOCK_JENIS_BISNIS = [
  { id: 'jb-001', code: 'UJAS', name: 'UJAS', description: '', color: '#dc2626', icon: 'Building2', sort_order: 1, is_active: true },
  { id: 'jb-002', code: 'UB-IND', name: 'UB INDUSTRI', description: '', color: '#8b5cf6', icon: 'Layers', sort_order: 2, is_active: true },
  { id: 'jb-003', code: 'CSAL', name: 'CLEANING SERVICE AREA LUAR', description: '', color: '#0ea5e9', icon: 'Users', sort_order: 3, is_active: true },
  { id: 'jb-004', code: 'PROG', name: 'PROGRAMER', description: '', color: '#6366f1', icon: 'Briefcase', sort_order: 4, is_active: true },
  { id: 'jb-005', code: 'KBM', name: 'PT KBM PUSAT', description: '', color: '#f59e0b', icon: 'Building2', sort_order: 5, is_active: true },
  { id: 'jb-006', code: 'CBJ', name: 'CLEANING BOSSFOOD JAKARTA', description: '', color: '#22c55e', icon: 'Users', sort_order: 6, is_active: true },
  { id: 'jb-007', code: 'DU', name: 'DIVISI UMUM', description: '', color: '#14b8a6', icon: 'Home', sort_order: 7, is_active: true },
  { id: 'jb-009', code: 'TS', name: 'TECHNICAL SUPPORT', description: '', color: '#3b82f6', icon: 'MapPin', sort_order: 9, is_active: true },
  { id: 'jb-010', code: 'TKUB', name: 'TENAGA KEBERSIHAN UB INDUSTRI', description: '', color: '#ec4899', icon: 'Users', sort_order: 10, is_active: true },
  { id: 'jb-011', code: 'CSC', name: 'CS CORPU', description: '', color: '#a855f7', icon: 'Star', sort_order: 11, is_active: true },
];

// ── MOCK MENU CONFIG ──
const MOCK_MENU_CONFIG = {
  menu: [
    {
      title: 'Dashboard',
      icon: 'LayoutGrid',
      isPublic: true,
      subItems: [
        { title: 'Overview', href: '/dashboard', isPublic: true },
      ],
    },
    {
      title: 'Riwayat',
      icon: 'Clock',
      dividerBefore: true,
      subItems: [
        {
          title: 'Inventory',
          icon: 'Package',
          subItems: [
            { title: 'Merek', href: '/inventory/master/brands' },
            { title: 'Kategori', href: '/inventory/master/categories' },
            { title: 'Model', href: '/inventory/master/models' },
            { title: 'Satuan', href: '/inventory/master/satuan' },
            { title: 'Sparepart', href: '/inventory/master/sparepart' },
            { title: 'Jasa', href: '/inventory/master/jasa' },
          ]
        },
        {
          title: 'Produk',
          icon: 'ShoppingBag',
          subItems: [
            { title: 'Daftar Produk', href: '/produk' },
            { title: 'Kategori', href: '/produk/kategori' },
            { title: 'Merek', href: '/produk/merek' },
          ]
        },
      ]
    },
    {
      title: 'Dashboard',
      icon: 'BarChart2',
      dividerBefore: true,
      subItems: [
        { title: 'Analisis Cabang', href: '/dashboard/branch-analysis' },
        { title: 'Analisis Servis', href: '/dashboard/service-analysis' },
      ]
    },
    {
      title: 'Profil',
      icon: 'User',
      dividerBefore: true,
      subItems: [
        { title: 'Profil Saya', href: '/settings/profile' },
        { title: 'Ubah Password', href: '/settings/profile' },
        { title: '── ADMIN ──', isHeader: true },
        { title: 'User Akses', href: '/settings/users' },
        { title: 'Master Group & Role', href: '/settings/groups' },
        { title: 'Master Jenis Bisnis', href: '/settings/jenis-bisnis' },
        { title: 'Master Cabang & Wilayah', href: '/settings/branches' },
        { title: 'Master Wilayah (Hierarki)', href: '/settings/wilayah' },
        { title: 'Posisi Menu', href: '/settings/menu-position' },
        { title: 'Monitoring Login', href: '/settings/login-monitoring' },
        { title: 'Aktifitas Terbaru', href: '/settings/audit' },
      ]
    },
  ],
  modules: [
    { id: 'dashboard', name: 'Dashboard' },
    { id: 'inventory', name: 'Inventory' },
    { id: 'produk', name: 'Produk' },
    { id: 'settings', name: 'Settings' },
  ],
};

class MockApiClient {
  async get<T = any>(endpoint: string): Promise<T> {
    await delay(MOCK_DELAY);
    const path = basePath(endpoint);
    const params = parseQueryParams(endpoint);

    // ── WORKSPACE CONFIG ──
    if (path === '/workspace/config') {
      return MOCK_MENU_CONFIG as T;
    }

    // ── JENIS BISNIS ──
    if (path === '/settings/jenis-bisnis') {
      return [...MOCK_JENIS_BISNIS] as T;
    }

    // ── GEO ──
    if (path === '/hrm/geo/provinsi') return MOCK_PROVINSI as T;
    if (path === '/hrm/geo/kabupaten-kota') return (MOCK_KAB_KOTA[params.province_code || ''] || []) as T;
    if (path === '/hrm/geo/kecamatan') return (MOCK_KECAMATAN[params.kab_kota_code || ''] || []) as T;
    if (path === '/hrm/geo/desa') return (MOCK_DESA[params.kec_code || params.kecamatan_code || ''] || []) as T;

    if (path === '/hrm/geo/search') {
      const q = (params.q || '').toLowerCase();
      if (!q) return { provinsi: [], kabupaten: [], kecamatan: [], desa: [] } as T;
      return {
        provinsi: MOCK_PROVINSI.filter(p => p.name.toLowerCase().includes(q) || p.code.includes(q)),
        kabupaten: Object.values(MOCK_KAB_KOTA).flat().filter(k => k.name.toLowerCase().includes(q) || k.code.includes(q)),
        kecamatan: Object.values(MOCK_KECAMATAN).flat().filter(k => k.name.toLowerCase().includes(q) || k.code.includes(q)),
        desa: Object.values(MOCK_DESA).flat().filter(d => d.name.toLowerCase().includes(q) || d.code.includes(q)),
      } as T;
    }

    if (path === '/hrm/geo/summary') {
      const summary = MOCK_PROVINSI.map(p => {
        const allKab = MOCK_KAB_KOTA[p.code] || [];
        const kabs = allKab.filter(k => !k.code.match(/\.\d{2}$/) || parseInt(k.code.split('.')[1]) < 70);
        const kotas = allKab.filter(k => k.code.match(/\.\d{2}$/) && parseInt(k.code.split('.')[1]) >= 70);
        let kecCount = 0, desaCount = 0;
        allKab.forEach(kk => { const kecs = MOCK_KECAMATAN[kk.code] || []; kecCount += kecs.length; kecs.forEach(k => { desaCount += (MOCK_DESA[k.code] || []).length; }); });
        return { id_prov: p.code, nama: p.name, kab: kabs.length, kota: kotas.length, kec: kecCount, kel: 0, desa: desaCount, luas: Math.floor(Math.random() * 50000) + 1000, penduduk: Math.floor(Math.random() * 15000000) + 500000, pulau: p.code === '91' ? 400 : p.code === '81' ? 150 : Math.floor(Math.random() * 50) };
      });
      return summary as T;
    }

    // ── BRANCHES ──
    if (path === '/organization/branches') {
      let branches = [...MOCK_BRANCHES];
      if (params.search) { const q = params.search.toLowerCase(); branches = branches.filter(b => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)); }
      if (params.id_desa) branches = branches.filter(b => b.id_desa === params.id_desa);
      if (params.jenis_bisnis) branches = branches.filter(b => b.jenis_bisnis === params.jenis_bisnis);
      return branches as T;
    }

    if (path.match(/^\/organization\/branches\/[^/]+$/)) {
      const id = path.split('/').pop();
      const branch = MOCK_BRANCHES.find(b => b.id === id);
      return (branch || {}) as T;
    }

    // ── WAREHOUSES ──
    if (path === '/inventory/warehouse/gudang') {
      let whs = [...MOCK_WAREHOUSES];
      if (params.branch_id) whs = whs.filter(w => w.branch_id === params.branch_id);
      return whs as T;
    }

    // ── AUTH ──
    if (path === '/auth/me') {
      return {
        id: 'usr-001',
        tenant_id: 'tnt-mock-001',
        email: 'rendy.ariawindana@gmail.com',
        full_name: 'Rendy Ariawindana',
        is_primary_contact: true,
      } as T;
    }
    if (path.startsWith('/users/tenant/')) {
      return [...MOCK_USERS] as T;
    }
    if (path === '/workspace/groups') {
      return [...MOCK_GROUPS] as T;
    }
    if (path.match(/^\/workspace\/groups\/[^/]+\/permissions$/)) {
      return [
        { module_id: 'dashboard', can_read: true, can_create: false, can_update: false, can_delete: false, can_print: false },
        { module_id: 'inventory', can_read: true, can_create: true, can_update: true, can_delete: true, can_print: true },
        { module_id: 'produk', can_read: true, can_create: true, can_update: true, can_delete: true, can_print: true },
        { module_id: 'settings', can_read: true, can_create: true, can_update: true, can_delete: true, can_print: true },
      ] as T;
    }
    if (path === '/organization/profile') return { name: 'ANVIEO ERP x GARDA AI — Composite ERP & AI Engine dalam Satu Platform untuk #UMKMNaikKelas - PT Indonesia Teknologi Maju Bersama', logo_base64: '' } as T;

    console.warn(`[MockAPI] Unhandled GET: ${endpoint}`);
    return [] as T;
  }

  async post<T = any>(endpoint: string, body?: any): Promise<T> {
    await delay(MOCK_DELAY);
    const path = basePath(endpoint);

    if (path === '/settings/jenis-bisnis') {
      const item = { id: `jb-${Date.now()}`, ...body, created_at: new Date().toISOString() };
      MOCK_JENIS_BISNIS.push(item);
      return item as T;
    }
    if (path === '/organization/branches') {
      const branch = { id: `br-${Date.now()}`, ...body, is_active: body.is_active ?? true };
      MOCK_BRANCHES.push(branch);
      return branch as T;
    }
    if (path === '/users') {
      const newUser = {
        id: `usr-${Date.now()}`,
        ...body,
        status: 'active',
        is_primary_contact: false,
        groups: (body.group_ids || []).map((gid: string) => {
          const g = MOCK_GROUPS.find(gr => gr.id === gid);
          return { id: gid, name: g?.name || gid, access_scope: g?.access_scope };
        }),
        branch: MOCK_BRANCHES.find(b => b.id === body.branch_id) || null,
      };
      MOCK_USERS.push(newUser);
      return newUser as T;
    }

    if (path === '/workspace/groups') {
      const newGroup = {
        id: `grp-${Date.now()}`,
        ...body,
        slug: body.name?.toLowerCase().replace(/\s+/g, '-') || 'new-group',
      };
      MOCK_GROUPS.push(newGroup);
      return newGroup as T;
    }

    console.warn(`[MockAPI] Unhandled POST: ${endpoint}`);
    return {} as T;
  }

  async put<T = any>(endpoint: string, body?: any): Promise<T> {
    await delay(MOCK_DELAY);
    const path = basePath(endpoint);

    if (path.startsWith('/settings/jenis-bisnis/')) {
      const id = path.split('/').pop();
      const idx = MOCK_JENIS_BISNIS.findIndex(j => j.id === id);
      if (idx >= 0) { MOCK_JENIS_BISNIS[idx] = { ...MOCK_JENIS_BISNIS[idx], ...body }; return MOCK_JENIS_BISNIS[idx] as T; }
    }
    if (path.startsWith('/organization/branches/')) {
      const id = path.split('/').pop();
      const idx = MOCK_BRANCHES.findIndex(b => b.id === id);
      if (idx >= 0) { MOCK_BRANCHES[idx] = { ...MOCK_BRANCHES[idx], ...body }; return MOCK_BRANCHES[idx] as T; }
    }
    if (path.startsWith('/users/')) {
      const id = path.split('/').pop();
      const idx = MOCK_USERS.findIndex(u => u.id === id);
      if (idx >= 0) {
        MOCK_USERS[idx] = {
          ...MOCK_USERS[idx],
          ...body,
          groups: (body.group_ids || MOCK_USERS[idx].group_ids || []).map((gid: string) => {
            const g = MOCK_GROUPS.find(gr => gr.id === gid);
            return { id: gid, name: g?.name || gid, access_scope: g?.access_scope };
          }),
          branch: body.branch_id ? MOCK_BRANCHES.find(b => b.id === body.branch_id) || MOCK_USERS[idx].branch : MOCK_USERS[idx].branch,
        };
        return MOCK_USERS[idx] as T;
      }
      return { id, ...body } as T;
    }

    return body as T;
  }

  async delete<T = any>(endpoint: string): Promise<T> {
    await delay(MOCK_DELAY);
    const path = basePath(endpoint);

    if (path.startsWith('/settings/jenis-bisnis/')) {
      const id = path.split('/').pop();
      const idx = MOCK_JENIS_BISNIS.findIndex(j => j.id === id);
      if (idx >= 0) MOCK_JENIS_BISNIS.splice(idx, 1);
    }
    if (path.startsWith('/organization/branches/')) {
      const id = path.split('/').pop();
      const idx = MOCK_BRANCHES.findIndex(b => b.id === id);
      if (idx >= 0) MOCK_BRANCHES.splice(idx, 1);
    }

    return { success: true } as T;
  }
}

export const mockApi = new MockApiClient();

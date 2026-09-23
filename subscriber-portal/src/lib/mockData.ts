// ============================================================
// MOCK DATA: Master Cabang, Gudang & Wilayah
// 20 Cabang: KBM(1), UJAS(3), UB-IND(3), CSAL(3), CBJ(3), DU(3), TS(4)
// Setiap cabang/mitra punya data gudang
// ============================================================

export interface MockBranch {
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
}

export interface MockWarehouse {
  id: string;
  branch_id: string;
  name: string;
  code: string;
  address: string;
  tipe: string;
  kapasitas: number;
  is_active: boolean;
}

export interface MockGeoItem {
  code: string;
  name: string;
  province_code?: string;
  kab_kota_code?: string;
  kec_code?: string;
  kode_pos?: string;
}

// ── GEO DATA ──

export const MOCK_PROVINSI: MockGeoItem[] = [
  { code: '31', name: 'DKI JAKARTA' },
  { code: '32', name: 'JAWA BARAT' },
  { code: '33', name: 'JAWA TENGAH' },
  { code: '34', name: 'DI YOGYAKARTA' },
  { code: '35', name: 'JAWA TIMUR' },
  { code: '36', name: 'BANTEN' },
  { code: '61', name: 'KALIMANTAN BARAT' },
  { code: '62', name: 'KALIMANTAN TENGAH' },
  { code: '63', name: 'KALIMANTAN SELATAN' },
  { code: '64', name: 'KALIMANTAN TIMUR' },
  { code: '71', name: 'SULAWESI UTARA' },
  { code: '72', name: 'SULAWESI TENGAH' },
  { code: '73', name: 'SULAWESI SELATAN' },
  { code: '81', name: 'MALUKU' },
  { code: '91', name: 'PAPUA' },
];

export const MOCK_KAB_KOTA: Record<string, MockGeoItem[]> = {
  '31': [
    { code: '31.01', name: 'KAB. ADM. KEPULAUAN SERIBU', province_code: '31' },
    { code: '31.71', name: 'KOTA JAKARTA PUSAT', province_code: '31' },
    { code: '31.72', name: 'KOTA JAKARTA UTARA', province_code: '31' },
    { code: '31.73', name: 'KOTA JAKARTA BARAT', province_code: '31' },
    { code: '31.74', name: 'KOTA JAKARTA SELATAN', province_code: '31' },
    { code: '31.75', name: 'KOTA JAKARTA TIMUR', province_code: '31' },
  ],
  '32': [
    { code: '32.01', name: 'KAB. BOGOR', province_code: '32' },
    { code: '32.02', name: 'KAB. SUKABUMI', province_code: '32' },
    { code: '32.04', name: 'KAB. BANDUNG', province_code: '32' },
    { code: '32.73', name: 'KOTA BANDUNG', province_code: '32' },
    { code: '32.75', name: 'KOTA BEKASI', province_code: '32' },
    { code: '32.76', name: 'KOTA DEPOK', province_code: '32' },
  ],
  '33': [
    { code: '33.72', name: 'KOTA SURAKARTA', province_code: '33' },
    { code: '33.74', name: 'KOTA SEMARANG', province_code: '33' },
  ],
  '35': [
    { code: '35.07', name: 'KAB. MALANG', province_code: '35' },
    { code: '35.08', name: 'KAB. LUMAJANG', province_code: '35' },
    { code: '35.15', name: 'KAB. SIDOARJO', province_code: '35' },
    { code: '35.73', name: 'KOTA MALANG', province_code: '35' },
    { code: '35.78', name: 'KOTA SURABAYA', province_code: '35' },
  ],
  '36': [
    { code: '36.71', name: 'KOTA TANGERANG', province_code: '36' },
    { code: '36.74', name: 'KOTA TANGERANG SELATAN', province_code: '36' },
  ],
};

export const MOCK_KECAMATAN: Record<string, MockGeoItem[]> = {
  '32.73': [
    { code: '32.73.04', name: 'KEC. BANDUNG WETAN', kab_kota_code: '32.73' },
    { code: '32.73.08', name: 'KEC. COBLONG', kab_kota_code: '32.73' },
    { code: '32.73.09', name: 'KEC. CIBEUNYING KIDUL', kab_kota_code: '32.73' },
  ],
  '32.75': [
    { code: '32.75.01', name: 'KEC. BEKASI TIMUR', kab_kota_code: '32.75' },
    { code: '32.75.03', name: 'KEC. BEKASI UTARA', kab_kota_code: '32.75' },
    { code: '32.75.05', name: 'KEC. RAWALUMBU', kab_kota_code: '32.75' },
  ],
  '35.78': [
    { code: '35.78.07', name: 'KEC. GUBENG', kab_kota_code: '35.78' },
    { code: '35.78.15', name: 'KEC. WONOKROMO', kab_kota_code: '35.78' },
    { code: '35.78.19', name: 'KEC. TEGALSARI', kab_kota_code: '35.78' },
    { code: '35.78.22', name: 'KEC. KARANG PILANG', kab_kota_code: '35.78' },
  ],
  '36.71': [
    { code: '36.71.01', name: 'KEC. CIPONDOH', kab_kota_code: '36.71' },
    { code: '36.71.02', name: 'KEC. TANGERANG', kab_kota_code: '36.71' },
    { code: '36.71.03', name: 'KEC. BATUCEPER', kab_kota_code: '36.71' },
  ],
  '36.74': [
    { code: '36.74.01', name: 'KEC. SERPONG', kab_kota_code: '36.74' },
    { code: '36.74.02', name: 'KEC. SERPONG UTARA', kab_kota_code: '36.74' },
    { code: '36.74.03', name: 'KEC. PONDOK AREN', kab_kota_code: '36.74' },
  ],
  '35.73': [
    { code: '35.73.01', name: 'KEC. BLIMBING', kab_kota_code: '35.73' },
    { code: '35.73.02', name: 'KEC. KLOJEN', kab_kota_code: '35.73' },
    { code: '35.73.03', name: 'KEC. KEDUNGKANDANG', kab_kota_code: '35.73' },
  ],
  '35.15': [
    { code: '35.15.01', name: 'KEC. SIDOARJO', kab_kota_code: '35.15' },
    { code: '35.15.02', name: 'KEC. TANGGULANGIN', kab_kota_code: '35.15' },
    { code: '35.15.03', name: 'KEC. WARU', kab_kota_code: '35.15' },
  ],
  '33.72': [
    { code: '33.72.01', name: 'KEC. LAWEYAN', kab_kota_code: '33.72' },
    { code: '33.72.02', name: 'KEC. SERENAN', kab_kota_code: '33.72' },
    { code: '33.72.03', name: 'KEC. PASAR KLIWON', kab_kota_code: '33.72' },
  ],
  '33.74': [
    { code: '33.74.01', name: 'KEC. SEMARANG TENGAH', kab_kota_code: '33.74' },
    { code: '33.74.02', name: 'KEC. SEMARANG UTARA', kab_kota_code: '33.74' },
    { code: '33.74.03', name: 'KEC. SEMARANG SELATAN', kab_kota_code: '33.74' },
  ],
};

export const MOCK_DESA: Record<string, MockGeoItem[]> = {
  '32.73.09': [
    { code: '32.73.09.001', name: 'KEL. CIBEUNYING KIDUL', kec_code: '32.73.09', kode_pos: '40121' },
    { code: '32.73.09.002', name: 'KEL. CIGADUNG', kec_code: '32.73.09', kode_pos: '40122' },
    { code: '32.73.09.003', name: 'KEL. CIHAPIT', kec_code: '32.73.09', kode_pos: '40123' },
  ],
  '32.73.04': [
    { code: '32.73.04.001', name: 'KEL. TAMANSARI', kec_code: '32.73.04', kode_pos: '40114' },
    { code: '32.73.04.002', name: 'KEL. BALEENDAH', kec_code: '32.73.04', kode_pos: '40115' },
  ],
  '35.78.07': [
    { code: '35.78.07.001', name: 'KEL. GUBENG', kec_code: '35.78.07', kode_pos: '60281' },
    { code: '35.78.07.002', name: 'KEL. BARATA JAYA', kec_code: '35.78.07', kode_pos: '60282' },
    { code: '35.78.07.003', name: 'KEL. KERTAJAYA', kec_code: '35.78.07', kode_pos: '60283' },
  ],
  '35.78.15': [
    { code: '35.78.15.001', name: 'KEL. WONOKROMO', kec_code: '35.78.15', kode_pos: '60241' },
    { code: '35.78.15.002', name: 'KEL. PAKIS', kec_code: '35.78.15', kode_pos: '60242' },
    { code: '35.78.15.003', name: 'KEL. SAWAHAN', kec_code: '35.78.15', kode_pos: '60243' },
  ],
  '35.78.22': [
    { code: '35.78.22.001', name: 'KEL. KARANG PILANG', kec_code: '35.78.22', kode_pos: '60231' },
    { code: '35.78.22.002', name: 'KEL. KENJERAN', kec_code: '35.78.22', kode_pos: '60232' },
  ],
  '36.71.01': [
    { code: '36.71.01.001', name: 'KEL. CIPONDOH', kec_code: '36.71.01', kode_pos: '15151' },
    { code: '36.71.01.002', name: 'KEL. PANINGGILAN', kec_code: '36.71.01', kode_pos: '15153' },
    { code: '36.71.01.003', name: 'KEL. TODA', kec_code: '36.71.01', kode_pos: '15152' },
  ],
  '36.74.01': [
    { code: '36.74.01.001', name: 'KEL. SERPONG', kec_code: '36.74.01', kode_pos: '15310' },
    { code: '36.74.01.002', name: 'KEL. SERPONG UTARA', kec_code: '36.74.01', kode_pos: '15311' },
  ],
  '35.73.02': [
    { code: '35.73.02.001', name: 'KEL. KLOJEN', kec_code: '35.73.02', kode_pos: '65111' },
    { code: '35.73.02.002', name: 'KEL. KASIN', kec_code: '35.73.02', kode_pos: '65112' },
  ],
  '35.15.01': [
    { code: '35.15.01.001', name: 'KEL. SIDOARJO', kec_code: '35.15.01', kode_pos: '61211' },
    { code: '35.15.01.002', name: 'KEL. KULANGAN', kec_code: '35.15.01', kode_pos: '61212' },
  ],
  '33.72.01': [
    { code: '33.72.01.001', name: 'KEL. LAWEYAN', kec_code: '33.72.01', kode_pos: '57145' },
    { code: '33.72.01.002', name: 'KEL. PUNDU REJO', kec_code: '33.72.01', kode_pos: '57146' },
  ],
  '33.74.01': [
    { code: '33.74.01.001', name: 'KEL. BRUMBUNGAN', kec_code: '33.74.01', kode_pos: '50132' },
    { code: '33.74.01.002', name: 'KEL. MUGASARI', kec_code: '33.74.01', kode_pos: '50133' },
  ],
  '32.75.03': [
    { code: '32.75.03.001', name: 'KEL. KARANG HARJA', kec_code: '32.75.03', kode_pos: '17142' },
    { code: '32.75.03.002', name: 'KEL. KARANG ASIH', kec_code: '32.75.03', kode_pos: '17143' },
  ],
  '32.75.05': [
    { code: '32.75.05.001', name: 'KEL. JATIMULYA', kec_code: '32.75.05', kode_pos: '17145' },
    { code: '32.75.05.002', name: 'KEL. MARGA JAYA', kec_code: '32.75.05', kode_pos: '17146' },
  ],
};

// ── 20 BRANCH DATA ──

export const MOCK_BRANCHES: MockBranch[] = [
  // ═══ HO (1) ═══
  {
    id: 'br-001', name: 'ANVIEO Head Office', code: 'HO-PUSAT',
    address: 'Jl. Raya Darmo No. 88, Kec. Wonokromo, Kota Surabaya, Jawa Timur 60241',
    phone: '(031) 5678900', wilayah_id: 'w-001',
    id_prov: '35', id_kab_kota: '35.78', id_kec: '35.78.15', id_desa: '35.78.15.001',
    jenis_bisnis: 'KBM', is_main_branch: true, is_active: true,
    latitude: -7.3089, longitude: 112.7264, timezone: 'Asia/Jakarta', npwp: '01.234.567.8-901.000',
  },

  // ═══ CABANG (6) ═══
  {
    id: 'br-002', name: 'ANVIEO Surabaya - Gubeng', code: 'CAB-SBY-01',
    address: 'Jl. Raya Gubeng No. 56, Kec. Gubeng, Kota Surabaya, Jawa Timur 60281',
    phone: '(031) 5671234', wilayah_id: 'w-002',
    id_prov: '35', id_kab_kota: '35.78', id_kec: '35.78.07', id_desa: '35.78.07.001',
    jenis_bisnis: 'UJAS', is_main_branch: false, is_active: true,
    latitude: -7.2845, longitude: 112.7510, timezone: 'Asia/Jakarta', npwp: '35.234.567.8-901.001',
  },
  {
    id: 'br-003', name: 'ANVIEO Surabaya - Karang Pilang', code: 'CAB-SBY-02',
    address: 'Jl. Raya Karang Pilang No. 12, Kec. Karang Pilang, Kota Surabaya, Jawa Timur 60231',
    phone: '(031) 5672345', wilayah_id: 'w-003',
    id_prov: '35', id_kab_kota: '35.78', id_kec: '35.78.22', id_desa: '35.78.22.001',
    jenis_bisnis: 'UJAS', is_main_branch: false, is_active: true,
    latitude: -7.3150, longitude: 112.7100, timezone: 'Asia/Jakarta', npwp: '35.234.567.8-901.002',
  },
  {
    id: 'br-004', name: 'ANVIEO Bandung - Cibeunying', code: 'CAB-BDG-01',
    address: 'Jl. Raya Cibeunying No. 45, Kec. Cibeunying Kidul, Kota Bandung, Jawa Barat 40121',
    phone: '(022) 7301234', wilayah_id: 'w-004',
    id_prov: '32', id_kab_kota: '32.73', id_kec: '32.73.09', id_desa: '32.73.09.001',
    jenis_bisnis: 'UJAS', is_main_branch: false, is_active: true,
    latitude: -6.8917, longitude: 107.6248, timezone: 'Asia/Jakarta', npwp: '32.123.456.7-890.001',
  },
  {
    id: 'br-005', name: 'ANVIEO Malang - Klojen', code: 'CAB-MLG-01',
    address: 'Jl. Basuki Rachmat No. 88, Kec. Klojen, Kota Malang, Jawa Timur 65111',
    phone: '(0341) 3001234', wilayah_id: 'w-005',
    id_prov: '35', id_kab_kota: '35.73', id_kec: '35.73.02', id_desa: '35.73.02.001',
    jenis_bisnis: 'UB-IND', is_main_branch: false, is_active: true,
    latitude: -7.9666, longitude: 112.6329, timezone: 'Asia/Jakarta', npwp: '35.345.678.9-012.001',
  },
  {
    id: 'br-006', name: 'ANVIEO Sidoarjo - Waru', code: 'CAB-SDA-01',
    address: 'Jl. Raya Waru No. 34, Kec. Waru, Kab. Sidoarjo, Jawa Timur 61256',
    phone: '(031) 8001234', wilayah_id: 'w-006',
    id_prov: '35', id_kab_kota: '35.15', id_kec: '35.15.03', id_desa: '35.15.01.001',
    jenis_bisnis: 'UB-IND', is_main_branch: false, is_active: true,
    latitude: -7.3500, longitude: 112.7200, timezone: 'Asia/Jakarta', npwp: '35.456.789.0-123.001',
  },
  {
    id: 'br-007', name: 'ANVIEO Tangerang - Cipondoh', code: 'CAB-TNG-01',
    address: 'Jl. Hasyim Ashari No. 34, Kec. Cipondoh, Kota Tangerang, Banten 15151',
    phone: '(021) 5501234', wilayah_id: 'w-007',
    id_prov: '36', id_kab_kota: '36.71', id_kec: '36.71.01', id_desa: '36.71.01.001',
    jenis_bisnis: 'UB-IND', is_main_branch: false, is_active: true,
    latitude: -6.1781, longitude: 106.6319, timezone: 'Asia/Jakarta', npwp: '36.567.890.1-234.001',
  },

  // ═══ MITRA DISTRIBUTOR (3) ═══
  {
    id: 'br-008', name: 'Mitra Distributor AutoParts Jaya', code: 'MD-APJ-01',
    address: 'Jl. Raya Pasar Minggu No. 200, Kec. Tebet, Jakarta Selatan 12870',
    phone: '(021) 7901234', wilayah_id: 'w-008',
    id_prov: '31', id_kab_kota: '31.74', id_kec: '31.74.05', id_desa: '31.74.05.001',
    jenis_bisnis: 'CSAL', is_main_branch: false, is_active: true,
    latitude: -6.2615, longitude: 106.8444, timezone: 'Asia/Jakarta', npwp: '01.987.654.3-210.001',
  },
  {
    id: 'br-009', name: 'Mitra Distributor Sinar Mas Auto', code: 'MD-SMA-01',
    address: 'Jl. Sultan Agung No. 15, Kec. Semarang Tengah, Kota Semarang, Jawa Tengah 50132',
    phone: '(024) 3501234', wilayah_id: 'w-009',
    id_prov: '33', id_kab_kota: '33.74', id_kec: '33.74.01', id_desa: '33.74.01.001',
    jenis_bisnis: 'CSAL', is_main_branch: false, is_active: true,
    latitude: -6.9666, longitude: 110.4196, timezone: 'Asia/Jakarta', npwp: '33.876.543.2-109.001',
  },
  {
    id: 'br-010', name: 'Mitra Distributor Cahaya Sparepart', code: 'MD-CSP-01',
    address: 'Jl. Raya Bogor Km 30, Kec. Cimanggis, Kota Depok, Jawa Barat 16451',
    phone: '(021) 9001234', wilayah_id: 'w-010',
    id_prov: '32', id_kab_kota: '32.76', id_kec: '32.76.01', id_desa: '32.76.01.001',
    jenis_bisnis: 'CSAL', is_main_branch: false, is_active: true,
    latitude: -6.4025, longitude: 106.8326, timezone: 'Asia/Jakarta', npwp: '32.765.432.1-098.001',
  },

  // ═══ MITRA PRIORITAS (3) ═══
  {
    id: 'br-011', name: 'Mitra Prioritas Bengkel Jaya Abadi', code: 'MP-BJA-01',
    address: 'Jl. Pahlawan No. 56, Kec. Laweyan, Kota Surakarta, Jawa Tengah 57145',
    phone: '(0271) 7001234', wilayah_id: 'w-011',
    id_prov: '33', id_kab_kota: '33.72', id_kec: '33.72.01', id_desa: '33.72.01.001',
    jenis_bisnis: 'CBJ', is_main_branch: false, is_active: true,
    latitude: -7.5755, longitude: 110.8243, timezone: 'Asia/Jakarta', npwp: '33.654.321.0-987.001',
  },
  {
    id: 'br-012', name: 'Mitra Prioritas Otomart Service', code: 'MP-OMS-01',
    address: 'Jl. Ahmad Yani No. 112, Kec. Blimbing, Kota Malang, Jawa Timur 65119',
    phone: '(0341) 4001234', wilayah_id: 'w-012',
    id_prov: '35', id_kab_kota: '35.73', id_kec: '35.73.01', id_desa: '35.73.01.001',
    jenis_bisnis: 'CBJ', is_main_branch: false, is_active: true,
    latitude: -7.9200, longitude: 112.6500, timezone: 'Asia/Jakarta', npwp: '35.543.210.9-876.001',
  },
  {
    id: 'br-013', name: 'Mitra Prioritas Garuda Motor', code: 'MP-GMT-01',
    address: 'Jl. Sultan Hasanuddin No. 28, Kec. Tangerang, Kota Tangerang, Banten 15111',
    phone: '(021) 5601234', wilayah_id: 'w-013',
    id_prov: '36', id_kab_kota: '36.71', id_kec: '36.71.02', id_desa: '36.71.02.001',
    jenis_bisnis: 'CBJ', is_main_branch: false, is_active: true,
    latitude: -6.1750, longitude: 106.6250, timezone: 'Asia/Jakarta', npwp: '36.432.109.8-765.001',
  },

  // ═══ MITRA UMUM (5 + 2 = 7) ═══
  {
    id: 'br-014', name: 'Mitra Umum Berkah Motor', code: 'MU-BKM-01',
    address: 'Jl. Pahlawan No. 45, Kec. Serpon, Kota Tangerang Selatan, Banten 15310',
    phone: '(021) 5901234', wilayah_id: 'w-014',
    id_prov: '36', id_kab_kota: '36.74', id_kec: '36.74.01', id_desa: '36.74.01.001',
    jenis_bisnis: 'DU', is_main_branch: false, is_active: true,
    latitude: -6.3200, longitude: 106.6700, timezone: 'Asia/Jakarta', npwp: '36.321.098.7-654.001',
  },
  {
    id: 'br-015', name: 'Mitra Umum Sentral Sparepart', code: 'MU-SSP-01',
    address: 'Jl. Basuki Rahmat No. 78, Kec. Gubeng, Kota Surabaya, Jawa Timur 60282',
    phone: '(031) 5201234', wilayah_id: 'w-015',
    id_prov: '35', id_kab_kota: '35.78', id_kec: '35.78.07', id_desa: '35.78.07.002',
    jenis_bisnis: 'DU', is_main_branch: false, is_active: true,
    latitude: -7.2835, longitude: 112.7580, timezone: 'Asia/Jakarta', npwp: '35.210.987.6-543.001',
  },
  {
    id: 'br-016', name: 'Mitra Umum Mandiri Teknik', code: 'MU-MTK-01',
    address: 'Jl. Raya Bekasi No. 55, Kec. Bekasi Utara, Kota Bekasi, Jawa Barat 17142',
    phone: '(021) 8801234', wilayah_id: 'w-016',
    id_prov: '32', id_kab_kota: '32.75', id_kec: '32.75.03', id_desa: '32.75.03.001',
    jenis_bisnis: 'DU', is_main_branch: false, is_active: true,
    latitude: -6.2345, longitude: 106.9890, timezone: 'Asia/Jakarta', npwp: '32.109.876.5-432.001',
  },
  {
    id: 'br-017', name: 'Mitra Umum Sumber Jaya Teknik', code: 'MU-SJT-01',
    address: 'Jl. Pemuda No. 12, Kec. Semarang Tengah, Kota Semarang, Jawa Tengah 50132',
    phone: '(024) 3001234', wilayah_id: 'w-017',
    id_prov: '33', id_kab_kota: '33.74', id_kec: '33.74.01', id_desa: '33.74.01.002',
    jenis_bisnis: 'TS', is_main_branch: false, is_active: true,
    latitude: -6.9700, longitude: 110.4200, timezone: 'Asia/Jakarta', npwp: '33.109.876.5-432.002',
  },
  {
    id: 'br-018', name: 'Mitra Umum Abadi Jaya Motor', code: 'MU-AJM-01',
    address: 'Jl. Raya Malang No. 88, Kec. Kedungkandang, Kota Malang, Jawa Timur 65136',
    phone: '(0341) 5001234', wilayah_id: 'w-018',
    id_prov: '35', id_kab_kota: '35.73', id_kec: '35.73.03', id_desa: '35.73.03.001',
    jenis_bisnis: 'TS', is_main_branch: false, is_active: true,
    latitude: -7.9500, longitude: 112.6400, timezone: 'Asia/Jakarta', npwp: '35.098.765.4-321.001',
  },
  {
    id: 'br-019', name: 'Mitra Umum Jaya Motor Solo', code: 'MU-JMS-01',
    address: 'Jl. Slamet Riyadi No. 67, Kec. Serengan, Kota Surakarta, Jawa Tengah 57152',
    phone: '(0271) 6001234', wilayah_id: 'w-019',
    id_prov: '33', id_kab_kota: '33.72', id_kec: '33.72.01', id_desa: '33.72.01.002',
    jenis_bisnis: 'TS', is_main_branch: false, is_active: true,
    latitude: -7.5850, longitude: 110.8350, timezone: 'Asia/Jakarta', npwp: '33.098.765.4-321.003',
  },
  {
    id: 'br-020', name: 'Mitra Umum Putra Jaya Tangerang', code: 'MU-PJT-01',
    address: 'Jl. Batuceper No. 22, Kec. Batuceper, Kota Tangerang, Banten 15122',
    phone: '(021) 5701234', wilayah_id: 'w-020',
    id_prov: '36', id_kab_kota: '36.71', id_kec: '36.71.03', id_desa: '36.71.03.001',
    jenis_bisnis: 'TS', is_main_branch: false, is_active: true,
    latitude: -6.1650, longitude: 106.6350, timezone: 'Asia/Jakarta', npwp: '36.098.765.4-321.004',
  },
];

// ── WAREHOUSE DATA ──

export const MOCK_WAREHOUSES: MockWarehouse[] = [
  // HO - 1 gudang pusat
  { id: 'wh-001', branch_id: 'br-001', name: 'Gudang Pusat Anvieo', code: 'GUD-PUSAT-01', address: 'Jl. Raya Darmo No. 88, Gudang Lt. 1', tipe: 'Pusat', kapasitas: 5000, is_active: true },

  // CABANG - masing-masing 1-2 gudang
  { id: 'wh-002', branch_id: 'br-002', name: 'Gudang Cabang Surabaya Gubeng', code: 'GUD-SBY-01', address: 'Jl. Raya Gubeng No. 56, Area Gudang', tipe: 'Operasional', kapasitas: 1500, is_active: true },
  { id: 'wh-003', branch_id: 'br-002', name: 'Gudang Retur Surabaya Gubeng', code: 'GUD-SBY-01R', address: 'Jl. Raya Gubeng No. 56, Area Retur', tipe: 'Retur', kapasitas: 500, is_active: true },
  { id: 'wh-004', branch_id: 'br-003', name: 'Gudang Cabang Surabaya Karang Pilang', code: 'GUD-SBY-02', address: 'Jl. Raya Karang Pilang No. 12, Gudang', tipe: 'Operasional', kapasitas: 1200, is_active: true },
  { id: 'wh-005', branch_id: 'br-004', name: 'Gudang Cabang Bandung Cibeunying', code: 'GUD-BDG-01', address: 'Jl. Raya Cibeunying No. 45, Area Gudang', tipe: 'Operasional', kapasitas: 1800, is_active: true },
  { id: 'wh-006', branch_id: 'br-005', name: 'Gudang Cabang Malang Klojen', code: 'GUD-MLG-01', address: 'Jl. Basuki Rachmat No. 88, Gudang', tipe: 'Operasional', kapasitas: 1000, is_active: true },
  { id: 'wh-007', branch_id: 'br-006', name: 'Gudang Cabang Sidoarjo Waru', code: 'GUD-SDA-01', address: 'Jl. Raya Waru No. 34, Area Gudang', tipe: 'Operasional', kapasitas: 1300, is_active: true },
  { id: 'wh-008', branch_id: 'br-007', name: 'Gudang Cabang Tangerang Cipondoh', code: 'GUD-TNG-01', address: 'Jl. Hasyim Ashari No. 34, Gudang', tipe: 'Operasional', kapasitas: 1400, is_active: true },

  // MITRA DISTRIBUTOR - gudang distribusi
  { id: 'wh-009', branch_id: 'br-008', name: 'Gudang Distributor AutoParts Jaya', code: 'GUD-APJ-01', address: 'Jl. Raya Pasar Minggu No. 200, Gudang Utama', tipe: 'Distribusi', kapasitas: 3000, is_active: true },
  { id: 'wh-010', branch_id: 'br-009', name: 'Gudang Distributor Sinar Mas Auto', code: 'GUD-SMA-01', address: 'Jl. Sultan Agung No. 15, Gudang', tipe: 'Distribusi', kapasitas: 2500, is_active: true },
  { id: 'wh-011', branch_id: 'br-010', name: 'Gudang Distributor Cahaya Sparepart', code: 'GUD-CSP-01', address: 'Jl. Raya Bogor Km 30, Gudang', tipe: 'Distribusi', kapasitas: 2000, is_active: true },

  // MITRA PRIORitas - gudang premium
  { id: 'wh-012', branch_id: 'br-011', name: 'Gudang Prioritas Bengkel Jaya Abadi', code: 'GUD-BJA-01', address: 'Jl. Pahlawan No. 56, Gudang', tipe: 'Operasional', kapasitas: 800, is_active: true },
  { id: 'wh-013', branch_id: 'br-012', name: 'Gudang Prioritas Otomart Service', code: 'GUD-OMS-01', address: 'Jl. Ahmad Yani No. 112, Gudang', tipe: 'Operasional', kapasitas: 900, is_active: true },
  { id: 'wh-014', branch_id: 'br-013', name: 'Gudang Prioritas Garuda Motor', code: 'GUD-GMT-01', address: 'Jl. Sultan Hasanuddin No. 28, Gudang', tipe: 'Operasional', kapasitas: 700, is_active: true },

  // MITRA UMUM - gudang kecil
  { id: 'wh-015', branch_id: 'br-014', name: 'Gudang Berkah Motor', code: 'GUD-BKM-01', address: 'Jl. Pahlawan No. 45, Gudang', tipe: 'Operasional', kapasitas: 500, is_active: true },
  { id: 'wh-016', branch_id: 'br-015', name: 'Gudang Sentral Sparepart', code: 'GUD-SSP-01', address: 'Jl. Basuki Rahmat No. 78, Gudang', tipe: 'Operasional', kapasitas: 600, is_active: true },
  { id: 'wh-017', branch_id: 'br-016', name: 'Gudang Mandiri Teknik', code: 'GUD-MTK-01', address: 'Jl. Raya Bekasi No. 55, Gudang', tipe: 'Operasional', kapasitas: 550, is_active: true },
  { id: 'wh-018', branch_id: 'br-017', name: 'Gudang Sumber Jaya Teknik', code: 'GUD-SJT-01', address: 'Jl. Pemuda No. 12, Gudang', tipe: 'Operasional', kapasitas: 450, is_active: true },
  { id: 'wh-019', branch_id: 'br-018', name: 'Gudang Abadi Jaya Motor', code: 'GUD-AJM-01', address: 'Jl. Raya Malang No. 88, Gudang', tipe: 'Operasional', kapasitas: 500, is_active: true },
  { id: 'wh-020', branch_id: 'br-019', name: 'Gudang Jaya Motor Solo', code: 'GUD-JMS-01', address: 'Jl. Slamet Riyadi No. 67, Gudang', tipe: 'Operasional', kapasitas: 400, is_active: true },
  { id: 'wh-021', branch_id: 'br-020', name: 'Gudang Putra Jaya Tangerang', code: 'GUD-PJT-01', address: 'Jl. Batuceper No. 22, Gudang', tipe: 'Operasional', kapasitas: 350, is_active: true },
];

// ── HELPER ──
export const getBranchesByType = (jenis: string): MockBranch[] => MOCK_BRANCHES.filter(b => b.jenis_bisnis === jenis);
export const getUniqueBranchTypes = (): string[] => [...new Set(MOCK_BRANCHES.map(b => b.jenis_bisnis))];
export const getBranchCountByType = (): Record<string, number> =>
  MOCK_BRANCHES.reduce((acc, b) => { acc[b.jenis_bisnis] = (acc[b.jenis_bisnis] || 0) + 1; return acc; }, {} as Record<string, number>);
export const getBranchesByProvince = (provCode: string): MockBranch[] => MOCK_BRANCHES.filter(b => b.id_prov === provCode);
export const getWarehousesByBranch = (branchId: string): MockWarehouse[] => MOCK_WAREHOUSES.filter(w => w.branch_id === branchId);

export const BRANCH_TYPE_LABELS: Record<string, { label: string; color: string; description: string }> = {
  'UJAS': { label: 'UJAS', color: '#dc2626', description: '' },
  'UB-IND': { label: 'UB INDUSTRI', color: '#8b5cf6', description: '' },
  'CSAL': { label: 'CLEANING SERVICE AREA LUAR', color: '#0ea5e9', description: '' },
  'PROG': { label: 'PROGRAMER', color: '#6366f1', description: '' },
  'KBM': { label: 'PT KBM PUSAT', color: '#f59e0b', description: '' },
  'CBJ': { label: 'CLEANING BOSSFOOD JAKARTA', color: '#22c55e', description: '' },
  'DU': { label: 'DIVISI UMUM', color: '#14b8a6', description: '' },
  'TS': { label: 'TECHNICAL SUPPORT', color: '#3b82f6', description: '' },
  'TKUB': { label: 'TENAGA KEBERSIHAN UB INDUSTRI', color: '#ec4899', description: '' },
  'CSC': { label: 'CS CORPU', color: '#a855f7', description: '' },
};

// ══════════════════════════════════════════════════════════════
// MOCK GROUPS
// ══════════════════════════════════════════════════════════════

export interface MockGroup {
  id: string;
  name: string;
  slug: string;
  description: string;
  access_scope: string;
  group_type: string;
  accessible_branches?: string[];
}

export const MOCK_GROUPS: MockGroup[] = [
  { id: 'grp-001', name: 'Super User Administrator', slug: 'super-user-administrator', description: 'Akses penuh ke seluruh sistem termasuk konfigurasi system dan tenant', access_scope: 'global', group_type: 'ho' },
  { id: 'grp-002', name: 'Administrator HO', slug: 'administrator-ho', description: 'Akses penuh ke semua modul operasional di semua cabang', access_scope: 'global', group_type: 'ho' },
  { id: 'grp-003', name: 'Admin Kanwil', slug: 'admin-kanwil', description: 'Administrator regional, mengelola beberapa cabang dalam wilayah', access_scope: 'regional', group_type: 'kanwil' },
  { id: 'grp-004', name: 'Manager Cabang', slug: 'manager-cabang', description: 'Akses penuh di cabang sendiri untuk operasional harian', access_scope: 'branch', group_type: 'cabang' },
  { id: 'grp-005', name: 'Supervisor Operasional', slug: 'supervisor-operasional', description: 'Mengawasi operasional harian dan approve request karyawan', access_scope: 'branch', group_type: 'cabang' },
  { id: 'grp-006', name: 'Staff Operasional', slug: 'staff-operasional', description: 'Akses dasar untuk tugas harian: absensi, pengajuan, dan transaksi', access_scope: 'branch', group_type: 'cabang' },
  { id: 'grp-007', name: 'Stakeholder', slug: 'stakeholder', description: 'Akses read-only ke dashboard dan laporan di semua cabang', access_scope: 'global', group_type: 'ho' },
];

// ══════════════════════════════════════════════════════════════
// MOCK USERS (22 users across branches)
// ══════════════════════════════════════════════════════════════

export interface MockUser {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  status: string;
  is_primary_contact: boolean;
  group_id: string;
  group_ids: string[];
  groups: { id: string; name: string; access_scope?: string }[];
  branch_id: string;
  branch: { id: string; name: string };
  wilayah_id?: string;
  accessible_branches: string[];
}

export const MOCK_USERS: MockUser[] = [
  {
    id: 'usr-001', full_name: 'Rendy Ariawindana', email: 'rendy.ariawindana@gmail.com', phone: '081805040354',
    status: 'active', is_primary_contact: true,
    group_id: 'grp-001', group_ids: ['grp-001'],
    groups: [{ id: 'grp-001', name: 'Super User Administrator', access_scope: 'global' }],
    branch_id: 'br-001', branch: { id: 'br-001', name: 'ANVIEO Head Office' },
    accessible_branches: ['br-001', 'br-002', 'br-003', 'br-004', 'br-005', 'br-006', 'br-007', 'br-008', 'br-009', 'br-010', 'br-011', 'br-012', 'br-013', 'br-014', 'br-015', 'br-016', 'br-017', 'br-018', 'br-019', 'br-020'],
  },
  {
    id: 'usr-002', full_name: 'SULISTYORINI PRATIWI', email: 'sulispratiwi.kbm@gmail.com', phone: '081323363347',
    status: 'active', is_primary_contact: false,
    group_id: 'grp-002', group_ids: ['grp-002'],
    groups: [{ id: 'grp-002', name: 'Administrator HO', access_scope: 'global' }],
    branch_id: 'br-001', branch: { id: 'br-001', name: 'ANVIEO Head Office' },
    accessible_branches: ['br-001', 'br-002', 'br-003', 'br-004', 'br-005', 'br-006', 'br-007', 'br-008', 'br-009', 'br-010', 'br-011', 'br-012', 'br-013', 'br-014', 'br-015', 'br-016', 'br-017', 'br-018', 'br-019', 'br-020'],
  },
  {
    id: 'usr-003', full_name: 'Maulana Faqih', email: 'test@gmail.com', phone: '085811191115',
    status: 'active', is_primary_contact: false,
    group_id: 'grp-003', group_ids: ['grp-003'],
    groups: [{ id: 'grp-003', name: 'Admin Kanwil', access_scope: 'regional' }],
    branch_id: 'br-001', branch: { id: 'br-001', name: 'ANVIEO Head Office' },
    accessible_branches: ['br-001', 'br-002', 'br-003'],
  },
];

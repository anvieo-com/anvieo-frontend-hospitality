import React from 'react';
import { 
  Building2, Star, Home, Utensils, Layers, Coffee, Sparkles 
} from 'lucide-react';

export interface BranchLike {
  id: string;
  name: string;
  code?: string;
  jenis_bisnis?: string;
  id_prov?: string | null;
  id_kab_kota?: string | null;
  id_kec?: string | null;
  id_desa?: string | null;
  address?: string | null;
  phone?: string | null;
  wilayah_id?: string | null;
  hospitality_type?: string | null;
  province_name?: string | null;
  hospitality_config?: {
    wilayah_name?: string;
    wilayah_code?: string;
    cabang_name?: string;
    cabang_code?: string;
    [key: string]: any;
  } | null;
}

export const STANDARD_PROVINCES: Record<string, string> = {
  '11': 'Aceh',
  '12': 'Sumatera Utara',
  '13': 'Sumatera Barat',
  '14': 'Riau',
  '15': 'Jambi',
  '16': 'Sumatera Selatan',
  '17': 'Bengkulu',
  '18': 'Lampung',
  '19': 'Kepulauan Bangka Belitung',
  '21': 'Kepulauan Riau',
  '31': 'DKI Jakarta',
  '32': 'Jawa Barat',
  '33': 'Jawa Tengah',
  '34': 'D.I. Yogyakarta',
  '35': 'Jawa Timur',
  '36': 'Banten',
  '51': 'Bali',
  '52': 'Nusa Tenggara Barat',
  '53': 'Nusa Tenggara Timur',
  '61': 'Kalimantan Barat',
  '62': 'Kalimantan Tengah',
  '63': 'Kalimantan Selatan',
  '64': 'Kalimantan Timur',
  '65': 'Kalimantan Utara',
  '71': 'Sulawesi Utara',
  '72': 'Sulawesi Tengah',
  '73': 'Sulawesi Selatan',
  '74': 'Sulawesi Tenggara',
  '75': 'Gorontalo',
  '76': 'Sulawesi Barat',
  '81': 'Maluku',
  '82': 'Maluku Utara',
  '91': 'Papua Barat',
  '92': 'Papua',
  '93': 'Papua Selatan',
  '94': 'Papua Tengah',
  '95': 'Papua Pegunungan',
  '96': 'Papua Barat Daya',
};

export const JENIS_COLORS: Record<string, { bg: string; color: string; border: string }> = {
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

export const getHospitalityIcon = (type?: string | null, jenis?: string | null, size = 13) => {
  const t = (type || jenis || '').toLowerCase();
  if (t.includes('resort') || t.includes('spa')) return React.createElement(Star, { size, style: { color: '#0ea5e9' } });
  if (t.includes('villa')) return React.createElement(Home, { size, style: { color: '#10b981' } });
  if (t.includes('resto') || t.includes('cafe') || t.includes('bar') || t.includes('dining')) return React.createElement(Utensils, { size, style: { color: '#f59e0b' } });
  if (t.includes('apart') || t.includes('condo')) return React.createElement(Layers, { size, style: { color: '#8b5cf6' } });
  if (t.includes('hostel') || t.includes('guest')) return React.createElement(Coffee, { size, style: { color: '#ec4899' } });
  if (t.includes('glamp') || t.includes('camp')) return React.createElement(Sparkles, { size, style: { color: '#14b8a6' } });
  return React.createElement(Building2, { size, style: { color: 'var(--brand)' } });
};

/**
 * Resolves Wilayah name for a given branch.
 * Priority:
 * 1. b.hospitality_config.wilayah_name
 * 2. b.province_name (if provided)
 * 3. provincesDropdown lookup (from geo API)
 * 4. STANDARD_PROVINCES lookup by id_prov
 * 5. b.wilayah_id
 * 6. Heuristics from name and address (Bali, Jawa Barat, Jakarta, Surabaya, Yogyakarta)
 * 7. Fallback: Wilayah Prov. {id_prov} or Wilayah Utama / Regional Pusat
 */
export const resolveWilayah = (
  b: BranchLike,
  provincesDropdown?: { code: string; name: string }[]
): { key: string; name: string } => {
  if (b.hospitality_config?.wilayah_name) {
    const raw = String(b.hospitality_config.wilayah_name).trim();
    const clean = raw.toLowerCase().startsWith('wilayah ') ? raw : `Wilayah ${raw}`;
    return { 
      key: b.hospitality_config.wilayah_code || raw.toLowerCase().replace(/\s+/g, '_'), 
      name: clean 
    };
  }

  if (b.province_name) {
    const raw = b.province_name.trim();
    const clean = raw.toLowerCase().startsWith('wilayah ') ? raw : `Wilayah ${raw}`;
    return { key: b.id_prov || raw.toLowerCase().replace(/\s+/g, '_'), name: clean };
  }

  if (b.id_prov) {
    if (provincesDropdown && provincesDropdown.length > 0) {
      const found = provincesDropdown.find(p => p.code === b.id_prov);
      if (found) {
        return { key: b.id_prov, name: `Wilayah ${found.name}` };
      }
    }
    if (STANDARD_PROVINCES[b.id_prov]) {
      return { key: b.id_prov, name: `Wilayah ${STANDARD_PROVINCES[b.id_prov]}` };
    }
  }

  if (b.wilayah_id) {
    return { key: String(b.wilayah_id), name: `Wilayah ${b.wilayah_id}` };
  }

  const txt = `${b.name || ''} ${b.address || ''}`.toLowerCase();
  if (txt.includes('bali') || txt.includes('badung') || txt.includes('kuta') || txt.includes('ubud') || txt.includes('seminyak') || txt.includes('canggu')) {
    return { key: '51', name: 'Wilayah Bali' };
  }
  if (txt.includes('bandung') || txt.includes('jawa barat') || txt.includes('bogor') || txt.includes('puncak') || txt.includes('jasinga')) {
    return { key: '32', name: 'Wilayah Jawa Barat' };
  }
  if (txt.includes('jakarta')) {
    return { key: '31', name: 'Wilayah DKI Jakarta' };
  }
  if (txt.includes('surabaya') || txt.includes('malang') || txt.includes('batu') || txt.includes('jawa timur')) {
    return { key: '35', name: 'Wilayah Jawa Timur' };
  }
  if (txt.includes('jogja') || txt.includes('yogyakarta') || txt.includes('solo') || txt.includes('semarang')) {
    return { key: '34', name: 'Wilayah D.I. Yogyakarta' };
  }

  if (b.id_prov) {
    return { key: b.id_prov, name: `Wilayah Prov. ${b.id_prov}` };
  }

  return { key: 'utama', name: 'Wilayah Utama / Regional Pusat' };
};

/**
 * Resolves Cabang name for a given branch.
 * Priority:
 * 1. b.hospitality_config.cabang_name
 * 2. id_kab_kota lookup in kabKotas list
 * 3. Heuristics from name and address (Jasinga, Bogor, Bandung, Badung, Kuta, Ubud, Denpasar, Jakarta, etc.)
 * 4. Branch name if starts with "Cabang "
 * 5. Stripped brand prefix: Cabang {Simplified Name}
 */
export const resolveCabang = (
  b: BranchLike,
  kabKotas?: { code: string; name: string }[]
): { key: string; name: string } => {
  if (b.hospitality_config?.cabang_name) {
    const raw = String(b.hospitality_config.cabang_name).trim();
    const clean = raw.toLowerCase().startsWith('cabang ') ? raw : `Cabang ${raw}`;
    return { 
      key: b.hospitality_config.cabang_code || raw.toLowerCase().replace(/\s+/g, '_'), 
      name: clean 
    };
  }

  if (b.id_kab_kota && kabKotas && kabKotas.length > 0) {
    const found = kabKotas.find(k => k.code === b.id_kab_kota);
    if (found) {
      const cleanName = found.name.replace(/^(KABUPATEN|KOTA|KAB\.|KOTA)\s+/i, '');
      return { key: b.id_kab_kota, name: `Cabang ${cleanName}` };
    }
  }

  const txt = `${b.name || ''} ${b.address || ''}`.toLowerCase();
  if (txt.includes('jasinga')) return { key: 'jasinga', name: 'Cabang Jasinga' };
  if (txt.includes('bogor')) return { key: 'bogor', name: 'Cabang Bogor' };
  if (txt.includes('bandung')) return { key: 'bandung', name: 'Cabang Bandung' };
  if (txt.includes('canggu') || txt.includes('badung')) return { key: 'badung', name: 'Cabang Badung' };
  if (txt.includes('kuta')) return { key: 'kuta', name: 'Cabang Kuta' };
  if (txt.includes('ubud')) return { key: 'ubud', name: 'Cabang Ubud' };
  if (txt.includes('denpasar')) return { key: 'denpasar', name: 'Cabang Denpasar' };
  if (txt.includes('jakarta pusat') || txt.includes('jakpus')) return { key: 'jakpus', name: 'Cabang Jakarta Pusat' };
  if (txt.includes('jakarta selatan') || txt.includes('jaksel')) return { key: 'jaksel', name: 'Cabang Jakarta Selatan' };
  if (txt.includes('jakarta')) return { key: 'jakarta', name: 'Cabang Jakarta' };
  if (txt.includes('surabaya')) return { key: 'surabaya', name: 'Cabang Surabaya' };
  if (txt.includes('malang')) return { key: 'malang', name: 'Cabang Malang' };
  if (txt.includes('batu')) return { key: 'batu', name: 'Cabang Batu' };
  if (txt.includes('jogja') || txt.includes('yogyakarta')) return { key: 'jogja', name: 'Cabang Yogyakarta' };
  if (txt.includes('solo') || txt.includes('surakarta')) return { key: 'solo', name: 'Cabang Solo' };
  if (txt.includes('semarang')) return { key: 'semarang', name: 'Cabang Semarang' };

  if (b.name && b.name.toLowerCase().startsWith('cabang ')) {
    return { key: b.name.toLowerCase().replace(/\s+/g, '_'), name: b.name };
  }

  const simplifiedName = (b.name || '').replace(/^(Royal Heritage|Grand|Hotel|Resort & Spa|Resort|Villa|Restoran|Apartemen)\s+/i, '').trim();
  return { key: `cab_${b.id}`, name: `Cabang ${simplifiedName || 'Utama'}` };
};

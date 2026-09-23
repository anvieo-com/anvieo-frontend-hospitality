/**
 * Indonesian National Holidays Master Service
 * Handles persistence (localStorage + API sync), 2026 seed data based on SKB 3 Menteri,
 * and categorization into season levels: 'high' (Red + Radar), 'medium' (Orange), 'normal' (Blue).
 */

export type SeasonLevel = 'high' | 'medium' | 'normal';

export interface NationalHolidayItem {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: 'national_holiday' | 'joint_leave' | 'local_event';
  season_level: SeasonLevel;
  description?: string;
  is_active: boolean;
  source?: 'system_seed' | 'api_sync' | 'manual';
  updated_at?: string;
}

// Baseline Official 2026 Indonesian National Holidays & Cuti Bersama (SKB 3 Menteri)
export const SEED_HOLIDAYS_2026: NationalHolidayItem[] = [
  {
    id: 'hol-2026-01-01',
    date: '2026-01-01',
    title: 'Tahun Baru 2026 Masehi',
    category: 'national_holiday',
    season_level: 'high',
    description: 'Pergantian tahun baru Masehi. Okupansi tinggi, surcharge tarif berlaku.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-01-16',
    date: '2026-01-16',
    title: "Isra Mi'raj Nabi Muhammad SAW",
    category: 'national_holiday',
    season_level: 'medium',
    description: "Peringatan Isra Mi'raj 1447 Hijriah.",
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-02-17',
    date: '2026-02-17',
    title: 'Tahun Baru Imlek 2577 Kongzili',
    category: 'national_holiday',
    season_level: 'high',
    description: 'Tahun Baru Imlek (Tahun Kuda Api). Lonjakan tamu keluarga & wisatawan.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-03-18',
    date: '2026-03-18',
    title: 'Cuti Bersama Hari Suci Nyepi (Tahun Baru Saka 1948)',
    category: 'joint_leave',
    season_level: 'medium',
    description: 'Rangkaian cuti bersama menjelang Hari Raya Nyepi.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-03-19',
    date: '2026-03-19',
    title: 'Hari Suci Nyepi (Tahun Baru Saka 1948)',
    category: 'national_holiday',
    season_level: 'high',
    description: 'Hari Raya Nyepi. Paket menginap Silent Day / In-House retreat.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-03-20',
    date: '2026-03-20',
    title: 'Cuti Bersama Hari Raya Idul Fitri 1447 H',
    category: 'joint_leave',
    season_level: 'high',
    description: 'Puncak arus mudik & libur panjang Lebaran.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-03-21',
    date: '2026-03-21',
    title: 'Hari Raya Idul Fitri 1447 H (Hari ke-1)',
    category: 'national_holiday',
    season_level: 'high',
    description: 'Peak Season Idul Fitri. Min stay 2 malam direkomendasikan.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-03-22',
    date: '2026-03-22',
    title: 'Hari Raya Idul Fitri 1447 H (Hari ke-2)',
    category: 'national_holiday',
    season_level: 'high',
    description: 'Peak Season Idul Fitri hari kedua.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-03-23',
    date: '2026-03-23',
    title: 'Cuti Bersama Hari Raya Idul Fitri 1447 H',
    category: 'joint_leave',
    season_level: 'high',
    description: 'Rangkaian libur Lebaran.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-03-24',
    date: '2026-03-24',
    title: 'Cuti Bersama Hari Raya Idul Fitri 1447 H',
    category: 'joint_leave',
    season_level: 'high',
    description: 'Rangkaian libur Lebaran.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-04-03',
    date: '2026-04-03',
    title: 'Wafat Yesus Kristus (Jumat Agung)',
    category: 'national_holiday',
    season_level: 'medium',
    description: 'Peringatan Jumat Agung. Libur akhir pekan panjang (Long Weekend).',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-04-05',
    date: '2026-04-05',
    title: 'Kebangkitan Yesus Kristus (Paskah)',
    category: 'national_holiday',
    season_level: 'medium',
    description: 'Hari Raya Paskah.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-05-01',
    date: '2026-05-01',
    title: 'Hari Buruh Internasional',
    category: 'national_holiday',
    season_level: 'medium',
    description: 'Peringatan May Day.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-05-14',
    date: '2026-05-14',
    title: 'Kenaikan Yesus Kristus',
    category: 'national_holiday',
    season_level: 'medium',
    description: 'Peringatan Kenaikan Yesus Kristus.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-05-15',
    date: '2026-05-15',
    title: 'Cuti Bersama Kenaikan Yesus Kristus',
    category: 'joint_leave',
    season_level: 'medium',
    description: 'Cuti bersama kejepit akhir pekan panjang (Long Weekend).',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-05-27',
    date: '2026-05-27',
    title: 'Hari Raya Idul Adha 1447 H',
    category: 'national_holiday',
    season_level: 'high',
    description: 'Hari Raya Kurban 10 Dzulhijjah.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-05-28',
    date: '2026-05-28',
    title: 'Cuti Bersama Hari Raya Idul Adha 1447 H',
    category: 'joint_leave',
    season_level: 'medium',
    description: 'Cuti bersama Idul Adha.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-05-31',
    date: '2026-05-31',
    title: 'Hari Raya Waisak 2570 BE',
    category: 'national_holiday',
    season_level: 'medium',
    description: 'Peringatan Tri Suci Waisak.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-06-01',
    date: '2026-06-01',
    title: 'Hari Lahir Pancasila',
    category: 'national_holiday',
    season_level: 'medium',
    description: 'Peringatan Hari Lahir Pancasila.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-06-16',
    date: '2026-06-16',
    title: 'Tahun Baru Islam 1448 H',
    category: 'national_holiday',
    season_level: 'medium',
    description: 'Tahun baru penanggalan Hijriah 1 Muharram 1448 H.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-08-17',
    date: '2026-08-17',
    title: 'Hari Kemerdekaan RI (HUT RI ke-81)',
    category: 'national_holiday',
    season_level: 'high',
    description: 'Peringatan Proklamasi Kemerdekaan Republik Indonesia.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-08-25',
    date: '2026-08-25',
    title: 'Maulid Nabi Muhammad SAW',
    category: 'national_holiday',
    season_level: 'medium',
    description: 'Peringatan Kelahiran Nabi Muhammad SAW.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-12-24',
    date: '2026-12-24',
    title: 'Cuti Bersama Hari Raya Natal',
    category: 'joint_leave',
    season_level: 'high',
    description: 'Malam Natal (Christmas Eve). Puncak libur akhir tahun.',
    is_active: true,
    source: 'system_seed',
  },
  {
    id: 'hol-2026-12-25',
    date: '2026-12-25',
    title: 'Hari Raya Natal',
    category: 'national_holiday',
    season_level: 'high',
    description: 'Perayaan Natal. High Season / Peak Holiday Season.',
    is_active: true,
    source: 'system_seed',
  },
];

const STORAGE_KEY = 'anvieo_hotel_national_holidays';
const EVENT_NAME = 'anvieo_holidays_updated';

export const holidayMasterService = {
  /**
   * Get all holidays from storage or fallback to 2026 seed
   */
  getHolidays(): NationalHolidayItem[] {
    if (typeof window === 'undefined') return SEED_HOLIDAYS_2026;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error reading holidays from localStorage:', e);
    }
    // Seed on first access
    this.saveHolidays(SEED_HOLIDAYS_2026);
    return SEED_HOLIDAYS_2026;
  },

  /**
   * Save holiday items and broadcast update event
   */
  saveHolidays(items: NationalHolidayItem[]): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: items }));
    } catch (e) {
      console.error('Error saving holidays to localStorage:', e);
    }
  },

  /**
   * Reset data back to 2026 seed defaults
   */
  resetToSeed(): NationalHolidayItem[] {
    this.saveHolidays(SEED_HOLIDAYS_2026);
    return SEED_HOLIDAYS_2026;
  },

  /**
   * Add or update a single holiday item
   */
  upsertHoliday(item: Omit<NationalHolidayItem, 'id'> & { id?: string }): NationalHolidayItem {
    const list = this.getHolidays();
    const id = item.id || `hol-${item.date}-${Date.now().toString(36)}`;
    const newItem: NationalHolidayItem = {
      ...item,
      id,
      updated_at: new Date().toISOString(),
    };

    const idx = list.findIndex((h) => h.id === id || h.date === item.date);
    if (idx >= 0) {
      list[idx] = newItem;
    } else {
      list.push(newItem);
    }

    // Sort by date ascending
    list.sort((a, b) => a.date.localeCompare(b.date));
    this.saveHolidays(list);
    return newItem;
  },

  /**
   * Delete a holiday by ID
   */
  deleteHoliday(id: string): void {
    const list = this.getHolidays().filter((h) => h.id !== id);
    this.saveHolidays(list);
  },

  /**
   * Fetch Indonesian national holidays from public API
   * Primary API: https://api-hari-libur.vercel.app/api?year={year}
   */
  async fetchFromPublicApi(year: number): Promise<NationalHolidayItem[]> {
    const url = `https://api-hari-libur.vercel.app/api?year=${year}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Gagal menghubungi API libur nasional (HTTP ${res.status})`);
    }

    const json = await res.json();
    const rawData = Array.isArray(json) ? json : json.data;
    if (!Array.isArray(rawData)) {
      throw new Error('Format data API libur tidak sesuai harapan');
    }

    // Map into NationalHolidayItem
    const mapped: NationalHolidayItem[] = rawData.map((item: any) => {
      const desc = item.description || item.name || 'Hari Libur';
      const isJoint = /cuti bersama/i.test(desc);
      const isHighSeason =
        /idul fitri|lebaran|tahun baru|natal|imlek|kemerdekaan/i.test(desc) && !isJoint;

      let seasonLevel: SeasonLevel = 'medium';
      if (isHighSeason) {
        seasonLevel = 'high';
      } else if (isJoint) {
        seasonLevel = 'medium';
      } else if (/waisak|pancasila|buruh|isra|kenaikan/i.test(desc)) {
        seasonLevel = 'medium';
      } else {
        seasonLevel = 'normal';
      }

      return {
        id: `api-${item.date}-${year}`,
        date: item.date,
        title: desc,
        category: isJoint ? 'joint_leave' : 'national_holiday',
        season_level: seasonLevel,
        description: `Sinkronisasi otomatis dari API Libur Nasional Indonesia (${year}).`,
        is_active: true,
        source: 'api_sync',
        updated_at: new Date().toISOString(),
      };
    });

    return mapped;
  },

  /**
   * Subscribe to updates across tabs/components
   */
  subscribe(callback: (items: NationalHolidayItem[]) => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handler = (e: any) => {
      callback(e.detail || holidayMasterService.getHolidays());
    };
    window.addEventListener(EVENT_NAME, handler);
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        callback(holidayMasterService.getHolidays());
      }
    });
    return () => {
      window.removeEventListener(EVENT_NAME, handler);
    };
  },
};

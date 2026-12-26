import { cookieHelper } from './cookieHelper';

/** Nama petugas yang sedang login, untuk catatan di formulir front desk */
export const getStaffName = (): string => {
  try {
    const user = JSON.parse(cookieHelper.get('user') || '{}');
    return user.full_name || user.name || user.email || 'Front Desk';
  } catch {
    return 'Front Desk';
  }
};

/** Sumber bisnis awal di formulir: tamu langsung, bukan OTA yang kebetulan urutan pertama */
export const defaultBusinessSource = <T extends { name: string; code?: string }>(sources: T[]): T | undefined =>
  sources.find(s => /direct|walk/i.test(`${s.code || ''} ${s.name}`)) || sources[0];

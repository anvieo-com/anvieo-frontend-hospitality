/**
 * Tingkat tamu dari Database Tamu. Aturannya sama dengan `modules/hotel/stay_rules.py` di backend:
 * mahkota emas hanya untuk tingkat VVIP, bukan VIP Gold/Silver/Platinum.
 */
export interface GuestTierFields {
  vip_tier?: string | null;
  is_vvip?: boolean;
}

export const normalizeVipTier = (tier?: string | null): string => {
  const clean = (tier || '').trim().replace(/\s+/g, ' ');
  const upper = clean.toUpperCase();
  if (['', '-', 'REGULAR', 'NONE', 'NORMAL'].includes(upper)) return 'REGULAR';
  return upper === 'VVIP' ? 'VVIP' : clean;
};

export const isVvipGuest = (guest?: GuestTierFields | null): boolean =>
  Boolean(guest && (guest.is_vvip ?? normalizeVipTier(guest.vip_tier) === 'VVIP'));

/** Nama tingkat untuk badge biasa (VIP Gold, VIP1, ...); null untuk tamu reguler */
export const vipTierLabel = (guest?: GuestTierFields | null): string | null => {
  const tier = normalizeVipTier(guest?.vip_tier);
  return tier === 'REGULAR' ? null : tier;
};

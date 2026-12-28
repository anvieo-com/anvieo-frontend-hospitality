/** Formulir booking grup memakai kode, layar detail dan dokumen memakai kalimatnya */
const COMMISSION_PLANS: Record<string, string> = {
  percent_all_night: '% of all Nights',
  percent_first_night: '% of First Night',
  fixed_per_night: 'Fixed Amount Per Night',
  fixed_per_stay: 'Fixed Amount Per Stay',
};
export const commissionPlanName = (plan?: string): string => COMMISSION_PLANS[plan || ''] || plan || '% of all Nights';

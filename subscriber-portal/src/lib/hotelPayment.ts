/** Terjemahkan nama cara bayar di layar menjadi metode yang dikenal jurnal hotel di server */
export const paymentMethodOf = (label?: string | null): string => {
  const v = (label || '').toLowerCase();
  if (/qris|gopay|ovo|dana|e-wallet/.test(v)) return 'qris';
  if (/ledger|company|corporate/.test(v)) return 'city_ledger';
  if (/transfer|bank transfer/.test(v)) return 'transfer';
  if (/card|visa|master|jcb|amex|edc|debit|debet|kredit|credit|kartu/.test(v)) return 'card';
  if (/voucher|ota/.test(v)) return 'voucher';
  if (/bank/.test(v)) return 'transfer';
  return 'cash';
};

/** Buang cara bayar bernama sama; master settlement bisa memuat nama yang sama lebih dari sekali */
export const uniqueByName = <T extends { name: string }>(items: T[]): T[] =>
  items.filter((item, i) => items.findIndex((other) => other.name === item.name) === i);

/** Signed movement of guest balance, following hotel folio transaction semantics. */
export function balanceMovement(type: string, total: number | string): number {
  const amount = Number(total);
  if (type === 'payment' || type === 'allowance') return -amount;
  if (type === 'refund') return Math.abs(amount);
  return amount;
}

export function reportSettlement(t: { transaction_type: string; total_amount: number | string }): boolean {
  return ['payment', 'refund'].includes(t.transaction_type);
}

/** An unknown master payment method must never be silently classified as cash. */
export function quickSettlementMethod(t: { alias: string; name: string; is_active?: boolean }): string | null {
  if (t.is_active === false) return null;
  const words = new Set((t.alias + ' ' + t.name).toLowerCase().split(/[^a-z0-9]+/));
  if (['ledger','company','corporate','voucher','ota','ar'].some(w=>words.has(w))) return 'city_ledger';
  if (['qris','gopay','ovo','dana'].some(w=>words.has(w))) return 'qris';
  if (['visa','mc','mastercard','card','edc','debit','debet','credit','kredit','kartu','jcb','amex'].some(w=>words.has(w))) return 'card';
  if (['cash','tunai'].some(w=>words.has(w))) return 'cash';
  if (['bank','transfer'].some(w=>words.has(w))) return 'transfer';
  return null;
}

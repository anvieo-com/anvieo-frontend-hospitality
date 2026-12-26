import type { ExtraChargeItem } from './ExtraChargesTab';
import type { PaymentItem } from './PaymentDetailsTab';

export interface FolioTransaction {
  id: string;
  transaction_date?: string | null;
  transaction_type: string;
  category?: string | null;
  description?: string | null;
  total_amount: number | string;
  reference_no?: string | null;
}

/** Isi folio yang sudah tersimpan di server, siap ditampilkan (terkunci) di tab layanan dan pembayaran */
export interface SavedFolio {
  charges: ExtraChargeItem[];
  payments: PaymentItem[];
}

// Sewa kamar dihitung dari tarif per malam, jadi tidak ikut daftar layanan
const ROOM_CATEGORIES = ['room', 'room_charge'];

export const paidTotal = (items: PaymentItem[]): number =>
  items.filter((p) => !p.isVoided).reduce((sum, p) => sum + (p.isRefund ? -p.amountIDR : p.amountIDR), 0);

export const chargeTotal = (items: ExtraChargeItem[]): number =>
  items.filter((i) => !i.isVoided).reduce((sum, i) => sum + (i.isAllowance ? -Math.abs(i.netAmount) : i.netAmount), 0);

export const savedFolioOf = (transactions: FolioTransaction[], folioNo = 'FN1'): SavedFolio => {
  const saved: SavedFolio = { charges: [], payments: [] };
  [...transactions]
    .sort((a, b) => String(a.transaction_date || '').localeCompare(String(b.transaction_date || '')))
    .forEach((tx) => {
      const amount = Number(tx.total_amount) || 0;
      const category = (tx.category || '').toLowerCase();
      const date = String(tx.transaction_date || '').slice(0, 10);
      // Tagihan yang ditanggung kamar lain mengurangi sisa tagihan, sama seperti pembayaran
      if (tx.transaction_type === 'payment' || (tx.transaction_type === 'transfer' && amount < 0)) {
        const refund = tx.transaction_type === 'payment' && amount < 0;
        saved.payments.push({
          id: tx.id, date, folioNo,
          paymentTypeId: category, paymentTypeName: tx.description || 'Pembayaran',
          amount: Math.abs(amount), currency: 'IDR', exchangeRate: 1, amountIDR: Math.abs(amount),
          referenceNo: tx.reference_no || '',
          isDeposit: category === 'deposit', isCityLedger: category.includes('city_ledger'),
          isRefund: refund, isVoided: false, remark: '',
        });
        return;
      }
      if (ROOM_CATEGORIES.includes(category)) return;
      const isAllowance = tx.transaction_type === 'allowance';
      saved.charges.push({
        id: tx.id, voucherDate: date, category: tx.category || 'other', chargeCode: tx.reference_no || '',
        chargeName: tx.description || 'Layanan tambahan', folioNo, reoccurs: false,
        amount: isAllowance ? -amount : amount, discountType: 'flat', discountValue: 0, tax: 0, quantity: 1,
        netAmount: isAllowance ? -amount : amount, remark: '', isVoided: false, isAllowance,
      });
    });
  return saved;
};

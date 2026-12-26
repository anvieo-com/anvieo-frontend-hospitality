const labels: Record<string, string> = {
  DRAFT: 'Draf',
  PENDING_APPROVAL: 'Menunggu persetujuan',
  APPROVED: 'Disetujui',
  PARTIAL: 'Sebagian',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
  DELIVERED: 'Dikirim',
  INVOICED: 'Sudah difakturkan',
  RECEIVED: 'Diterima, belum difakturkan',
  UNPAID: 'Belum dibayar',
  PAID: 'Lunas',
  POSTED: 'Terjurnal',
  ACTIVE: 'Belum dipakai',
  PARTIALLY_APPLIED: 'Terpakai sebagian',
  FULLY_APPLIED: 'Habis terpakai',
};

export function orderStatusLabel(status: string) {
  return labels[status] ?? status;
}

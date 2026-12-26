/** Alasan berhenti yang umum; kode lain yang ditambahkan pengguna ditampilkan apa adanya. */
export const ALASAN: Record<string, string> = {
  RESIGN: 'Mengundurkan diri',
  PHK_EFFISIENSI: 'PHK efisiensi',
  PHK_PELANGGARAN: 'PHK pelanggaran',
  PHK_PERFORMA: 'PHK kinerja',
  HABIS_KONTRAK: 'Habis kontrak',
  PENSIUN: 'Pensiun',
  MENINGGAL: 'Meninggal dunia',
};

export const alasan = (code?: string) => (code && ALASAN[code]) || code || '-';

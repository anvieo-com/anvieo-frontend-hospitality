/** Jenis PPh yang bisa dipotong beserta tarif umumnya; tarif selalu bisa diubah pengguna. */
export const withholdingTypes = [
  { value: 'PPH23', label: 'PPh 23 (jasa, sewa alat)', rate: '2' },
  { value: 'PPH4_2', label: 'PPh 4(2) final (sewa tanah/bangunan, konstruksi)', rate: '10' },
  { value: 'PPH22', label: 'PPh 22', rate: '1.5' },
  { value: 'PPH26', label: 'PPh 26 (pihak luar negeri)', rate: '20' },
] as const;

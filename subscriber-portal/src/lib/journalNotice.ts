/** Kalimat tambahan bila transaksinya tersimpan tetapi jurnalnya belum terbit. */
export const journalNotice = (response: { journal_pending?: string | null } | null | undefined) =>
  response?.journal_pending ? ` Jurnalnya tertunda: ${response.journal_pending}` : '';

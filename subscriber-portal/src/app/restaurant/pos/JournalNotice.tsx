import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { JournalPosting, pendingJournals } from '@/lib/restaurant';

/** Transaksi sudah tersimpan tetapi jurnalnya tertahan. Tidak tampil bila semua jurnal sudah dibukukan. */
export default function JournalNotice({ postings }: { postings?: JournalPosting[] }) {
  const pending = pendingJournals(postings);
  if (pending.length === 0) return null;
  return (
    <div role="status" data-keep-color style={{ display: 'flex', gap: 8, padding: 10, borderRadius: 8, border: '1px solid #fcd34d', background: '#fffbeb', color: '#92400e', fontSize: 12.5 }}>
      <AlertTriangle size={16} style={{ flexShrink: 0 }} />
      <div>
        <strong>Transaksi tersimpan, jurnalnya tertunda.</strong>
        {pending.map(posting => <div key={posting.label}>{posting.label}: {posting.error || 'belum dibukukan'}</div>)}
        <div>Beri tahu bagian akuntansi. Transaksi ini jangan diulang.</div>
      </div>
    </div>
  );
}

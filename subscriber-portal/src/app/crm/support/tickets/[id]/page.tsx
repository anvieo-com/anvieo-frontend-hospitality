'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, MessageSquare, Shield, Clock, CheckCircle2, XCircle, AlertTriangle,
  Send, RefreshCw, UserPlus, CheckCircle, XCircle as XCircleIcon, RotateCcw,
  Star,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Message {
  id: string;
  message: string;
  sender_type: string;
  is_internal_note: boolean;
  created_at: string;
}

interface TicketDetail {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  status: string;
  assigned_to?: string;
  sla_response_due?: string;
  sla_resolution_due?: string;
  first_response_at?: string;
  resolved_at?: string;
  closed_at?: string;
  satisfaction_score?: number;
  satisfaction_feedback?: string;
  customer_messages: Message[];
  agent_replies: Message[];
  internal_notes: Message[];
  contact?: { full_name: string; email: string };
  company?: { name: string };
  sla_response_status: string;
  sla_resolution_status: string;
  assigned_to_info?: { full_name: string };
}

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { canUpdate, canDelete } = usePerm('/crm/tickets');

  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [noteText, setNoteText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackScore, setFeedbackScore] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/support-tickets/${id}`);
      if (res.success && res.data) setTicket(res.data);
    } catch (e: any) { console.error(e); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const submitReply = async () => {
    if (!replyText.trim() || !ticket) return;
    setSubmitting(true);
    try {
      await api.post(`/crm/support-tickets/${id}/reply`, { message: replyText, is_internal_note: false });
      setReplyText('');
      notify('Balasan terkirim');
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal mengirim balasan', false); }
    finally { setSubmitting(false); }
  };

  const submitNote = async () => {
    if (!noteText.trim() || !ticket) return;
    setSubmitting(true);
    try {
      await api.post(`/crm/support-tickets/${id}/reply`, { message: noteText, is_internal_note: true });
      setNoteText('');
      notify('Catatan internal disimpan');
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan catatan', false); }
    finally { setSubmitting(false); }
  };

  const action = async (url: string, payload?: any) => {
    setSubmitting(true);
    try {
      await api.post(url, payload || {});
      notify('Aksi berhasil');
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal', false); }
    finally { setSubmitting(false); }
  };

  const submitFeedback = async () => {
    if (!ticket) return;
    setSubmitting(true);
    try {
      await api.post(`/crm/support-tickets/${id}/feedback`, { satisfaction_score: feedbackScore, satisfaction_feedback: feedbackText });
      setShowFeedback(false);
      notify('Feedback terkirim');
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal mengirim feedback', false); }
    finally { setSubmitting(false); }
  };

  if (loading && !ticket) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat ticket..." /></div>;
  }

  if (!ticket) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>
            <AlertTriangle size={40} style={{ color: '#dc2626', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Ticket tidak ditemukan</h3>
            <Link href="/crm/support/tickets" className="erp-btn erp-btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>Kembali</Link>
          </div>
        </div>
      </div>
    );
  }

  const canResolve = canUpdate && !['resolved', 'closed'].includes(ticket.status);
  const canClose = canUpdate && ticket.status === 'resolved';
  const canReopen = canUpdate && ['resolved', 'closed'].includes(ticket.status);
  const canFeedback = !ticket.satisfaction_score && ['resolved', 'closed'].includes(ticket.status);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || submitting} text={submitting ? 'Memproses...' : 'Memuat...'} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/support/tickets')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">{ticket.ticket_number}</div>
            <div className="erp-topbar-sub">{ticket.subject}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {canResolve && <button className="erp-btn" onClick={() => action(`/crm/support-tickets/${id}/resolve`)}><CheckCircle2 size={14} /> Resolve</button>}
          {canClose && <button className="erp-btn" onClick={() => action(`/crm/support-tickets/${id}/close`)}><XCircleIcon size={14} /> Close</button>}
          {canReopen && <button className="erp-btn" onClick={() => action(`/crm/support-tickets/${id}/reopen`)}><RotateCcw size={14} /> Reopen</button>}
          {canFeedback && <button className="erp-btn" onClick={() => setShowFeedback(true)}><Star size={14} /> Feedback</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Status', value: ticket.status, color: '#2563eb' },
            { label: 'SLA Response', value: ticket.sla_response_status, color: ticket.sla_response_status === 'breached' ? '#dc2626' : '#059669' },
            { label: 'SLA Resolution', value: ticket.sla_resolution_status, color: ticket.sla_resolution_status === 'breached' ? '#dc2626' : '#059669' },
            { label: 'Assigned To', value: ticket.assigned_to_info?.full_name || '-', color: '#7c3aed' },
          ].map((s, i) => (
            <div key={i} className="erp-card" style={{ padding: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: s.color, textTransform: 'capitalize' }}>{s.value}</div>
            </div>
          ))}
        </div>

        {ticket.contact && (
          <div className="erp-card" style={{ padding: 14, marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 4 }}>Contact</div>
            <div style={{ fontSize: 13 }}>{ticket.contact.full_name} {ticket.contact.email && <span style={{ color: '#94a3b8' }}>({ticket.contact.email})</span>}</div>
          </div>
        )}

        <div className="erp-card" style={{ overflow: 'hidden', marginBottom: 16 }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>Pesan Customer</div>
          <div style={{ padding: 16 }}>
            {ticket.customer_messages.length === 0 && <p style={{ fontSize: 12, color: '#94a3b8' }}>Belum ada pesan</p>}
            {ticket.customer_messages.map((m) => (
              <div key={m.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>{new Date(m.created_at).toLocaleString('id-ID')}</div>
                <div style={{ fontSize: 12 }}>{m.message}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden', marginBottom: 16 }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>Balasan Agent</div>
          <div style={{ padding: 16 }}>
            {ticket.agent_replies.length === 0 && <p style={{ fontSize: 12, color: '#94a3b8' }}>Belum ada balasan</p>}
            {ticket.agent_replies.map((m) => (
              <div key={m.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>{new Date(m.created_at).toLocaleString('id-ID')}</div>
                <div style={{ fontSize: 12 }}>{m.message}</div>
              </div>
            ))}
          </div>
        </div>

        {canUpdate && (
          <div className="erp-card" style={{ padding: 16, marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 12 }}>Balas Ticket</div>
            <textarea className="erp-input" rows={3} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Tulis balasan..." />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="erp-btn erp-btn-primary" onClick={submitReply} disabled={submitting || !replyText.trim()}><Send size={14} /> Kirim</button>
            </div>
          </div>
        )}

        {canUpdate && (
          <div className="erp-card" style={{ padding: 16, marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 12 }}>Catatan Internal</div>
            <textarea className="erp-input" rows={2} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Catatan internal (hanya terlihat agent)..." />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="erp-btn" onClick={submitNote} disabled={submitting || !noteText.trim()}>Simpan Catatan</button>
            </div>
          </div>
        )}

        {showFeedback && (
          <div className="erp-card" style={{ padding: 16, marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 12 }}>Feedback Customer</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} className="erp-btn" onClick={() => setFeedbackScore(s)} style={{ background: feedbackScore >= s ? '#d97706' : undefined, color: feedbackScore >= s ? '#fff' : undefined }}>
                  <Star size={14} /> {s}
                </button>
              ))}
            </div>
            <textarea className="erp-input" rows={2} value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} placeholder="Komentar (opsional)" />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="erp-btn" onClick={() => setShowFeedback(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={submitFeedback} disabled={submitting}>Kirim Feedback</button>
            </div>
          </div>
        )}
      </div>
</div>
  );
}

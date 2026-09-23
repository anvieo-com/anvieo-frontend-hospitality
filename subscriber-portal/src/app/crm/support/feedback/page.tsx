'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Star, RefreshCw, TrendingUp, BarChart3, Download,
} from 'lucide-react';

interface FeedbackItem {
  ticket_number: string;
  score: number;
  feedback?: string;
}

export default function FeedbackPage() {
  const { canRead } = usePerm('/crm/tickets');

  const [loading, setLoading] = useState(true);
  const [distribution, setDistribution] = useState<Record<string, number>>({});
  const [avgScore, setAvgScore] = useState(0);
  const [nps, setNps] = useState(0);
  const [items, setItems] = useState<FeedbackItem[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/support-tickets');
      const tickets: any[] = res.data || [];
      const withFeedback = tickets.filter((t) => t.satisfaction_score != null);
      const dist: Record<string, number> = {};
      let totalScore = 0;
      withFeedback.forEach((t) => {
        const s = String(t.satisfaction_score);
        dist[s] = (dist[s] || 0) + 1;
        totalScore += t.satisfaction_score;
      });
      const avg = withFeedback.length > 0 ? totalScore / withFeedback.length : 0;
      const promoters = (dist['5'] || 0) + (dist['4'] || 0);
      const detractors = (dist['1'] || 0) + (dist['2'] || 0);
      const npsVal = withFeedback.length > 0 ? ((promoters - detractors) / withFeedback.length) * 100 : 0;
      setDistribution(dist);
      setAvgScore(avg);
      setNps(npsVal);
      setItems(withFeedback.map((t) => ({ ticket_number: t.ticket_number, score: t.satisfaction_score, feedback: t.satisfaction_feedback })));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat feedback..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(217,119,6,0.1)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Star size={20} /></div>
          <div>
            <div className="erp-topbar-title">Customer Feedback</div>
            <div className="erp-topbar-sub">Skor kepuasan pelanggan (CSAT & NPS)</div>
          </div>
        </div>
        <button onClick={fetchData} className="erp-btn"><RefreshCw size={14} /> Refresh</button>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Avg CSAT', value: avgScore.toFixed(1), color: '#2563eb' },
            { label: 'NPS', value: nps.toFixed(1), color: '#7c3aed' },
            { label: 'Total Surveys', value: items.length, color: '#059669' },
          ].map((kpi, i) => (
            <div key={i} className="erp-card" style={{ padding: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>{kpi.label}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
            </div>
          ))}
        </div>

        <div className="erp-card" style={{ overflow: 'hidden', marginBottom: 16 }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>Distribusi Skor</div>
          <div style={{ padding: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {[1, 2, 3, 4, 5].map((s) => (
              <div key={s} style={{ textAlign: 'center', minWidth: 60 }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#d97706' }}>{distribution[String(s)] || 0}</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>{s} ★</div>
              </div>
            ))}
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>Feedback Terbaru</div>
          <table className="erp-table">
            <thead><tr><th>Ticket</th><th>Skor</th><th>Komentar</th></tr></thead>
            <tbody>
              {items.length === 0 && !loading && (
                <tr><td colSpan={3} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Belum ada feedback</td></tr>
              )}
              {items.map((f, i) => (
                <tr key={i}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{f.ticket_number}</td>
                  <td style={{ fontWeight: 700, color: '#d97706' }}>{f.score}/5</td>
                  <td style={{ fontSize: 12 }}>{f.feedback || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

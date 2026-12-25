'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare, Star, Search, RefreshCw, Plus, Heart, Sparkles,
  TrendingUp, ThumbsUp, ThumbsDown, CheckCircle2, AlertCircle,
  Filter, Calendar, User, Phone, X, Save, MessageCircle
} from 'lucide-react';
import { api } from '@/lib/api';

interface FeedbackItem {
  id: string;
  guest_name: string;
  room_number: string;
  nps_score: number; // 0-10
  rating_reception: number; // 1-5
  rating_cleanliness: number; // 1-5
  rating_fnb: number; // 1-5
  rating_facilities: number; // 1-5
  comment: string;
  source: 'WhatsApp' | 'Email' | 'FrontDesk Form';
  submitted_at: string;
  follow_up_needed: boolean;
}

export default function FeedbacksPage() {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterScore, setFilterScore] = useState('all');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // New Feedback Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newFeedback, setNewFeedback] = useState({
    guest_name: '',
    room_number: '',
    nps_score: 9,
    rating_reception: 5,
    rating_cleanliness: 5,
    rating_fnb: 4,
    rating_facilities: 5,
    comment: '',
    source: 'FrontDesk Form' as any
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchFeedbacks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/hotel/feedbacks');
      if (res && Array.isArray(res) && res.length > 0) {
        const mapped = res.map((f: any) => ({
          id: f.id,
          guest_name: f.guest_name || 'Tamu',
          room_number: f.room_number || '-',
          nps_score: f.rating ? f.rating * 2 : 8,
          rating_reception: f.rating || 5,
          rating_cleanliness: f.rating || 5,
          rating_fnb: f.rating || 4,
          rating_facilities: f.rating || 5,
          comment: f.comments || '',
          source: (f.channel || 'FrontDesk Form') as any,
          submitted_at: f.created_at ? new Date(f.created_at).toLocaleDateString() : 'Hari ini',
          follow_up_needed: f.sentiment === 'NEGATIVE' || (f.rating && f.rating <= 3)
        }));
        setFeedbacks(mapped);
      } else {
        // Fallback default demo data
        setFeedbacks([
          {
            id: 'fb-1',
            guest_name: 'Budi Raharjo',
            room_number: '801',
            nps_score: 9,
            rating_reception: 5,
            rating_cleanliness: 5,
            rating_fnb: 4,
            rating_facilities: 5,
            comment: 'Pelayanan VVIP sangat memuaskan, buah segar selalu disediakan tiap pagi.',
            source: 'WhatsApp',
            submitted_at: '18 Sep 2026',
            follow_up_needed: false
          },
          {
            id: 'fb-2',
            guest_name: 'Jessica Tanujaya',
            room_number: '705',
            nps_score: 10,
            rating_reception: 5,
            rating_cleanliness: 5,
            rating_fnb: 5,
            rating_facilities: 5,
            comment: 'Bantal memory foam dan pemandangan dari lantai 7 sangat luar biasa! Pasti kembali lagi.',
            source: 'Email',
            submitted_at: '17 Sep 2026',
            follow_up_needed: false
          },
          {
            id: 'fb-3',
            guest_name: 'Rian Pratama',
            room_number: '305',
            nps_score: 5,
            rating_reception: 4,
            rating_cleanliness: 4,
            rating_fnb: 2,
            rating_facilities: 4,
            comment: 'Pesanan room service sangat lama dan makanan tiba dalam kondisi dingin.',
            source: 'FrontDesk Form',
            submitted_at: '19 Sep 2026',
            follow_up_needed: true
          }
        ]);
      }
    } catch (e) {
      console.error(e);
      notify('Gagal memuat feedback dari server, menampilkan data lokal', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const handleSaveFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeedback.guest_name) {
      notify('Nama tamu wajib diisi', false);
      return;
    }

    try {
      await api.post('/hotel/feedbacks', {
        guest_name: newFeedback.guest_name,
        room_number: newFeedback.room_number || '',
        rating: Math.round(Number(newFeedback.nps_score) / 2) || 5,
        category: 'EXPERIENCE',
        comments: newFeedback.comment,
        channel: newFeedback.source
      });

      notify(`Feedback dari ${newFeedback.guest_name} berhasil dicatat di sistem.`);
      setIsModalOpen(false);
      setNewFeedback({
        guest_name: '',
        room_number: '',
        nps_score: 9,
        rating_reception: 5,
        rating_cleanliness: 5,
        rating_fnb: 4,
        rating_facilities: 5,
        comment: '',
        source: 'FrontDesk Form'
      });
      fetchFeedbacks();
    } catch (err: any) {
      console.error(err);
      notify(err.message || 'Gagal menyimpan feedback', false);
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    if (!confirm('Hapus feedback ini?')) return;
    try {
      await api.delete(`/hotel/feedbacks/${id}`);
      notify('Feedback berhasil dihapus!');
      fetchFeedbacks();
    } catch (err: any) {
      console.error(err);
      notify(err.message || 'Gagal menghapus feedback', false);
    }
  };

  // NPS Calculations
  const promoters = feedbacks.filter(f => f.nps_score >= 9).length;
  const passives = feedbacks.filter(f => f.nps_score >= 7 && f.nps_score <= 8).length;
  const detractors = feedbacks.filter(f => f.nps_score <= 6).length;
  const total = feedbacks.length || 1;
  const npsCalculated = Math.round(((promoters - detractors) / total) * 100);

  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter(f => {
      const matchSearch =
        f.guest_name.toLowerCase().includes(search.toLowerCase()) ||
        f.room_number.includes(search) ||
        f.comment.toLowerCase().includes(search.toLowerCase());

      if (filterScore === 'promoter') return matchSearch && f.nps_score >= 9;
      if (filterScore === 'detractor') return matchSearch && f.nps_score <= 6;
      return matchSearch;
    });
  }, [feedbacks, search, filterScore]);

  return (
    <div className="erp-page" style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}
        >
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <MessageSquare size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Kuesioner & Evaluasi Kepuasan Tamu
            </h1>
            <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>
              Analisis Net Promoter Score (NPS), Rating Kategori Layanan & Tindak Lanjut Keluhan
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn" onClick={fetchFeedbacks} style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Segarkan
          </button>
          <button
            className="erp-btn erp-btn-primary"
            style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={() => setIsModalOpen(true)}
          >
            <Plus size={13} /> Input Kuesioner Manual
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* NPS Header Card */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <div className="erp-card" style={{ padding: 16, borderLeft: '4px solid #10b981' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Net Promoter Score (NPS)</span>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#10b981', marginTop: 4 }}>
              +{npsCalculated}
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
              Skala: -100 s/d +100
            </span>
          </div>

          <div className="erp-card" style={{ padding: 16, borderLeft: '4px solid #10b981' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Promoters (Skor 9-10)</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#10b981', marginTop: 4 }}>
              {promoters} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>({Math.round((promoters / total) * 100)}%)</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
              Tamu sangat puas & merekomendasikan
            </span>
          </div>

          <div className="erp-card" style={{ padding: 16, borderLeft: '4px solid #f59e0b' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Passives (Skor 7-8)</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#f59e0b', marginTop: 4 }}>
              {passives} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>({Math.round((passives / total) * 100)}%)</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
              Tamu cukup puas tanpa komplain
            </span>
          </div>

          <div className="erp-card" style={{ padding: 16, borderLeft: '4px solid #ef4444' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Detractors (Skor &le; 6)</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#ef4444', marginTop: 4 }}>
              {detractors} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>({Math.round((detractors / total) * 100)}%)</span>
            </div>
            <span style={{ fontSize: 11, color: '#ef4444', marginTop: 4, display: 'block' }}>
              Pemicu tiket follow-up GRM
            </span>
          </div>
        </div>

        {/* Feedback List Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Daftar Ulasan & Feedback Tamu</span>
              <select
                className="erp-select"
                style={{ height: 30, fontSize: 12, width: 140 }}
                value={filterScore}
                onChange={e => setFilterScore(e.target.value)}
              >
                <option value="all">Semua Skor</option>
                <option value="promoter">Promoters (&ge; 9)</option>
                <option value="detractor">Detractors (&le; 6)</option>
              </select>
            </div>

            <div style={{ position: 'relative', width: 280 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="erp-input"
                style={{ height: 30, paddingLeft: 28, fontSize: 12 }}
                placeholder="Cari tamu, komentar..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>NPS (0-10)</th>
                  <th>Nama Tamu & Kamar</th>
                  <th>Front Desk</th>
                  <th>Kebersihan</th>
                  <th>Restoran</th>
                  <th>Fasilitas</th>
                  <th>Komentar Tamu</th>
                  <th>Saluran</th>
                  <th style={{ textAlign: 'right', width: 80 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredFeedbacks.map(f => (
                  <tr key={f.id}>
                    <td>
                      <span
                        className={`chip ${f.nps_score >= 9 ? 'chip-green' : f.nps_score >= 7 ? 'chip-amber' : 'chip-red'}`}
                        style={{ fontWeight: 700, fontSize: 12 }}
                      >
                        {f.nps_score} / 10
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{f.guest_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Kamar {f.room_number}</div>
                    </td>
                    <td><span style={{ color: '#f59e0b', fontWeight: 600 }}>★ {f.rating_reception}</span></td>
                    <td><span style={{ color: '#f59e0b', fontWeight: 600 }}>★ {f.rating_cleanliness}</span></td>
                    <td><span style={{ color: '#f59e0b', fontWeight: 600 }}>★ {f.rating_fnb}</span></td>
                    <td><span style={{ color: '#f59e0b', fontWeight: 600 }}>★ {f.rating_facilities}</span></td>
                    <td style={{ maxWidth: 300, fontSize: 12 }}>
                      &ldquo;{f.comment}&rdquo;
                    </td>
                    <td>
                      <span className="chip chip-blue" style={{ fontSize: 10 }}>{f.source}</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {f.follow_up_needed ? (
                        <button
                          className="erp-btn erp-btn-primary"
                          style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          title={`Hubungi Tamu ${f.guest_name} (Follow-Up)`}
                          onClick={() => notify(`Tiket follow-up untuk ${f.guest_name} telah diterbitkan ke Duty Manager.`)}
                        >
                          <Phone size={12} />
                        </button>
                      ) : (
                        <span title="Tamu Puas" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, color: '#10b981' }}>
                          <CheckCircle2 size={13} />
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL INPUT MANUAL */}
      {isModalOpen && (
        <div className="erp-overlay" onClick={() => setIsModalOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 480, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MessageSquare size={16} color="var(--brand)" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Input Kuesioner Kepuasan Tamu
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setIsModalOpen(false)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveFeedback}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Tamu *</label>
                    <input
                      className="erp-input"
                      value={newFeedback.guest_name}
                      onChange={e => setNewFeedback({ ...newFeedback, guest_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field" style={{ maxWidth: 120 }}>
                    <label className="erp-label">No. Kamar</label>
                    <input
                      className="erp-input"
                      placeholder="301"
                      value={newFeedback.room_number}
                      onChange={e => setNewFeedback({ ...newFeedback, room_number: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Skor NPS Rekomendasi (0 s/d 10) *</label>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={newFeedback.nps_score}
                    onChange={e => setNewFeedback({ ...newFeedback, nps_score: Number(e.target.value) })}
                  />
                  <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 14, color: 'var(--brand)' }}>
                    {newFeedback.nps_score} / 10
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Layanan Front Desk (1-5)</label>
                    <select
                      className="erp-select"
                      value={newFeedback.rating_reception}
                      onChange={e => setNewFeedback({ ...newFeedback, rating_reception: Number(e.target.value) })}
                    >
                      {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>★ {n}</option>)}
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kebersihan Kamar (1-5)</label>
                    <select
                      className="erp-select"
                      value={newFeedback.rating_cleanliness}
                      onChange={e => setNewFeedback({ ...newFeedback, rating_cleanliness: Number(e.target.value) })}
                    >
                      {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>★ {n}</option>)}
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Komentar / Saran Tamu</label>
                  <textarea
                    className="erp-input"
                    style={{ height: 60, resize: 'vertical' }}
                    value={newFeedback.comment}
                    onChange={e => setNewFeedback({ ...newFeedback, comment: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <Save size={14} /> Simpan Kuesioner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

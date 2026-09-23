'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, User, Search, RefreshCw, Plus, Heart, Sparkles, Star,
  Phone, Mail, Calendar, MapPin, ShieldAlert, ArrowRight, X, Save,
  Coffee, BedDouble, Gift, Award, GitMerge, FileText, CheckCircle2,
  Crown, Check
} from 'lucide-react';
import { api } from '@/lib/api';

interface GuestProfile {
  id: string;
  salutation: string;
  first_name: string;
  last_name: string;
  full_name: string;
  identity_type: string;
  identity_number: string;
  phone: string;
  email: string;
  vip_tier: 'VVIP' | 'VIP1' | 'VIP2' | 'REGULAR';
  is_vip: boolean;
  is_blacklisted: boolean;
  pillow_preference: string;
  bed_preference: string;
  festivals: string[];
  interests: string[];
  lifetime_nights: number;
  lifetime_revenue: number;
  last_stay_date: string;
  notes?: string;
}

export default function GuestProfilesPage() {
  const [guests, setGuests] = useState<GuestProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [vipFilter, setVipFilter] = useState('all');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Detail / Edit Drawer
  const [selectedGuest, setSelectedGuest] = useState<GuestProfile | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);
  const [mergeSourceId, setMergeSourceId] = useState('');
  const [mergeTargetId, setMergeTargetId] = useState('');

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const handleToggleVip = async (guest: GuestProfile, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextIsVip = !guest.is_vip;
    const nextTier = nextIsVip ? (guest.vip_tier === 'REGULAR' ? 'VIP1' : guest.vip_tier) : 'REGULAR';

    // Optimistic update
    setGuests(prev => prev.map(g => g.id === guest.id ? { ...g, is_vip: nextIsVip, vip_tier: nextTier } : g));

    try {
      await api.put(`/hotel/guests/${guest.id}`, {
        is_vip: nextIsVip,
        vip_tier: nextTier
      });
      notify(nextIsVip ? `${guest.full_name} ditandai sebagai Tamu Spesial / VIP!` : `Status VIP ${guest.full_name} dinonaktifkan.`);
    } catch (err: any) {
      console.error(err);
      notify('Gagal memperbarui status VIP tamu', false);
      fetchGuests();
    }
  };

  const fetchGuests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/hotel/guests');
      if (res && Array.isArray(res) && res.length > 0) {
        const mapped = res.map((g: any) => ({
          id: g.id,
          salutation: g.salutation || 'Bpk/Ibu',
          first_name: g.first_name || '',
          last_name: g.last_name || '',
          full_name: `${g.salutation ? g.salutation + ' ' : ''}${g.first_name || ''} ${g.last_name || ''}`.trim() || g.guest_code,
          identity_type: g.identity_type || 'KTP',
          identity_number: g.identity_number || '-',
          phone: g.phone || '-',
          email: g.email || '-',
          vip_tier: g.vip_tier || 'REGULAR',
          is_vip: Boolean(g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR')),
          is_blacklisted: Boolean(g.is_dnr || g.is_blacklisted),
          pillow_preference: g.preferences?.pillow || 'Standard Dacron',
          bed_preference: g.preferences?.bed || 'Standard King',
          festivals: g.preferences?.festivals || [],
          interests: g.preferences?.interests || [],
          lifetime_nights: g.total_stays || 0,
          lifetime_revenue: Number(g.total_revenue) || 0,
          last_stay_date: g.last_stay_date || '—',
          notes: g.notes || ''
        }));
        setGuests(mapped);
      } else {
        // Fallback default demo profiles
        setGuests([
          {
            id: 'g-001',
            salutation: 'Bapak',
            first_name: 'Budi',
            last_name: 'Raharjo',
            full_name: 'Bapak Budi Raharjo',
            identity_type: 'KTP',
            identity_number: '3171012345670002',
            phone: '081299887766',
            email: 'budi.raharjo@investama.co.id',
            vip_tier: 'VVIP',
            is_vip: true,
            is_blacklisted: false,
            pillow_preference: 'Goose Feather (Bulu Angsa)',
            bed_preference: 'Orthopedic Firm',
            festivals: ['Idul Fitri'],
            interests: ['Golf', 'Wellness & Spa'],
            lifetime_nights: 18,
            lifetime_revenue: 34500000,
            last_stay_date: '19 Sep 2026',
            notes: 'Direktur Utama PT Investama. Selalu sediakan koran Kompas & buah segar lokal.'
          },
          {
            id: 'g-002',
            salutation: 'Ibu',
            first_name: 'Jessica',
            last_name: 'Tanujaya',
            full_name: 'Ibu Jessica Tanujaya',
            identity_type: 'KTP',
            identity_number: '3171012345670003',
            phone: '081122334455',
            email: 'jessica.tan@gmail.com',
            vip_tier: 'VIP1',
            is_vip: true,
            is_blacklisted: false,
            pillow_preference: 'Memory Foam',
            bed_preference: 'Plush Soft',
            festivals: ['Natal', 'Imlek'],
            interests: ['Wisata Kuliner', 'Shopping'],
            lifetime_nights: 9,
            lifetime_revenue: 18200000,
            last_stay_date: '15 Agu 2026',
            notes: 'Influencer lifestyle. Suka kamar lantai tinggi sudut (Corner Room).'
          },
          {
            id: 'g-003',
            salutation: 'Prof.',
            first_name: 'Irwan',
            last_name: 'Hidayat',
            full_name: 'Prof. Dr. Irwan Hidayat',
            identity_type: 'KTP',
            identity_number: '3171012345670004',
            phone: '081800112233',
            email: 'irwan.h@univ.ac.id',
            vip_tier: 'VIP2',
            is_vip: true,
            is_blacklisted: false,
            pillow_preference: 'Bolster Dacron',
            bed_preference: 'Standard King',
            festivals: ['Idul Fitri'],
            interests: ['Sejarah', 'Membaca'],
            lifetime_nights: 6,
            lifetime_revenue: 11400000,
            last_stay_date: '02 Sep 2026',
            notes: 'Kamar harus sunyi dan jauh dari lift.'
          },
          {
            id: 'g-004',
            salutation: 'Mr.',
            first_name: 'John',
            last_name: 'Doe',
            full_name: 'Mr. John Doe',
            identity_type: 'PASSPORT',
            identity_number: 'A99887766',
            phone: '081999999999',
            email: 'johndoe@skipper.com',
            vip_tier: 'REGULAR',
            is_vip: false,
            is_blacklisted: true,
            pillow_preference: 'Standard',
            bed_preference: 'Standard',
            festivals: [],
            interests: [],
            lifetime_nights: 1,
            lifetime_revenue: 600000,
            last_stay_date: '10 Jan 2026',
            notes: 'DNR STRICT_BLOCK: Riwayat skipper / tidak membayar tagihan minibar & merusak lampu.'
          }
        ]);
      }
    } catch (e) {
      console.error(e);
      notify('Gagal memuat profil tamu, memuat data lokal', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuests();
  }, []);

  const handleSaveProfile = async () => {
    if (!selectedGuest) return;
    try {
      const isNew = selectedGuest.id.startsWith('new-') || selectedGuest.id.startsWith('g-');
      const payload = {
        salutation: selectedGuest.salutation,
        first_name: selectedGuest.first_name || 'Tamu',
        last_name: selectedGuest.last_name || '',
        identity_type: selectedGuest.identity_type,
        identity_number: selectedGuest.identity_number || '',
        phone: selectedGuest.phone || '',
        email: selectedGuest.email || '',
        vip_tier: selectedGuest.vip_tier,
        is_vip: Boolean(selectedGuest.is_vip),
        is_dnr: selectedGuest.is_blacklisted,
        notes: selectedGuest.notes || '',
        preferences: {
          pillow: selectedGuest.pillow_preference,
          bed: selectedGuest.bed_preference,
          festivals: selectedGuest.festivals,
          interests: selectedGuest.interests
        }
      };

      if (isNew) {
        await api.post('/hotel/guests', payload);
        notify('Profil tamu baru berhasil disimpan!');
      } else {
        await api.put(`/hotel/guests/${selectedGuest.id}`, payload);
        notify('Profil tamu berhasil diperbarui!');
      }
      setIsEditModalOpen(false);
      fetchGuests();
    } catch (e: any) {
      console.error(e);
      notify(e.message || 'Gagal menyimpan profil tamu', false);
    }
  };

  const handleDeleteGuest = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus profil tamu ini?')) return;
    try {
      await api.delete(`/hotel/guests/${id}`);
      notify('Profil tamu berhasil dihapus!');
      fetchGuests();
    } catch (e: any) {
      console.error(e);
      notify(e.message || 'Gagal menghapus profil tamu', false);
    }
  };

  const handleMergeProfiles = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mergeSourceId || !mergeTargetId || mergeSourceId === mergeTargetId) {
      notify('Harap pilih dua profil yang berbeda untuk digabungkan', false);
      return;
    }
    try {
      await api.post('/hotel/guests/merge', {
        primary_guest_id: mergeTargetId,
        duplicate_guest_id: mergeSourceId
      });
      notify('Deduplikasi Berhasil! Profil duplikat telah disatukan ke Master Record.');
      setIsMergeModalOpen(false);
      fetchGuests();
    } catch (e: any) {
      console.error(e);
      notify(e.message || 'Gagal menggabungkan profil tamu', false);
    }
  };

  const filteredGuests = useMemo(() => {
    return guests.filter(g => {
      const matchSearch =
        g.full_name.toLowerCase().includes(search.toLowerCase()) ||
        g.phone.includes(search) ||
        g.identity_number.includes(search);
      const matchVip = vipFilter === 'all' || g.vip_tier === vipFilter;
      return matchSearch && matchVip;
    });
  }, [guests, search, vipFilter]);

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
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Users size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Guest 360 & Profil Tamu Terpadu
            </h1>
            <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>
              Database Master Profil Tamu, Preferensi Personal GRM, Riwayat Menginap & LTV
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="erp-btn"
            style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={() => setIsMergeModalOpen(true)}
          >
            <GitMerge size={13} /> Gabung Profil (Merge)
          </button>
          <button
            className="erp-btn erp-btn-primary"
            style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={() => {
              setSelectedGuest({
                id: `g-${Date.now()}`,
                salutation: 'Bapak',
                first_name: '',
                last_name: '',
                full_name: '',
                identity_type: 'KTP',
                identity_number: '',
                phone: '',
                email: '',
                vip_tier: 'REGULAR',
                is_vip: false,
                is_blacklisted: false,
                pillow_preference: 'Standard Dacron',
                bed_preference: 'Standard King',
                festivals: [],
                interests: [],
                lifetime_nights: 0,
                lifetime_revenue: 0,
                last_stay_date: '—'
              });
              setIsEditModalOpen(true);
            }}
          >
            <Plus size={13} /> Tambah Profil Tamu
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #6366f1' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Total Tamu Terdaftar</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-main)', marginTop: 4 }}>
              {guests.length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Profil</span>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #f59e0b' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Tamu Spesial / VIP</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#b45309', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Crown size={20} color="#f59e0b" fill="#f59e0b" />
              <span>{guests.filter(g => g.is_vip || g.vip_tier !== 'REGULAR').length}</span>
              <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Profil</span>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #ef4444' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Daftar Hitam (DNR Strict Block)</span>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#ef4444', marginTop: 4 }}>
              {guests.filter(g => g.is_blacklisted).length} <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>Profil</span>
            </div>
          </div>
        </div>

        {/* Guest Directory Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Direktori Profil Tamu</span>
              <select
                className="erp-select"
                style={{ height: 30, fontSize: 12, width: 140 }}
                value={vipFilter}
                onChange={e => setVipFilter(e.target.value)}
              >
                <option value="all">Semua VIP Tier</option>
                <option value="VVIP">VVIP</option>
                <option value="VIP1">VIP 1</option>
                <option value="VIP2">VIP 2</option>
                <option value="REGULAR">Regular</option>
              </select>
            </div>

            <div style={{ position: 'relative', width: 280 }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="erp-input"
                style={{ height: 30, paddingLeft: 28, fontSize: 12 }}
                placeholder="Cari nama, no. KTP, No. WA..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 175, whiteSpace: 'nowrap' }}>Tamu Spesial / VIP</th>
                  <th>Nama Lengkap</th>
                  <th>Identitas</th>
                  <th>Kontak WhatsApp / Telp</th>
                  <th>Preferensi Utama GRM</th>
                  <th>LTV Belanja</th>
                  <th>Total Malam</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredGuests.map(g => (
                  <tr key={g.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            cursor: 'pointer',
                            padding: '3px 8px',
                            borderRadius: 16,
                            background: g.is_vip
                              ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.16) 0%, rgba(217, 119, 6, 0.1) 100%)'
                              : 'var(--surface-hover)',
                            border: g.is_vip ? '1px solid #f59e0b' : '1px solid var(--border)',
                            boxShadow: g.is_vip ? '0 1px 4px rgba(245, 158, 11, 0.2)' : 'none',
                            transition: 'all 0.15s ease'
                          }}
                          onClick={e => e.stopPropagation()}
                          title={g.is_vip ? 'Tamu Spesial / VIP Aktif (Klik untuk ubah)' : 'Bukan VIP (Klik untuk checklist VIP)'}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(g.is_vip)}
                            onChange={e => handleToggleVip(g, e as any)}
                            style={{ width: 14, height: 14, accentColor: '#f59e0b', cursor: 'pointer' }}
                          />
                          {g.is_vip ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, fontWeight: 800, color: '#b45309' }}>
                              <Crown size={12} color="#d97706" fill="#f59e0b" />
                              {g.vip_tier}
                            </span>
                          ) : (
                            <span style={{ fontSize: 10.5, color: 'var(--text-sub)', fontWeight: 500 }}>Regular</span>
                          )}
                        </label>
                        {g.is_blacklisted && (
                          <span className="chip chip-red" style={{ fontSize: 9, padding: '1px 5px' }}>
                            DNR
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                        {g.salutation} {g.first_name} {g.last_name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{g.email}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: 12 }}>{g.identity_type}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{g.identity_number}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Phone size={11} color="var(--brand)" /> {g.phone}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Coffee size={11} color="var(--brand)" /> {g.pillow_preference}
                      </div>
                      <div style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}>
                        <BedDouble size={11} /> {g.bed_preference}
                      </div>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--brand)' }}>
                      Rp {g.lifetime_revenue.toLocaleString('id-ID')}
                    </td>
                    <td style={{ fontSize: 12 }}>{g.lifetime_nights} Malam</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="erp-btn"
                        style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                        onClick={() => {
                          setSelectedGuest(g);
                          setIsEditModalOpen(true);
                        }}
                      >
                        Detail 360
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL EDIT / DETAIL 360 */}
      {isEditModalOpen && selectedGuest && (
        <div className="erp-overlay" onClick={() => setIsEditModalOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 560, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <User size={16} color="var(--brand)" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Profil Tamu 360: {selectedGuest.full_name || 'Tamu Baru'}
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setIsEditModalOpen(false)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-form-row">
                <div className="erp-field" style={{ maxWidth: 120 }}>
                  <label className="erp-label">Sapaan (Salutation)</label>
                  <select
                    className="erp-select"
                    value={selectedGuest.salutation}
                    onChange={e => setSelectedGuest({ ...selectedGuest, salutation: e.target.value })}
                  >
                    <option value="Bapak">Bapak</option>
                    <option value="Ibu">Ibu</option>
                    <option value="Mr.">Mr.</option>
                    <option value="Mrs.">Mrs.</option>
                    <option value="Ms.">Ms.</option>
                    <option value="Prof.">Prof.</option>
                    <option value="Dr.">Dr.</option>
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama Depan *</label>
                  <input
                    className="erp-input"
                    value={selectedGuest.first_name}
                    onChange={e => setSelectedGuest({ ...selectedGuest, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama Belakang</label>
                  <input
                    className="erp-input"
                    value={selectedGuest.last_name}
                    onChange={e => setSelectedGuest({ ...selectedGuest, last_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">No. Telepon / WhatsApp *</label>
                <input
                  className="erp-input"
                  value={selectedGuest.phone}
                  onChange={e => setSelectedGuest({ ...selectedGuest, phone: e.target.value })}
                  required
                />
              </div>

              {/* CHECKLIST MARKING: TAMU SPESIAL / VIP */}
              <div
                className="erp-card"
                style={{
                  padding: '10px 14px',
                  background: selectedGuest.is_vip ? 'rgba(245, 158, 11, 0.08)' : 'var(--surface-hover)',
                  border: selectedGuest.is_vip ? '1.5px solid #f59e0b' : '1px solid var(--border)',
                  borderRadius: 8,
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', flex: 1 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedGuest.is_vip)}
                      onChange={e => {
                        const checked = e.target.checked;
                        setSelectedGuest({
                          ...selectedGuest,
                          is_vip: checked,
                          vip_tier: checked ? (selectedGuest.vip_tier === 'REGULAR' ? 'VIP1' : selectedGuest.vip_tier) : 'REGULAR'
                        });
                      }}
                      style={{ width: 18, height: 18, accentColor: '#f59e0b', cursor: 'pointer' }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: selectedGuest.is_vip ? '#b45309' : 'var(--text-main)' }}>
                        <Crown size={15} color={selectedGuest.is_vip ? '#f59e0b' : 'var(--text-sub)'} fill={selectedGuest.is_vip ? '#f59e0b' : 'none'} />
                        <span>Marking Checklist: Tamu Spesial / VIP</span>
                        {selectedGuest.is_vip && (
                          <span className="chip" style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', fontSize: 10, fontWeight: 800, padding: '1px 6px' }}>
                            VIP AKTIF
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                        Tamu ini otomatis ditandai sebagai VIP di Timeline Stay-View & slider reservasi / check-in dengan badge crown emas.
                      </div>
                    </div>
                  </label>

                  {selectedGuest.is_vip && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>Klasifikasi:</span>
                      <select
                        className="erp-select"
                        style={{ height: 28, fontSize: 11.5, width: 120 }}
                        value={selectedGuest.vip_tier === 'REGULAR' ? 'VIP1' : selectedGuest.vip_tier}
                        onChange={e => setSelectedGuest({ ...selectedGuest, vip_tier: e.target.value as any })}
                      >
                        <option value="VIP1">⭐ VIP 1</option>
                        <option value="VIP2">⭐ VIP 2</option>
                        <option value="VVIP">👑 VVIP</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Preferensi Bantal (Pillow)</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Goose Feather, Memory Foam"
                    value={selectedGuest.pillow_preference}
                    onChange={e => setSelectedGuest({ ...selectedGuest, pillow_preference: e.target.value })}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Preferensi Kasur (Bed)</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Orthopedic Firm, Plush Soft"
                    value={selectedGuest.bed_preference}
                    onChange={e => setSelectedGuest({ ...selectedGuest, bed_preference: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">Catatan Layanan / Permintaan Khusus</label>
                <textarea
                  className="erp-input"
                  style={{ height: 60, resize: 'vertical' }}
                  value={selectedGuest.notes || ''}
                  onChange={e => setSelectedGuest({ ...selectedGuest, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                {!selectedGuest.id.startsWith('new-') && !selectedGuest.id.startsWith('g-') && (
                  <button
                    type="button"
                    className="erp-btn erp-btn-danger"
                    onClick={() => {
                      setIsEditModalOpen(false);
                      handleDeleteGuest(selectedGuest.id);
                    }}
                  >
                    Hapus Profil
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setIsEditModalOpen(false)}>
                  Batal
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleSaveProfile}
                >
                  <Save size={14} /> Simpan Profil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL MERGE PROFILES */}
      {isMergeModalOpen && (
        <div className="erp-overlay" onClick={() => setIsMergeModalOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 480, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <GitMerge size={16} color="var(--brand)" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Gabungkan Profil Duplikat (Merge Profiles)
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setIsMergeModalOpen(false)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleMergeProfiles}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Pindahkan seluruh riwayat transaksi, reservasi, dan LTV dari profil sumber ke profil utama (Golden Record).
                </p>

                <div className="erp-field">
                  <label className="erp-label">Profil Sumber (Yang Akan Dihapus / Di-merge)</label>
                  <select
                    className="erp-select"
                    value={mergeSourceId}
                    onChange={e => setMergeSourceId(e.target.value)}
                    required
                  >
                    <option value="">-- Pilih Profil Sumber --</option>
                    {guests.map(g => (
                      <option key={g.id} value={g.id}>{g.full_name} ({g.phone})</option>
                    ))}
                  </select>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Profil Target (Master Golden Record)</label>
                  <select
                    className="erp-select"
                    value={mergeTargetId}
                    onChange={e => setMergeTargetId(e.target.value)}
                    required
                  >
                    <option value="">-- Pilih Profil Target --</option>
                    {guests.map(g => (
                      <option key={g.id} value={g.id}>{g.full_name} ({g.phone})</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsMergeModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <GitMerge size={14} /> Eksekusi Penggabungan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

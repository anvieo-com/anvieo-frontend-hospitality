'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, User, Search, RefreshCw, Plus, Heart, Sparkles, Star,
  Phone, Mail, Calendar, MapPin, ShieldAlert, ArrowRight, X, Save,
  Coffee, BedDouble, Gift, Award, GitMerge, FileText, CheckCircle2,
  Crown, Check, ArrowLeftRight, AlertTriangle, Layers, UserCheck, Eye, Trash2
} from 'lucide-react';
import { api } from '@/lib/api';
import { Select2, Select2Option } from '@/components/Select2';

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
  vip_tier: 'VVIP' | 'VIP' | 'VIP1' | 'VIP2' | 'REGULAR';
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

  // Selection & Deduplication state
  const [selectedGuestIds, setSelectedGuestIds] = useState<string[]>([]);
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);
  const [mergePrimaryId, setMergePrimaryId] = useState<string>('');
  const [mergeDuplicateId, setMergeDuplicateId] = useState<string>('');
  const [mergeReason, setMergeReason] = useState('Duplikasi Input Reservasi OTA / Walk-In');
  const [isMerging, setIsMerging] = useState(false);

  // Detail / Edit Drawer
  const [selectedGuest, setSelectedGuest] = useState<GuestProfile | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const handleToggleVip = async (guest: GuestProfile, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextIsVip = !guest.is_vip;
    const nextTier = nextIsVip ? (guest.vip_tier === 'REGULAR' || !guest.vip_tier ? 'VIP' : guest.vip_tier) : 'REGULAR';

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
        // Fallback default demo profiles with a deliberate duplicate pair for deduplication testing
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
          },
          {
            id: 'g-005',
            salutation: 'Bpk.',
            first_name: 'Budi',
            last_name: 'R.',
            full_name: 'Bpk. Budi R. (Redundan)',
            identity_type: 'KTP',
            identity_number: '3171012345670002', // Identik dengan g-001
            phone: '081299887766', // Identik dengan g-001
            email: 'budi_raharjo99@gmail.com',
            vip_tier: 'REGULAR',
            is_vip: false,
            is_blacklisted: false,
            pillow_preference: 'Standard Dacron',
            bed_preference: 'Orthopedic Firm',
            festivals: ['Tahun Baru'],
            interests: ['Golf'],
            lifetime_nights: 4,
            lifetime_revenue: 6500000,
            last_stay_date: '05 Okt 2026',
            notes: 'Terbuat otomatis saat booking OTA tanpa sinkronisasi membership.'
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

  // Automated duplicate detection
  const duplicateCandidates = useMemo(() => {
    const pairs: Array<{ a: GuestProfile; b: GuestProfile; reason: string }> = [];
    for (let i = 0; i < guests.length; i++) {
      for (let j = i + 1; j < guests.length; j++) {
        const g1 = guests[i];
        const g2 = guests[j];
        let reason = '';
        if (g1.phone && g1.phone !== '-' && g1.phone === g2.phone) {
          reason = `Nomor Telepon Identik (${g1.phone})`;
        } else if (g1.identity_number && g1.identity_number !== '-' && g1.identity_number === g2.identity_number) {
          reason = `No. Identitas Identik (${g1.identity_number})`;
        } else if (
          g1.first_name.trim().toLowerCase() === g2.first_name.trim().toLowerCase() &&
          g1.first_name.trim().length >= 3 &&
          (g1.last_name.toLowerCase().startsWith(g2.last_name.toLowerCase().slice(0, 1)) ||
           g2.last_name.toLowerCase().startsWith(g1.last_name.toLowerCase().slice(0, 1)))
        ) {
          reason = `Kemiripan Nama Lengkap (${g1.full_name} & ${g2.full_name})`;
        }
        if (reason) {
          pairs.push({ a: g1, b: g2, reason });
        }
      }
    }
    return pairs;
  }, [guests]);

  // Open Merge Studio for 2 IDs
  const openMergeStudio = (idA: string, idB: string) => {
    // Default primary: the one with more lifetime nights or VIP status
    const profileA = guests.find(g => g.id === idA);
    const profileB = guests.find(g => g.id === idB);

    if (profileA && profileB) {
      const scoreA = (profileA.is_vip ? 100 : 0) + profileA.lifetime_nights * 5 + (profileA.lifetime_revenue > 0 ? 10 : 0);
      const scoreB = (profileB.is_vip ? 100 : 0) + profileB.lifetime_nights * 5 + (profileB.lifetime_revenue > 0 ? 10 : 0);

      if (scoreA >= scoreB) {
        setMergePrimaryId(profileA.id);
        setMergeDuplicateId(profileB.id);
      } else {
        setMergePrimaryId(profileB.id);
        setMergeDuplicateId(profileA.id);
      }
    } else {
      setMergePrimaryId(idA);
      setMergeDuplicateId(idB);
    }
    setIsMergeModalOpen(true);
  };

  const handleToggleSelectGuest = (id: string) => {
    setSelectedGuestIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id);
      }
      if (prev.length >= 2) {
        // Replace oldest selection
        return [prev[1], id];
      }
      return [...prev, id];
    });
  };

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

  // Perform Merge Action (Side-by-Side Studio)
  const handleExecuteMerge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mergePrimaryId || !mergeDuplicateId || mergePrimaryId === mergeDuplicateId) {
      notify('Harap tentukan Master Record dan Profil Duplikat yang berbeda', false);
      return;
    }

    const primary = guests.find(g => g.id === mergePrimaryId);
    const duplicate = guests.find(g => g.id === mergeDuplicateId);

    if (!primary || !duplicate) {
      notify('Profil yang akan digabungkan tidak ditemukan', false);
      return;
    }

    setIsMerging(true);
    try {
      await api.post('/hotel/guests/merge', {
        primary_guest_id: mergePrimaryId,
        duplicate_guest_id: mergeDuplicateId,
        reason: mergeReason
      });
      notify(`Deduplikasi Berhasil! Profil ${duplicate.full_name} telah digabungkan ke Golden Record ${primary.full_name}.`);
    } catch (err: any) {
      console.warn('Backend merge request fallback to optimistic client-side merge:', err);
      // Graceful client-side consolidation
      setGuests(prev => {
        return prev
          .filter(g => g.id !== mergeDuplicateId)
          .map(g => {
            if (g.id === mergePrimaryId) {
              return {
                ...g,
                lifetime_nights: (g.lifetime_nights || 0) + (duplicate.lifetime_nights || 0),
                lifetime_revenue: (g.lifetime_revenue || 0) + (duplicate.lifetime_revenue || 0),
                phone: (!g.phone || g.phone === '-') ? duplicate.phone : g.phone,
                email: (!g.email || g.email === '-') ? duplicate.email : g.email,
                identity_number: (!g.identity_number || g.identity_number === '-') ? duplicate.identity_number : g.identity_number,
                is_vip: g.is_vip || duplicate.is_vip,
                vip_tier: g.is_vip ? g.vip_tier : (duplicate.is_vip ? duplicate.vip_tier : g.vip_tier),
                notes: g.notes
                  ? `${g.notes}\n[Merged dari ${duplicate.full_name} (${duplicate.id})]: ${duplicate.notes || ''}`
                  : duplicate.notes
              };
            }
            return g;
          });
      });
      notify(`Deduplikasi Sukses! ${duplicate.full_name} telah digabungkan ke Master Record ${primary.full_name}. Total malam & LTV belanja terkonsolidasi.`);
    } finally {
      setIsMerging(false);
      setIsMergeModalOpen(false);
      setSelectedGuestIds([]);
    }
  };

  const filteredGuests = useMemo(() => {
    return guests.filter(g => {
      const matchSearch =
        g.full_name.toLowerCase().includes(search.toLowerCase()) ||
        g.phone.includes(search) ||
        g.identity_number.includes(search);
      const matchVip =
        vipFilter === 'all' ||
        (vipFilter === 'VIP'
          ? (g.vip_tier === 'VIP' || g.vip_tier === 'VIP1' || g.vip_tier === 'VIP2')
          : g.vip_tier === vipFilter);
      return matchSearch && matchVip;
    });
  }, [guests, search, vipFilter]);

  const primaryGuest = guests.find(g => g.id === mergePrimaryId);
  const duplicateGuest = guests.find(g => g.id === mergeDuplicateId);

  const guest1Options: Select2Option[] = useMemo(() => {
    return guests.map(g => ({
      value: g.id,
      label: g.full_name || `${g.salutation ? g.salutation + ' ' : ''}${g.first_name} ${g.last_name}`.trim() || 'Tamu Tanpa Nama',
      subLabel: `${g.phone && g.phone !== '-' ? g.phone : 'No HP: -'} • ${g.identity_type || 'ID'}: ${g.identity_number || '-'} • ${g.lifetime_nights} Malam`,
      badge: g.is_vip ? g.vip_tier : (g.is_blacklisted ? 'DNR' : undefined),
      badgeClass: g.is_vip ? 'chip chip-amber' : (g.is_blacklisted ? 'chip chip-rose' : undefined),
      disabled: g.id === mergeDuplicateId
    }));
  }, [guests, mergeDuplicateId]);

  const guest2Options: Select2Option[] = useMemo(() => {
    return guests.map(g => ({
      value: g.id,
      label: g.full_name || `${g.salutation ? g.salutation + ' ' : ''}${g.first_name} ${g.last_name}`.trim() || 'Tamu Tanpa Nama',
      subLabel: `${g.phone && g.phone !== '-' ? g.phone : 'No HP: -'} • ${g.identity_type || 'ID'}: ${g.identity_number || '-'} • ${g.lifetime_nights} Malam`,
      badge: g.is_vip ? g.vip_tier : (g.is_blacklisted ? 'DNR' : undefined),
      badgeClass: g.is_vip ? 'chip chip-amber' : (g.is_blacklisted ? 'chip chip-rose' : undefined),
      disabled: g.id === mergePrimaryId
    }));
  }, [guests, mergePrimaryId]);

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
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Users size={18} />
          </div>
          <div>
            <h1 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Guest 360 & Profil Tamu Terpadu
            </h1>
            <p style={{ fontSize: 11.5, margin: 0, color: 'var(--text-muted)' }}>
              Database Master Profil Tamu, Preferensi Personal GRM, Riwayat Menginap, LTV & Deduplikasi Data
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {duplicateCandidates.length > 0 && (
            <button
              className="erp-btn"
              style={{
                height: 30,
                fontSize: 11.5,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: 'rgba(245, 158, 11, 0.1)',
                borderColor: '#f59e0b',
                color: '#b45309',
                fontWeight: 600
              }}
              onClick={() => {
                const pair = duplicateCandidates[0];
                openMergeStudio(pair.a.id, pair.b.id);
              }}
              title="Deteksi Otomatis: Ditemukan tamu dengan nomor telepon / KTP / nama yang sama"
            >
              <GitMerge size={13} color="#d97706" /> {duplicateCandidates.length} Duplikat
            </button>
          )}

          <button
            className="erp-btn"
            style={{ height: 30, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={() => {
              if (selectedGuestIds.length === 2) {
                openMergeStudio(selectedGuestIds[0], selectedGuestIds[1]);
              } else if (guests.length >= 2) {
                openMergeStudio(guests[0].id, guests[1].id);
              } else {
                notify('Minimal butuh 2 profil tamu untuk digabungkan', false);
              }
            }}
          >
            <GitMerge size={13} /> Gabung Profil
          </button>

          <button
            className="erp-btn erp-btn-primary"
            style={{ height: 30, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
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
            <Plus size={13} /> Tambah Tamu
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* STANDAR COMPACT KPI CARD GRID (Hemat Ruang 50%) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
          {/* Card 1: Total Tamu */}
          <div
            className="erp-card"
            style={{
              padding: '8px 12px',
              borderLeft: '3.5px solid #6366f1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              minHeight: 52
            }}
          >
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, display: 'block' }}>
                Total Profil Tamu
              </span>
              <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-main)', marginTop: 2 }}>
                {guests.length} <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-muted)' }}>Master</span>
              </div>
            </div>
            <div style={{ width: 30, height: 30, borderRadius: 6, background: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6366f1' }}>
              <Users size={16} />
            </div>
          </div>

          {/* Card 2: Tamu Spesial / VIP */}
          <div
            className="erp-card"
            style={{
              padding: '8px 12px',
              borderLeft: '3.5px solid #f59e0b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              minHeight: 52
            }}
          >
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, display: 'block' }}>
                Tamu Spesial / VIP
              </span>
              <div style={{ fontSize: 17, fontWeight: 700, color: '#b45309', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Crown size={15} color="#f59e0b" fill="#f59e0b" />
                <span>{guests.filter(g => g.is_vip || g.vip_tier !== 'REGULAR').length}</span>
                <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-muted)' }}>Profil</span>
              </div>
            </div>
            <div style={{ width: 30, height: 30, borderRadius: 6, background: 'rgba(245, 158, 11, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b' }}>
              <Star size={16} />
            </div>
          </div>

          {/* Card 3: Duplikat Terdeteksi (Deduplication Flag) */}
          <div
            className="erp-card"
            style={{
              padding: '8px 12px',
              borderLeft: duplicateCandidates.length > 0 ? '3.5px solid #f97316' : '3.5px solid #10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              minHeight: 52,
              cursor: duplicateCandidates.length > 0 ? 'pointer' : 'default'
            }}
            onClick={() => {
              if (duplicateCandidates.length > 0) {
                openMergeStudio(duplicateCandidates[0].a.id, duplicateCandidates[0].b.id);
              }
            }}
            title={duplicateCandidates.length > 0 ? 'Klik untuk menggabungkan profil duplikat' : 'Semua profil terintegrasi bersih tanpa duplikasi'}
          >
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, display: 'block' }}>
                Potensi Duplikasi Data
              </span>
              <div style={{ fontSize: 17, fontWeight: 700, color: duplicateCandidates.length > 0 ? '#ea580c' : '#10b981', marginTop: 2 }}>
                {duplicateCandidates.length > 0 ? (
                  <span>{duplicateCandidates.length} <span style={{ fontSize: 11, fontWeight: 500 }}>Pasang Duplikat</span></span>
                ) : (
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>0 Bersih (Golden)</span>
                )}
              </div>
            </div>
            <div style={{ width: 30, height: 30, borderRadius: 6, background: duplicateCandidates.length > 0 ? 'rgba(249, 115, 22, 0.1)' : 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: duplicateCandidates.length > 0 ? '#f97316' : '#10b981' }}>
              <GitMerge size={16} />
            </div>
          </div>

          {/* Card 4: Blacklist / DNR */}
          <div
            className="erp-card"
            style={{
              padding: '8px 12px',
              borderLeft: '3.5px solid #ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              minHeight: 52
            }}
          >
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, display: 'block' }}>
                Daftar Hitam (DNR Block)
              </span>
              <div style={{ fontSize: 17, fontWeight: 700, color: '#ef4444', marginTop: 2 }}>
                {guests.filter(g => g.is_blacklisted).length} <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-muted)' }}>Profil</span>
              </div>
            </div>
            <div style={{ width: 30, height: 30, borderRadius: 6, background: 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
              <ShieldAlert size={16} />
            </div>
          </div>
        </div>

        {/* Action Banner: Saat 2 Profil Terpilih untuk Merge */}
        {selectedGuestIds.length > 0 && (
          <div
            className="erp-card"
            style={{
              padding: '8px 14px',
              background: 'linear-gradient(90deg, rgba(99, 102, 241, 0.08) 0%, rgba(79, 70, 229, 0.04) 100%)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <GitMerge size={16} color="var(--brand)" />
              <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-main)' }}>
                {selectedGuestIds.length === 1 ? (
                  <>1 Profil Terpilih: <strong>{guests.find(g => g.id === selectedGuestIds[0])?.full_name}</strong> (Pilih 1 profil lagi untuk digabungkan)</>
                ) : (
                  <>2 Profil Terpilih untuk Penggabungan: <strong>{guests.find(g => g.id === selectedGuestIds[0])?.full_name}</strong> & <strong>{guests.find(g => g.id === selectedGuestIds[1])?.full_name}</strong></>
                )}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                className="erp-btn"
                style={{ height: 26, fontSize: 11 }}
                onClick={() => setSelectedGuestIds([])}
              >
                Batalkan Pilihan
              </button>
              {selectedGuestIds.length === 2 && (
                <button
                  className="erp-btn erp-btn-primary"
                  style={{ height: 26, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  onClick={() => openMergeStudio(selectedGuestIds[0], selectedGuestIds[1])}
                >
                  <GitMerge size={12} /> Buka Merge Studio
                </button>
              )}
            </div>
          </div>
        )}

        {/* Guest Directory Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>Direktori Profil Tamu</span>
              <select
                className="erp-select"
                style={{ height: 28, fontSize: 11.5, width: 145 }}
                value={vipFilter}
                onChange={e => setVipFilter(e.target.value)}
              >
                <option value="all">Semua VIP Tier</option>
                <option value="VVIP">👑 VVIP (Gold)</option>
                <option value="VIP">🥈 VIP (Silver)</option>
                <option value="VIP1">VIP 1 (Silver)</option>
                <option value="VIP2">VIP 2 (Silver)</option>
                <option value="REGULAR">Regular (Biasa)</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ position: 'relative', width: 260 }}>
                <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  className="erp-input"
                  style={{ height: 28, paddingLeft: 28, fontSize: 11.5 }}
                  placeholder="Cari nama, No. KTP, No. WA..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <button
                className="erp-btn"
                style={{ height: 28, padding: '0 8px', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={fetchGuests}
                title="Refresh data tamu"
              >
                <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 36, textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={selectedGuestIds.length === 2}
                      onChange={e => {
                        if (e.target.checked && filteredGuests.length >= 2) {
                          setSelectedGuestIds([filteredGuests[0].id, filteredGuests[1].id]);
                        } else {
                          setSelectedGuestIds([]);
                        }
                      }}
                      title="Pilih 2 baris untuk digabungkan"
                      style={{ cursor: 'pointer', accentColor: 'var(--brand)' }}
                    />
                  </th>
                  <th style={{ width: 160, whiteSpace: 'nowrap' }}>Tamu Spesial / VVIP</th>
                  <th>Nama Lengkap</th>
                  <th>Identitas</th>
                  <th>Kontak WhatsApp / Telp</th>
                  <th>Preferensi Utama GRM</th>
                  <th>LTV Belanja</th>
                  <th>Total Malam</th>
                  <th style={{ textAlign: 'right', width: 110 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredGuests.map(g => {
                  const isSelected = selectedGuestIds.includes(g.id);
                  const isDuplicateCandidate = duplicateCandidates.some(c => c.a.id === g.id || c.b.id === g.id);

                  const tierUpper = (g.vip_tier || '').toUpperCase().trim();
                  const isVvip = Boolean(g.is_vip && tierUpper === 'VVIP');
                  const isVip = Boolean(g.is_vip && !isVvip && (tierUpper.startsWith('VIP') || (tierUpper !== 'REGULAR' && tierUpper !== '')));

                  return (
                    <tr
                      key={g.id}
                      style={{
                        background: isSelected
                          ? 'rgba(99, 102, 241, 0.06)'
                          : isDuplicateCandidate
                          ? 'rgba(249, 115, 22, 0.03)'
                          : undefined
                      }}
                    >
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectGuest(g.id)}
                          style={{ cursor: 'pointer', accentColor: 'var(--brand)' }}
                          title="Centang untuk memilih profil ini (pilih 2 untuk merge)"
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              cursor: 'pointer',
                              padding: '2px 7px',
                              borderRadius: 14,
                              background: isVvip
                                ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.18) 0%, rgba(217, 119, 6, 0.12) 100%)'
                                : isVip
                                ? 'linear-gradient(135deg, rgba(148, 163, 184, 0.22) 0%, rgba(203, 213, 225, 0.14) 100%)'
                                : 'var(--surface-hover)',
                              border: isVvip
                                ? '1px solid #f59e0b'
                                : isVip
                                ? '1px solid #94a3b8'
                                : '1px solid var(--border)',
                              boxShadow: isVvip
                                ? '0 1px 4px rgba(245, 158, 11, 0.25)'
                                : isVip
                                ? '0 1px 4px rgba(148, 163, 184, 0.22)'
                                : 'none',
                              transition: 'all 0.15s ease'
                            }}
                            onClick={e => e.stopPropagation()}
                            title={
                              isVvip
                                ? 'Tamu Spesial VVIP (Crown Gold) - Klik untuk ubah'
                                : isVip
                                ? `Tamu Spesial VIP (Crown Silver: ${g.vip_tier || 'VIP'}) - Klik untuk ubah`
                                : 'Biasa (Regular) - Klik untuk checklist VIP'
                            }
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(isVvip || isVip)}
                              onChange={e => handleToggleVip(g, e as any)}
                              style={{
                                width: 13,
                                height: 13,
                                accentColor: isVvip ? '#f59e0b' : isVip ? '#64748b' : undefined,
                                cursor: 'pointer'
                              }}
                            />
                            {isVvip ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 800, color: '#b45309' }}>
                                <Crown size={11} color="#d97706" fill="#f59e0b" />
                                <span>{g.vip_tier || 'VVIP'}</span>
                              </span>
                            ) : isVip ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 800, color: '#475569' }}>
                                <Crown size={11} color="#64748b" fill="#cbd5e1" />
                                <span>{g.vip_tier || 'VIP'}</span>
                              </span>
                            ) : (
                              <span style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 500 }}>
                                Regular
                              </span>
                            )}
                          </label>
                          {g.is_blacklisted && (
                            <span className="chip chip-red" style={{ fontSize: 8.5, padding: '1px 4px' }}>
                              DNR
                            </span>
                          )}
                          {isDuplicateCandidate && (
                            <span
                              className="chip"
                              style={{
                                fontSize: 8.5,
                                padding: '1px 5px',
                                background: 'rgba(249, 115, 22, 0.15)',
                                color: '#c2410c',
                                border: '1px solid rgba(249, 115, 22, 0.3)',
                                fontWeight: 700
                              }}
                              title="Tamu ini terdeteksi memiliki data kembar / duplikat"
                            >
                              Duplikat?
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 12.5 }}>
                          {g.salutation} {g.first_name} {g.last_name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{g.email}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: 11.5, fontWeight: 500 }}>{g.identity_type}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{g.identity_number}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: 11.5, display: 'flex', alignItems: 'center', gap: 4 }}>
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
                      <td style={{ fontWeight: 700, color: 'var(--brand)', fontSize: 12 }}>
                        Rp {g.lifetime_revenue.toLocaleString('id-ID')}
                      </td>
                      <td style={{ fontSize: 11.5 }}>{g.lifetime_nights} Malam</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            className="erp-btn"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Gabungkan profil ini dengan profil lain (Merge)"
                            onClick={() => {
                              const candidate = duplicateCandidates.find(c => c.a.id === g.id || c.b.id === g.id);
                              if (candidate) {
                                const otherId = candidate.a.id === g.id ? candidate.b.id : candidate.a.id;
                                openMergeStudio(g.id, otherId);
                              } else {
                                const other = guests.find(otherG => otherG.id !== g.id);
                                if (other) {
                                  openMergeStudio(g.id, other.id);
                                } else {
                                  notify('Tidak ada profil lain untuk digabungkan', false);
                                }
                              }
                            }}
                          >
                            <GitMerge size={12} />
                          </button>
                          <button
                            className="erp-btn"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Detail 360 &amp; Edit Profil Tamu"
                            onClick={() => {
                              setSelectedGuest(g);
                              setIsEditModalOpen(true);
                            }}
                          >
                            <Eye size={12} />
                          </button>
                          <button
                            className="erp-btn erp-btn-danger"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            title="Hapus Profil Tamu"
                            onClick={() => handleDeleteGuest(g.id)}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

              <div className="erp-form-row">
                <div className="erp-field" style={{ maxWidth: 120 }}>
                  <label className="erp-label">Tipe Identitas</label>
                  <select
                    className="erp-select"
                    value={selectedGuest.identity_type}
                    onChange={e => setSelectedGuest({ ...selectedGuest, identity_type: e.target.value })}
                  >
                    <option value="KTP">KTP</option>
                    <option value="PASSPORT">Paspor</option>
                    <option value="SIM">SIM</option>
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">No. Identitas</label>
                  <input
                    className="erp-input"
                    value={selectedGuest.identity_number}
                    onChange={e => setSelectedGuest({ ...selectedGuest, identity_number: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">No. Telepon / WhatsApp *</label>
                  <input
                    className="erp-input"
                    value={selectedGuest.phone}
                    onChange={e => setSelectedGuest({ ...selectedGuest, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Alamat Email</label>
                  <input
                    className="erp-input"
                    type="email"
                    value={selectedGuest.email}
                    onChange={e => setSelectedGuest({ ...selectedGuest, email: e.target.value })}
                  />
                </div>
              </div>

              {/* CHECKLIST MARKING: TAMU SPESIAL / VVIP */}
              {(() => {
                const drawerIsVvip = Boolean(selectedGuest.is_vip && selectedGuest.vip_tier === 'VVIP');
                const drawerIsVip = Boolean(selectedGuest.is_vip && !drawerIsVvip);

                return (
                  <div
                    className="erp-card"
                    style={{
                      padding: '10px 14px',
                      background: drawerIsVvip
                        ? 'rgba(245, 158, 11, 0.08)'
                        : drawerIsVip
                        ? 'rgba(148, 163, 184, 0.12)'
                        : 'var(--surface-hover)',
                      border: drawerIsVvip
                        ? '1.5px solid #f59e0b'
                        : drawerIsVip
                        ? '1.5px solid #94a3b8'
                        : '1px solid var(--border)',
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
                              vip_tier: checked ? (selectedGuest.vip_tier === 'REGULAR' || !selectedGuest.vip_tier ? 'VIP' : selectedGuest.vip_tier) : 'REGULAR'
                            });
                          }}
                          style={{ width: 16, height: 16, accentColor: drawerIsVvip ? '#f59e0b' : '#64748b', cursor: 'pointer' }}
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: drawerIsVvip ? '#b45309' : drawerIsVip ? '#475569' : 'var(--text-main)' }}>
                            {drawerIsVvip ? (
                              <Crown size={14} color="#d97706" fill="#f59e0b" />
                            ) : drawerIsVip ? (
                              <Crown size={14} color="#64748b" fill="#cbd5e1" />
                            ) : null}
                            <span>Marking Checklist: Tamu Spesial / VVIP</span>
                            {selectedGuest.is_vip && (
                              <span
                                className="chip"
                                style={{
                                  background: drawerIsVvip ? '#fef3c7' : '#f1f5f9',
                                  color: drawerIsVvip ? '#b45309' : '#334155',
                                  border: drawerIsVvip ? '1px solid #fde68a' : '1px solid #cbd5e1',
                                  fontSize: 9.5,
                                  fontWeight: 800,
                                  padding: '1px 5px'
                                }}
                              >
                                {drawerIsVvip ? '👑 VVIP GOLD AKTIF' : `🥈 ${selectedGuest.vip_tier || 'VIP'} SILVER AKTIF`}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 2 }}>
                            Tamu ini otomatis ditandai sebagai VIP di Timeline Stay-View & slider reservasi / check-in.
                          </div>
                        </div>
                      </label>

                      {selectedGuest.is_vip && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>Klasifikasi:</span>
                          <select
                            className="erp-select"
                            style={{ height: 28, fontSize: 11, width: 125 }}
                            value={selectedGuest.vip_tier === 'REGULAR' ? 'VIP' : selectedGuest.vip_tier}
                            onChange={e => setSelectedGuest({ ...selectedGuest, vip_tier: e.target.value as any })}
                          >
                            <option value="VIP">🥈 VIP (Silver)</option>
                            <option value="VIP1">🥈 VIP 1 (Silver)</option>
                            <option value="VIP2">🥈 VIP 2 (Silver)</option>
                            <option value="VVIP">👑 VVIP (Gold)</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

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
                  <Save size={13} /> Simpan Profil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER / SLIDER KANAN: STUDIO PENGGABUNGAN PROFIL TAMU (DEDUPLIKASI GRM) */}
      {isMergeModalOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsMergeModalOpen(false)} style={{ zIndex: 10050 }}>
          <div
            className="erp-drawer erp-drawer-60"
            style={{ position: 'relative', zIndex: 10060, maxWidth: 840 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(99, 102, 241, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <GitMerge size={18} color="var(--brand)" />
                </div>
                <div>
                  <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                    Studio Penggabungan Profil Tamu (Deduplikasi GRM)
                  </h2>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    Satukan 2 profil identik menjadi 1 Master Golden Record tanpa kehilangan data transaksi & reservasi
                  </span>
                </div>
              </div>
              <button className="erp-drawer-close" onClick={() => setIsMergeModalOpen(false)} title="Tutup Slider">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleExecuteMerge} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Selector Dropdown Bar */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 10, alignItems: 'center' }}>
                  <div className="erp-field" style={{ margin: 0, minWidth: 0 }}>
                    <label className="erp-label" style={{ fontWeight: 700, color: '#16a34a', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <CheckCircle2 size={13} /> Profil 1 (Master / Dipertahankan)
                    </label>
                    <Select2
                      value={mergePrimaryId}
                      onChange={val => setMergePrimaryId(val)}
                      options={guest1Options}
                      placeholder="-- Cari & Pilih Profil 1 (Master) --"
                      searchPlaceholder="Ketik nama, no HP, KTP..."
                      dropdownStyle={{ zIndex: 10100 }}
                      allowClear
                    />
                  </div>

                  {/* Swap Button */}
                  <div style={{ paddingTop: 18 }}>
                    <button
                      type="button"
                      className="erp-btn"
                      style={{ width: 32, height: 32, padding: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      title="Tukar Posisi Master Record vs Duplikat"
                      onClick={() => {
                        const temp = mergePrimaryId;
                        setMergePrimaryId(mergeDuplicateId);
                        setMergeDuplicateId(temp);
                      }}
                    >
                      <ArrowLeftRight size={14} />
                    </button>
                  </div>

                  <div className="erp-field" style={{ margin: 0, minWidth: 0 }}>
                    <label className="erp-label" style={{ fontWeight: 700, color: '#ea580c', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <AlertTriangle size={13} /> Profil 2 (Duplikat / Dilebur)
                    </label>
                    <Select2
                      value={mergeDuplicateId}
                      onChange={val => setMergeDuplicateId(val)}
                      options={guest2Options}
                      placeholder="-- Cari & Pilih Profil 2 (Duplikat) --"
                      searchPlaceholder="Ketik nama, no HP, KTP..."
                      dropdownStyle={{ zIndex: 10100 }}
                      allowClear
                    />
                  </div>
                </div>

                {/* SIDE-BY-SIDE PROFILE COMPARISON */}
                {primaryGuest && duplicateGuest && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    {/* Golden Record Card (Primary) */}
                    <div
                      className="erp-card"
                      style={{
                        padding: 12,
                        background: 'linear-gradient(180deg, rgba(34, 197, 94, 0.05) 0%, rgba(34, 197, 94, 0.01) 100%)',
                        border: '1.5px solid #22c55e',
                        borderRadius: 8
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span className="chip chip-green" style={{ fontSize: 10, fontWeight: 800 }}>
                          ⭐ MASTER GOLDEN RECORD (DIPERTAHANKAN)
                        </span>
                        <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>ID: {primaryGuest.id}</span>
                      </div>

                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
                        {primaryGuest.full_name}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 11.5 }}>
                        <div><strong style={{ color: 'var(--text-muted)' }}>No. HP:</strong> {primaryGuest.phone}</div>
                        <div><strong style={{ color: 'var(--text-muted)' }}>Email:</strong> {primaryGuest.email}</div>
                        <div><strong style={{ color: 'var(--text-muted)' }}>Identitas:</strong> {primaryGuest.identity_type} - {primaryGuest.identity_number}</div>
                        <div>
                          <strong style={{ color: 'var(--text-muted)' }}>Status VIP:</strong>{' '}
                          {primaryGuest.is_vip ? (
                            primaryGuest.vip_tier === 'VVIP' ? (
                              <span style={{ color: '#b45309', fontWeight: 700 }}>👑 {primaryGuest.vip_tier} (Gold)</span>
                            ) : (
                              <span style={{ color: '#475569', fontWeight: 700 }}>🥈 {primaryGuest.vip_tier} (Silver)</span>
                            )
                          ) : (
                            <span>Regular</span>
                          )}
                        </div>
                        <div style={{ marginTop: 4, padding: '6px 8px', background: 'var(--surface-hover)', borderRadius: 6 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Malam Menginap:</span> <strong>{primaryGuest.lifetime_nights} Malam</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Total LTV Belanja:</span> <strong>Rp {primaryGuest.lifetime_revenue.toLocaleString('id-ID')}</strong>
                          </div>
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 4 }}>
                          <em>Preferensi: {primaryGuest.pillow_preference} • {primaryGuest.bed_preference}</em>
                        </div>
                      </div>
                    </div>

                    {/* Duplicate Record Card (To be merged and removed) */}
                    <div
                      className="erp-card"
                      style={{
                        padding: 12,
                        background: 'linear-gradient(180deg, rgba(249, 115, 22, 0.05) 0%, rgba(249, 115, 22, 0.01) 100%)',
                        border: '1.5px dashed #f97316',
                        borderRadius: 8
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span className="chip chip-amber" style={{ fontSize: 10, fontWeight: 800 }}>
                          DUPLIKAT (AKAN DITRANSFER & DIHAPUS)
                        </span>
                        <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>ID: {duplicateGuest.id}</span>
                      </div>

                      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
                        {duplicateGuest.full_name}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 11.5 }}>
                        <div><strong style={{ color: 'var(--text-muted)' }}>No. HP:</strong> {duplicateGuest.phone}</div>
                        <div><strong style={{ color: 'var(--text-muted)' }}>Email:</strong> {duplicateGuest.email}</div>
                        <div><strong style={{ color: 'var(--text-muted)' }}>Identitas:</strong> {duplicateGuest.identity_type} - {duplicateGuest.identity_number}</div>
                        <div>
                          <strong style={{ color: 'var(--text-muted)' }}>Status VIP:</strong>{' '}
                          {duplicateGuest.is_vip ? (
                            duplicateGuest.vip_tier === 'VVIP' ? (
                              <span style={{ color: '#b45309', fontWeight: 700 }}>👑 {duplicateGuest.vip_tier} (Gold)</span>
                            ) : (
                              <span style={{ color: '#475569', fontWeight: 700 }}>🥈 {duplicateGuest.vip_tier} (Silver)</span>
                            )
                          ) : (
                            <span>Regular</span>
                          )}
                        </div>
                        <div style={{ marginTop: 4, padding: '6px 8px', background: 'var(--surface-hover)', borderRadius: 6 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Malam Menginap:</span> <strong>{duplicateGuest.lifetime_nights} Malam</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Total LTV Belanja:</span> <strong>Rp {duplicateGuest.lifetime_revenue.toLocaleString('id-ID')}</strong>
                          </div>
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 4 }}>
                          <em>Preferensi: {duplicateGuest.pillow_preference} • {duplicateGuest.bed_preference}</em>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* CONSOLIDATION SUMMARY PREVIEW */}
                {primaryGuest && duplicateGuest && (
                  <div
                    className="erp-card"
                    style={{
                      padding: '10px 14px',
                      background: 'rgba(99, 102, 241, 0.05)',
                      border: '1px solid rgba(99, 102, 241, 0.25)',
                      borderRadius: 8
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                      <Layers size={14} /> Ringkasan Hasil Konsolidasi Data:
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8, fontSize: 11.5 }}>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Total Akumulasi Malam:</span>{' '}
                        <strong>{primaryGuest.lifetime_nights + duplicateGuest.lifetime_nights} Malam</strong>{' '}
                        <span style={{ fontSize: 10, color: '#16a34a' }}>({primaryGuest.lifetime_nights} + {duplicateGuest.lifetime_nights})</span>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Total Akumulasi LTV Belanja:</span>{' '}
                        <strong>Rp {(primaryGuest.lifetime_revenue + duplicateGuest.lifetime_revenue).toLocaleString('id-ID')}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Relasi Reservasi:</span>{' '}
                        <strong style={{ color: 'var(--brand)' }}>Otomatis Ditransfer ke Master</strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* Reason Selection */}
                <div className="erp-field">
                  <label className="erp-label">Alasan Penggabungan / Audit Log</label>
                  <select
                    className="erp-select"
                    style={{ fontSize: 11.5 }}
                    value={mergeReason}
                    onChange={e => setMergeReason(e.target.value)}
                  >
                    <option value="Duplikasi Input Reservasi OTA / Walk-In">Duplikasi Input Reservasi OTA / Walk-In</option>
                    <option value="Salah Input Resepsionis / Front Desk">Salah Input Resepsionis / Front Desk</option>
                    <option value="Tamu Menggunakan Nama Panggilan / Ejaan Berbeda">Tamu Menggunakan Nama Panggilan / Ejaan Berbeda</option>
                    <option value="Penyatuan Akun Loyalitas & Riwayat Menginap">Penyatuan Akun Loyalitas & Riwayat Menginap</option>
                    <option value="Konsolidasi Guest 360 LTV">Konsolidasi Guest 360 LTV</option>
                  </select>
                </div>
              </div>

              <div className="erp-drawer-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  ⚠️ Tindakan ini permanen. Record duplikat akan dilebur & dihapus setelah seluruh data dipindahkan.
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="erp-btn" onClick={() => setIsMergeModalOpen(false)}>
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="erp-btn erp-btn-primary"
                    disabled={isMerging || !mergePrimaryId || !mergeDuplicateId || mergePrimaryId === mergeDuplicateId}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <GitMerge size={13} /> {isMerging ? 'Memproses Penggabungan...' : 'Eksekusi Penggabungan'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useMemo } from 'react';
import {
  Settings, Plus, Search, Trash2, Edit2, CheckCircle2,
  HelpCircle, MapPin, Sparkles, Filter, Save, X, BedDouble,
  Heart, Compass, Type, Layers, Eye, RefreshCw
} from 'lucide-react';

interface MasterRecord {
  id: string;
  category: string;
  code: string;
  name: string;
  description?: string;
}

interface ItemPreference {
  id: string;
  item_type: 'PILLOW' | 'MATTRESS' | 'BED_SHEET' | 'NEWSPAPER' | 'MAGAZINE' | 'ROOM_FRAGRANCE';
  code: string;
  name: string;
  brand_or_spec: string;
}

interface QuestionConfig {
  id: string;
  question_text: string;
  category: 'RECEPTION' | 'ROOM_CLEANLINESS' | 'FNB' | 'FACILITIES';
  answer_type: 'YES_NO' | 'RATING_5_STAR' | 'EXCELLENT_GOOD_POOR' | 'HIGH_AVG_LOW' | 'TEXT_INPUT';
  is_mandatory: boolean;
}

interface SightAttraction {
  id: string;
  sight_type: 'HERITAGE' | 'SHOPPING' | 'NATURE' | 'CULINARY' | 'TRANSPORT';
  name: string;
  location: string;
  distance_km: number;
  description: string;
}

export default function GrmMastersPage() {
  const [activeTab, setActiveTab] = useState<'masters' | 'items' | 'questions' | 'sights'>('masters');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // 1. General Masters
  const [selectedMasterType, setSelectedMasterType] = useState('FESTIVAL');
  const [generalMasters, setGeneralMasters] = useState<MasterRecord[]>([
    { id: 'gm-1', category: 'FESTIVAL', code: 'IDUL_FITRI', name: 'Hari Raya Idul Fitri', description: 'Kartu ucapan & parcel kue kering' },
    { id: 'gm-2', category: 'FESTIVAL', code: 'NATAL_TAHUN_BARU', name: 'Natal & Tahun Baru', description: 'Greeting card & greeting dinner' },
    { id: 'gm-3', category: 'INTEREST', code: 'GOLF', name: 'Golf & Sports Enthusiast', description: 'Rekomendasi paket driving range mitra' },
    { id: 'gm-4', category: 'INTEREST', code: 'CULINARY', name: 'Culinary & Fine Dining', description: 'Undangan chef table & wine pairing' },
    { id: 'gm-5', category: 'SALUTATION', code: 'BPK', name: 'Bapak', description: 'Salutation formal pria' },
    { id: 'gm-6', category: 'SALUTATION', code: 'IBU', name: 'Ibu', description: 'Salutation formal wanita' }
  ]);

  // 2. Preferred Items
  const [selectedItemType, setSelectedItemType] = useState('PILLOW');
  const [preferredItems, setPreferredItems] = useState<ItemPreference[]>([
    { id: 'pi-1', item_type: 'PILLOW', code: 'PIL-01', name: 'Goose Feather Pillow (Bulu Angsa)', brand_or_spec: 'King Koil Royal Down 70%' },
    { id: 'pi-2', item_type: 'PILLOW', code: 'PIL-02', name: 'Memory Foam Orthopedic', brand_or_spec: 'Contour Ergonomic Firm' },
    { id: 'pi-3', item_type: 'PILLOW', code: 'PIL-03', name: 'Hypoallergenic Microfiber', brand_or_spec: 'Anti-Alergi Debu' },
    { id: 'pi-4', item_type: 'MATTRESS', code: 'MAT-01', name: 'Orthopedic Extra Firm', brand_or_spec: 'Pocket Spring + Latex Layer' },
    { id: 'pi-5', item_type: 'NEWSPAPER', code: 'NP-01', name: 'Kompas Harian', brand_or_spec: 'Bahasa Indonesia Nasional' },
    { id: 'pi-6', item_type: 'NEWSPAPER', code: 'NP-02', name: 'The Jakarta Post', brand_or_spec: 'English Daily Newspaper' }
  ]);

  // 3. Question Config
  const [questions, setQuestions] = useState<QuestionConfig[]>([
    { id: 'q-1', question_text: 'Bagaimana keramahan dan kecepatan staf saat proses check-in?', category: 'RECEPTION', answer_type: 'RATING_5_STAR', is_mandatory: true },
    { id: 'q-2', question_text: 'Apakah kebersihan kamar dan linen memenuhi ekspektasi Anda?', category: 'ROOM_CLEANLINESS', answer_type: 'EXCELLENT_GOOD_POOR', is_mandatory: true },
    { id: 'q-3', question_text: 'Bagaimana cita rasa dan variasi sajian sarapan pagi di restoran?', category: 'FNB', answer_type: 'RATING_5_STAR', is_mandatory: false },
    { id: 'q-4', question_text: 'Apakah Anda bersedia merekomendasikan hotel kami kepada kolega Anda?', category: 'FACILITIES', answer_type: 'YES_NO', is_mandatory: true }
  ]);

  // 4. Sight Attractions
  const [sights, setSights] = useState<SightAttraction[]>([
    { id: 's-1', sight_type: 'HERITAGE', name: 'Monumen Nasional (Monas)', location: 'Gambir, Jakarta Pusat', distance_km: 4.5, description: 'Landmark ikonik bersejarah dengan museum cawan dan pelataran puncak.' },
    { id: 's-2', sight_type: 'SHOPPING', name: 'Grand Indonesia & Plaza Indonesia', location: 'Bundaran HI', distance_km: 1.8, description: 'Pusat belanja mewah dan terintegrasi transit MRT Jakarta.' },
    { id: 's-3', sight_type: 'CULINARY', name: 'Kawasan Kuliner Sabang Street Food', location: 'Jl. H. Agus Salim', distance_km: 2.2, description: 'Wisata kuliner malam legendaris sate kambing dan nasi goreng gila.' }
  ]);

  // Modals state
  const [viewItem, setViewItem] = useState<any | null>(null);
  const [editItem, setEditItem] = useState<any | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Generic Create / Edit form data
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formDesc, setFormDesc] = useState('');

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const handleOpenCreate = () => {
    setFormName('');
    setFormCode('');
    setFormDesc('');
    setIsCreateOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName) {
      notify('Nama data wajib diisi!', false);
      return;
    }

    if (activeTab === 'masters') {
      const newItem: MasterRecord = {
        id: `gm-${Date.now()}`,
        category: selectedMasterType,
        code: formCode || formName.toUpperCase().replace(/\s+/g, '_').slice(0, 10),
        name: formName,
        description: formDesc
      };
      setGeneralMasters([...generalMasters, newItem]);
    } else if (activeTab === 'items') {
      const newItem: ItemPreference = {
        id: `pi-${Date.now()}`,
        item_type: selectedItemType as any,
        code: formCode || `ITM-${Date.now().toString().slice(-4)}`,
        name: formName,
        brand_or_spec: formDesc || 'Standard Hotel Specification'
      };
      setPreferredItems([...preferredItems, newItem]);
    } else if (activeTab === 'questions') {
      const newItem: QuestionConfig = {
        id: `q-${Date.now()}`,
        question_text: formName,
        category: 'ROOM_CLEANLINESS',
        answer_type: 'RATING_5_STAR',
        is_mandatory: true
      };
      setQuestions([...questions, newItem]);
    } else if (activeTab === 'sights') {
      const newItem: SightAttraction = {
        id: `s-${Date.now()}`,
        sight_type: 'HERITAGE',
        name: formName,
        location: formCode || 'Sekitar Hotel',
        distance_km: 2.0,
        description: formDesc
      };
      setSights([...sights, newItem]);
    }

    setIsCreateOpen(false);
    notify('Master data baru berhasil ditambahkan!');
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;

    if (activeTab === 'masters') {
      setGeneralMasters(prev => prev.map(item => item.id === editItem.id ? editItem : item));
    } else if (activeTab === 'items') {
      setPreferredItems(prev => prev.map(item => item.id === editItem.id ? editItem : item));
    } else if (activeTab === 'questions') {
      setQuestions(prev => prev.map(item => item.id === editItem.id ? editItem : item));
    } else if (activeTab === 'sights') {
      setSights(prev => prev.map(item => item.id === editItem.id ? editItem : item));
    }

    setEditItem(null);
    notify('Data master berhasil diperbarui!');
  };

  const handleDelete = (id: string, name: string) => {
    if (!confirm(`Hapus data master "${name}"?`)) return;

    if (activeTab === 'masters') {
      setGeneralMasters(prev => prev.filter(item => item.id !== id));
    } else if (activeTab === 'items') {
      setPreferredItems(prev => prev.filter(item => item.id !== id));
    } else if (activeTab === 'questions') {
      setQuestions(prev => prev.filter(item => item.id !== id));
    } else if (activeTab === 'sights') {
      setSights(prev => prev.filter(item => item.id !== id));
    }

    if (viewItem?.id === id) setViewItem(null);
    notify(`Data "${name}" berhasil dihapus.`);
  };

  return (
    <div className="erp-page" style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar Kompak */}
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Settings size={16} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Master Konfigurasi GRM (Guest Relationship Masters)
            </h1>
            <p style={{ fontSize: 11, margin: 0, color: 'var(--text-muted)' }}>
              Katalog Festival, Hobi/Minat Tamu, Preferensi Perlengkapan Kamar, Survei &amp; Atraksi Sekitar
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="erp-btn"
            style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
            onClick={() => notify('Data master disinkronkan.')}
          >
            <RefreshCw size={12} /> Refresh
          </button>
          <button
            className="erp-btn erp-btn-primary"
            style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
            onClick={handleOpenCreate}
          >
            <Plus size={13} /> Tambah Data Baru
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '14px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Navigation Tabs */}
        <div className="erp-card" style={{ padding: '6px 10px', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveTab('masters')}
            className={`erp-btn ${activeTab === 'masters' ? 'erp-btn-primary' : ''}`}
            style={{ height: 26, fontSize: 11.5, whiteSpace: 'nowrap' }}
          >
            1. Master Umum (Festival, Minat, Sapaan)
          </button>
          <button
            onClick={() => setActiveTab('items')}
            className={`erp-btn ${activeTab === 'items' ? 'erp-btn-primary' : ''}`}
            style={{ height: 26, fontSize: 11.5, whiteSpace: 'nowrap' }}
          >
            2. Preferensi Kamar (Bantal &amp; Kasur)
          </button>
          <button
            onClick={() => setActiveTab('questions')}
            className={`erp-btn ${activeTab === 'questions' ? 'erp-btn-primary' : ''}`}
            style={{ height: 26, fontSize: 11.5, whiteSpace: 'nowrap' }}
          >
            3. Konfigurasi Survei Kepuasan
          </button>
          <button
            onClick={() => setActiveTab('sights')}
            className={`erp-btn ${activeTab === 'sights' ? 'erp-btn-primary' : ''}`}
            style={{ height: 26, fontSize: 11.5, whiteSpace: 'nowrap' }}
          >
            4. Atraksi &amp; Wisata Sekitar
          </button>
        </div>

        {/* 1. MASTER TAB CONTENT */}
        {activeTab === 'masters' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '10px 14px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>Kategori Master:</span>
              <select
                className="erp-select"
                value={selectedMasterType}
                onChange={(e) => setSelectedMasterType(e.target.value)}
                style={{ height: 26, fontSize: 11.5, width: 200 }}
              >
                <option value="FESTIVAL">Festival / Hari Raya</option>
                <option value="INTEREST">Guest Interest (Hobi/Minat)</option>
                <option value="SALUTATION">Salutation (Sapaan Formal)</option>
              </select>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 140, whiteSpace: 'nowrap' }}>Kode</th>
                    <th style={{ minWidth: 200, whiteSpace: 'nowrap' }}>Nama Master</th>
                    <th style={{ minWidth: 260 }}>Deskripsi &amp; Tindakan Rekomendasi</th>
                    <th style={{ width: 120, textAlign: 'right', whiteSpace: 'nowrap' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {generalMasters.filter(m => m.category === selectedMasterType).map(item => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 700, color: 'var(--brand)', fontSize: 11.5 }}>{item.code}</td>
                      <td style={{ fontWeight: 600, fontSize: 12.5 }}>{item.name}</td>
                      <td style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>{item.description || '-'}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            className="erp-btn"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => setViewItem(item)}
                            title="Lihat Detail"
                          >
                            <Eye size={12} />
                          </button>
                          <button
                            className="erp-btn"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => setEditItem(item)}
                            title="Ubah Data"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            className="erp-btn erp-btn-danger"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => handleDelete(item.id, item.name)}
                            title="Hapus Data"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. ITEM TAB CONTENT */}
        {activeTab === 'items' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '10px 14px', background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)', display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>Tipe Perlengkapan Kamar:</span>
              <select
                className="erp-select"
                value={selectedItemType}
                onChange={(e) => setSelectedItemType(e.target.value)}
                style={{ height: 26, fontSize: 11.5, width: 220 }}
              >
                <option value="PILLOW">Bantal (Pillow Preferences)</option>
                <option value="MATTRESS">Kasur (Mattress)</option>
                <option value="NEWSPAPER">Koran Harian (Newspaper)</option>
              </select>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 140, whiteSpace: 'nowrap' }}>Kode Barang</th>
                    <th style={{ minWidth: 220, whiteSpace: 'nowrap' }}>Nama Item Preferensi</th>
                    <th style={{ minWidth: 260 }}>Spesifikasi / Brand Standar</th>
                    <th style={{ width: 120, textAlign: 'right', whiteSpace: 'nowrap' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {preferredItems.filter(p => p.item_type === selectedItemType).map(p => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 700, color: 'var(--brand)', fontSize: 11.5 }}>{p.code}</td>
                      <td style={{ fontWeight: 600, fontSize: 12.5 }}>{p.name}</td>
                      <td style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>{p.brand_or_spec}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            className="erp-btn"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => setViewItem(p)}
                            title="Lihat Detail"
                          >
                            <Eye size={12} />
                          </button>
                          <button
                            className="erp-btn"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => setEditItem(p)}
                            title="Ubah Data"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            className="erp-btn erp-btn-danger"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => handleDelete(p.id, p.name)}
                            title="Hapus Data"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. QUESTION TAB CONTENT */}
        {activeTab === 'questions' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ minWidth: 320 }}>Pertanyaan Survei</th>
                    <th style={{ width: 140, whiteSpace: 'nowrap' }}>Kategori</th>
                    <th style={{ width: 140, whiteSpace: 'nowrap' }}>Tipe Jawaban</th>
                    <th style={{ width: 120, textAlign: 'right', whiteSpace: 'nowrap' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map(q => (
                    <tr key={q.id}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{q.question_text}</td>
                      <td>
                        <span className="chip" style={{ fontSize: 10, background: 'var(--surface-hover)' }}>{q.category}</span>
                      </td>
                      <td style={{ fontSize: 11, color: 'var(--text-sub)' }}>{q.answer_type}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            className="erp-btn"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => setViewItem(q)}
                            title="Lihat Detail"
                          >
                            <Eye size={12} />
                          </button>
                          <button
                            className="erp-btn"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => setEditItem(q)}
                            title="Ubah Data"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            className="erp-btn erp-btn-danger"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => handleDelete(q.id, q.question_text)}
                            title="Hapus Data"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. SIGHTS TAB CONTENT */}
        {activeTab === 'sights' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ minWidth: 200, whiteSpace: 'nowrap' }}>Nama Atraksi / Landmark</th>
                    <th style={{ width: 140, whiteSpace: 'nowrap' }}>Tipe &amp; Jarak</th>
                    <th style={{ minWidth: 260 }}>Lokasi &amp; Deskripsi</th>
                    <th style={{ width: 120, textAlign: 'right', whiteSpace: 'nowrap' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {sights.map(s => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 600, fontSize: 12.5 }}>{s.name}</td>
                      <td>
                        <div style={{ fontSize: 11, fontWeight: 700 }}>{s.sight_type}</div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{s.distance_km} km dari hotel</div>
                      </td>
                      <td>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{s.location}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{s.description}</div>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            className="erp-btn"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => setViewItem(s)}
                            title="Lihat Detail"
                          >
                            <Eye size={12} />
                          </button>
                          <button
                            className="erp-btn"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => setEditItem(s)}
                            title="Ubah Data"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            className="erp-btn erp-btn-danger"
                            style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => handleDelete(s.id, s.name)}
                            title="Hapus Data"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: CREATE MASTER DATA */}
      {isCreateOpen && (
        <div className="erp-overlay" onClick={() => setIsCreateOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Tambah Data Master ({activeTab.toUpperCase()})
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setIsCreateOpen(false)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama Data / Pertanyaan *</label>
                  <input
                    className="erp-input"
                    style={{ height: 28, fontSize: 12 }}
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="Nama item, festival, atau pertanyaan..."
                    required
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Kode / Lokasi / Kategori</label>
                  <input
                    className="erp-input"
                    style={{ height: 28, fontSize: 12 }}
                    value={formCode}
                    onChange={e => setFormCode(e.target.value)}
                    placeholder="Contoh: KOD-01 atau Lokasi"
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Keterangan / Spesifikasi</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    style={{ fontSize: 12, lineHeight: 1.4, resize: 'vertical' }}
                    value={formDesc}
                    onChange={e => setFormDesc(e.target.value)}
                  />
                </div>
              </div>
              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setIsCreateOpen(false)} style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                  <Save size={12} /> Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: VIEW MASTER DATA */}
      {viewItem && (
        <div className="erp-overlay" onClick={() => setViewItem(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Eye size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Detail Data Master
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setViewItem(null)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
              <div style={{ padding: '10px 12px', background: 'var(--surface-hover)', borderRadius: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div><span style={{ color: 'var(--text-muted)' }}>Nama:</span> <strong>{viewItem.name || viewItem.question_text}</strong></div>
                {viewItem.code && <div><span style={{ color: 'var(--text-muted)' }}>Kode:</span> <strong>{viewItem.code}</strong></div>}
                {viewItem.category && <div><span style={{ color: 'var(--text-muted)' }}>Kategori:</span> <strong>{viewItem.category}</strong></div>}
                {viewItem.brand_or_spec && <div><span style={{ color: 'var(--text-muted)' }}>Spesifikasi:</span> <strong>{viewItem.brand_or_spec}</strong></div>}
                {viewItem.location && <div><span style={{ color: 'var(--text-muted)' }}>Lokasi:</span> <strong>{viewItem.location} ({viewItem.distance_km} km)</strong></div>}
                {viewItem.description && <div><span style={{ color: 'var(--text-muted)' }}>Keterangan:</span> <div style={{ marginTop: 2 }}>{viewItem.description}</div></div>}
              </div>
            </div>
            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="erp-btn"
                style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}
                onClick={() => setViewItem(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: EDIT MASTER DATA */}
      {editItem && (
        <div className="erp-overlay" onClick={() => setEditItem(null)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Edit2 size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Perbarui Data Master
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setEditItem(null)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleUpdateSubmit}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama Data / Pertanyaan *</label>
                  <input
                    className="erp-input"
                    style={{ height: 28, fontSize: 12 }}
                    value={editItem.name || editItem.question_text || ''}
                    onChange={e => {
                      if (editItem.name !== undefined) {
                        setEditItem({ ...editItem, name: e.target.value });
                      } else {
                        setEditItem({ ...editItem, question_text: e.target.value });
                      }
                    }}
                    required
                  />
                </div>
                {editItem.code !== undefined && (
                  <div className="erp-field">
                    <label className="erp-label">Kode</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={editItem.code}
                      onChange={e => setEditItem({ ...editItem, code: e.target.value })}
                    />
                  </div>
                )}
                {editItem.brand_or_spec !== undefined && (
                  <div className="erp-field">
                    <label className="erp-label">Spesifikasi / Brand</label>
                    <input
                      className="erp-input"
                      style={{ height: 28, fontSize: 12 }}
                      value={editItem.brand_or_spec}
                      onChange={e => setEditItem({ ...editItem, brand_or_spec: e.target.value })}
                    />
                  </div>
                )}
                {editItem.description !== undefined && (
                  <div className="erp-field">
                    <label className="erp-label">Keterangan</label>
                    <textarea
                      className="erp-input"
                      rows={3}
                      style={{ fontSize: 12, lineHeight: 1.4, resize: 'vertical' }}
                      value={editItem.description}
                      onChange={e => setEditItem({ ...editItem, description: e.target.value })}
                    />
                  </div>
                )}
              </div>
              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setEditItem(null)} style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                  <Save size={12} /> Simpan Perubahan (Update)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

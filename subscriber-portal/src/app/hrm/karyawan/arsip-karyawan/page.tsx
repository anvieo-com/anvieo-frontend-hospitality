'use client';

import React, { useState, useEffect } from 'react';
import {
  Search, X, RotateCw, AlertCircle, User, MapPin, Phone,
  CreditCard, Globe, Shield, Building2, Briefcase, FileText,
  Activity, Award, ChevronLeft, ChevronRight, ChevronsLeft,
  ChevronsRight, Loader2, SlidersHorizontal
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import Select from '@/components/ThemedSelect';
import { usePerm } from '@/components/PermissionGate';
import styles from './arsip-karyawan.module.css';
import pd from '../personal-data/personal-data.module.css';
import LoadingOverlay from "@/components/LoadingOverlay";

interface Employee {
  id: string;
  emp_number: string;
  name: string;
  email: string;
  mobile: string;
  telephone?: string;
  birthday?: string;
  active: boolean;
  position_id?: string;
  id_organisasi?: string;
  id_wilayah?: string;
  id_cabang?: string;
  id_gudang?: string;
  joined_date: string;
  foto?: string;
  is_mobile_active?: boolean;
  gender?: string;
  born_place?: string;
  religion?: string;
  marital_status?: string;
  addr_street?: string;
  id_card?: string;
  npwp_no?: string;
  employment_status?: number | string;
  termination_id?: string;
  termination_date?: string;
  contract_expire?: string;
  passport_no?: string;
  passport_expire?: string;
}

interface MasterData {
  religions: any[];
  organisasi: any[];
  wilayah: any[];
  cabang: any[];
  gudang: any[];
  statusKaryawan: any[];
  banks: any[];
  asuransi: any[];
  pensionProviders: any[];
}

export default function ArsipKaryawanPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDetail, setShowDetail] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [activeMainTab, setActiveMainTab] = useState('utama');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const PAGE_SIZE = 20;

  const [filterOrg, setFilterOrg] = useState('');
  const [filterWilayah, setFilterWilayah] = useState('');
  const [filterCabang, setFilterCabang] = useState('');
  const [filterGudang, setFilterGudang] = useState('');
  const [masters, setMasters] = useState<MasterData>({
    religions: [],
    organisasi: [],
    wilayah: [],
    cabang: [],
    gudang: [],
    statusKaryawan: [],
    banks: [],
    asuransi: [],
    pensionProviders: []
  });

  const addToast = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  };

  const [toasts, setToasts] = useState<{ id: number; message: string; type: 'success' | 'error' | 'info' | 'warning' }[]>([]);

  const [modalConfirm, setModalConfirm] = useState<{ show: boolean; title: string; message: string; onConfirm: () => void }>({
    show: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const { canUpdate, canDelete } = usePerm('/hrm/karyawan/arsip-karyawan');

  const fetchMasters = async () => {
    try {
      const [agamaRes, orgRes, wilRes, cabRes, gudangRes, statusKaryawanRes, banksRes, asuransiRes, pensionRes] = await Promise.all([
        apiRequest('/hrm/masters/agama').catch(() => []),
        apiRequest('/hrm/masters/organisasi').catch(() => []),
        apiRequest('/hrm/masters/wilayah').catch(() => []),
        apiRequest('/hrm/masters/cabang').catch(() => []),
        apiRequest('/hrm/masters/gudang').catch(() => []),
        apiRequest('/hrm/masters/status-karyawan').catch(() => []),
        apiRequest('/hrm/masters/banks').catch(() => []),
        apiRequest('/hrm/masters/asuransi').catch(() => []),
        apiRequest('/hrm/masters/pension-providers').catch(() => []),
      ]);
      setMasters({
        religions: agamaRes || [],
        organisasi: orgRes || [],
        wilayah: wilRes || [],
        cabang: cabRes || [],
        gudang: gudangRes || [],
        statusKaryawan: statusKaryawanRes || [],
        banks: banksRes || [],
        asuransi: asuransiRes || [],
        pensionProviders: pensionRes || [],
      });
    } catch (mErr) {
      console.warn('Failed to fetch masters', mErr);
    }
  };

  const fetchData = async (
    searchVal: string = search,
    page: number = currentPage,
    fOrg: string = filterOrg,
    fWil: string = filterWilayah,
    fCab: string = filterCabang,
    fGud: string = filterGudang
  ) => {
    setLoading(true);
    setError(null);
    try {
      const skip = (page - 1) * PAGE_SIZE;
      const params = new URLSearchParams({
        skip: String(skip),
        limit: String(PAGE_SIZE),
        search: searchVal,
        active: 'false',
      });
      if (fOrg) params.append('id_organisasi', fOrg);
      if (fWil) params.append('id_wilayah', fWil);
      if (fCab) params.append('id_cabang', fCab);
      if (fGud) params.append('id_gudang', fGud);
      const empRes = await apiRequest(`/hrm/karyawan/personal-data?${params.toString()}`);
      setEmployees(empRes.items || []);
      setTotalEmployees(empRes.total || 0);
    } catch (err: any) {
      setError(err.message || 'Gagal menghubungkan ke server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMasters();
  }, []);

  useEffect(() => {
    fetchData(search, currentPage, filterOrg, filterWilayah, filterCabang, filterGudang);
  }, [currentPage]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (currentPage === 1) {
        fetchData(search, 1, filterOrg, filterWilayah, filterCabang, filterGudang);
      } else {
        setCurrentPage(1);
      }
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  useEffect(() => {
    if (currentPage === 1) {
      fetchData(search, 1, filterOrg, filterWilayah, filterCabang, filterGudang);
    } else {
      setCurrentPage(1);
    }
  }, [filterOrg, filterWilayah, filterCabang, filterGudang]);

  const handleViewDetail = async (emp: Employee) => {
    setDetailLoading(true);
    setShowDetail(true);
    try {
      const fullEmp = await apiRequest(`/hrm/karyawan/personal-data/${emp.id}`);
      setSelectedEmployee(fullEmp as Employee);
    } catch (err: any) {
      addToast(err.message || 'Gagal memuat data karyawan', 'error');
      setSelectedEmployee(emp);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleActivate = async () => {
    if (!selectedEmployee) return;
    setSaving(true);
    try {
      await apiRequest(`/hrm/karyawan/personal-data/${selectedEmployee.id}`, {
        method: 'PUT',
        body: JSON.stringify({ active: true })
      });
      addToast('Karyawan berhasil diaktifkan!', 'success');
      setShowDetail(false);
      setSelectedEmployee(null);
      fetchData();
    } catch (err: any) {
      addToast(err.message || 'Gagal mengaktifkan karyawan', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!selectedEmployee) return;
    setModalConfirm({
      show: true,
      title: 'Hapus Data Permanen',
      message: `Apakah Anda yakin ingin menghapus data karyawan "${selectedEmployee.name}" secara permanen? Tindakan ini tidak dapat dibatalkan.`,
      onConfirm: async () => {
        setDeleting(true);
        try {
          await apiRequest(`/hrm/karyawan/personal-data/${selectedEmployee.id}`, { method: 'DELETE' });
          addToast('Data karyawan berhasil dihapus!', 'success');
          setShowDetail(false);
          setSelectedEmployee(null);
          fetchData();
        } catch (err: any) {
          addToast(err.message || 'Gagal menghapus data karyawan', 'error');
        } finally {
          setDeleting(false);
        }
      }
    });
  };

  const getOrgName = (id?: string) => {
    if (!id) return '-';
    return masters.organisasi.find(o => String(o.id) === String(id))?.name || '-';
  };

  const getWilName = (id?: string) => {
    if (!id) return '-';
    return masters.wilayah.find(w => String(w.id) === String(id))?.name || '-';
  };

  const getCabName = (id?: string) => {
    if (!id) return '-';
    return masters.cabang.find(c => String(c.id) === String(id))?.name || '-';
  };

  const getGudangName = (id?: string) => {
    if (!id) return '-';
    return masters.gudang.find(g => String(g.id) === String(id))?.name || '-';
  };

  const getReligionName = (id?: string) => {
    if (!id) return '-';
    return masters.religions.find((r: any) => String(r.id) === String(id))?.nama || '-';
  };

  const getStatusName = (id?: number | string) => {
    if (!id) return '-';
    return masters.statusKaryawan.find((s: any) => String(s.id) === String(id))?.name || '-';
  };

  const getBankName = (id?: string) => {
    if (!id) return '-';
    const b = masters.banks.find((x: any) => String(x.id) === String(id));
    return b ? `${b.nama_bank} (${b.kode_bank})` : '-';
  };

  const getAsuransiName = (id?: number | string) => {
    if (!id) return '-';
    return masters.asuransi.find((a: any) => String(a.id) === String(id))?.name || '-';
  };

  const getPensionName = (id?: number | string) => {
    if (!id) return '-';
    return masters.pensionProviders.find((p: any) => String(p.id) === String(id))?.name || '-';
  };

  const age = selectedEmployee?.birthday
    ? new Date().getFullYear() - new Date(selectedEmployee.birthday).getFullYear()
    : '-';

  const serviceYears = selectedEmployee?.joined_date
    ? new Date().getFullYear() - new Date(selectedEmployee.joined_date).getFullYear()
    : '0';

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerTitle}>
          <h1>Arsip Karyawan</h1>
          <p>Database karyawan yang tidak aktif (pensiun, kontrak berakhir, dll)</p>
        </div>
        <div className={styles.actions}>
          <div className={styles.searchBox} style={{ margin: 0, width: '280px' }}>
            <Search size={16} color="#64748b" />
            <input
              placeholder="Cari NIP atau Nama..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            className={styles.actionBtn}
            onClick={() => fetchData()}
            title="Muat Ulang"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '36px',
              width: '36px',
              padding: 0,
              borderRadius: '8px',
              background: '#ffffff',
              borderColor: '#e2e8f0'
            }}
          >
            <RotateCw size={14} />
          </button>
        </div>
      </header>

      <main className={styles.content}>
        {error && (
          <div style={{ margin: '16px 16px 0 16px', padding: '10px 16px', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}
        <div className={styles.layoutContainer}>
          <aside className={styles.sidebar}>
            <div className={styles.sidebarTitle}>
              <SlidersHorizontal size={14} /> Refine Search
            </div>

            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Unit Bisnis</label>
              <Select
                options={[{ value: '', label: 'Semua Unit Bisnis' }, ...(masters.organisasi || []).map((o: any) => ({ value: String(o.id), label: o.name }))]}
                value={filterOrg ? { value: filterOrg, label: masters.organisasi.find((o: any) => String(o.id) === filterOrg)?.name || '' } : { value: '', label: 'Semua Unit Bisnis' }}
                onChange={(opt: any) => {
                  setFilterOrg(opt?.value || '');
                  setFilterWilayah('');
                  setFilterCabang('');
                  setFilterGudang('');
                }}
                isSearchable
                placeholder="Cari unit bisnis..."
                menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                menuPosition="fixed"
                styles={{ control: (base) => ({ ...base, borderColor: 'var(--border-strong)', boxShadow: 'none', fontSize: 12, minHeight: '34px' }), menuPortal: (base) => ({ ...base, zIndex: 99999 }) }}
              />
            </div>

            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Wilayah</label>
              <Select
                options={[{ value: '', label: 'Semua Wilayah' }, ...(masters.wilayah || []).filter((w: any) => {
                  if (!filterOrg) return true;
                  const org = (masters.organisasi || []).find((o: any) => String(o.id) === filterOrg);
                  return org && w.jenis_bisnis === org.name;
                }).map((w: any) => ({ value: String(w.id), label: w.name }))]}
                value={filterWilayah ? { value: filterWilayah, label: masters.wilayah.find((w: any) => String(w.id) === filterWilayah)?.name || '' } : { value: '', label: 'Semua Wilayah' }}
                onChange={(opt: any) => {
                  setFilterWilayah(opt?.value || '');
                  setFilterCabang('');
                  setFilterGudang('');
                }}
                isDisabled={!filterOrg}
                isSearchable
                placeholder="Cari wilayah..."
                menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                menuPosition="fixed"
                styles={{ control: (base) => ({ ...base, borderColor: 'var(--border-strong)', boxShadow: 'none', fontSize: 12, minHeight: '34px' }), menuPortal: (base) => ({ ...base, zIndex: 99999 }) }}
              />
            </div>

            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Cabang</label>
              <Select
                options={[{ value: '', label: 'Semua Cabang' }, ...(masters.cabang || []).filter((c: any) => {
                  if (!filterWilayah) return true;
                  const wil = (masters.wilayah || []).find((w: any) => String(w.id) === filterWilayah);
                  return wil && c.id_prov === wil.id_prov && c.jenis_bisnis === wil.jenis_bisnis;
                }).map((c: any) => ({ value: String(c.id), label: c.name }))]}
                value={filterCabang ? { value: filterCabang, label: masters.cabang.find((c: any) => String(c.id) === filterCabang)?.name || '' } : { value: '', label: 'Semua Cabang' }}
                onChange={(opt: any) => {
                  setFilterCabang(opt?.value || '');
                  setFilterGudang('');
                }}
                isDisabled={!filterWilayah}
                isSearchable
                placeholder="Cari cabang..."
                menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                menuPosition="fixed"
                styles={{ control: (base) => ({ ...base, borderColor: 'var(--border-strong)', boxShadow: 'none', fontSize: 12, minHeight: '34px' }), menuPortal: (base) => ({ ...base, zIndex: 99999 }) }}
              />
            </div>

            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Gudang / Workshop</label>
              <Select
                options={[{ value: '', label: 'Semua Gudang' }, ...(masters.gudang || []).filter((g: any) => {
                  if (!filterCabang) return true;
                  const cab = (masters.cabang || []).find((c: any) => String(c.id) === filterCabang);
                  return cab && g.id_prov === cab.id_prov && g.id_kab_kota === cab.id_kab_kota;
                }).map((g: any) => ({ value: String(g.id), label: g.name }))]}
                value={filterGudang ? { value: filterGudang, label: masters.gudang.find((g: any) => String(g.id) === filterGudang)?.name || '' } : { value: '', label: 'Semua Gudang' }}
                onChange={(opt: any) => setFilterGudang(opt?.value || '')}
                isDisabled={!filterCabang}
                isSearchable
                placeholder="Cari gudang..."
                menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                menuPosition="fixed"
                styles={{ control: (base) => ({ ...base, borderColor: 'var(--border-strong)', boxShadow: 'none', fontSize: 12, minHeight: '34px' }), menuPortal: (base) => ({ ...base, zIndex: 99999 }) }}
              />
            </div>

            {(filterOrg || filterWilayah || filterCabang || filterGudang) && (
              <button
                className={styles.filterResetBtn}
                onClick={() => {
                  setFilterOrg('');
                  setFilterWilayah('');
                  setFilterCabang('');
                  setFilterGudang('');
                }}
              >
                Reset Filter
              </button>
            )}
          </aside>

          <div className={styles.mainGrid}>
            <div className={styles.card} style={{ position: 'relative' }}>
              <LoadingOverlay loading={loading} text="Memuat data karyawan..." />
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nama Karyawan / NIK</th>
                    <th>Kontak</th>
                    <th>Usia</th>
                    <th>Masa Kerja</th>
                    <th>Lokasi Kerja</th>
                    <th>Aplikasi</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => {
                    const empAge = emp.birthday ? new Date().getFullYear() - new Date(emp.birthday).getFullYear() : '-';
                    const service = emp.joined_date ? new Date().getFullYear() - new Date(emp.joined_date).getFullYear() : '0';
                    const cabName = emp.id_cabang ? (getCabName(emp.id_cabang)) : '-';
                    const gudangName = emp.id_gudang ? (getGudangName(emp.id_gudang)) : '-';
                    const wilName = emp.id_wilayah ? (getWilName(emp.id_wilayah)) : '-';
                    const orgName = emp.id_organisasi ? (getOrgName(emp.id_organisasi)) : '-';

                    return (
                      <tr key={emp.id} style={{ cursor: 'pointer' }} onClick={() => handleViewDetail(emp)}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                              width: '32px', height: '32px', borderRadius: '50%',
                              background: '#e2e8f0', display: 'flex', alignItems: 'center',
                              justifyContent: 'center', fontWeight: 600, fontSize: '12px',
                              flexShrink: 0, overflow: 'hidden'
                            }}>
                              {emp.foto ? (
                                <img src={emp.foto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                emp.name.charAt(0)
                              )}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                              <div style={{ fontSize: '11px', fontWeight: 600, color: '#3b82f6', letterSpacing: '0.3px' }}>{emp.emp_number}</div>
                              <div style={{ fontWeight: 600, color: '#1e293b', fontSize: '13px' }}>{emp.name}</div>
                              <div style={{ fontSize: '11px', color: '#64748b' }}>{emp.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontSize: '13px' }}>{emp.mobile || '-'}</div>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>{emp.telephone || ''}</div>
                        </td>
                        <td>{empAge} thn</td>
                        <td>{service} thn</td>
                        <td>
                          <div style={{ fontSize: '12px' }}>
                            <div style={{ fontWeight: 500 }}>
                              {cabName !== '-' ? cabName : ''}
                              {cabName !== '-' && gudangName !== '-' ? ' / ' : ''}
                              {gudangName !== '-' ? gudangName : ''}
                              {cabName === '-' && gudangName === '-' ? '-' : ''}
                            </div>
                            <div style={{ color: '#64748b', fontSize: '11px' }}>
                              {wilName !== '-' ? wilName : ''}
                              {wilName !== '-' && orgName !== '-' ? ` (${orgName})` : (orgName !== '-' ? orgName : '')}
                            </div>
                          </div>
                        </td>
                        <td>
                          {emp.is_mobile_active ? (
                            <span className={styles.badge} style={{ background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe' }}>
                              Ya
                            </span>
                          ) : (
                            <span className={styles.badge} style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca' }}>
                              No
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={`${styles.badge} ${styles.badgeInactive}`}>
                            Tidak Aktif
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                            <button
                              className={styles.btnIcon}
                              onClick={(e) => { e.stopPropagation(); handleViewDetail(emp); }}
                              title="Lihat Detail"
                            >
                              <FileText size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {employees.length === 0 && !loading && (
                    <tr>
                      <td colSpan={8} style={{ padding: '24px' }}>
                        <div className={styles.emptyState}>
                          <AlertCircle size={28} style={{ marginBottom: 6 }} />
                          <p style={{ margin: 0, fontSize: '12px' }}>Tidak ada data karyawan arsip.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Pagination */}
              <div className={styles.pagination}>
                <div className={styles.pageInfo}>
                  Menampilkan <strong>{employees.length}</strong> dari <strong>{totalEmployees}</strong> karyawan
                </div>
                <div className={styles.pageActions}>
                  <button disabled={currentPage === 1} onClick={() => setCurrentPage(1)} className={styles.btnPage} title="Pertama"><ChevronsLeft size={16} /></button>
                  <button disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} className={styles.btnPage} title="Sebelumnya"><ChevronLeft size={16} /></button>
                  <div className={styles.pageJump}>
                    <input
                      type="number"
                      min={1}
                      max={Math.ceil(totalEmployees / PAGE_SIZE) || 1}
                      value={currentPage}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        const totalPages = Math.ceil(totalEmployees / PAGE_SIZE);
                        if (val > 0 && val <= totalPages) setCurrentPage(val);
                      }}
                      className={styles.jumpInput}
                    />
                    <span style={{ fontSize: '11px', color: '#64748b' }}>/ {Math.ceil(totalEmployees / PAGE_SIZE) || 1}</span>
                  </div>
                  <button disabled={currentPage >= Math.ceil(totalEmployees / PAGE_SIZE)} onClick={() => setCurrentPage(currentPage + 1)} className={styles.btnPage} title="Selanjutnya"><ChevronRight size={16} /></button>
                  <button disabled={currentPage >= Math.ceil(totalEmployees / PAGE_SIZE)} onClick={() => setCurrentPage(Math.ceil(totalEmployees / PAGE_SIZE))} className={styles.btnPage} title="Terakhir"><ChevronsRight size={16} /></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Detail Drawer / Modal */}
      {showDetail && (
        <div className={pd.modalOverlay} onClick={(e) => { if (e.target === e.currentTarget) setShowDetail(false); }}>
          <div className={pd.modalContent}>
            <div className={pd.modalHeader}>
              <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>Detail Profil Karyawan</h2>
              <button className={pd.closeBtn} onClick={() => setShowDetail(false)}><X size={18} /></button>
            </div>

            <div className={pd.tabContainer}>
              {[
                { id: 'utama', label: 'Data Utama' },
                { id: 'mutasi', label: 'Mutasi & Penempatan' }
              ].map(tab => (
                <div key={tab.id} className={`${pd.tab} ${activeMainTab === tab.id ? pd.tabActive : ''}`} onClick={() => setActiveMainTab(tab.id)}>
                  {tab.label.toUpperCase()}
                </div>
              ))}
            </div>

            <div className={pd.modalBody}>
              {detailLoading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#64748b', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <Loader2 size={24} className="animate-spin" style={{ marginBottom: 12 }} />
                  <p style={{ margin: 0, fontSize: '13px' }}>Memuat data karyawan...</p>
                </div>
              ) : selectedEmployee ? (
                activeMainTab === 'utama' ? (() => {
                  const e = selectedEmployee;
                  const D = ({ label, value }: { label: string; value: any }) => (
                    <div className={`${pd.fg} ${pd.c1}`}><label>{label}</label><input disabled value={value ?? ''} /></div>
                  );
                  return (
                    <form style={{ paddingBottom: 0 }}>

                      {/* FOTO + INFORMASI PROFIL */}
                      <div className={pd.photoInfoRow}>
                        <div className={pd.photoBox} style={{ cursor: 'default' }}>
                          {e.foto ? (
                            <img src={e.foto} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                          ) : (
                            <>
                              <User size={52} />
                              <span>Tidak Ada Foto</span>
                            </>
                          )}
                        </div>
                        <div className={pd.formSection} style={{ flex: 1, minWidth: 0 }}>
                          <div className={pd.sectionTitle}><User size={13} /> <h3>Informasi Profil</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.infoGrid}>
                              <D label="NIP *" value={e.emp_number} />
                              <D label="Nama Lengkap *" value={e.name} />
                              <D label="ID Card (KTP)" value={(e as any).id_card} />
                              <D label="Jenis Kelamin" value={e.gender === 'F' ? 'Perempuan' : e.gender === 'M' ? 'Laki-laki' : ''} />
                              <D label="Status Nikah" value={e.marital_status} />
                              <D label="Tempat Lahir" value={e.born_place} />
                              <D label="Tanggal Lahir" value={e.birthday ? new Date(e.birthday).toLocaleDateString('id-ID') : ''} />
                              <D label="Agama" value={getReligionName(e.religion)} />
                              <D label="No Kartu Keluarga" value={(e as any).family_card} />
                              <D label="No NPWP" value={e.npwp_no} />
                              <div className={`${pd.fg} ${pd.c3}`} style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '20px', paddingTop: '18px' }}>
                                <label className={pd.checkboxLabel}><input type="checkbox" checked={!!e.active} disabled /><span>Aktif</span></label>
                                <label className={pd.checkboxLabel}><input type="checkbox" checked={(e as any).smoker === 'Y'} disabled /><span>Merokok?</span></label>
                                <label className={pd.checkboxLabel}><input type="checkbox" checked={(e as any).is_team_leader === 1} disabled /><span>Team Leader</span></label>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* BARIS 1: ALAMAT · KORESPONDEN · REKENING */}
                      <div className={pd.rowGrid} style={{ gridTemplateColumns: '1.25fr 2fr 1.75fr' }}>
                        <div className={pd.formSection}>
                          <div className={pd.sectionTitle}><MapPin size={13} /> <h3>Alamat</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.fg}><label>Alamat Lengkap</label><textarea rows={3} disabled value={e.addr_street || ''} /></div>
                          </div>
                        </div>
                        <div className={pd.formSection}>
                          <div className={pd.sectionTitle}><Phone size={13} /> <h3>Koresponden</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.rowGrid} style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 0 }}>
                              <div className={pd.fg}><label>HP</label><input disabled value={e.mobile || ''} /></div>
                              <div className={pd.fg}><label>Telp Rumah</label><input disabled value={e.telephone || ''} /></div>
                              <div className={pd.fg}><label>Telp Kantor</label><input disabled value={(e as any).work || ''} /></div>
                              <div className={pd.fg}><label>Email</label><input disabled value={e.email || ''} /></div>
                            </div>
                          </div>
                        </div>
                        <div className={pd.formSection}>
                          <div className={pd.sectionTitle}><CreditCard size={13} /> <h3>Rekening</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.fg}><label>Nama Bank</label><input disabled value={getBankName((e as any).account_bank)} /></div>
                            <div className={pd.fg}><label>No Rekening</label><input disabled value={(e as any).account_no || ''} /></div>
                          </div>
                        </div>
                      </div>

                      {/* BARIS 2: PASSPORT · ENGAGEMENT · TERMINATION */}
                      <div className={pd.rowGrid} style={{ gridTemplateColumns: '1fr 2fr 1fr' }}>
                        <div className={pd.formSection}>
                          <div className={pd.sectionTitle}><Globe size={13} /> <h3>Passport</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.fg}><label>No Passport</label><input disabled value={e.passport_no || ''} /></div>
                            <div className={pd.fg}><label>Passport Expire</label><input disabled value={e.passport_expire ? new Date(e.passport_expire).toLocaleDateString('id-ID') : ''} /></div>
                          </div>
                        </div>
                        <div className={pd.formSection}>
                          <div className={pd.sectionTitle}><Briefcase size={13} /> <h3>Engagement</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.rowGrid} style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 0 }}>
                              <div className={pd.fg}><label>Tgl Bergabung</label><input disabled value={e.joined_date ? new Date(e.joined_date).toLocaleDateString('id-ID') : ''} /></div>
                              <div className={pd.fg}><label>Contract Expire</label><input disabled value={e.contract_expire ? new Date(e.contract_expire).toLocaleDateString('id-ID') : ''} /></div>
                            </div>
                            <div className={pd.fg}><label>Status Karyawan</label><input disabled value={getStatusName(e.employment_status)} /></div>
                          </div>
                        </div>
                        <div className={pd.formSection}>
                          <div className={pd.sectionTitle}><AlertCircle size={13} /> <h3>Termination</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.fg}><label>Alasan</label><input disabled value={(e as any).termination_reason_name || ''} /></div>
                            <div className={pd.fg}><label>Tgl Termination</label><input disabled value={e.termination_date ? new Date(e.termination_date).toLocaleDateString('id-ID') : ''} /></div>
                          </div>
                        </div>
                      </div>

                      {/* BARIS 3: BPJS TK · BPJS KES · ASURANSI · PENSION */}
                      <div className={pd.rowGrid} style={{ gridTemplateColumns: '1.25fr 1.25fr 2fr 1.5fr' }}>
                        <div className={pd.formSection}>
                          <div className={pd.sectionTitle}><Shield size={13} /> <h3>BPJS Ketenagakerjaan</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.fg}><label>No BPJS TK</label><input disabled value={(e as any).bpjs_ketenagakerjaan || ''} /></div>
                            <div className={pd.fg}><label>TK Expire</label><input disabled value={(e as any).bpjs_ketenagakerjaan_expire ? new Date((e as any).bpjs_ketenagakerjaan_expire).toLocaleDateString('id-ID') : ''} /></div>
                          </div>
                        </div>
                        <div className={pd.formSection}>
                          <div className={pd.sectionTitle}><Shield size={13} /> <h3>BPJS Kesehatan</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.fg}><label>No BPJS Kes</label><input disabled value={(e as any).bpjs_kesehatan || ''} /></div>
                            <div className={pd.fg}><label>Kes Expire</label><input disabled value={(e as any).bpjs_kesehatan_expire ? new Date((e as any).bpjs_kesehatan_expire).toLocaleDateString('id-ID') : ''} /></div>
                          </div>
                        </div>
                        <div className={pd.formSection}>
                          <div className={pd.sectionTitle}><Activity size={13} /> <h3>Asuransi Kesehatan</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.rowGrid} style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 0 }}>
                              <div className={pd.fg}><label>Nama Asuransi</label><input disabled value={getAsuransiName((e as any).health_insurance_id)} /></div>
                              <div className={pd.fg}><label>No Asuransi</label><input disabled value={(e as any).health_insurance_no || ''} /></div>
                            </div>
                            <div className={pd.fg}><label>Expire</label><input disabled value={(e as any).health_insurance_expire ? new Date((e as any).health_insurance_expire).toLocaleDateString('id-ID') : ''} /></div>
                          </div>
                        </div>
                        <div className={pd.formSection}>
                          <div className={pd.sectionTitle}><Building2 size={13} /> <h3>Pension</h3></div>
                          <div className={pd.sectionBody}>
                            <div className={pd.fg}><label>Nama Provider</label><input disabled value={getPensionName((e as any).pension_provider_id)} /></div>
                            <div className={pd.fg}><label>Policy No</label><input disabled value={(e as any).pension_no || ''} /></div>
                          </div>
                        </div>
                      </div>

                      {/* WILAYAH KERJA */}
                      <div className={pd.formSection} style={{ marginBottom: '12px', width: '100%' }}>
                        <div className={pd.sectionTitle}><Building2 size={13} /> <h3>Wilayah Kerja</h3></div>
                        <div className={pd.sectionBody}>
                          <div className={pd.rowGrid} style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                            <div className={pd.fg}><label>Unit Bisnis *</label><input disabled value={getOrgName(e.id_organisasi)} /></div>
                            <div className={pd.fg}><label>Wilayah *</label><input disabled value={getWilName(e.id_wilayah)} /></div>
                            <div className={pd.fg}><label>Cabang *</label><input disabled value={getCabName(e.id_cabang)} /></div>
                            <div className={pd.fg}><label>Gudang / Workshop *</label><input disabled value={getGudangName(e.id_gudang)} /></div>
                          </div>
                        </div>
                      </div>

                    </form>
                  );
                })() : activeMainTab === 'mutasi' ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                    <AlertCircle size={28} style={{ marginBottom: 8 }} />
                    <p style={{ margin: 0, fontSize: '13px' }}>Riwayat mutasi hanya tersedia di halaman karyawan aktif.</p>
                  </div>
                ) : null
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                  <AlertCircle size={28} style={{ marginBottom: 8 }} />
                  <p style={{ margin: 0, fontSize: '13px' }}>Gagal memuat data karyawan.</p>
                </div>
              )}
            </div>

            <div className={pd.modalFooter}>
              <button type="button" className={pd.btnSecondary} onClick={() => setShowDetail(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {modalConfirm.show && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 99999
        }}>
          <div style={{
            background: 'white', borderRadius: '16px', width: '400px',
            maxWidth: '90%', padding: '24px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
          }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>{modalConfirm.title}</h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#64748b', lineHeight: 1.5 }}>{modalConfirm.message}</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className={styles.btnSecondary} onClick={() => setModalConfirm({ ...modalConfirm, show: false })}>Batal</button>
              <button type="button" className={styles.btnDanger} onClick={modalConfirm.onConfirm}>Ya, Hapus</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      {toasts.map((toast) => (
        <div key={toast.id} style={{
          position: 'fixed', bottom: '20px', right: '20px',
          background: toast.type === 'success' ? '#dcfce7' : toast.type === 'error' ? '#fee2e2' : '#fef9c3',
          color: toast.type === 'success' ? '#166534' : toast.type === 'error' ? '#991b1b' : '#854d0e',
          padding: '12px 20px', borderRadius: '8px', border: '1px solid ' + (toast.type === 'success' ? '#bbf7d0' : toast.type === 'error' ? '#fecaca' : '#fde68a'),
          fontSize: '13px', fontWeight: 600, zIndex: 999999,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          animation: 'slideIn 0.25s ease-out'
        }}>
          {toast.message}
        </div>
      ))}
    </div>
  );
}

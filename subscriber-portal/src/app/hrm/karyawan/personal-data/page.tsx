'use client';

import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import {
  UserPlus, Search, MoreHorizontal, X, Save, User, MapPin,
  Briefcase, CreditCard, Loader2, Camera, Phone, FileText, Activity, Shield, Award,
  ArrowRightLeft, AlertCircle, Building2, Globe, Edit, Trash2,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RotateCw,
  SlidersHorizontal, Filter, CheckCircle, HelpCircle, BookOpen, Package, GraduationCap
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import styles from './personal-data.module.css';
import LoadingOverlay from "@/components/LoadingOverlay";

// ── Portal-based dropdown to escape all stacking/overflow contexts ──────────
function DropdownPortal({ anchorRef, children }: { anchorRef: React.RefObject<HTMLDivElement | null>, children: React.ReactNode }) {
  const [pos, setPos] = React.useState<{ top: number; left: number; width: number } | null>(null);
  React.useEffect(() => {
    if (!anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    setPos({ top: rect.bottom + window.scrollY + 3, left: rect.left + window.scrollX, width: rect.width });
  }, [anchorRef]);
  if (!pos || typeof document === 'undefined') return null;
  return ReactDOM.createPortal(
    <div style={{ position: 'fixed', top: pos.top - window.scrollY, left: pos.left, width: pos.width, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', color: 'var(--text-main)', zIndex: 99999, maxHeight: '220px', overflowY: 'auto' }}>
      {children}
    </div>,
    document.body
  );
}
// ────────────────────────────────────────────────────────────────────────────

interface Select2Option {
  value: string | number;
  label: string;
  legacy_ids?: string[];
}

interface Select2Props {
  value: string | number | null | undefined;
  options: Select2Option[];
  onChange: (value: any) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

function Select2({ 
  value, 
  options, 
  onChange, 
  placeholder = 'Pilih...', 
  disabled = false,
  className,
  style
}: Select2Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const anchorRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  useEffect(() => {
    if (!isOpen || !anchorRef.current) return;
    
    const updatePosition = () => {
      if (!anchorRef.current) return;
      const rect = anchorRef.current.getBoundingClientRect();
      setPos({
        top: rect.bottom + window.scrollY + 3,
        left: rect.left + window.scrollX,
        width: rect.width
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen]);

  const selectedOption = options.find(opt => 
    opt && String(opt.value) === String(value) || 
    (opt && opt.legacy_ids && opt.legacy_ids.includes(String(value)))
  );
  const filteredOptions = (options || []).filter(opt => 
    opt && opt.label && opt.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div 
      ref={anchorRef} 
      className={`${className || ''}`}
      onClick={(e) => {
        if (!disabled) {
          setIsOpen(!isOpen);
          setSearch('');
        }
      }}
      style={{ 
        position: 'relative', 
        cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        userSelect: 'none',
        opacity: disabled ? 0.6 : 1,
        background: disabled ? 'var(--surface-hover)' : 'var(--surface)',
        minHeight: '28px',
        ...style
      }}
    >
      <span style={{ 
        overflow: 'hidden', 
        textOverflow: 'ellipsis', 
        whiteSpace: 'nowrap',
        color: selectedOption ? 'var(--text-main)' : 'var(--text-faint)',
        fontSize: '12px'
      }}>
        {selectedOption ? selectedOption.label : placeholder}
      </span>
      <span style={{ 
        fontSize: '10px', 
        color: 'var(--text-sub)', 
        marginLeft: '8px',
        flexShrink: 0
      }}>
        {isOpen ? '▲' : '▼'}
      </span>

      {isOpen && typeof document !== 'undefined' && (
        <>
          {ReactDOM.createPortal(
            <div 
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 99998,
                background: 'transparent',
                cursor: 'default'
              }}
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
              }}
            />,
            document.body
          )}

          {ReactDOM.createPortal(
            <div 
              style={{
                position: 'fixed', 
                top: (pos?.top || 0) - window.scrollY, 
                left: pos?.left || 0, 
                width: pos?.width || 200, 
                background: 'var(--surface)', 
                border: '1px solid var(--border)', 
                borderRadius: '8px', 
                boxShadow: '0 10px 25px -5px rgba(0,0,0,0.4), 0 8px 10px -6px rgba(0,0,0,0.3)', 
                zIndex: 99999, 
                maxHeight: '220px', 
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ padding: '6px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', background: 'var(--surface-hover)', gap: '6px' }}>
                <Search size={13} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder="Cari..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    width: '100%',
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    fontSize: '13px',
                    padding: '4px 0',
                    color: 'var(--text-main)'
                  }}
                  autoFocus
                />
                {search && (
                  <X 
                    size={12} 
                    style={{ color: 'var(--text-faint)', cursor: 'pointer' }} 
                    onClick={(e) => { e.stopPropagation(); setSearch(''); }} 
                  />
                )}
              </div>

              <div style={{ overflowY: 'auto', flex: 1, maxHeight: '170px', padding: '4px 0' }}>
                {filteredOptions.length > 0 ? (
                  filteredOptions.map((opt) => {
                    const isSelected = String(opt.value) === String(value) || 
                                       (opt.legacy_ids && opt.legacy_ids.includes(String(value)));
                    return (
                      <div
                        key={opt.value}
                        onClick={() => {
                          onChange(opt.value);
                          setIsOpen(false);
                        }}
                        style={{
                          padding: '8px 12px',
                          fontSize: '13px',
                          color: isSelected ? '#ffffff' : 'var(--text-main)',
                          background: isSelected ? 'var(--brand)' : 'transparent',
                          cursor: 'pointer',
                          transition: 'background 0.15s, color 0.15s',
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.background = 'var(--surface-hover)';
                            e.currentTarget.style.color = 'var(--text-main)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.background = 'transparent';
                            e.currentTarget.style.color = 'var(--text-main)';
                          }
                        }}
                      >
                        {opt.label}
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: '12px', fontSize: '13px', color: 'var(--text-faint)', textAlign: 'center' }}>
                    Tidak ada hasil
                  </div>
                )}
              </div>
            </div>,
            document.body
          )}
        </>
      )}
    </div>
  );
}

// ────────────────────────────────────────────────────────────────────────────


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
}

interface MasterData {
  benefits: any[];
  religions: any[];
  organisasi: any[];
  wilayah: any[];
  cabang: any[];
  gudang: any[];
  statusKaryawan: any[];
  jenisMutasi?: any[];
  positions?: any[];
  provinsi?: any[];
  publicBranches?: any[];
  banks?: any[];
  asuransi?: any[];
  pensionProviders?: any[];
  jenjang?: any[];
  institusi?: any[];
  jurusan?: any[];
}

export default function PersonalDataPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDrawer, setShowDrawer] = useState(false);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeMainTab, setActiveMainTab] = useState('utama');
  const [activeRekamJejakTab, setActiveRekamJejakTab] = useState('pendidikan');
  const [benefitSearch, setBenefitSearch] = useState('');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalEmployees, setTotalEmployees] = useState(0);
  const PAGE_SIZE = 20;
  const [error, setError] = useState<string | null>(null);
  const [searchTerms, setSearchTerms] = useState({ agama: '', bank: '', organisasi: '', wilayah: '', cabang: '', provinsi: '' });
  
  // Custom Modal States
  const [toasts, setToasts] = useState<{ id: number; message: string; type: 'success' | 'error' | 'info' | 'warning' }[]>([]);

  const addToast = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  };
  const [modalConfirm, setModalConfirm] = useState<{ show: boolean; title: string; message: string; onConfirm: () => void }>({
    show: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Generic Master Add Dialog State
  const [masterDialogOpen, setMasterDialogOpen] = useState(false);
  const [masterDialogConfig, setMasterDialogConfig] = useState<{
    title: string;
    endpoint: string;
    fields: { key: string; label: string; placeholder: string; required?: boolean }[];
    onSuccess: () => void;
  } | null>(null);
  const [masterForm, setMasterForm] = useState<Record<string, string>>({});

  // Refine Search Filters
  const [filterApp, setFilterApp] = useState('');
  const [filterOrg, setFilterOrg] = useState('');
  const [filterWilayah, setFilterWilayah] = useState('');
  const [filterCabang, setFilterCabang] = useState('');
  const [filterGudang, setFilterGudang] = useState('');

  // Local state for Precareer Form
  const [precareerForm, setPrecareerForm] = useState({
    start_date: '',
    end_date: '',
    company_name: '',
    position: '',
    salary: '',
    reason_leaving: '',
    website: '',
    editingIdx: -1
  });

  // Local state for Training Form
  const [trainingForm, setTrainingForm] = useState({
    schedule_start: '',
    schedule_finish: '',
    title: '',
    category: 'general',
    editingIdx: -1
  });

  // Local state for Violation Form
  const [violationForm, setViolationForm] = useState({
    violation_name: '',
    date: '',
    description: '',
    editingIdx: -1
  });

  // Local state for Trainer Course Form
  const [trainerCourseForm, setTrainerCourseForm] = useState({
    course_name: '',
    trainer_level: 'Internal',
    trainer_expertise: '',
    start_date: '',
    end_date: '',
    institution: '',
    editingIdx: -1
  });

  // Local state for Asset Form
  const [assetForm, setAssetForm] = useState({
    asset_name: '',
    asset_code: '',
    issue_date: '',
    return_date: '',
    condition: '',
    status: 'Issued',
    editingIdx: -1
  });

  const [activeSubModal, setActiveSubModal] = useState<'precareer' | 'training' | 'violation' | 'trainer_course' | 'asset' | null>(null);

  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/karyawan/personal-data');

  // --- Mutasi State ---
  const [mutations, setMutations] = useState<any[]>([]);
  const [mutationLoading, setMutationLoading] = useState(false);
  const [mutationModalOpen, setMutationModalOpen] = useState(false);
  const [mutationForm, setMutationForm] = useState({
    mutation_type: '',
    effective_date: new Date().toISOString().split('T')[0],
    new_position_id: '',
    new_id_organisasi: '',
    new_id_wilayah: '',
    new_id_cabang: '',
    new_id_gudang: '',
    reason: '',
    savingMutation: false
  });

  // --- Dokumen State ---
  const [documents, setDocuments] = useState<any[]>([]);
  const [docLoading, setDocLoading] = useState(false);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docEditId, setDocEditId] = useState<string | null>(null);
  const [docForm, setDocForm] = useState({ document_type: '', document_url: '', notes: '' });
  const [docSaving, setDocSaving] = useState(false);
  const [docTypes, setDocTypes] = useState<any[]>([]);

  // --- Kontrak State ---
  const [contracts, setContracts] = useState<any[]>([]);
  const [contractLoading, setContractLoading] = useState(false);
  const [contractModalOpen, setContractModalOpen] = useState(false);
  const [contractEditId, setContractEditId] = useState<string | null>(null);
  const [contractForm, setContractForm] = useState({ contract_type: '', start_date: '', end_date: '', salary: '', notes: '', status: 'Active' });
  const [contractSaving, setContractSaving] = useState(false);

  // --- Kontak Darurat State ---
  const [emergencyContacts, setEmergencyContacts] = useState<any[]>([]);
  const [ecLoading, setEcLoading] = useState(false);
  const [ecModalOpen, setEcModalOpen] = useState(false);
  const [ecEditId, setEcEditId] = useState<string | null>(null);
  const [ecForm, setEcForm] = useState({ contact_name: '', relationship: '', phone: '', address: '' });
  const [ecSaving, setEcSaving] = useState(false);

  const fetchMutations = async (empId: string) => {
    setMutationLoading(true);
    try {
      const data = await apiRequest(`/hrm/karyawan/personal-data/${empId}/mutations`);
      setMutations(Array.isArray(data) ? data : []);
    } catch (err) {
      setMutations([]);
    } finally {
      setMutationLoading(false);
    }
  };

  const fetchDocuments = async (empId: string) => {
    setDocLoading(true);
    try {
      const data = await apiRequest(`/hrm/documents?employee_id=${empId}`);
      setDocuments(Array.isArray(data) ? data : []);
    } catch {
      setDocuments([]);
    } finally {
      setDocLoading(false);
    }
  };

  const fetchContracts = async (empId: string) => {
    setContractLoading(true);
    try {
      const data = await apiRequest('/hrm/karyawan/kontrak');
      setContracts((Array.isArray(data) ? data : []).filter((c: any) => c.employee_id === empId));
    } catch {
      setContracts([]);
    } finally {
      setContractLoading(false);
    }
  };

  const fetchEmergencyContacts = async (empId: string) => {
    setEcLoading(true);
    try {
      const data = await apiRequest('/hrm/karyawan/kontak-darurat');
      setEmergencyContacts((Array.isArray(data) ? data : []).filter((c: any) => c.employee_id === empId));
    } catch {
      setEmergencyContacts([]);
    } finally {
      setEcLoading(false);
    }
  };

  const fetchDocTypes = async () => {
    try {
      const data = await apiRequest('/hrm/master/tipe-dokumen');
      setDocTypes(Array.isArray(data) ? data : []);
    } catch {
      setDocTypes([]);
    }
  };

  const handleCreateMutation = async () => {
    if (!selectedId) return;
    const emp = employees.find(e => e.id === selectedId);
    const payload = {
      employee_id: selectedId,
      mutation_type: mutationForm.mutation_type,
      effective_date: mutationForm.effective_date,
      prev_position_id: emp?.position_id || null,
      new_position_id: mutationForm.new_position_id || null,
      new_id_organisasi: mutationForm.new_id_organisasi || null,
      new_id_wilayah: mutationForm.new_id_wilayah || null,
      new_id_cabang: mutationForm.new_id_cabang || null,
      new_id_gudang: mutationForm.new_id_gudang || null,
      reason: mutationForm.reason
    };
    try {
      await apiRequest(`/hrm/mutations`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setMutationModalOpen(false);
      setMutationForm({ mutation_type: '', effective_date: new Date().toISOString().split('T')[0], new_position_id: '', new_id_organisasi: '', new_id_wilayah: '', new_id_cabang: '', new_id_gudang: '', reason: '', savingMutation: false });
      fetchMutations(selectedId);
      fetchData(); // Refresh the employee list to get updated placement
      addToast('Mutasi karyawan berhasil dibuat', 'success');
    } catch (err: any) {
      addToast(err.message || 'Gagal membuat mutasi karyawan', 'error');
    }
  };

  const [masters, setMasters] = useState<MasterData>({
    benefits: [],
    religions: [],
    organisasi: [],
    wilayah: [],
    cabang: [],
    gudang: [],
    statusKaryawan: [],
    jenisMutasi: [],
    positions: [],
    provinsi: [],
    publicBranches: [],
    banks: [],
    asuransi: [],
    pensionProviders: []
  });

  const [formData, setFormData] = useState<any>({
    emp_number: '', name: '', email: '', mobile: '', foto: '',
    gender: 'M', active: true, id_card: '', born_place: '', birthday: '',
    religion: '', marital_status: '', marriage_date: '', family_card: '',
    ptkp_id: '', npwp_no: '', smoker: 'N', is_team_leader: 0,
    addr_street: '', telephone: '', work: '', account_bank: '', account_no: '',
    passport_no: '', passport_expire: '', joined_date: '', contract_expire: '',
    employment_status: '', termination_id: '', termination_date: '',
    bpjs_ketenagakerjaan: '', bpjs_ketenagakerjaan_expire: '',
    bpjs_kesehatan: '', bpjs_kesehatan_expire: '',
    health_insurance_id: '', health_insurance_no: '', health_insurance_expire: '',
    pension_provider_id: '', pension_scheme: '', pension_no: '',
    id_organisasi: '', id_wilayah: '', id_cabang: '', id_gudang: '',
    education: '', edu_subject: '',
    timezone: 'Asia/Jakarta', benefit_ids: [],
    is_trainer: 'N', trainer_expertise: '', trainer_level: 'Internal', trainer_bio: '',
    awards: [], contributions: [], education_details: [], family_members: [], experience: [], training_details: [], violations: [], trainer_courses: [], assets: []
  });

  const resetForm = () => {
    setFormData({
      emp_number: '', name: '', email: '', mobile: '', foto: '',
      gender: 'M', active: true, id_card: '', born_place: '', birthday: '',
      religion: '', marital_status: '', marriage_date: '', family_card: '',
      ptkp_id: '', npwp_no: '', smoker: 'N', is_team_leader: 0,
      addr_street: '', telephone: '', work: '', account_bank: '', account_no: '',
      passport_no: '', passport_expire: '', joined_date: '', contract_expire: '',
      employment_status: '', termination_id: '', termination_date: '',
      bpjs_ketenagakerjaan: '', bpjs_ketenagakerjaan_expire: '',
      bpjs_kesehatan: '', bpjs_kesehatan_expire: '',
      health_insurance_id: '', health_insurance_no: '', health_insurance_expire: '',
      pension_provider_id: '', pension_scheme: '', pension_no: '',
      id_organisasi: '', id_wilayah: '', id_cabang: '', id_gudang: '',
      education: '', edu_subject: '',
      timezone: 'Asia/Jakarta', benefit_ids: [],
      is_trainer: 'N', trainer_expertise: '', trainer_level: 'Internal', trainer_bio: '',
      awards: [], contributions: [], education_details: [], family_members: [], experience: [], training_details: [], violations: [], trainer_courses: [], assets: []
    });
    setSelectedId(null);
  };

  const fetchData = async (
    searchVal: string = search,
    page: number = currentPage,
    fApp: string = filterApp,
    fOrg: string = filterOrg,
    fWil: string = filterWilayah,
    fCab: string = filterCabang,
    fGud: string = filterGudang
  ) => {
    setLoading(true);
    setError(null);

    // Fetch master data independently (always runs)
    const fetchMasters = async () => {
      try {
        const [agamaRes, benefitRes, orgRes, wilRes, cabRes, gudangRes, statusKaryawanRes, jenisMutasiRes, positionsRes] = await Promise.all([
          apiRequest('/hrm/masters/agama').catch(() => []),
          apiRequest('/hrm/masters/benefits').catch(() => []),
          apiRequest('/hrm/masters/organisasi').catch(() => []),
          apiRequest('/hrm/masters/wilayah').catch(() => []),
          apiRequest('/hrm/masters/cabang').catch(() => []),
          apiRequest('/hrm/masters/gudang').catch(() => []),
          apiRequest('/hrm/masters/status-karyawan').catch(() => []),
          apiRequest('/hrm/masters/jenis-mutasi').catch(() => []),
          apiRequest('/hrm/org/positions').catch(() => []),
        ]);
        const [provRes, banksRes, asuransiRes, pensionProvRes, jenjangRes, institusiRes, jurusanRes] = await Promise.all([
          apiRequest('/hrm/geo/provinsi').catch(() => []),
          apiRequest('/hrm/masters/banks').catch(() => []),
          apiRequest('/hrm/masters/asuransi').catch(() => []),
          apiRequest('/hrm/masters/pension-providers').catch(() => []),
          apiRequest('/hrm/masters/jenjang').catch(() => []),
          apiRequest('/hrm/masters/institusi').catch(() => []),
          apiRequest('/hrm/masters/jurusan').catch(() => []),
        ]);
        setMasters({
          religions: agamaRes || [], benefits: benefitRes || [],
          organisasi: orgRes || [], wilayah: wilRes || [], cabang: cabRes || [], gudang: gudangRes || [],
          statusKaryawan: statusKaryawanRes || [], jenisMutasi: jenisMutasiRes || [], positions: positionsRes || [],
          provinsi: provRes || [], publicBranches: [],
          banks: banksRes || [], asuransi: asuransiRes || [], pensionProviders: pensionProvRes || [],
          jenjang: jenjangRes || [], institusi: institusiRes || [], jurusan: jurusanRes || [],
        });
      } catch (mErr) {
        console.warn('Failed to fetch masters', mErr);
      }
    };

    // Fetch employees and masters in parallel
    await Promise.allSettled([
      fetchMasters(),
      (async () => {
        try {
          const skip = (page - 1) * PAGE_SIZE;
          const params = new URLSearchParams({
            skip: String(skip),
            limit: String(PAGE_SIZE),
            search: searchVal,
            active: 'true',
          });
          if (fApp) params.append('is_mobile_active', fApp);
          if (fOrg) params.append('id_organisasi', fOrg);
          if (fWil) params.append('id_wilayah', fWil);
          if (fCab) params.append('id_cabang', fCab);
          if (fGud) params.append('id_gudang', fGud);
          const empRes = await apiRequest(`/hrm/karyawan/personal-data?${params.toString()}`);
          setEmployees(empRes.items || []);
          setTotalEmployees(empRes.total || 0);
        } catch (err: any) {
          setError(err.message || 'Gagal menghubungkan ke server');
        }
      })(),
    ]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData(search, currentPage, filterApp, filterOrg, filterWilayah, filterCabang, filterGudang);
  }, [currentPage]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (currentPage === 1) {
        fetchData(search, 1, filterApp, filterOrg, filterWilayah, filterCabang, filterGudang);
      } else {
        setCurrentPage(1);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  useEffect(() => {
    if (currentPage === 1) {
      fetchData(search, 1, filterApp, filterOrg, filterWilayah, filterCabang, filterGudang);
    } else {
      setCurrentPage(1);
    }
  }, [filterApp, filterOrg, filterWilayah, filterCabang, filterGudang]);

  useEffect(() => {
    document.body.style.overflow = showDrawer ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [showDrawer]);

  // Auto-fetch mutations when switching to the mutasi tab
  useEffect(() => {
    if (activeMainTab === 'mutasi' && selectedId) {
      fetchMutations(selectedId);
    }
    if (activeMainTab === 'dokumen' && selectedId) {
      fetchDocuments(selectedId);
      fetchDocTypes();
    }
    if (activeMainTab === 'kontrak' && selectedId) {
      fetchContracts(selectedId);
    }
    if (activeMainTab === 'kontak_darurat' && selectedId) {
      fetchEmergencyContacts(selectedId);
    }
  }, [activeMainTab, selectedId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (selectedId) {
        await apiRequest(`/hrm/karyawan/personal-data/${selectedId}`, { method: 'PUT', body: JSON.stringify(formData) });
      } else {
        await apiRequest('/hrm/karyawan/personal-data', { method: 'POST', body: JSON.stringify(formData) });
      }
      setShowDrawer(false);
      resetForm();
      fetchData();
      addToast('Data karyawan berhasil disimpan!', 'success');
    } catch (err: any) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (emp: any) => {
    try {
      const fullEmp = await apiRequest(`/hrm/karyawan/personal-data/${emp.id}`);
      setFormData({
        ...fullEmp,
        religion: fullEmp.religion?.toString() || '',
        account_bank: fullEmp.account_bank?.toString() || '',
        id_organisasi: fullEmp.id_organisasi?.toString() || '',
        id_wilayah: fullEmp.id_wilayah?.toString() || '',
        id_cabang: fullEmp.id_cabang?.toString() || '',
        id_gudang: fullEmp.id_gudang?.toString() || '',
        is_trainer: fullEmp.is_trainer || 'N',
        trainer_expertise: fullEmp.trainer_expertise || '',
        trainer_level: fullEmp.trainer_level || 'Internal',
        trainer_bio: fullEmp.trainer_bio || '',
        benefit_ids: fullEmp.benefit_ids || fullEmp.benefits?.map((b: any) => b.id) || [],
        awards: fullEmp.awards || [],
        contributions: fullEmp.contributions || [],
        education_details: fullEmp.education_details || [],
        family_members: fullEmp.family_members || [],
        experience: fullEmp.experience || [],
        training_details: fullEmp.training_details || [],
        violations: fullEmp.violations || [],
        assets: fullEmp.assets || [],
        trainer_courses: fullEmp.trainer_courses || []
      });
      setSelectedId(fullEmp.id);
      setShowDrawer(true);
    } catch (err: any) {
      addToast(err.message || 'Gagal memuat data karyawan', 'error');
    }
  };

  const handleDelete = (id: string) => {
    setModalConfirm({
      show: true,
      title: 'Hapus Data',
      message: 'Apakah Anda yakin ingin menghapus data karyawan ini? Tindakan ini tidak dapat dibatalkan.',
      onConfirm: async () => {
        try {
          await apiRequest(`/hrm/karyawan/personal-data/${id}`, { method: 'DELETE' });
          addToast('Data karyawan berhasil dihapus!', 'success');
          fetchData();
        } catch (err: any) {
          addToast(err.message, 'error');
        }
      }
    });
  };

  const openMasterDialog = (config: typeof masterDialogConfig) => {
    setMasterDialogConfig(config);
    setMasterForm({});
    setMasterDialogOpen(true);
  };

  const handleMasterAdd = async () => {
    if (!masterDialogConfig) return;
    const payload: Record<string, string> = {};
    for (const f of masterDialogConfig.fields) {
      const val = (masterForm[f.key] || '').trim();
      if (f.required && !val) {
        addToast(`${f.label} wajib diisi!`, 'warning');
        return;
      }
      payload[f.key] = val;
    }
    try {
      await apiRequest(masterDialogConfig.endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      addToast('Data berhasil ditambahkan!', 'success');
      setMasterDialogOpen(false);
      setMasterDialogConfig(null);
      setMasterForm({});
      masterDialogConfig.onSuccess();
    } catch (err: any) {
      addToast(err.message || 'Gagal menambahkan data', 'error');
    }
  };

  const handleBenefitChange = (id: number) => {
    const current = [...formData.benefit_ids];
    const idx = current.indexOf(id);
    if (idx > -1) current.splice(idx, 1); else current.push(id);
    setFormData({ ...formData, benefit_ids: current });
  };

  const handleSelectAllBenefits = () => setFormData({ ...formData, benefit_ids: masters.benefits.map((b: any) => b.id) });
  const handleUnselectAllBenefits = () => setFormData({ ...formData, benefit_ids: [] });
  const filteredBenefits = masters.benefits.filter((b: any) => (b.benefit || '').toLowerCase().includes(benefitSearch.toLowerCase()));

  const fd = formData;
  const sf = (patch: any) => setFormData({ ...fd, ...patch });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cabRef = useRef<HTMLDivElement>(null);
  const agamaRef = useRef<HTMLDivElement>(null);
  const bankRef = useRef<HTMLDivElement>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        sf({ foto: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerTitle}>
          <h1>Data Induk Karyawan</h1>
          <p>Database profil dan informasi personal karyawan</p>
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
          {canCreate && <button className={styles.btnPrimary} onClick={() => { resetForm(); setShowDrawer(true); }}>
            <UserPlus size={16} /> Tambah Karyawan
          </button>}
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
              <label className={styles.filterLabel}>Aplikasi Mobile</label>
              <Select2 
                className={styles.filterSelect}
                value={filterApp} 
                onChange={(val) => setFilterApp(val)}
                options={[
                  { value: "", label: "Semua Status" },
                  { value: "true", label: "Ya (Aktif)" },
                  { value: "false", label: "No (Belum Aktivasi)" }
                ]}
                placeholder="Semua Status"
              />
            </div>

            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Unit Bisnis</label>
              <Select2 
                className={styles.filterSelect}
                value={filterOrg} 
                onChange={(val) => {
                  setFilterOrg(val ? String(val) : '');
                  setFilterWilayah('');
                  setFilterCabang('');
                  setFilterGudang('');
                }}
                options={[
                  { value: "", label: "Semua Unit Bisnis" },
                  ...(masters.organisasi || []).map((o: any) => ({ value: String(o.id), label: o.name }))
                ]}
                placeholder="Semua Unit Bisnis"
              />
            </div>

            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Wilayah</label>
              <Select2 
                className={styles.filterSelect}
                value={filterWilayah} 
                disabled={!filterOrg}
                onChange={(val) => {
                  setFilterWilayah(val ? String(val) : '');
                  setFilterCabang('');
                  setFilterGudang('');
                }}
                options={[
                  { value: "", label: "Semua Wilayah" },
                  ...(masters.wilayah || [])
                    .filter((w: any) => {
                      if (!filterOrg) return true;
                      const org = (masters.organisasi || []).find((o: any) => String(o.id) === filterOrg);
                      return org && w.jenis_bisnis === org.name;
                    })
                    .map((w: any) => ({ value: String(w.id), label: w.name }))
                ]}
                placeholder="Semua Wilayah"
              />
            </div>

            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Cabang</label>
              <Select2 
                className={styles.filterSelect}
                value={filterCabang} 
                disabled={!filterWilayah}
                onChange={(val) => {
                  setFilterCabang(val ? String(val) : '');
                  setFilterGudang('');
                }}
                options={[
                  { value: "", label: "Semua Cabang" },
                  ...(masters.cabang || [])
                    .filter((c: any) => {
                      if (!filterWilayah) return true;
                      const wil = (masters.wilayah || []).find((w: any) => String(w.id) === filterWilayah);
                      return wil && c.id_prov === wil.id_prov && c.jenis_bisnis === wil.jenis_bisnis;
                    })
                    .map((c: any) => ({ value: String(c.id), label: c.name }))
                ]}
                placeholder="Semua Cabang"
              />
            </div>

            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Gudang / Workshop</label>
              <Select2 
                className={styles.filterSelect}
                value={filterGudang} 
                disabled={!filterCabang}
                onChange={(val) => setFilterGudang(val ? String(val) : '')}
                options={[
                  { value: "", label: "Semua Gudang / Workshop" },
                  ...(masters.gudang || [])
                    .filter((g: any) => {
                      if (!filterCabang) return true;
                      const cab = (masters.cabang || []).find((c: any) => String(c.id) === filterCabang);
                      return cab && g.id_prov === cab.id_prov && g.id_kab_kota === cab.id_kab_kota;
                    })
                    .map((g: any) => ({ value: String(g.id), label: g.name }))
                ]}
                placeholder="Semua Gudang / Workshop"
              />
            </div>

            {(filterApp || filterOrg || filterWilayah || filterCabang || filterGudang) && (
              <button 
                className={styles.filterResetBtn} 
                onClick={() => {
                  setFilterApp('');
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
              <>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nama Karyawan / NIK</th>
                    <th>Kontak</th>
                    <th>Usia</th>
                    <th>Masa Kerja</th>
                    <th>Lokasi Kerja</th>
                    <th>Aplikasi</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => {
                    const age = emp.birthday ? new Date().getFullYear() - new Date(emp.birthday).getFullYear() : '-';
                    const service = emp.joined_date ? new Date().getFullYear() - new Date(emp.joined_date).getFullYear() : '0';
                    const orgName = emp.id_organisasi ? (masters.organisasi.find(o => String(o.id) === String(emp.id_organisasi))?.name || '-') : '-';
                    const wilName = emp.id_wilayah ? (masters.wilayah.find((w: any) => String(w.id) === String(emp.id_wilayah))?.name || '-') : '-';
                    const cabName = emp.id_cabang ? (masters.cabang.find((c: any) => String(c.id) === String(emp.id_cabang))?.name || '-') : '-';
                    const gudangName = emp.id_gudang ? (masters.gudang.find((g: any) => String(g.id) === String(emp.id_gudang))?.name || '-') : '-';

                    return (
                      <tr key={emp.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: '12px', flexShrink: 0, overflow: 'hidden' }}>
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
                        <td>{age} thn</td>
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
                            <span
                              style={{
                                background: '#eff6ff',
                                color: '#1e40af',
                                border: '1px solid #bfdbfe',
                                padding: '2px 8px',
                                borderRadius: '4px',
                                fontSize: '10px',
                                fontWeight: 600,
                                display: 'inline-block'
                              }}
                            >
                              Ya
                            </span>
                          ) : (
                            <span
                              style={{
                                background: '#fee2e2',
                                color: '#991b1b',
                                border: '1px solid #fecaca',
                                padding: '2px 8px',
                                borderRadius: '4px',
                                fontSize: '10px',
                                fontWeight: 600,
                                display: 'inline-block'
                              }}
                            >
                              No
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                            {canUpdate && <button className={styles.btnIcon} onClick={() => handleEdit(emp)}><Edit size={14} /></button>}
                            {canDelete && <button className={styles.btnIcon} style={{ color: '#ef4444' }} onClick={() => handleDelete(emp.id)}><Trash2 size={14} /></button>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Pagination Controls */}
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
              </>
        </div>
      </div>
    </div>
  </main>

      {showDrawer && (
        <div className={styles.modalOverlay} onClick={(e) => { if (e.target === e.currentTarget) setOpenDropdown(null); }}>
          <div className={styles.modalContent}>
            {/* Header */}
            <div className={styles.modalHeader}>
              <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>
                {selectedId ? 'Edit Profil Karyawan' : 'Profil Karyawan Baru'}
              </h2>
              <button className={styles.closeBtn} onClick={() => setShowDrawer(false)}><X size={18} /></button>
            </div>

            {/* Tabs */}
            <div className={styles.tabContainer}>
              {[
                { id: 'utama', label: 'Data Utama' },
                { id: 'rekam_jejak', label: 'Riwayat Lengkap' },
                { id: 'dokumen', label: 'Dokumen' },
                { id: 'kontrak', label: 'Kontrak Kerja' },
                { id: 'kontak_darurat', label: 'Kontak Darurat' },
                { id: 'pelanggaran', label: 'Pelanggaran' },
                { id: 'aset', label: 'Aset Karyawan' },
                { id: 'mutasi', label: 'Mutasi & Penempatan' }
              ].map(tab => (
                <div key={tab.id} className={`${styles.tab} ${activeMainTab === tab.id ? styles.tabActive : ''}`} onClick={() => setActiveMainTab(tab.id)}>
                  {tab.label.toUpperCase()}
                </div>
              ))}
            </div>

            {/* Body */}
            <div className={styles.modalBody}>
              {activeMainTab === 'utama' ? (
                <form onSubmit={handleSave} onClick={() => openDropdown && setOpenDropdown(null)} style={{ paddingBottom: openDropdown ? '200px' : '0px', transition: 'padding-bottom 0.15s ease' }}>

                  {/* FOTO + INFORMASI PROFIL */}
                  <div className={styles.photoInfoRow}>
                    <div 
                      className={styles.photoBox} 
                      onClick={() => fileInputRef.current?.click()}
                      style={{ cursor: 'pointer', position: 'relative', overflow: 'hidden' }}
                    >
                      {fd.foto ? (
                        <>
                          <img 
                            src={fd.foto} 
                            alt="Profile" 
                            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} 
                          />
                          <div className={styles.photoOverlay}>
                            <Camera size={24} />
                            <span style={{ color: '#fff', fontSize: '10px', marginTop: '2px' }}>Ubah Foto</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <Camera size={52} />
                          <span>Upload Foto Profil</span>
                        </>
                      )}
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        accept="image/*" 
                        style={{ display: 'none' }} 
                        onChange={handlePhotoChange} 
                      />
                    </div>
                    <div className={styles.formSection} style={{ flex: 1, minWidth: 0, zIndex: openDropdown === 'agama' ? 100 : 1, position: 'relative' }}>
                      <div className={styles.sectionTitle}><User size={13} /> <h3>Informasi Profil</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.infoGrid}>
                          {/* Row 1 */}
                          <div className={`${styles.fg} ${styles.c1}`}><label>NIP *</label><input required value={fd.emp_number || ''} onChange={e => sf({ emp_number: e.target.value })} /></div>
                          <div className={`${styles.fg} ${styles.c1}`}><label>Nama Lengkap *</label><input required value={fd.name || ''} onChange={e => sf({ name: e.target.value })} /></div>
                          <div className={`${styles.fg} ${styles.c1}`}><label>ID Card (KTP)</label><input value={fd.id_card || ''} onChange={e => sf({ id_card: e.target.value })} /></div>
                          {/* Row 2 */}
                          <div className={`${styles.fg} ${styles.c1}`}>
                            <label>Jenis Kelamin</label>
                            <Select2
                              value={fd.gender || ''}
                              onChange={val => sf({ gender: val })}
                              options={[
                                { value: 'M', label: 'Laki-laki' },
                                { value: 'F', label: 'Perempuan' }
                              ]}
                              placeholder="Pilih Gender..."
                            />
                          </div>
                          <div className={`${styles.fg} ${styles.c1}`}><label>Tempat Lahir</label><input value={fd.born_place || ''} onChange={e => sf({ born_place: e.target.value })} /></div>
                          <div className={`${styles.fg} ${styles.c1}`}><label>Tanggal Lahir</label><input type="date" value={fd.birthday || ''} onChange={e => sf({ birthday: e.target.value })} /></div>
                          <div className={`${styles.fg} ${styles.c1}`}>
                            <label>Agama</label>
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <div style={{ flex: 1 }}>
                                <Select2
                                  value={fd.religion !== undefined && fd.religion !== null ? String(fd.religion) : ''}
                                  onChange={val => sf({ religion: val ? val.toString() : '' })}
                                  options={(masters.religions || []).filter((r: any) => r && r.nama).map((r: any) => ({ value: String(r.id), label: r.nama }))}
                                  placeholder="Pilih Agama..."
                                />
                              </div>
                              <button type="button" onClick={() => openMasterDialog({
                                title: 'Tambah Agama',
                                endpoint: '/hrm/masters/agama',
                                fields: [{ key: 'nama', label: 'Nama Agama', placeholder: 'Contoh: Kristen', required: true }],
                                onSuccess: async () => {
                                  const res = await apiRequest('/hrm/masters/agama').catch(() => []);
                                  setMasters(prev => ({ ...prev, religions: res || [] }));
                                }
                              })}
                                style={{ background: '#22c55e', color: '#fff', border: 'none', borderRadius: '6px', width: '28px', height: '28px', cursor: 'pointer', fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                                title="Tambah Agama">+</button>
                            </div>
                          </div>
                          {/* Row 3 */}
                          <div className={`${styles.fg} ${styles.c1}`}><label>No Kartu Keluarga</label><input value={fd.family_card || ''} onChange={e => sf({ family_card: e.target.value })} /></div>
                          <div className={`${styles.fg} ${styles.c1}`} style={{ display: 'none' }}><label>No PTKP</label><input value={fd.ptkp_id || ''} onChange={e => sf({ ptkp_id: e.target.value })} /></div>
                          {/* Row 4 */}
                          <div className={`${styles.fg} ${styles.c1}`}><label>No NPWP</label><input value={fd.npwp_no || ''} onChange={e => sf({ npwp_no: e.target.value })} /></div>
                          <div className={`${styles.fg} ${styles.c3}`} style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '20px', paddingTop: '18px' }}>
                            <label className={styles.checkboxLabel}><input type="checkbox" checked={fd.active} onChange={e => sf({ active: e.target.checked })} /><span>Aktif</span></label>
                            <label className={styles.checkboxLabel}><input type="checkbox" checked={fd.smoker === 'Y'} onChange={e => sf({ smoker: e.target.checked ? 'Y' : 'N' })} /><span>Merokok?</span></label>
                            <label className={styles.checkboxLabel}><input type="checkbox" checked={fd.is_team_leader === 1} onChange={e => sf({ is_team_leader: e.target.checked ? 1 : 0 })} /><span>Team Leader</span></label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* BARIS 1: ALAMAT · KORESPONDEN · REKENING */}
                  <div className={styles.rowGrid} style={{ gridTemplateColumns: '1.25fr 2fr 1.75fr' }}>
                    <div className={styles.formSection}>
                      <div className={styles.sectionTitle}><MapPin size={13} /> <h3>Alamat</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.fg}><label>Alamat Lengkap</label><textarea rows={3} value={fd.addr_street || ''} onChange={e => sf({ addr_street: e.target.value })} /></div>
                      </div>
                    </div>
                    <div className={styles.formSection}>
                      <div className={styles.sectionTitle}><Phone size={13} /> <h3>Koresponden</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.rowGrid} style={{ gridTemplateColumns: '1fr 1fr' }}>
                          <div className={styles.fg}><label>HP</label><input value={fd.mobile || ''} onChange={e => sf({ mobile: e.target.value })} /></div>
                          <div className={styles.fg}><label>Telp Rumah</label><input value={fd.telephone || ''} onChange={e => sf({ telephone: e.target.value })} /></div>
                          <div className={styles.fg}><label>Telp Kantor</label><input value={fd.work || ''} onChange={e => sf({ work: e.target.value })} /></div>
                          <div className={styles.fg}><label>Email</label><input type="email" value={fd.email || ''} onChange={e => sf({ email: e.target.value })} /></div>
                        </div>
                      </div>
                    </div>
                    <div className={styles.formSection} onClick={e => e.stopPropagation()}>
                      <div className={styles.sectionTitle}><CreditCard size={13} /> <h3>Rekening</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.fg}>
                          <label>Nama Bank</label>
                          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <div style={{ flex: 1 }}>
                              <Select2
                                value={fd.account_bank || ''}
                                onChange={val => sf({ account_bank: val ? String(val) : '' })}
                                options={(masters.banks || []).map((b: any) => ({ value: String(b.id), label: `${b.nama_bank} (${b.kode_bank})` }))}
                                placeholder="Pilih Bank..."
                              />
                            </div>
                            <button type="button" onClick={() => openMasterDialog({
                              title: 'Tambah Bank Baru',
                              endpoint: '/hrm/masters/banks',
                              fields: [
                                { key: 'nama_bank', label: 'Nama Bank', placeholder: 'Contoh: Bank Central Asia', required: true },
                                { key: 'kode_bank', label: 'Kode Bank', placeholder: 'Contoh: BCA', required: true }
                              ],
                              onSuccess: async () => {
                                const res = await apiRequest('/hrm/masters/banks').catch(() => []);
                                setMasters(prev => ({ ...prev, banks: res || [] }));
                              }
                            })}
                              style={{ background: '#22c55e', color: '#fff', border: 'none', borderRadius: '6px', width: '28px', height: '28px', cursor: 'pointer', fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                              title="Tambah Bank">+</button>
                          </div>
                        </div>
                        <div className={styles.fg}><label>No Rekening</label><input value={fd.account_no || ''} onChange={e => sf({ account_no: e.target.value })} /></div>
                      </div>
                    </div>
                  </div>

                  {/* BARIS 2: PASSPORT · ENGAGEMENT · TERMINATION */}
                  <div className={styles.rowGrid} style={{ gridTemplateColumns: '1fr 2fr 1fr' }}>
                    <div className={styles.formSection}>
                      <div className={styles.sectionTitle}><Globe size={13} /> <h3>Passport</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.fg}><label>No Passport</label><input value={fd.passport_no || ''} onChange={e => sf({ passport_no: e.target.value })} /></div>
                        <div className={styles.fg}><label>Passport Expire</label><input type="date" value={fd.passport_expire || ''} onChange={e => sf({ passport_expire: e.target.value })} /></div>
                      </div>
                    </div>
                    <div className={styles.formSection}>
                      <div className={styles.sectionTitle}><ArrowRightLeft size={13} /> <h3>Engagement</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.rowGrid} style={{ gridTemplateColumns: '1fr 1fr', marginBottom: '0px' }}>
                          <div className={styles.fg}><label>Tgl Bergabung</label><input type="date" value={fd.joined_date || ''} onChange={e => sf({ joined_date: e.target.value })} /></div>
                          <div className={styles.fg}><label>Contract Expire</label><input type="date" value={fd.contract_expire || ''} onChange={e => sf({ contract_expire: e.target.value })} /></div>
                        </div>
                        <div className={styles.fg}>
                          <label>Status Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
                          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <div style={{ flex: 1 }}>
                              <Select2
                                value={fd.employment_status !== undefined && fd.employment_status !== null ? String(fd.employment_status) : ''}
                                onChange={val => sf({ employment_status: val ? parseInt(val) : null })}
                                options={masters.statusKaryawan ? masters.statusKaryawan.map((sk: any) => ({ value: String(sk.id), label: sk.name })) : []}
                                placeholder="Pilih Status..."
                              />
                            </div>
                            <button type="button" onClick={() => openMasterDialog({
                              title: 'Tambah Status Karyawan',
                              endpoint: '/hrm/masters/status-karyawan',
                              fields: [{ key: 'name', label: 'Nama Status', placeholder: 'Contoh: Freelance', required: true }],
                              onSuccess: async () => {
                                const res = await apiRequest('/hrm/masters/status-karyawan').catch(() => []);
                                setMasters(prev => ({ ...prev, statusKaryawan: res || [] }));
                              }
                            })}
                              style={{ background: '#22c55e', color: '#fff', border: 'none', borderRadius: '6px', width: '28px', height: '28px', cursor: 'pointer', fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                              title="Tambah Status">+</button>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className={styles.formSection}>
                      <div className={styles.sectionTitle}><AlertCircle size={13} /> <h3>Termination</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.fg}><label>Alasan</label><input value={fd.termination_id || ''} onChange={e => sf({ termination_id: e.target.value })} /></div>
                        <div className={styles.fg}><label>Tgl Termination</label><input type="date" value={fd.termination_date || ''} onChange={e => sf({ termination_date: e.target.value })} /></div>
                      </div>
                    </div>
                  </div>

                  {/* BARIS 3: BPJS TK · BPJS KES · ASURANSI · PENSION */}
                  <div className={styles.rowGrid} style={{ gridTemplateColumns: '1.25fr 1.25fr 2fr 1.5fr' }}>
                    <div className={styles.formSection}>
                      <div className={styles.sectionTitle}><Shield size={13} /> <h3>BPJS Ketenagakerjaan</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.fg}><label>No BPJS TK</label><input value={fd.bpjs_ketenagakerjaan || ''} onChange={e => sf({ bpjs_ketenagakerjaan: e.target.value })} /></div>
                        <div className={styles.fg}><label>TK Expire</label><input type="date" value={fd.bpjs_ketenagakerjaan_expire || ''} onChange={e => sf({ bpjs_ketenagakerjaan_expire: e.target.value })} /></div>
                      </div>
                    </div>
                    <div className={styles.formSection}>
                      <div className={styles.sectionTitle}><Shield size={13} /> <h3>BPJS Kesehatan</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.fg}><label>No BPJS Kes</label><input value={fd.bpjs_kesehatan || ''} onChange={e => sf({ bpjs_kesehatan: e.target.value })} /></div>
                        <div className={styles.fg}><label>Kes Expire</label><input type="date" value={fd.bpjs_kesehatan_expire || ''} onChange={e => sf({ bpjs_kesehatan_expire: e.target.value })} /></div>
                      </div>
                    </div>
                    <div className={styles.formSection}>
                      <div className={styles.sectionTitle}><Activity size={13} /> <h3>Asuransi Kesehatan</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.rowGrid} style={{ gridTemplateColumns: '1fr 1fr', marginBottom: '0px' }}>
                          <div className={styles.fg}>
                            <label>Nama Asuransi</label>
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <div style={{ flex: 1 }}>
                                <Select2
                                  value={fd.health_insurance_id !== undefined && fd.health_insurance_id !== null ? String(fd.health_insurance_id) : ''}
                                  onChange={val => sf({ health_insurance_id: val ? parseInt(val) : null })}
                                  options={(masters.asuransi || []).map((a: any) => ({ value: String(a.id), label: a.name }))}
                                  placeholder="Pilih Asuransi..."
                                />
                              </div>
                              <button type="button" onClick={() => openMasterDialog({
                                title: 'Tambah Asuransi',
                                endpoint: '/hrm/masters/asuransi',
                                fields: [
                                  { key: 'name', label: 'Nama Asuransi', placeholder: 'Contoh: Asuransi Sinar Mas', required: true },
                                  { key: 'code', label: 'Kode', placeholder: 'Contoh: ASM' }
                                ],
                                onSuccess: async () => {
                                  const res = await apiRequest('/hrm/masters/asuransi').catch(() => []);
                                  setMasters(prev => ({ ...prev, asuransi: res || [] }));
                                }
                              })}
                                style={{ background: '#22c55e', color: '#fff', border: 'none', borderRadius: '6px', width: '28px', height: '28px', cursor: 'pointer', fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                                title="Tambah Asuransi">+</button>
                            </div>
                          </div>
                          <div className={styles.fg}><label>No Asuransi</label><input value={fd.health_insurance_no || ''} onChange={e => sf({ health_insurance_no: e.target.value })} /></div>
                        </div>
                        <div className={styles.fg}><label>Expire</label><input type="date" value={fd.health_insurance_expire || ''} onChange={e => sf({ health_insurance_expire: e.target.value })} /></div>
                      </div>
                    </div>
                    <div className={styles.formSection}>
                      <div className={styles.sectionTitle}><Building2 size={13} /> <h3>Pension</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.fg}>
                          <label>Nama Provider</label>
                          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                            <div style={{ flex: 1 }}>
                              <Select2
                                value={fd.pension_provider_id !== undefined && fd.pension_provider_id !== null ? String(fd.pension_provider_id) : ''}
                                onChange={val => sf({ pension_provider_id: val ? parseInt(val) : null })}
                                options={(masters.pensionProviders || []).map((p: any) => ({ value: String(p.id), label: p.name }))}
                                placeholder="Pilih Provider..."
                              />
                            </div>
                            <button type="button" onClick={() => openMasterDialog({
                              title: 'Tambah Pension Provider',
                              endpoint: '/hrm/masters/pension-providers',
                              fields: [
                                { key: 'name', label: 'Nama Provider', placeholder: 'Contoh: DPLK Mandiri', required: true },
                                { key: 'code', label: 'Kode', placeholder: 'Contoh: DPLK' }
                              ],
                              onSuccess: async () => {
                                const res = await apiRequest('/hrm/masters/pension-providers').catch(() => []);
                                setMasters(prev => ({ ...prev, pensionProviders: res || [] }));
                              }
                            })}
                              style={{ background: '#22c55e', color: '#fff', border: 'none', borderRadius: '6px', width: '28px', height: '28px', cursor: 'pointer', fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                              title="Tambah Provider">+</button>
                          </div>
                        </div>
                        <div className={styles.fg}><label>Policy No</label><input value={fd.pension_no || ''} onChange={e => sf({ pension_no: e.target.value })} /></div>
                      </div>
                    </div>
                  </div>

                  {/* WILAYAH KERJA */}
                  <div className={styles.formSection} style={{ marginBottom: '12px', position: 'relative', width: '100%' }}>
                      <div className={styles.sectionTitle}><Building2 size={13} /> <h3>Wilayah Kerja</h3></div>
                      <div className={styles.sectionBody}>
                        <div className={styles.rowGrid} style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                          
                          {/* Unit Bisnis */}
                          <div className={styles.fg}>
                            <label>Unit Bisnis *</label>
                            <Select2
                              value={fd.id_organisasi !== undefined && fd.id_organisasi !== null ? String(fd.id_organisasi) : ''}
                              onChange={val => {
                                sf({
                                  id_organisasi: val ? String(val) : '',
                                  id_wilayah: '',
                                  id_cabang: '',
                                  id_gudang: ''
                                });
                              }}
                              options={(masters.organisasi || []).map((o: any) => ({ value: String(o.id), label: o.name }))}
                              placeholder="Pilih Unit Bisnis..."
                              disabled={!!fd.id_organisasi && !!fd.id_wilayah && !!fd.id_cabang && !!fd.id_gudang}
                            />
                          </div>

                           {/* Wilayah */}
                           <div className={styles.fg}>
                             <label>Wilayah *</label>
                             <Select2
                               value={fd.id_wilayah !== undefined && fd.id_wilayah !== null ? String(fd.id_wilayah) : ''}
                               onChange={val => {
                                 sf({
                                   id_wilayah: val ? String(val) : '',
                                   id_cabang: '',
                                   id_gudang: ''
                                 });
                               }}
                               options={(masters.wilayah || [])
                                 .filter((w: any) => {
                                   const org = (masters.organisasi || []).find((o: any) => String(o.id) === String(fd.id_organisasi));
                                   return org && w.jenis_bisnis === org.name;
                                 })
                                 .map((w: any) => ({ value: String(w.id), label: w.name }))}
                                placeholder={!fd.id_organisasi ? 'Pilih Unit Bisnis dahulu' : 'Pilih Wilayah...'}
                                disabled={!!fd.id_organisasi && !!fd.id_wilayah && !!fd.id_cabang && !!fd.id_gudang}
                             />
                           </div>

                           {/* Cabang */}
                           <div className={styles.fg}>
                             <label>Cabang *</label>
                             <Select2
                               value={fd.id_cabang !== undefined && fd.id_cabang !== null ? String(fd.id_cabang) : ''}
                               onChange={val => {
                                 sf({
                                   id_cabang: val ? String(val) : '',
                                   id_gudang: '',
                                   timezone: (masters.cabang || []).find((c: any) => String(c.id) === String(val))?.timezone || 'Asia/Jakarta'
                                 });
                               }}
                               options={(masters.cabang || [])
                                 .filter((c: any) => {
                                   const wil = (masters.wilayah || []).find((w: any) => String(w.id) === String(fd.id_wilayah));
                                   return wil && c.id_prov === wil.id_prov && c.jenis_bisnis === wil.jenis_bisnis;
                                 })
                                 .map((c: any) => ({ value: String(c.id), label: c.name }))}
                                placeholder={!fd.id_wilayah ? 'Pilih Wilayah dahulu' : 'Pilih Cabang...'}
                                disabled={!!fd.id_organisasi && !!fd.id_wilayah && !!fd.id_cabang && !!fd.id_gudang}
                             />
                           </div>

                           {/* Gudang / Workshop */}
                           <div className={styles.fg}>
                             <label>Gudang / Workshop *</label>
                             <Select2
                               value={fd.id_gudang !== undefined && fd.id_gudang !== null ? String(fd.id_gudang) : ''}
                               onChange={val => {
                                 sf({
                                   id_gudang: val ? String(val) : '',
                                   timezone: (masters.gudang || []).find((g: any) => String(g.id) === String(val))?.timezone || 'Asia/Jakarta'
                                 });
                               }}
                               options={(masters.gudang || [])
                                 .filter((g: any) => {
                                   const cab = (masters.cabang || []).find((c: any) => String(c.id) === String(fd.id_cabang));
                                   return cab && g.id_prov === cab.id_prov && g.id_kab_kota === cab.id_kab_kota && g.jenis_bisnis === cab.jenis_bisnis;
                                 })
                                 .map((g: any) => ({ value: String(g.id), label: g.name }))}
                                placeholder={!fd.id_cabang ? 'Pilih Cabang dahulu' : 'Pilih Gudang...'}
                                disabled={!!fd.id_organisasi && !!fd.id_wilayah && !!fd.id_cabang && !!fd.id_gudang}
                             />
                           </div>

                          {/* Timezone — hidden, auto-set from cabang/gudang selection */}
                          <input type="hidden" value={fd.timezone || 'Asia/Jakarta'} readOnly />

                        </div>
                      </div>
                  </div>

                  {/* BENEFIT */}
                  <div className={styles.formSection}>
                    <div className={styles.sectionTitle}><Save size={13} /> <h3>Benefit</h3></div>
                    <div className={styles.sectionBody}>
                      <div className={styles.benefitHeader}>
                        <div className={styles.benefitSearch}>
                          <Search size={13} />
                          <input placeholder="Cari Benefit..." value={benefitSearch} onChange={(e) => setBenefitSearch(e.target.value)} />
                        </div>
                        <div className={styles.benefitActions}>
                          <button type="button" className={styles.btnText} onClick={handleSelectAllBenefits}>Pilih Semua</button>
                          <button type="button" className={styles.btnText} onClick={handleUnselectAllBenefits}>Hapus Semua</button>
                        </div>
                      </div>
                      <div className={styles.checkboxGrid}>
                        {filteredBenefits.map((b: any) => (
                          <label key={b.id} className={styles.checkboxLabel}>
                            <input type="checkbox" checked={formData.benefit_ids.includes(b.id)} onChange={() => handleBenefitChange(b.id)} />
                            <span>{b.benefit}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                </form>
              ) : activeMainTab === 'rekam_jejak' ? (
                <div style={{ padding: '20px' }}>
                  {/* Sub-tabs for Rekam Jejak */}
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', overflowX: 'auto', paddingBottom: '8px', borderBottom: '1px solid #e2e8f0' }}>
                    {[
                      { id: 'pendidikan', label: 'Pendidikan' },
                      { id: 'keluarga', label: 'Keluarga' },
                      { id: 'pengalaman', label: 'Pengalaman Kerja' },
                      { id: 'karir', label: 'Karir (Precareer)' },
                      { id: 'pelatihan', label: 'Pelatihan' },
                      { id: 'trainer', label: 'Trainer Info' },
                      { id: 'penghargaan', label: 'Penghargaan' },
                      { id: 'kontribusi', label: 'Kontribusi' }
                    ].map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveRekamJejakTab(tab.id)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '20px',
                          border: 'none',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          background: activeRekamJejakTab === tab.id ? '#1e293b' : '#f1f5f9',
                          color: activeRekamJejakTab === tab.id ? '#ffffff' : '#64748b'
                        }}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  
                  {activeRekamJejakTab === 'pendidikan' ? (
                    <div>
                  <div className={styles.formSection}>
                    <div className={styles.sectionTitle}><Briefcase size={13} /> <h3>Daftar Pendidikan Formal</h3></div>
                    <div className={styles.sectionBody}>
                      <table className={styles.table} style={{ marginBottom: 12 }}>
                        <thead>
                          <tr><th>Jenjang</th><th>Institusi</th><th>Jurusan</th><th>Tahun</th><th /></tr>
                        </thead>
                        <tbody>
                          {fd.education_details.length > 0 ? fd.education_details.map((edu: any, idx: number) => (
                            <tr key={idx}>
                              <td style={{ minWidth: '140px' }}>
                                <div style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
                                  <div style={{ flex: 1 }}>
                                    <Select2
                                      value={edu.level || ''}
                                      onChange={val => { const list = [...fd.education_details]; list[idx] = {...list[idx], level: val || ''}; sf({ education_details: list }); }}
                                      options={(masters.jenjang || []).map((j: any) => ({ value: j.name, label: `${j.code} - ${j.name}` }))}
                                      placeholder="Pilih..."
                                    />
                                  </div>
                                  <button type="button" onClick={() => openMasterDialog({
                                    title: 'Tambah Jenjang', endpoint: '/hrm/masters/jenjang',
                                    fields: [{ key: 'name', label: 'Nama Jenjang', placeholder: 'Contoh: D3', required: true }, { key: 'code', label: 'Kode', placeholder: 'Contoh: D3' }],
                                    onSuccess: async () => { const res = await apiRequest('/hrm/masters/jenjang').catch(() => []); setMasters(prev => ({ ...prev, jenjang: res || [] })); }
                                  })} style={{ background: '#22c55e', color: '#fff', border: 'none', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>+</button>
                                </div>
                              </td>
                              <td style={{ minWidth: '180px' }}>
                                <div style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
                                  <div style={{ flex: 1 }}>
                                    <Select2
                                      value={edu.institution || ''}
                                      onChange={val => { const list = [...fd.education_details]; list[idx] = {...list[idx], institution: val || ''}; sf({ education_details: list }); }}
                                      options={(masters.institusi || []).map((i: any) => ({ value: i.name, label: i.name }))}
                                      placeholder="Pilih..."
                                    />
                                  </div>
                                  <button type="button" onClick={() => openMasterDialog({
                                    title: 'Tambah Institusi', endpoint: '/hrm/masters/institusi',
                                    fields: [{ key: 'name', label: 'Nama Institusi', placeholder: 'Contoh: Universitas Indonesia', required: true }, { key: 'code', label: 'Singkatan', placeholder: 'Contoh: UI' }, { key: 'city', label: 'Kota', placeholder: 'Contoh: Depok' }],
                                    onSuccess: async () => { const res = await apiRequest('/hrm/masters/institusi').catch(() => []); setMasters(prev => ({ ...prev, institusi: res || [] })); }
                                  })} style={{ background: '#22c55e', color: '#fff', border: 'none', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>+</button>
                                </div>
                              </td>
                              <td style={{ minWidth: '160px' }}>
                                <div style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
                                  <div style={{ flex: 1 }}>
                                    <Select2
                                      value={edu.subject || ''}
                                      onChange={val => { const list = [...fd.education_details]; list[idx] = {...list[idx], subject: val || ''}; sf({ education_details: list }); }}
                                      options={(masters.jurusan || []).map((j: any) => ({ value: j.name, label: j.name }))}
                                      placeholder="Pilih..."
                                    />
                                  </div>
                                  <button type="button" onClick={() => openMasterDialog({
                                    title: 'Tambah Jurusan', endpoint: '/hrm/masters/jurusan',
                                    fields: [{ key: 'name', label: 'Nama Jurusan', placeholder: 'Contoh: Teknik Informatika', required: true }, { key: 'category', label: 'Kategori', placeholder: 'Contoh: Teknik' }],
                                    onSuccess: async () => { const res = await apiRequest('/hrm/masters/jurusan').catch(() => []); setMasters(prev => ({ ...prev, jurusan: res || [] })); }
                                  })} style={{ background: '#22c55e', color: '#fff', border: 'none', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>+</button>
                                </div>
                              </td>
                              <td><input style={{ border: 'none', background: 'transparent', width: '100%' }} value={edu.year_end} onChange={e => { const list = [...fd.education_details]; list[idx].year_end = e.target.value; sf({ education_details: list }); }} placeholder="Lulus" /></td>
                              <td style={{ textAlign: 'right' }}><button type="button" onClick={() => { const list = [...fd.education_details]; list.splice(idx, 1); sf({ education_details: list }); }} className={styles.btnText} style={{ color: '#ef4444' }}>Hapus</button></td>
                            </tr>
                          )) : (
                            <tr><td colSpan={5} style={{ padding: '24px' }}>
                              <div style={{ textAlign: 'center', color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <GraduationCap size={28} style={{ marginBottom: 6 }} />
                                <p style={{ margin: 0, fontSize: '12px' }}>Belum ada data pendidikan.</p>
                              </div>
                            </td></tr>
                          )}
                        </tbody>
                      </table>
                      <button type="button" className={styles.btnSecondary} style={{ width: '100%', borderStyle: 'dashed' }} onClick={() => sf({ education_details: [...fd.education_details, { level: '', institution: '', subject: '', year_start: '', year_end: '', grade: '' }] })}>+ Tambah Pendidikan</button>
                    </div>
                  </div>
                  </div>
                  ) : activeRekamJejakTab === 'keluarga' ? (
                    <div>
                  <div className={styles.formSection}>
                    <div className={styles.sectionTitle}><User size={13} /> <h3>Data Keluarga / Tanggungan</h3></div>
                    <div className={styles.sectionBody}>
                      <table className={styles.table} style={{ marginBottom: 12 }}>
                        <thead>
                          <tr><th>Nama Anggota</th><th>Hubungan</th><th>L/P</th><th>Tgl Lahir</th><th /></tr>
                        </thead>
                        <tbody>
                          {fd.family_members.map((fam: any, idx: number) => (
                            <tr key={idx}>
                              <td><input style={{ border: 'none', background: 'transparent', width: '100%' }} value={fam.name} onChange={e => { const list = [...fd.family_members]; list[idx].name = e.target.value; sf({ family_members: list }); }} /></td>
                              <td><input style={{ border: 'none', background: 'transparent', width: '100%' }} value={fam.relationship} onChange={e => { const list = [...fd.family_members]; list[idx].relationship = e.target.value; sf({ family_members: list }); }} placeholder="Istri/Anak/Ayah" /></td>
                              <td><select style={{ border: 'none', background: 'transparent' }} value={fam.gender} onChange={e => { const list = [...fd.family_members]; list[idx].gender = e.target.value; sf({ family_members: list }); }}><option value="M">L</option><option value="F">P</option></select></td>
                              <td><input type="date" style={{ border: 'none', background: 'transparent' }} value={fam.birthday} onChange={e => { const list = [...fd.family_members]; list[idx].birthday = e.target.value; sf({ family_members: list }); }} /></td>
                              <td style={{ textAlign: 'right' }}><button type="button" onClick={() => { const list = [...fd.family_members]; list.splice(idx, 1); sf({ family_members: list }); }} className={styles.btnText} style={{ color: '#ef4444' }}>Hapus</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <button type="button" className={styles.btnSecondary} style={{ width: '100%', borderStyle: 'dashed' }} onClick={() => sf({ family_members: [...fd.family_members, { name: '', relationship: '', gender: 'M', birthday: '', id_card: '' }] })}>+ Tambah Keluarga</button>
                    </div>
                  </div>
                  </div>
                  ) : activeRekamJejakTab === 'pengalaman' ? (
                    <div>
                  <div className={styles.formSection}>
                    <div className={styles.sectionTitle}><Briefcase size={13} /> <h3>Pengalaman Kerja Sebelumnya</h3></div>
                    <div className={styles.sectionBody}>
                      <table className={styles.table} style={{ marginBottom: 12 }}>
                        <thead>
                          <tr><th>Perusahaan</th><th>Jabatan</th><th>Masuk</th><th>Keluar</th><th /></tr>
                        </thead>
                        <tbody>
                          {fd.experience.map((exp: any, idx: number) => (
                            <tr key={idx}>
                              <td><input style={{ border: 'none', background: 'transparent', width: '100%' }} value={exp.company_name} onChange={e => { const list = [...fd.experience]; list[idx].company_name = e.target.value; sf({ experience: list }); }} /></td>
                              <td><input style={{ border: 'none', background: 'transparent', width: '100%' }} value={exp.position} onChange={e => { const list = [...fd.experience]; list[idx].position = e.target.value; sf({ experience: list }); }} /></td>
                              <td><input type="date" style={{ border: 'none', background: 'transparent' }} value={exp.start_date} onChange={e => { const list = [...fd.experience]; list[idx].start_date = e.target.value; sf({ experience: list }); }} /></td>
                              <td><input type="date" style={{ border: 'none', background: 'transparent' }} value={exp.end_date} onChange={e => { const list = [...fd.experience]; list[idx].end_date = e.target.value; sf({ experience: list }); }} /></td>
                              <td style={{ textAlign: 'right' }}><button type="button" onClick={() => { const list = [...fd.experience]; list.splice(idx, 1); sf({ experience: list }); }} className={styles.btnText} style={{ color: '#ef4444' }}>Hapus</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <button type="button" className={styles.btnSecondary} style={{ width: '100%', borderStyle: 'dashed' }} onClick={() => sf({ experience: [...fd.experience, { company_name: '', position: '', start_date: '', end_date: '', description: '' }] })}>+ Tambah Pengalaman</button>
                    </div>
                  </div>
                  </div>
                  ) : activeRekamJejakTab === 'karir' ? (
                    <div>
                  <div className={styles.formSection} style={{ marginBottom: '24px' }}>
                    <div className={styles.sectionTitle}>
                      <Briefcase size={13} /> <h3>Riwayat Karir Karyawan Sebelum Bergabung (Precareer)</h3>
                    </div>
                    <div className={styles.sectionBody}>
                      <table className={styles.table} style={{ marginBottom: 12 }}>
                        <thead>
                          <tr>
                            <th>Perusahaan</th>
                            <th>Jabatan</th>
                            <th>Dari</th>
                            <th>Sampai</th>
                            <th>Gaji</th>
                            <th>Alasan Keluar</th>
                            <th>Website</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {fd.experience && fd.experience.length > 0 ? (
                            fd.experience.map((exp: any, idx: number) => (
                              <tr key={idx}>
                                <td>{exp.company_name}</td>
                                <td>{exp.position}</td>
                                <td>{exp.start_date || '-'}</td>
                                <td>{exp.end_date || '-'}</td>
                                <td>{exp.salary || '-'}</td>
                                <td>{exp.reason_leaving || '-'}</td>
                                <td>{exp.website ? <a href={exp.website.startsWith('http') ? exp.website : 'https://' + exp.website} target="_blank" rel="noreferrer" style={{ color: '#2563eb' }}>{exp.website}</a> : '-'}</td>
                                <td style={{ textAlign: 'right' }}>
                                  <button type="button" onClick={() => {
                                    setPrecareerForm({
                                      start_date: exp.start_date || '',
                                      end_date: exp.end_date || '',
                                      company_name: exp.company_name || '',
                                      position: exp.position || '',
                                      salary: exp.salary || '',
                                      reason_leaving: exp.reason_leaving || '',
                                      website: exp.website || '',
                                      editingIdx: idx
                                    });
                                    setActiveSubModal('precareer');
                                  }} className={styles.btnText} style={{ color: '#2563eb', marginRight: '8px' }}>Edit</button>
                                  <button type="button" onClick={() => {
                                    const list = [...fd.experience];
                                    list.splice(idx, 1);
                                    sf({ experience: list });
                                  }} className={styles.btnText} style={{ color: '#ef4444' }}>Hapus</button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={8} style={{ padding: '24px' }}>
                                <div style={{ textAlign: 'center', color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                  <Building2 size={28} style={{ marginBottom: 6 }} />
                                  <p style={{ margin: 0, fontSize: '12px' }}>Belum ada data karir sebelumnya.</p>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                        <button 
                          type="button"
                          style={{
                            background: '#22c55e',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          onClick={() => {
                            setPrecareerForm({
                              start_date: '',
                              end_date: '',
                              company_name: '',
                              position: '',
                              salary: '',
                              reason_leaving: '',
                              website: '',
                              editingIdx: -1
                            });
                            setActiveSubModal('precareer');
                          }}
                        >
                          + Tambah Karir Sebelumnya
                        </button>
                      </div>
                    </div>
                  </div>
                  </div>
                  ) : activeRekamJejakTab === 'pelatihan' ? (
                    <div>
                  <div className={styles.formSection} style={{ marginBottom: '24px' }}>
                    <div className={styles.sectionTitle}>
                      <Award size={13} /> <h3>Riwayat Pelatihan & Sertifikasi Karyawan (Training Info)</h3>
                    </div>
                    <div className={styles.sectionBody}>
                      <table className={styles.table} style={{ marginBottom: 12 }}>
                        <thead>
                          <tr>
                            <th>Nama Pelatihan</th>
                            <th>Kategori</th>
                            <th>Mulai</th>
                            <th>Selesai</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {fd.training_details && fd.training_details.length > 0 ? (
                            fd.training_details.map((tr: any, idx: number) => (
                              <tr key={idx}>
                                <td>{tr.title}</td>
                                <td>
                                  {tr.category === 'general' ? 'Umum (General)' : 
                                   tr.category === 'technical' ? 'Teknis (Technical)' : 
                                   tr.category === 'professional' ? 'Profesional (Professional)' : 
                                   tr.category === 'compliance' ? 'Kepatuhan (Compliance)' : 
                                   tr.category === 'leadership' ? 'Kepemimpinan (Leadership)' : tr.category}
                                </td>
                                <td>{tr.schedule_start || '-'}</td>
                                <td>{tr.schedule_finish || '-'}</td>
                                <td style={{ textAlign: 'right' }}>
                                  <button type="button" onClick={() => {
                                    setTrainingForm({
                                      schedule_start: tr.schedule_start || '',
                                      schedule_finish: tr.schedule_finish || '',
                                      title: tr.title || '',
                                      category: tr.category || 'general',
                                      editingIdx: idx
                                    });
                                    setActiveSubModal('training');
                                  }} className={styles.btnText} style={{ color: '#2563eb', marginRight: '8px' }}>Edit</button>
                                  <button type="button" onClick={() => {
                                    const list = [...fd.training_details];
                                    list.splice(idx, 1);
                                    sf({ training_details: list });
                                  }} className={styles.btnText} style={{ color: '#ef4444' }}>Hapus</button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={5} style={{ padding: '24px' }}>
                                <div style={{ textAlign: 'center', color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                  <BookOpen size={28} style={{ marginBottom: 6 }} />
                                  <p style={{ margin: 0, fontSize: '12px' }}>Belum ada data pelatihan.</p>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                        <button 
                          type="button"
                          style={{
                            background: '#22c55e',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          onClick={() => {
                            setTrainingForm({
                              schedule_start: '',
                              schedule_finish: '',
                              title: '',
                              category: 'general',
                              editingIdx: -1
                            });
                            setActiveSubModal('training');
                          }}
                        >
                          + Tambah Pelatihan
                        </button>
                      </div>
                    </div>
                  </div>
                  </div>
                  ) : activeRekamJejakTab === 'penghargaan' ? (
                    <div>
                  <div className={styles.formSection}>
                    <div className={styles.sectionTitle}><FileText size={13} /> <h3>Daftar Penghargaan & Prestasi</h3></div>
                    <div className={styles.sectionBody}>
                      <table className={styles.table} style={{ marginBottom: 12 }}>
                        <thead>
                          <tr><th>Nama Penghargaan</th><th>Tanggal</th><th>Keterangan</th><th /></tr>
                        </thead>
                        <tbody>
                          {fd.awards.map((aw: any, idx: number) => (
                            <tr key={idx}>
                              <td><input style={{ border: 'none', background: 'transparent', width: '100%' }} value={aw.award_name} onChange={e => { const list = [...fd.awards]; list[idx].award_name = e.target.value; sf({ awards: list }); }} /></td>
                              <td><input type="date" style={{ border: 'none', background: 'transparent' }} value={aw.date} onChange={e => { const list = [...fd.awards]; list[idx].date = e.target.value; sf({ awards: list }); }} /></td>
                              <td><input style={{ border: 'none', background: 'transparent', width: '100%' }} value={aw.description} onChange={e => { const list = [...fd.awards]; list[idx].description = e.target.value; sf({ awards: list }); }} /></td>
                              <td style={{ textAlign: 'right' }}><button type="button" onClick={() => { const list = [...fd.awards]; list.splice(idx, 1); sf({ awards: list }); }} className={styles.btnText} style={{ color: '#ef4444' }}>Hapus</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <button type="button" className={styles.btnSecondary} style={{ width: '100%', borderStyle: 'dashed' }} onClick={() => sf({ awards: [...fd.awards, { award_name: '', date: '', description: '' }] })}>+ Tambah Penghargaan</button>
                    </div>
                  </div>
                  </div>
                  ) : activeRekamJejakTab === 'kontribusi' ? (
                    <div>
                  <div className={styles.formSection}>
                    <div className={styles.sectionTitle}><Globe size={13} /> <h3>Kontribusi Perusahaan</h3></div>
                    <div className={styles.sectionBody}>
                      <table className={styles.table} style={{ marginBottom: 12 }}>
                        <thead>
                          <tr><th>Nama Kontribusi</th><th>Tanggal</th><th>Deskripsi</th><th /></tr>
                        </thead>
                        <tbody>
                          {fd.contributions.map((ct: any, idx: number) => (
                            <tr key={idx}>
                              <td><input style={{ border: 'none', background: 'transparent', width: '100%' }} value={ct.contribution_name} onChange={e => { const list = [...fd.contributions]; list[idx].contribution_name = e.target.value; sf({ contributions: list }); }} /></td>
                              <td><input type="date" style={{ border: 'none', background: 'transparent' }} value={ct.date} onChange={e => { const list = [...fd.contributions]; list[idx].date = e.target.value; sf({ contributions: list }); }} /></td>
                              <td><input style={{ border: 'none', background: 'transparent', width: '100%' }} value={ct.description} onChange={e => { const list = [...fd.contributions]; list[idx].description = e.target.value; sf({ contributions: list }); }} /></td>
                              <td style={{ textAlign: 'right' }}><button type="button" onClick={() => { const list = [...fd.contributions]; list.splice(idx, 1); sf({ contributions: list }); }} className={styles.btnText} style={{ color: '#ef4444' }}>Hapus</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <button type="button" className={styles.btnSecondary} style={{ width: '100%', borderStyle: 'dashed' }} onClick={() => sf({ contributions: [...fd.contributions, { contribution_name: '', date: '', description: '' }] })}>+ Tambah Kontribusi</button>
                    </div>
                  </div>
                  </div>
                  ) : activeRekamJejakTab === 'trainer' ? (
                    <div>
                  <div className={styles.formSection} style={{ marginBottom: '24px' }}>
                    <div className={styles.sectionTitle}>
                      <Award size={13} style={{ color: '#22c55e' }} /> <h3>Informasi & Riwayat Pengajaran Trainer (Trainer Info)</h3>
                    </div>
                    <div className={styles.sectionBody}>
                      <table className={styles.table} style={{ marginBottom: 12 }}>
                        <thead>
                          <tr>
                            <th>Nama Kursus / Materi</th>
                            <th>Tingkat / Level</th>
                            <th>Area Keahlian</th>
                            <th>Mulai</th>
                            <th>Selesai</th>
                            <th>Lembaga / Keterangan</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {formData.trainer_courses && formData.trainer_courses.length > 0 ? (
                            formData.trainer_courses.map((crs: any, idx: number) => (
                              <tr key={idx}>
                                <td style={{ fontWeight: 600, color: '#22c55e' }}>{crs.course_name}</td>
                                <td>
                                  {crs.trainer_level === 'Internal' ? 'Internal Trainer' : 
                                   crs.trainer_level === 'External' ? 'External Certified Trainer' : 
                                   crs.trainer_level === 'Master' ? 'Master / Expert Trainer' : 
                                   crs.trainer_level === 'Guest' ? 'Guest Speaker' : crs.trainer_level || '-'}
                                </td>
                                <td>{crs.trainer_expertise || '-'}</td>
                                <td>{crs.start_date || '-'}</td>
                                <td>{crs.end_date || '-'}</td>
                                <td>{crs.institution || '-'}</td>
                                <td style={{ textAlign: 'right' }}>
                                  <button type="button" onClick={() => {
                                    setTrainerCourseForm({
                                      course_name: crs.course_name || '',
                                      trainer_level: crs.trainer_level || 'Internal',
                                      trainer_expertise: crs.trainer_expertise || '',
                                      start_date: crs.start_date || '',
                                      end_date: crs.end_date || '',
                                      institution: crs.institution || '',
                                      editingIdx: idx
                                    });
                                    setActiveSubModal('trainer_course');
                                  }} className={styles.btnText} style={{ color: '#2563eb', marginRight: '8px' }}>Edit</button>
                                  <button type="button" onClick={() => {
                                    const list = [...formData.trainer_courses];
                                    list.splice(idx, 1);
                                    setFormData({ ...formData, trainer_courses: list });
                                  }} className={styles.btnText} style={{ color: '#ef4444' }}>Hapus</button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={7} style={{ padding: '24px' }}>
                                <div style={{ textAlign: 'center', color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                  <Award size={28} style={{ marginBottom: 6 }} />
                                  <p style={{ margin: 0, fontSize: '12px' }}>Belum ada data sertifikasi atau riwayat pengajaran trainer.</p>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                        <button 
                          type="button"
                          style={{
                            background: '#22c55e',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          onClick={() => {
                            setTrainerCourseForm({
                              course_name: '',
                              trainer_level: 'Internal',
                              trainer_expertise: '',
                              start_date: '',
                              end_date: '',
                              institution: '',
                              editingIdx: -1
                            });
                            setActiveSubModal('trainer_course');
                          }}
                        >
                          + Tambah Riwayat Trainer
                        </button>
                      </div>
                    </div>
                  </div>
                    </div>
                  ) : null}
                </div>
              ) : activeMainTab === 'dokumen' ? (
                <div style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#1e293b' }}>Dokumen Karyawan</h3>
                      <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>Kelola dokumen terkait karyawan</p>
                    </div>
                    {selectedId && (
                      <button type="button" onClick={() => { setDocEditId(null); setDocForm({ document_type: '', document_url: '', notes: '' }); setDocModalOpen(true); }} className={styles.btnPrimary}>Tambah Dokumen</button>
                    )}
                  </div>
                  {!selectedId ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '180px' }}>
                      <FileText size={36} style={{ marginBottom: 10 }} />
                      <p style={{ fontWeight: 600, margin: '0 0 4px', color: '#64748b' }}>Pilih Karyawan</p>
                      <p style={{ fontSize: '12px', margin: 0 }}>Buka profil karyawan terlebih dahulu untuk mengelola dokumen.</p>
                    </div>
                  ) : docLoading ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#64748b', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '180px' }}><Loader2 size={24} className="animate-spin" /><p style={{ margin: '8px 0 0', fontSize: 13 }}>Memuat dokumen...</p></div>
                  ) : documents.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '180px' }}>
                      <FileText size={36} style={{ marginBottom: 10 }} />
                      <p style={{ fontWeight: 600, margin: '0 0 4px', color: '#64748b' }}>Belum Ada Dokumen</p>
                      <p style={{ fontSize: '12px', margin: 0 }}>Klik "Tambah Dokumen" untuk menambahkan.</p>
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                      <table className={styles.table} style={{ marginBottom: 0 }}>
                        <thead><tr><th>Tipe Dokumen</th><th>URL / File</th><th>Catatan</th><th>Tanggal Upload</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
                        <tbody>
                          {documents.map((doc: any) => (
                            <tr key={doc.id}>
                              <td style={{ fontWeight: 600 }}>{doc.document_type}</td>
                              <td><a href={doc.document_url} target="_blank" rel="noreferrer" style={{ color: '#3b82f6', fontSize: '12px' }}>{doc.document_url?.substring(0, 40)}...</a></td>
                              <td style={{ fontSize: '12px', color: '#64748b' }}>{doc.notes || '—'}</td>
                              <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>{doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString('id-ID') : '—'}</td>
                              <td style={{ textAlign: 'right' }}>
                                <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                                  <button className={styles.btnIcon} onClick={() => { setDocEditId(doc.id); setDocForm({ document_type: doc.document_type, document_url: doc.document_url, notes: doc.notes || '' }); setDocModalOpen(true); }}><Edit size={14} /></button>
                                  <button className={styles.btnIcon} style={{ color: '#ef4444' }} onClick={() => { setModalConfirm({ show: true, title: 'Hapus Dokumen', message: 'Yakin ingin menghapus dokumen ini?', onConfirm: async () => { await apiRequest(`/hrm/documents/${doc.id}`, { method: 'DELETE' }); fetchDocuments(selectedId!); addToast('Dokumen dihapus', 'success'); } }); }}><Trash2 size={14} /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {docModalOpen && selectedId && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999 }}>
                      <div style={{ background: 'white', borderRadius: '16px', width: '500px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid #e2e8f0' }}>
                          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>{docEditId ? 'Edit' : 'Tambah'} Dokumen</h3>
                          <button type="button" onClick={() => setDocModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
                        </div>
                        <div style={{ padding: '24px' }}>
                          <div className={styles.fg} style={{ marginBottom: 16 }}>
                            <label>Tipe Dokumen <span style={{ color: '#ef4444' }}>*</span></label>
                            {docTypes.length > 0 ? (
                              <select value={docForm.document_type} onChange={e => setDocForm({ ...docForm, document_type: e.target.value })} style={{ width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}>
                                <option value="">Pilih tipe...</option>
                                {docTypes.map((dt: any) => <option key={dt.id} value={dt.name}>{dt.name}</option>)}
                              </select>
                            ) : (
                              <input value={docForm.document_type} onChange={e => setDocForm({ ...docForm, document_type: e.target.value })} placeholder="Contoh: KTP, Ijazah, Sertifikat" />
                            )}
                          </div>
                          <div className={styles.fg} style={{ marginBottom: 16 }}>
                            <label>URL / Link Dokumen <span style={{ color: '#ef4444' }}>*</span></label>
                            <input value={docForm.document_url} onChange={e => setDocForm({ ...docForm, document_url: e.target.value })} placeholder="https://..." />
                          </div>
                          <div className={styles.fg} style={{ marginBottom: 16 }}>
                            <label>Catatan</label>
                            <textarea value={docForm.notes} onChange={e => setDocForm({ ...docForm, notes: e.target.value })} placeholder="Keterangan tambahan..." rows={2} />
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', padding: '16px 24px', borderTop: '1px solid #e2e8f0' }}>
                          <button type="button" onClick={() => setDocModalOpen(false)} className={styles.btnSecondary}>Batal</button>
                          <button type="button" onClick={async () => {
                            if (!docForm.document_type.trim() || !docForm.document_url.trim()) { addToast('Tipe dan URL wajib diisi!', 'warning'); return; }
                            setDocSaving(true);
                            try {
                              if (docEditId) { await apiRequest(`/hrm/documents/${docEditId}`, { method: 'PUT', body: JSON.stringify(docForm) }); }
                              else { await apiRequest('/hrm/documents', { method: 'POST', body: JSON.stringify({ ...docForm, employee_id: selectedId }) }); }
                              setDocModalOpen(false); fetchDocuments(selectedId); addToast('Dokumen disimpan!', 'success');
                            } catch (err: any) { addToast(err.message || 'Gagal menyimpan', 'error'); }
                            finally { setDocSaving(false); }
                          }} className={styles.btnPrimary} disabled={docSaving}>{docSaving ? 'Menyimpan...' : 'Simpan'}</button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : activeMainTab === 'kontrak' ? (
                <div style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#1e293b' }}>Kontrak Kerja</h3>
                      <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>Kelola data kontrak kerja karyawan</p>
                    </div>
                    {selectedId && (
                      <button type="button" onClick={() => { setContractEditId(null); setContractForm({ contract_type: '', start_date: '', end_date: '', salary: '', notes: '', status: 'Active' }); setContractModalOpen(true); }} className={styles.btnPrimary}>Tambah Kontrak</button>
                    )}
                  </div>
                  {!selectedId ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '180px' }}>
                      <FileText size={36} style={{ marginBottom: 10 }} />
                      <p style={{ fontWeight: 600, margin: '0 0 4px', color: '#64748b' }}>Pilih Karyawan</p>
                      <p style={{ fontSize: '12px', margin: 0 }}>Buka profil karyawan terlebih dahulu untuk mengelola kontrak.</p>
                    </div>
                  ) : contractLoading ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#64748b', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '180px' }}><Loader2 size={24} className="animate-spin" /><p style={{ margin: '8px 0 0', fontSize: 13 }}>Memuat kontrak...</p></div>
                  ) : contracts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '180px' }}>
                      <FileText size={36} style={{ marginBottom: 10 }} />
                      <p style={{ fontWeight: 600, margin: '0 0 4px', color: '#64748b' }}>Belum Ada Kontrak</p>
                      <p style={{ fontSize: '12px', margin: 0 }}>Klik "Tambah Kontrak" untuk menambahkan.</p>
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                      <table className={styles.table} style={{ marginBottom: 0 }}>
                        <thead><tr><th>Tipe Kontrak</th><th>Tgl Mulai</th><th>Tgl Selesai</th><th>Gaji</th><th>Status</th><th>Keterangan</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
                        <tbody>
                          {contracts.map((c: any) => (
                            <tr key={c.id}>
                              <td style={{ fontWeight: 600 }}>{c.contract_type}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>{c.start_date || '—'}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>{c.end_date || '—'}</td>
                              <td>{c.salary || '—'}</td>
                              <td><span style={{ background: c.status === 'Active' ? '#dcfce7' : c.status === 'Expired' ? '#fee2e2' : '#fef3c7', color: c.status === 'Active' ? '#16a34a' : c.status === 'Expired' ? '#dc2626' : '#d97706', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 600 }}>{c.status || 'Active'}</span></td>
                              <td style={{ fontSize: '12px', color: '#64748b', maxWidth: '140px' }}>{c.notes || '—'}</td>
                              <td style={{ textAlign: 'right' }}>
                                <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                                  <button className={styles.btnIcon} onClick={() => { setContractEditId(c.id); setContractForm({ contract_type: c.contract_type, start_date: c.start_date || '', end_date: c.end_date || '', salary: c.salary || '', notes: c.notes || '', status: c.status || 'Active' }); setContractModalOpen(true); }}><Edit size={14} /></button>
                                  <button className={styles.btnIcon} style={{ color: '#ef4444' }} onClick={() => { setModalConfirm({ show: true, title: 'Hapus Kontrak', message: 'Yakin ingin menghapus kontrak ini?', onConfirm: async () => { await apiRequest(`/hrm/karyawan/kontrak/${c.id}`, { method: 'DELETE' }); fetchContracts(selectedId!); addToast('Kontrak dihapus', 'success'); } }); }}><Trash2 size={14} /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {contractModalOpen && selectedId && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999 }}>
                      <div style={{ background: 'white', borderRadius: '16px', width: '600px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid #e2e8f0' }}>
                          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>{contractEditId ? 'Edit' : 'Tambah'} Kontrak</h3>
                          <button type="button" onClick={() => setContractModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
                        </div>
                        <div style={{ padding: '24px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                            <div className={styles.fg}>
                              <label>Tipe Kontrak <span style={{ color: '#ef4444' }}>*</span></label>
                              <select value={contractForm.contract_type} onChange={e => setContractForm({ ...contractForm, contract_type: e.target.value })} style={{ width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}>
                                <option value="">Pilih tipe...</option>
                                <option value="Tetap">Tetap</option>
                                <option value="Kontrak">Kontrak</option>
                                <option value="Magang">Magang</option>
                                <option value="Paruh Waktu">Paruh Waktu</option>
                              </select>
                            </div>
                            <div className={styles.fg}><label>Status</label>
                              <select value={contractForm.status} onChange={e => setContractForm({ ...contractForm, status: e.target.value })} style={{ width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px' }}>
                                <option value="Active">Aktif</option><option value="Expired">Expired</option><option value="Terminated">Diberhentikan</option>
                              </select>
                            </div>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                            <div className={styles.fg}><label>Tanggal Mulai <span style={{ color: '#ef4444' }}>*</span></label><input type="date" value={contractForm.start_date} onChange={e => setContractForm({ ...contractForm, start_date: e.target.value })} /></div>
                            <div className={styles.fg}><label>Tanggal Selesai</label><input type="date" value={contractForm.end_date} onChange={e => setContractForm({ ...contractForm, end_date: e.target.value })} /></div>
                          </div>
                          <div className={styles.fg} style={{ marginBottom: 16 }}><label>Gaji</label><input value={contractForm.salary} onChange={e => setContractForm({ ...contractForm, salary: e.target.value })} placeholder="Contoh: 10000000" /></div>
                          <div className={styles.fg} style={{ marginBottom: 16 }}><label>Keterangan</label><textarea value={contractForm.notes} onChange={e => setContractForm({ ...contractForm, notes: e.target.value })} placeholder="Keterangan tambahan..." rows={2} /></div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', padding: '16px 24px', borderTop: '1px solid #e2e8f0' }}>
                          <button type="button" onClick={() => setContractModalOpen(false)} className={styles.btnSecondary}>Batal</button>
                          <button type="button" onClick={async () => {
                            if (!contractForm.contract_type.trim() || !contractForm.start_date) { addToast('Tipe dan tanggal mulai wajib diisi!', 'warning'); return; }
                            setContractSaving(true);
                            try {
                              const body = { ...contractForm, employee_id: selectedId, end_date: contractForm.end_date || null, salary: contractForm.salary || null, notes: contractForm.notes || null };
                              if (contractEditId) { await apiRequest(`/hrm/karyawan/kontrak/${contractEditId}`, { method: 'PUT', body: JSON.stringify(body) }); }
                              else { await apiRequest('/hrm/karyawan/kontrak', { method: 'POST', body: JSON.stringify(body) }); }
                              setContractModalOpen(false); fetchContracts(selectedId); addToast('Kontrak disimpan!', 'success');
                            } catch (err: any) { addToast(err.message || 'Gagal menyimpan', 'error'); }
                            finally { setContractSaving(false); }
                          }} className={styles.btnPrimary} disabled={contractSaving}>{contractSaving ? 'Menyimpan...' : 'Simpan'}</button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : activeMainTab === 'kontak_darurat' ? (
                <div style={{ padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#1e293b' }}>Kontak Darurat</h3>
                      <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>Kelola kontak darurat karyawan</p>
                    </div>
                    {selectedId && (
                      <button type="button" onClick={() => { setEcEditId(null); setEcForm({ contact_name: '', relationship: '', phone: '', address: '' }); setEcModalOpen(true); }} className={styles.btnPrimary}>Tambah Kontak</button>
                    )}
                  </div>
                  {!selectedId ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '180px' }}>
                      <Phone size={36} style={{ marginBottom: 10 }} />
                      <p style={{ fontWeight: 600, margin: '0 0 4px', color: '#64748b' }}>Pilih Karyawan</p>
                      <p style={{ fontSize: '12px', margin: 0 }}>Buka profil karyawan terlebih dahulu untuk mengelola kontak darurat.</p>
                    </div>
                  ) : ecLoading ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}><Loader2 size={24} className="animate-spin" /><p style={{ margin: '8px 0 0', fontSize: 13 }}>Memuat kontak darurat...</p></div>
                  ) : emergencyContacts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #e2e8f0' }}>
                      <Phone size={36} style={{ marginBottom: 10 }} />
                      <p style={{ fontWeight: 600, margin: '0 0 4px', color: '#64748b' }}>Belum Ada Kontak Darurat</p>
                      <p style={{ fontSize: '12px', margin: 0 }}>Klik "Tambah Kontak" untuk menambahkan.</p>
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                      <table className={styles.table} style={{ marginBottom: 0 }}>
                        <thead><tr><th>Nama Kontak</th><th>Hubungan</th><th>Telepon</th><th>Alamat</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
                        <tbody>
                          {emergencyContacts.map((ec: any) => (
                            <tr key={ec.id}>
                              <td style={{ fontWeight: 600 }}>{ec.contact_name}</td>
                              <td>{ec.relationship || '—'}</td>
                              <td>{ec.phone || '—'}</td>
                              <td style={{ fontSize: '12px', color: '#64748b', maxWidth: '200px' }}>{ec.address || '—'}</td>
                              <td style={{ textAlign: 'right' }}>
                                <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                                  <button className={styles.btnIcon} onClick={() => { setEcEditId(ec.id); setEcForm({ contact_name: ec.contact_name, relationship: ec.relationship || '', phone: ec.phone || '', address: ec.address || '' }); setEcModalOpen(true); }}><Edit size={14} /></button>
                                  <button className={styles.btnIcon} style={{ color: '#ef4444' }} onClick={() => { setModalConfirm({ show: true, title: 'Hapus Kontak', message: 'Yakin ingin menghapus kontak darurat ini?', onConfirm: async () => { await apiRequest(`/hrm/karyawan/kontak-darurat/${ec.id}`, { method: 'DELETE' }); fetchEmergencyContacts(selectedId!); addToast('Kontak dihapus', 'success'); } }); }}><Trash2 size={14} /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {ecModalOpen && selectedId && (
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999 }}>
                      <div style={{ background: 'white', borderRadius: '16px', width: '500px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid #e2e8f0' }}>
                          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>{ecEditId ? 'Edit' : 'Tambah'} Kontak Darurat</h3>
                          <button type="button" onClick={() => setEcModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
                        </div>
                        <div style={{ padding: '24px' }}>
                          <div className={styles.fg} style={{ marginBottom: 16 }}><label>Nama Kontak <span style={{ color: '#ef4444' }}>*</span></label><input value={ecForm.contact_name} onChange={e => setEcForm({ ...ecForm, contact_name: e.target.value })} placeholder="Nama lengkap kontak" /></div>
                          <div className={styles.fg} style={{ marginBottom: 16 }}><label>Hubungan</label><input value={ecForm.relationship} onChange={e => setEcForm({ ...ecForm, relationship: e.target.value })} placeholder="Contoh: Istri, Suami, Orangtua" /></div>
                          <div className={styles.fg} style={{ marginBottom: 16 }}><label>Telepon</label><input value={ecForm.phone} onChange={e => setEcForm({ ...ecForm, phone: e.target.value })} placeholder="Nomor telepon" /></div>
                          <div className={styles.fg} style={{ marginBottom: 16 }}><label>Alamat</label><textarea value={ecForm.address} onChange={e => setEcForm({ ...ecForm, address: e.target.value })} placeholder="Alamat kontak..." rows={2} /></div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', padding: '16px 24px', borderTop: '1px solid #e2e8f0' }}>
                          <button type="button" onClick={() => setEcModalOpen(false)} className={styles.btnSecondary}>Batal</button>
                          <button type="button" onClick={async () => {
                            if (!ecForm.contact_name.trim()) { addToast('Nama kontak wajib diisi!', 'warning'); return; }
                            setEcSaving(true);
                            try {
                              const body = { ...ecForm, employee_id: selectedId };
                              if (ecEditId) { await apiRequest(`/hrm/karyawan/kontak-darurat/${ecEditId}`, { method: 'PUT', body: JSON.stringify(body) }); }
                              else { await apiRequest('/hrm/karyawan/kontak-darurat', { method: 'POST', body: JSON.stringify(body) }); }
                              setEcModalOpen(false); fetchEmergencyContacts(selectedId); addToast('Kontak darurat disimpan!', 'success');
                            } catch (err: any) { addToast(err.message || 'Gagal menyimpan', 'error'); }
                            finally { setEcSaving(false); }
                          }} className={styles.btnPrimary} disabled={ecSaving}>{ecSaving ? 'Menyimpan...' : 'Simpan'}</button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : activeMainTab === 'pelanggaran' ? (
                <div style={{ padding: '20px' }}>
                  <div className={styles.formSection} style={{ marginBottom: '24px' }}>
                    <div className={styles.sectionTitle}>
                      <AlertCircle size={13} style={{ color: '#ef4444' }} /> <h3>Riwayat Pelanggaran & Teguran Karyawan (Violations)</h3>
                    </div>
                    <div className={styles.sectionBody}>
                      <table className={styles.table} style={{ marginBottom: 12 }}>
                        <thead>
                          <tr>
                            <th>Nama Pelanggaran</th>
                            <th>Tanggal</th>
                            <th>Keterangan / Deskripsi</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {fd.violations && fd.violations.length > 0 ? (
                            fd.violations.map((vl: any, idx: number) => (
                              <tr key={idx}>
                                <td style={{ fontWeight: 600, color: '#ef4444' }}>{vl.violation_name}</td>
                                <td>{vl.date || '-'}</td>
                                <td>{vl.description || '-'}</td>
                                <td style={{ textAlign: 'right' }}>
                                  <button type="button" onClick={() => {
                                    setViolationForm({
                                      violation_name: vl.violation_name || '',
                                      date: vl.date || '',
                                      description: vl.description || '',
                                      editingIdx: idx
                                    });
                                    setActiveSubModal('violation');
                                  }} className={styles.btnText} style={{ color: '#2563eb', marginRight: '8px' }}>Edit</button>
                                  <button type="button" onClick={() => {
                                    const list = [...fd.violations];
                                    list.splice(idx, 1);
                                    sf({ violations: list });
                                  }} className={styles.btnText} style={{ color: '#ef4444' }}>Hapus</button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={4} style={{ padding: '24px' }}>
                                <div style={{ textAlign: 'center', color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                  <AlertCircle size={28} style={{ marginBottom: 6 }} />
                                  <p style={{ margin: 0, fontSize: '12px' }}>Belum ada data pelanggaran / teguran.</p>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                        <button 
                          type="button"
                          style={{
                            background: '#ef4444',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          onClick={() => {
                            setViolationForm({
                              violation_name: '',
                              date: '',
                              description: '',
                              editingIdx: -1
                            });
                            setActiveSubModal('violation');
                          }}
                        >
                          + Tambah Pelanggaran
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeMainTab === 'aset' ? (
                <div style={{ padding: '16px' }}>
                  <div className={styles.formSection}>
                    <div className={styles.sectionTitle} style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Shield size={14} /> <h3>Aset Karyawan</h3>
                      </div>
                    </div>
                    <div className={styles.sectionBody}>
                      <table className={styles.table} style={{ marginBottom: 0 }}>
                        <thead>
                          <tr>
                            <th>Nama Aset</th>
                            <th>Kode Aset</th>
                            <th>Tgl Dipinjamkan</th>
                            <th>Tgl Dikembalikan</th>
                            <th>Kondisi</th>
                            <th>Status</th>
                            <th style={{ textAlign: 'right' }}>Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {fd.assets && fd.assets.length > 0 ? (
                            fd.assets.map((ast: any, idx: number) => (
                              <tr key={idx}>
                                <td style={{ fontWeight: 600 }}>{ast.asset_name}</td>
                                <td>{ast.asset_code || '-'}</td>
                                <td>{ast.issue_date || '-'}</td>
                                <td>{ast.return_date || '-'}</td>
                                <td>{ast.condition || '-'}</td>
                                <td>
                                  <span style={{
                                    background: ast.status === 'Returned' ? '#dcfce7' : ast.status === 'Lost' ? '#fee2e2' : '#eff6ff',
                                    color: ast.status === 'Returned' ? '#16a34a' : ast.status === 'Lost' ? '#dc2626' : '#2563eb',
                                    padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 600
                                  }}>
                                    {ast.status || 'Issued'}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                  <button type="button" onClick={() => {
                                    setAssetForm({
                                      asset_name: ast.asset_name || '',
                                      asset_code: ast.asset_code || '',
                                      issue_date: ast.issue_date || '',
                                      return_date: ast.return_date || '',
                                      condition: ast.condition || '',
                                      status: ast.status || 'Issued',
                                      editingIdx: idx
                                    });
                                    setActiveSubModal('asset');
                                  }} className={styles.btnText} style={{ color: '#2563eb', marginRight: '8px' }}>Edit</button>
                                  <button type="button" onClick={() => {
                                    const list = [...fd.assets];
                                    list.splice(idx, 1);
                                    sf({ assets: list });
                                  }} className={styles.btnText} style={{ color: '#ef4444' }}>Hapus</button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={7} style={{ padding: '24px' }}>
                                <div style={{ textAlign: 'center', color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                  <Package size={28} style={{ marginBottom: 6 }} />
                                  <p style={{ margin: 0, fontSize: '12px' }}>Belum ada data aset yang dipinjamkan.</p>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
                        <button 
                          type="button"
                          style={{
                            background: '#3b82f6',
                            color: '#ffffff',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          onClick={() => {
                            setAssetForm({
                              asset_name: '',
                              asset_code: '',
                              issue_date: '',
                              return_date: '',
                              condition: '',
                              status: 'Issued',
                              editingIdx: -1
                            });
                            setActiveSubModal('asset');
                          }}
                        >
                          + Tambah Aset
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeMainTab === 'mutasi' ? (
                <div style={{ padding: '16px' }}>
                  {/* Header Mutasi */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#1e293b' }}>Riwayat Mutasi & Penempatan</h3>
                      <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#64748b' }}>Rekam jejak penempatan dan perpindahan karyawan</p>
                    </div>
                    {selectedId && (
                      <button
                        type="button"
                        onClick={() => {
                          setMutationModalOpen(true);
                        }}
                        className={styles.btnPrimary}
                      >
                        Buat Mutasi Baru
                      </button>
                    )}
                  </div>

                  {/* Current Placement Info */}
                  {(() => {
                    const emp = employees.find(e => e.id === selectedId);
                    const org = masters.organisasi.find((o:any) => String(o.id) === String(emp?.id_organisasi));
                    const wil = masters.wilayah.find((w:any) => String(w.id) === String(emp?.id_wilayah));
                    const cab = masters.cabang.find((c:any) => String(c.id) === String(emp?.id_cabang));
                    const gdn = masters.gudang.find((g:any) => String(g.id) === String(emp?.id_gudang));
                    return (
                      <div className={styles.formSection} style={{ marginBottom: '20px' }}>
                        <div className={styles.sectionTitle}><h3>Penempatan Saat Ini</h3></div>
                        <div className={styles.sectionBody}>
                          <div className={styles.rowGrid} style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                            {[['Unit Bisnis', org?.name], ['Wilayah', wil?.name], ['Cabang', cab?.name], ['Gudang', gdn?.name]].map(([label, val]) => (
                              <div key={label as string} className={styles.fg}>
                                <label>{label}</label>
                                <input readOnly value={val || '—'} style={{ background: '#f8fafc' }} />
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Mutation History Table */}
                  {mutationLoading ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#64748b', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Loader2 size={24} className="animate-spin" style={{ marginBottom: 8 }} />
                      <p style={{ margin: 0, fontSize: '13px' }}>Memuat riwayat mutasi...</p>
                    </div>
                  ) : mutations.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '12px', border: '1px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '180px' }}>
                      <ArrowRightLeft size={36} style={{ marginBottom: 10 }} />
                      <p style={{ fontWeight: 600, margin: '0 0 4px', color: '#64748b' }}>Belum Ada Riwayat Mutasi</p>
                      <p style={{ fontSize: '12px', margin: 0 }}>Klik &quot;Buat Mutasi Baru&quot; untuk mencatat perpindahan karyawan.</p>
                    </div>
                  ) : (
                    <div style={{ overflowX: 'auto', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                      <table className={styles.table} style={{ marginBottom: 0 }}>
                        <thead>
                          <tr>
                            <th>Tanggal Efektif</th>
                            <th>Jenis</th>
                            <th>Penempatan Lama</th>
                            <th>Penempatan Baru</th>
                            <th>Keterangan</th>
                          </tr>
                        </thead>
                        <tbody>
                          {mutations.map((m: any) => {
                            const prevOrg = masters.organisasi.find((o:any) => String(o.id) === String(m.prev_id_organisasi));
                            const prevWil = masters.wilayah.find((w:any) => String(w.id) === String(m.prev_id_wilayah));
                            const prevCab = masters.cabang.find((c:any) => String(c.id) === String(m.prev_id_cabang));
                            const prevGdn = masters.gudang.find((g:any) => String(g.id) === String(m.prev_id_gudang));
                            const newOrg = masters.organisasi.find((o:any) => String(o.id) === String(m.new_id_organisasi));
                            const newWil = masters.wilayah.find((w:any) => String(w.id) === String(m.new_id_wilayah));
                            const newCab = masters.cabang.find((c:any) => String(c.id) === String(m.new_id_cabang));
                            const newGdn = masters.gudang.find((g:any) => String(g.id) === String(m.new_id_gudang));
                            const typeColors: Record<string, string> = {
                              'TRANSFER': '#6366f1', 'PROMOTION': '#10b981', 'DEMOTION': '#ef4444', 'HIRE': '#3b82f6'
                            };
                            return (
                              <tr key={m.id}>
                                <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                                  {new Date(m.effective_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </td>
                                <td>
                                  <span style={{
                                    background: typeColors[m.mutation_type] || '#64748b',
                                    color: 'white', borderRadius: '20px', padding: '2px 10px',
                                    fontSize: '11px', fontWeight: 700
                                  }}>{m.mutation_type}</span>
                                </td>
                                <td style={{ fontSize: '12px', color: '#64748b' }}>
                                  {[prevOrg?.name, prevWil?.name, prevCab?.name, prevGdn?.name].filter(Boolean).join(' › ') || '—'}
                                </td>
                                <td style={{ fontSize: '12px', color: '#1e293b', fontWeight: 500 }}>
                                  {[newOrg?.name, newWil?.name, newCab?.name, newGdn?.name].filter(Boolean).join(' › ') || '—'}
                                </td>
                                <td style={{ fontSize: '12px', color: '#64748b', maxWidth: '160px' }}>{m.reason || '—'}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Mutation Create Modal */}
                  {mutationModalOpen && (
                    <div style={{
                      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      zIndex: 99999
                    }}>
                      <div style={{
                        background: 'white', borderRadius: '16px', width: '800px',
                        maxHeight: '90vh', overflowY: 'auto',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
                      }}>
                        <div style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '20px 24px', borderBottom: '1px solid #e2e8f0'
                        }}>
                          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>Buat Mutasi Karyawan</h3>
                          <button type="button" onClick={() => setMutationModalOpen(false)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                            <X size={20} />
                          </button>
                        </div>
                        <div style={{ padding: '24px' }}>
                          <div className={styles.rowGrid} style={{ gridTemplateColumns: '1fr 1fr' }}>
                            <div className={styles.fg}>
                              <label>Jenis Mutasi</label>
                              <select
                                value={mutationForm.mutation_type}
                                onChange={e => setMutationForm({...mutationForm, mutation_type: e.target.value})}
                              >
                                <option value="">-- Pilih Jenis Mutasi --</option>
                                {masters.jenisMutasi?.map((m: any) => (
                                  <option key={m.id} value={m.name}>{m.name}</option>
                                ))}
                              </select>
                            </div>
                            <div className={styles.fg}>
                              <label>Tanggal Efektif</label>
                              <input type="date"
                                value={mutationForm.effective_date}
                                onChange={e => setMutationForm({...mutationForm, effective_date: e.target.value})}
                              />
                            </div>
                          </div>
                          
                          <div className={styles.formSection} style={{ marginTop: '16px', marginBottom: '16px' }}>
                            <div className={styles.sectionTitle}><h3>Penempatan Baru</h3></div>
                            <div className={styles.sectionBody}>
                              <div className={styles.rowGrid} style={{ gridTemplateColumns: '1fr 1fr' }}>
                                <div className={styles.fg}>
                                  <label>Unit Bisnis</label>
                                  <Select2
                                    value={mutationForm.new_id_organisasi}
                                    onChange={val => {
                                      setMutationForm({...mutationForm, new_id_organisasi: val || '', new_id_wilayah: '', new_id_cabang: '', new_id_gudang: ''});
                                    }}
                                    options={(masters.organisasi || []).map((o:any) => ({ value: String(o.id), label: o.name }))}
                                    placeholder="Pilih Unit Bisnis..."
                                  />
                                </div>
                                <div className={styles.fg}>
                                  <label>Wilayah</label>
                                  <Select2
                                    value={mutationForm.new_id_wilayah}
                                    disabled={!mutationForm.new_id_organisasi}
                                    onChange={val => {
                                      setMutationForm({...mutationForm, new_id_wilayah: val || '', new_id_cabang: '', new_id_gudang: ''});
                                    }}
                                    options={(masters.wilayah || []).filter((w:any) => {
                                      const org = (masters.organisasi || []).find((o:any) => String(o.id) === String(mutationForm.new_id_organisasi));
                                      return org && w.jenis_bisnis === org.name;
                                    }).map((w:any) => ({ value: String(w.id), label: w.name }))}
                                    placeholder={!mutationForm.new_id_organisasi ? 'Pilih Unit Bisnis dahulu' : 'Pilih Wilayah...'}
                                  />
                                </div>
                              </div>
                              <div className={styles.rowGrid} style={{ gridTemplateColumns: '1fr 1fr' }}>
                                <div className={styles.fg}>
                                  <label>Cabang</label>
                                  <Select2
                                    value={mutationForm.new_id_cabang}
                                    disabled={!mutationForm.new_id_wilayah}
                                    onChange={val => {
                                      setMutationForm({...mutationForm, new_id_cabang: val || '', new_id_gudang: ''});
                                    }}
                                    options={(masters.cabang || []).filter((c:any) => {
                                      const wil = (masters.wilayah || []).find((w:any) => String(w.id) === String(mutationForm.new_id_wilayah));
                                      return wil && c.id_prov === wil.id_prov && c.jenis_bisnis === wil.jenis_bisnis;
                                    }).map((c:any) => ({ value: String(c.id), label: c.name }))}
                                    placeholder={!mutationForm.new_id_wilayah ? 'Pilih Wilayah dahulu' : 'Pilih Cabang...'}
                                  />
                                </div>
                                <div className={styles.fg}>
                                  <label>Gudang (Toko)</label>
                                  <Select2
                                    value={mutationForm.new_id_gudang}
                                    disabled={!mutationForm.new_id_cabang}
                                    onChange={val => setMutationForm({...mutationForm, new_id_gudang: val || ''})}
                                    options={(masters.gudang || []).filter((g:any) => {
                                      const cab = (masters.cabang || []).find((c:any) => String(c.id) === String(mutationForm.new_id_cabang));
                                      return cab && g.id_prov === cab.id_prov && g.id_kab_kota === cab.id_kab_kota;
                                    }).map((g:any) => ({ value: String(g.id), label: g.name }))}
                                    placeholder={!mutationForm.new_id_cabang ? 'Pilih Cabang dahulu' : 'Pilih Gudang...'}
                                  />
                                </div>
                              </div>
                              <div className={styles.fg}>
                                <label>Pilih Jabatan (Posisi Baru)</label>
                                <Select2
                                  value={mutationForm.new_position_id}
                                  onChange={val => setMutationForm({
                                    ...mutationForm,
                                    new_position_id: val || ''
                                  })}
                                  options={masters.positions ? masters.positions.map((p:any) => ({ value: String(p.id), label: p.name })) : []}
                                  placeholder="— Cari & Pilih Jabatan Baru —"
                                />
                              </div>
                            </div>
                          </div>
                          
                          <div className={styles.fg}>
                            <label>Alasan / Keterangan</label>
                            <textarea
                              style={{ minHeight: '80px', resize: 'vertical' }}
                              placeholder="Tuliskan alasan mutasi (opsional)..."
                              value={mutationForm.reason}
                              onChange={e => setMutationForm({...mutationForm, reason: e.target.value})}
                            />
                          </div>
                        </div>
                        <div style={{
                          display: 'flex', gap: '10px', justifyContent: 'flex-end',
                          padding: '16px 24px', borderTop: '1px solid #e2e8f0'
                        }}>
                          <button type="button"
                            onClick={() => setMutationModalOpen(false)}
                            className={styles.btnSecondary}
                          >Batal</button>
                          <button type="button"
                            onClick={handleCreateMutation}
                            className={styles.btnPrimary}
                          >
                            Simpan Mutasi
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                  <AlertCircle size={40} style={{ marginBottom: 12 }} />
                  <p style={{ fontWeight: 600, marginBottom: 4 }}>Modul {activeMainTab.toUpperCase()} Sedang Disiapkan</p>
                  <p style={{ fontSize: '13px' }}>Fitur untuk mengelola data {activeMainTab} akan segera hadir di pembaruan berikutnya.</p>
                </div>
              )}
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.btnSecondary} onClick={() => setShowDrawer(false)}>Batal</button>
              <button type="button" className={styles.btnPrimary} onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} Simpan Data Karyawan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub CRUD Modals */}
      {activeSubModal === 'precareer' && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '550px',
            maxWidth: '90%',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            border: '1px solid #e2e8f0'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
              {precareerForm.editingIdx > -1 ? 'Edit Karir Sebelumnya' : 'Tambah Karir Sebelumnya'}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Perusahaan <span style={{ color: '#ef4444' }}>*</span></label>
                <input 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  placeholder="Nama Perusahaan"
                  value={precareerForm.company_name}
                  onChange={e => setPrecareerForm({ ...precareerForm, company_name: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Jabatan</label>
                <input 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  placeholder="Jabatan"
                  value={precareerForm.position}
                  onChange={e => setPrecareerForm({ ...precareerForm, position: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Mulai Bekerja</label>
                <input 
                  type="date" 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  value={precareerForm.start_date}
                  onChange={e => setPrecareerForm({ ...precareerForm, start_date: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Selesai Bekerja</label>
                <input 
                  type="date" 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  value={precareerForm.end_date}
                  onChange={e => setPrecareerForm({ ...precareerForm, end_date: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Gaji Terakhir</label>
                <input 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  placeholder="Gaji Terakhir"
                  value={precareerForm.salary}
                  onChange={e => setPrecareerForm({ ...precareerForm, salary: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Website</label>
                <input 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  placeholder="https://"
                  value={precareerForm.website}
                  onChange={e => setPrecareerForm({ ...precareerForm, website: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', gridColumn: 'span 2' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Alasan Resign / Keluar</label>
                <textarea 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a', minHeight: '60px', fontFamily: 'inherit' }} 
                  placeholder="Detail alasan pengunduran diri..."
                  value={precareerForm.reason_leaving}
                  onChange={e => setPrecareerForm({ ...precareerForm, reason_leaving: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
              <button 
                type="button" 
                onClick={() => setActiveSubModal(null)}
                style={{ background: '#f1f5f9', color: '#475569', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Batal
              </button>
              <button 
                type="button" 
                onClick={() => {
                  if (!precareerForm.company_name) {
                    addToast('Nama Perusahaan wajib diisi!', 'warning');
                    return;
                  }
                  const item = {
                    company_name: precareerForm.company_name,
                    position: precareerForm.position,
                    start_date: precareerForm.start_date || null,
                    end_date: precareerForm.end_date || null,
                    salary: precareerForm.salary,
                    reason_leaving: precareerForm.reason_leaving,
                    website: precareerForm.website,
                    description: precareerForm.reason_leaving || ''
                  };

                  const list = [...(fd.experience || [])];
                  if (precareerForm.editingIdx > -1) {
                    list[precareerForm.editingIdx] = item;
                  } else {
                    list.push(item);
                  }
                  sf({ experience: list });
                  setActiveSubModal(null);
                }}
                style={{ background: '#22c55e', color: '#ffffff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {activeSubModal === 'training' && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '450px',
            maxWidth: '90%',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            border: '1px solid #e2e8f0'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
              {trainingForm.editingIdx > -1 ? 'Edit Pelatihan & Sertifikasi' : 'Tambah Pelatihan & Sertifikasi'}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Nama Pelatihan <span style={{ color: '#ef4444' }}>*</span></label>
                <input 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  placeholder="Nama Pelatihan"
                  value={trainingForm.title}
                  onChange={e => setTrainingForm({ ...trainingForm, title: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Kategori Pelatihan</label>
                <Select2 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a', background: '#ffffff' }} 
                  value={trainingForm.category}
                  onChange={val => setTrainingForm({ ...trainingForm, category: val })}
                  options={[
                    { value: 'general', label: 'Umum (General)' },
                    { value: 'technical', label: 'Teknis (Technical)' },
                    { value: 'professional', label: 'Profesional (Professional)' },
                    { value: 'compliance', label: 'Kepatuhan (Compliance)' },
                    { value: 'leadership', label: 'Kepemimpinan (Leadership)' }
                  ]}
                  placeholder="Pilih Kategori..."
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Tanggal Mulai</label>
                  <input 
                    type="date" 
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                    value={trainingForm.schedule_start}
                    onChange={e => setTrainingForm({ ...trainingForm, schedule_start: e.target.value })}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Tanggal Selesai</label>
                  <input 
                    type="date" 
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                    value={trainingForm.schedule_finish}
                    onChange={e => setTrainingForm({ ...trainingForm, schedule_finish: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
              <button 
                type="button" 
                onClick={() => setActiveSubModal(null)}
                style={{ background: '#f1f5f9', color: '#475569', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Batal
              </button>
              <button 
                type="button" 
                onClick={() => {
                  if (!trainingForm.title) {
                    addToast('Judul pelatihan wajib diisi!', 'warning');
                    return;
                  }
                  const item = {
                    title: trainingForm.title,
                    category: trainingForm.category,
                    schedule_start: trainingForm.schedule_start || null,
                    schedule_finish: trainingForm.schedule_finish || null
                  };

                  const list = [...(fd.training_details || [])];
                  if (trainingForm.editingIdx > -1) {
                    list[trainingForm.editingIdx] = item;
                  } else {
                    list.push(item);
                  }
                  sf({ training_details: list });
                  setActiveSubModal(null);
                }}
                style={{ background: '#22c55e', color: '#ffffff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {activeSubModal === 'violation' && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '450px',
            maxWidth: '90%',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            border: '1px solid #e2e8f0'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
              {violationForm.editingIdx > -1 ? 'Edit Pelanggaran / Sanksi' : 'Tambah Pelanggaran / Sanksi'}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Nama Pelanggaran <span style={{ color: '#ef4444' }}>*</span></label>
                <input 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  placeholder="Contoh: SP1, Teguran Tertulis, Keterlambatan..."
                  value={violationForm.violation_name}
                  onChange={e => setViolationForm({ ...violationForm, violation_name: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Tanggal Kejadian</label>
                <input 
                  type="date" 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  value={violationForm.date}
                  onChange={e => setViolationForm({ ...violationForm, date: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Keterangan / Tindak Lanjut</label>
                <textarea 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a', minHeight: '80px', fontFamily: 'inherit' }} 
                  placeholder="Detail pelanggaran dan sanksi yang diberikan..."
                  value={violationForm.description}
                  onChange={e => setViolationForm({ ...violationForm, description: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
              <button 
                type="button" 
                onClick={() => setActiveSubModal(null)}
                style={{ background: '#f1f5f9', color: '#475569', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Batal
              </button>
              <button 
                type="button" 
                onClick={() => {
                  if (!violationForm.violation_name) {
                    addToast('Nama Pelanggaran wajib diisi!', 'warning');
                    return;
                  }
                  const item = {
                    violation_name: violationForm.violation_name,
                    date: violationForm.date || null,
                    description: violationForm.description
                  };

                  const list = [...(fd.violations || [])];
                  if (violationForm.editingIdx > -1) {
                    list[violationForm.editingIdx] = item;
                  } else {
                    list.push(item);
                  }
                  sf({ violations: list });
                  setActiveSubModal(null);
                }}
                style={{ background: '#ef4444', color: '#ffffff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {activeSubModal === 'trainer_course' && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '500px',
            maxWidth: '90%',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            border: '1px solid #e2e8f0'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
              {trainerCourseForm.editingIdx > -1 ? 'Edit Riwayat Pengajaran' : 'Tambah Riwayat Pengajaran'}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Nama Kursus / Materi <span style={{ color: '#ef4444' }}>*</span></label>
                <input 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  placeholder="Contoh: IT Support, Leadership, Service Excellence..."
                  value={trainerCourseForm.course_name}
                  onChange={e => setTrainerCourseForm({ ...trainerCourseForm, course_name: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Tingkat / Level</label>
                <Select2 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a', background: '#ffffff' }} 
                  value={trainerCourseForm.trainer_level}
                  onChange={val => setTrainerCourseForm({ ...trainerCourseForm, trainer_level: val })}
                  options={[
                    { value: 'Internal', label: 'Internal Trainer' },
                    { value: 'External', label: 'External Certified Trainer' },
                    { value: 'Master', label: 'Master / Expert Trainer' },
                    { value: 'Guest', label: 'Guest Speaker' }
                  ]}
                  placeholder="Pilih Tingkat..."
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Area Keahlian</label>
                <input 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  placeholder="Contoh: Digital Marketing, Cloud Computing..."
                  value={trainerCourseForm.trainer_expertise}
                  onChange={e => setTrainerCourseForm({ ...trainerCourseForm, trainer_expertise: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Mulai Tanggal</label>
                  <input 
                    type="date" 
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                    value={trainerCourseForm.start_date}
                    onChange={e => setTrainerCourseForm({ ...trainerCourseForm, start_date: e.target.value })}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Selesai Tanggal</label>
                  <input 
                    type="date" 
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                    value={trainerCourseForm.end_date}
                    onChange={e => setTrainerCourseForm({ ...trainerCourseForm, end_date: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Lembaga / Keterangan</label>
                <input 
                  style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                  placeholder="Contoh: PT. Maju Bersama, BNSP..."
                  value={trainerCourseForm.institution}
                  onChange={e => setTrainerCourseForm({ ...trainerCourseForm, institution: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
              <button 
                type="button" 
                onClick={() => setActiveSubModal(null)}
                style={{ background: '#f1f5f9', color: '#475569', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Batal
              </button>
              <button 
                type="button" 
                onClick={() => {
                  if (!trainerCourseForm.course_name) {
                    addToast('Nama Kursus / Materi wajib diisi!', 'warning');
                    return;
                  }
                  const item = {
                    course_name: trainerCourseForm.course_name,
                    trainer_level: trainerCourseForm.trainer_level,
                    trainer_expertise: trainerCourseForm.trainer_expertise,
                    start_date: trainerCourseForm.start_date || null,
                    end_date: trainerCourseForm.end_date || null,
                    institution: trainerCourseForm.institution
                  };

                  const list = [...(formData.trainer_courses || [])];
                  if (trainerCourseForm.editingIdx > -1) {
                    list[trainerCourseForm.editingIdx] = item;
                  } else {
                    list.push(item);
                  }
                  setFormData({ ...formData, trainer_courses: list });
                  setActiveSubModal(null);
                }}
                style={{ background: '#22c55e', color: '#ffffff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {activeSubModal === 'asset' && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '500px',
            maxWidth: '90%',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            border: '1px solid #e2e8f0'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
              {assetForm.editingIdx > -1 ? 'Edit Aset Karyawan' : 'Tambah Aset Karyawan'}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Nama Aset <span style={{ color: '#ef4444' }}>*</span></label>
                  <input 
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                    placeholder="Contoh: Laptop Thinkpad, Motor..."
                    value={assetForm.asset_name}
                    onChange={e => setAssetForm({ ...assetForm, asset_name: e.target.value })}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Kode Aset</label>
                  <input 
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                    placeholder="INV-2026-001"
                    value={assetForm.asset_code}
                    onChange={e => setAssetForm({ ...assetForm, asset_code: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Tgl Dipinjamkan <span style={{ color: '#ef4444' }}>*</span></label>
                  <input 
                    type="date" 
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                    value={assetForm.issue_date}
                    onChange={e => setAssetForm({ ...assetForm, issue_date: e.target.value })}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Tgl Dikembalikan</label>
                  <input 
                    type="date" 
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                    value={assetForm.return_date}
                    onChange={e => setAssetForm({ ...assetForm, return_date: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Kondisi</label>
                  <input 
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a' }} 
                    placeholder="Contoh: Baru, Baik, Rusak..."
                    value={assetForm.condition}
                    onChange={e => setAssetForm({ ...assetForm, condition: e.target.value })}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Status</label>
                  <Select2 
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '13px', color: '#0f172a', background: '#ffffff' }} 
                    value={assetForm.status}
                    onChange={val => setAssetForm({ ...assetForm, status: val })}
                    options={[
                      { value: 'Issued', label: 'Dipinjamkan (Issued)' },
                      { value: 'Returned', label: 'Dikembalikan (Returned)' },
                      { value: 'Lost', label: 'Hilang (Lost)' }
                    ]}
                    placeholder="Pilih Status..."
                  />
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', borderTop: '1px solid #f1f5f9', paddingTop: '16px' }}>
              <button 
                type="button" 
                onClick={() => setActiveSubModal(null)}
                style={{ background: '#f1f5f9', color: '#475569', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Batal
              </button>
              <button 
                type="button" 
                onClick={() => {
                  if (!assetForm.asset_name || !assetForm.issue_date) {
                    addToast('Nama Aset dan Tanggal Dipinjamkan wajib diisi!', 'warning');
                    return;
                  }
                  const item = {
                    asset_name: assetForm.asset_name,
                    asset_code: assetForm.asset_code,
                    issue_date: assetForm.issue_date,
                    return_date: assetForm.return_date || null,
                    condition: assetForm.condition,
                    status: assetForm.status
                  };

                  const list = [...(fd.assets || [])];
                  if (assetForm.editingIdx > -1) {
                    list[assetForm.editingIdx] = item;
                  } else {
                    list.push(item);
                  }
                  sf({ assets: list });
                  setActiveSubModal(null);
                }}
                style={{ background: '#3b82f6', color: '#ffffff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className={styles.toastContainer} style={{ position: 'fixed', bottom: '24px', right: '24px', display: 'flex', flexDirection: 'column', gap: '8px', zIndex: 9999 }}>
        {toasts.map(t => (
          <div key={t.id} style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '12px 20px', borderRadius: '8px',
            background: t.type === 'error' ? '#fef2f2' : t.type === 'warning' ? '#fffbeb' : '#f0fdf4',
            color: t.type === 'error' ? '#dc2626' : t.type === 'warning' ? '#d97706' : '#16a34a',
            border: `1px solid ${t.type === 'error' ? '#fecaca' : t.type === 'warning' ? '#fde68a' : '#bbf7d0'}`,
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            fontSize: '14px', fontWeight: 500, animation: 'slideIn 0.3s ease-out forwards'
          }}>
            {t.type === 'error' && <AlertCircle size={18} />}
            {t.type === 'warning' && <AlertCircle size={18} />}
            {t.type === 'success' && <CheckCircle size={18} />}
            {t.type === 'info' && <HelpCircle size={18} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* Custom Confirmation Modal */}
      {modalConfirm.show && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div style={{
            background: 'var(--surface)',
            borderRadius: '16px',
            width: '400px',
            maxWidth: '90%',
            padding: '24px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 10px 10px -5px rgba(0, 0, 0, 0.3)',
            border: '1px solid var(--border)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--warning-light)',
                color: 'var(--warning)',
              }}>
                <HelpCircle size={20} />
              </div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-main)' }}>{modalConfirm.title}</h3>
            </div>
            <p style={{ margin: '0 0 24px 0', fontSize: '14px', color: 'var(--text-sub)', lineHeight: '1.5' }}>{modalConfirm.message}</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button 
                onClick={() => setModalConfirm({ ...modalConfirm, show: false })}
                className={styles.btnSecondary}
                style={{ padding: '8px 16px', borderRadius: '8px' }}
              >
                Batal
              </button>
              <button 
                onClick={() => {
                  modalConfirm.onConfirm();
                  setModalConfirm({ ...modalConfirm, show: false });
                }}
                className={styles.btnPrimary}
                style={{ padding: '8px 20px', borderRadius: '8px', background: '#dc2626' }}
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generic Master Add Dialog */}
      {masterDialogOpen && masterDialogConfig && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999
        }}>
          <div style={{
            background: 'var(--surface)', color: 'var(--text-main)', borderRadius: '16px', width: '420px', maxWidth: '90%',
            padding: '24px', boxShadow: '0 20px 60px rgba(0,0,0,0.5)', border: '1px solid var(--border)'
          }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '16px', fontWeight: 700, color: 'var(--text-main)' }}>
              {masterDialogConfig.title}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
              {masterDialogConfig.fields.map(f => (
                <div key={f.key}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-sub)', display: 'block', marginBottom: '4px' }}>
                    {f.label} {f.required && <span style={{ color: 'var(--danger)' }}>*</span>}
                  </label>
                  <input
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-main)', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }}
                    placeholder={f.placeholder}
                    value={masterForm[f.key] || ''}
                    onChange={e => setMasterForm({ ...masterForm, [f.key]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <button type="button" onClick={() => { setMasterDialogOpen(false); setMasterDialogConfig(null); }}
                style={{ background: 'var(--surface-hover)', color: 'var(--text-sub)', border: '1px solid var(--border)', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                Batal
              </button>
              <button type="button" onClick={handleMasterAdd}
                style={{ background: '#22c55e', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                Tambah
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

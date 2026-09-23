'use client';

import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, Clock, User, ArrowRight, 
  ChevronDown, ChevronUp, History, Info, AlertCircle, FileText, CheckCircle
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from "@/components/LoadingOverlay";

interface AuditLog {
  id: string;
  created_at: string;
  action: string;
  action_desc: string;
  entity_type: string;
  entity_id: string;
  before_state: any;
  after_state: any;
  changed_fields: string[];
  user_email: string;
  ip_address: string;
}

const ACTION_COLORS: Record<string, string> = {
  create: 'erp-badge-green',
  update: 'erp-badge-yellow',
  delete: 'erp-badge-red',
  login:  'erp-badge-blue'
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchLogs = async () => {
    try {
      // We'll use the audit endpoint we checked in the backend earlier
      const data = await api.get('/audit');
      setLogs(data);
    } catch (err) {
      console.error("Failed to fetch logs", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.action_desc.toLowerCase().includes(filter.toLowerCase()) || 
                         log.user_email.toLowerCase().includes(filter.toLowerCase());
    const matchesAction = actionFilter === 'all' || log.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  return (
    <div className="erp-page relative">
      <LoadingOverlay loading={loading} text="Memuat riwayat aktivitas..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Audit Trail & Activity Logs</div>
          <div className="erp-topbar-sub">Rekam jejak setiap perubahan data sensitif dalam sistem</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-faint)' }} />
            <input 
              className="erp-input" 
              style={{ paddingLeft: 32, width: 220 }} 
              placeholder="Cari email atau aksi..." 
              value={filter}
              onChange={e => setFilter(e.target.value)}
            />
          </div>
          <select 
            className="erp-select" 
            style={{ width: 150 }}
            value={actionFilter}
            onChange={e => setActionFilter(e.target.value)}
          >
            <option value="all">Semua Aksi</option>
            <option value="create">Create</option>
            <option value="update">Update</option>
            <option value="delete">Delete</option>
          </select>
          <button className="erp-btn" onClick={fetchLogs}>
            <History size={14} /> Refresh
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 160 }}>Waktu</th>
                <th>Aksi & Deskripsi</th>
                <th style={{ width: 180 }}>Oleh (User)</th>
                <th style={{ width: 120 }}>Tipe Entitas</th>
                <th style={{ width: 40 }}></th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '60px', color: 'var(--text-faint)' }}>
                    Tidak ada riwayat aktivitas yang ditemukan.
                  </td>
                </tr>
              ) : filteredLogs.map(log => {
                const isExpanded = expandedId === log.id;
                return (
                  <React.Fragment key={log.id}>
                    <tr 
                      onClick={() => setExpandedId(isExpanded ? null : log.id)}
                      style={{ cursor: 'pointer', background: isExpanded ? 'var(--surface-hover)' : 'transparent' }}
                    >
                      <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Clock size={12} />
                          {new Date(log.created_at).toLocaleString('id-ID', { 
                            dateStyle: 'medium', timeStyle: 'short' 
                          })}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className={`erp-badge ${ACTION_COLORS[log.action] || 'erp-badge-gray'}`} style={{ width: 65, textAlign: 'center' }}>
                            {log.action.toUpperCase()}
                          </span>
                          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{log.action_desc}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
                            {log.user_email[0].toUpperCase()}
                          </div>
                          {log.user_email}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-faint)' }}>
                          {log.entity_type}
                        </span>
                      </td>
                      <td>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </td>
                    </tr>
                    
                    {isExpanded && (
                      <tr>
                        <td colSpan={5} style={{ background: '#fcfcfd', padding: '16px 24px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                            
                            {/* Before State */}
                            <div>
                              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <AlertCircle size={12} /> DATA SEBELUMNYA
                              </div>
                              <pre style={{ 
                                margin: 0, padding: 12, background: '#fff', border: '1px solid var(--border)', 
                                borderRadius: 6, fontSize: 11, overflowX: 'auto', maxHeight: 200, color: '#475569'
                              }}>
                                {log.before_state ? JSON.stringify(log.before_state, null, 2) : '— Tidak ada data —'}
                              </pre>
                            </div>

                            {/* After State */}
                            <div>
                              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <CheckCircle size={12} /> DATA SESUDAH
                              </div>
                              <pre style={{ 
                                margin: 0, padding: 12, background: '#fff', border: '1px solid var(--border)', 
                                borderRadius: 6, fontSize: 11, overflowX: 'auto', maxHeight: 200, color: '#1e293b'
                              }}>
                                {log.after_state ? JSON.stringify(log.after_state, null, 2) : '— Tidak ada data —'}
                              </pre>
                            </div>

                          </div>
                          
                          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed var(--border)', display: 'flex', gap: 20, fontSize: 11, color: 'var(--text-faint)' }}>
                            <span><strong>Entity ID:</strong> {log.entity_id}</span>
                            <span><strong>IP Address:</strong> {log.ip_address}</span>
                            {log.changed_fields && log.changed_fields.length > 0 && (
                              <span><strong>Changed:</strong> {log.changed_fields.join(', ')}</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import {
  ChevronRight,
  Clock,
  Building,
  User,
  AlertCircle,
  MoreVertical,
  CheckCircle2,
  DollarSign,
  ArrowRight,
} from 'lucide-react';

export interface KanbanLeadItem {
  id: string;
  title: string;
  lead_value?: number | string | null;
  currency_code?: string;
  lead_pipeline_stage_id: string;
  organization_name?: string | null;
  person_name?: string | null;
  expected_close_date?: string | null;
  stage_entered_at?: string | null;
  is_rotten?: boolean;
  business_unit?: string | null;
  user_name?: string | null;
  status?: boolean | null;
}

export interface KanbanStage {
  id: string;
  name: string;
  code: string;
  probability: number;
  sort_order: number;
  color?: string | null;
  is_won?: boolean;
  is_lost?: boolean;
}

export interface KanbanBoardProps {
  stages: KanbanStage[];
  leads: KanbanLeadItem[];
  onMoveStage?: (leadId: string, targetStageId: string) => Promise<void> | void;
  onLeadClick?: (lead: KanbanLeadItem) => void;
  onConvertClick?: (lead: KanbanLeadItem) => void;
  rottenDays?: number;
  loading?: boolean;
}

const fmtIDR = (val?: number | string | null) => {
  if (val === null || val === undefined) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(val));
};

export default function KanbanBoard({
  stages,
  leads,
  onMoveStage,
  onLeadClick,
  onConvertClick,
  loading = false,
}: KanbanBoardProps) {
  const [movingLeadId, setMovingLeadId] = useState<string | null>(null);

  // Group leads by stage id
  const leadsByStage = stages.reduce<Record<string, KanbanLeadItem[]>>((acc, stage) => {
    acc[stage.id] = leads.filter((l) => l.lead_pipeline_stage_id === stage.id);
    return acc;
  }, {});

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    e.dataTransfer.setData('text/plain', leadId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStageId: string) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain');
    if (leadId && onMoveStage) {
      setMovingLeadId(leadId);
      try {
        await onMoveStage(leadId, targetStageId);
      } finally {
        setMovingLeadId(null);
      }
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        gap: 16,
        overflowX: 'auto',
        paddingBottom: 16,
        minHeight: 520,
      }}
    >
      {stages.map((stage) => {
        const stageLeads = leadsByStage[stage.id] || [];
        const stageTotal = stageLeads.reduce(
          (sum, l) => sum + (Number(l.lead_value) || 0),
          0
        );

        return (
          <div
            key={stage.id}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, stage.id)}
            style={{
              flex: '0 0 320px',
              maxWidth: 340,
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface, #ffffff)',
              borderRadius: 8,
              border: '1px solid var(--border, #e2e8f0)',
              padding: 12,
            }}
          >
            {/* Stage Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: 10,
                marginBottom: 12,
                borderBottom: '1px solid var(--border, #e2e8f0)',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: stage.color || (stage.is_won ? '#16a34a' : stage.is_lost ? '#dc2626' : '#2563eb'),
                    }}
                  />
                  <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-main)' }}>
                    {stage.name}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      padding: '2px 6px',
                      borderRadius: 10,
                      background: 'var(--border, #e2e8f0)',
                      color: 'var(--text-sub)',
                      fontWeight: 600,
                    }}
                  >
                    {stageLeads.length}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                  {stage.probability}% probabilitas &bull; {fmtIDR(stageTotal)}
                </div>
              </div>
            </div>

            {/* Cards List */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                minHeight: 120,
              }}
            >
              {stageLeads.map((lead) => (
                <div
                  key={lead.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, lead.id)}
                  onClick={() => onLeadClick?.(lead)}
                  style={{
                    background: 'var(--surface, #ffffff)',
                    border: '1px solid var(--border, #e2e8f0)',
                    borderRadius: 6,
                    padding: 12,
                    cursor: 'grab',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    opacity: movingLeadId === lead.id ? 0.4 : 1,
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  {/* Rotten warning tag */}
                  {lead.is_rotten && (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        background: '#fee2e2',
                        color: '#dc2626',
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: 4,
                        marginBottom: 6,
                      }}
                    >
                      <AlertCircle size={12} />
                      Rotten Deal
                    </div>
                  )}

                  {/* Title & Value */}
                  <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-main)', marginBottom: 4 }}>
                    {lead.title}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#16a34a', marginBottom: 8 }}>
                    {fmtIDR(lead.lead_value)}
                  </div>

                  {/* Metadata info */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-sub)' }}>
                    {lead.organization_name && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Building size={12} style={{ color: 'var(--text-faint)' }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {lead.organization_name}
                        </span>
                      </div>
                    )}
                    {lead.person_name && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <User size={12} style={{ color: 'var(--text-faint)' }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {lead.person_name}
                        </span>
                      </div>
                    )}
                    {lead.expected_close_date && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Clock size={12} style={{ color: 'var(--text-faint)' }} />
                        <span>Target: {lead.expected_close_date}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions / Conversion trigger on Won stage */}
                  {stage.is_won && onConvertClick && (
                    <button
                      type="button"
                      className="erp-btn erp-btn-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        onConvertClick(lead);
                      }}
                      style={{
                        marginTop: 10,
                        width: '100%',
                        fontSize: 11,
                        padding: '4px 8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <CheckCircle2 size={13} />
                      Konversi ke Folio / Banquet
                    </button>
                  )}
                </div>
              ))}

              {stageLeads.length === 0 && (
                <div
                  style={{
                    border: '1px dashed var(--border, #e2e8f0)',
                    borderRadius: 6,
                    padding: 24,
                    textAlign: 'center',
                    color: 'var(--text-faint)',
                    fontSize: 12,
                  }}
                >
                  Tarik lead ke sini
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Heart, Users, AlertTriangle, Clock, MessageSquare,
  History, HelpCircle, Star, Mail, FileText, Settings, Sparkles
} from 'lucide-react';

interface GrmNavTabsProps {
  counts?: {
    vip?: number;
    incidents?: number;
    followups?: number;
    inquiries?: number;
    feedbacks?: number;
    unreadMails?: number;
  };
}

export default function GrmNavTabs({ counts }: GrmNavTabsProps) {
  const pathname = usePathname();

  const tabs = [
    {
      href: '/hotel/grm-dashboard',
      label: 'GRM Hub',
      icon: Heart,
      badge: counts?.vip,
      badgeColor: '#ec4899',
    },
    {
      href: '/hotel/guests',
      label: 'Guest Database',
      icon: Users,
    },
    {
      href: '/hotel/incidents',
      label: 'Incident List',
      icon: AlertTriangle,
      badge: counts?.incidents,
      badgeColor: '#ef4444',
    },
    {
      href: '/hotel/follow-up',
      label: 'Follow-Up',
      icon: Clock,
      badge: counts?.followups,
      badgeColor: '#f59e0b',
    },
    {
      href: '/hotel/grm/responses',
      label: 'Guest Response',
      icon: MessageSquare,
    },
    {
      href: '/hotel/grm/guest-history',
      label: 'Stay History',
      icon: History,
    },
    {
      href: '/hotel/grm/inquiries',
      label: 'Inquiry & Leads',
      icon: HelpCircle,
      badge: counts?.inquiries,
      badgeColor: '#3b82f6',
    },
    {
      href: '/hotel/feedbacks',
      label: 'Feedback',
      icon: Star,
      badge: counts?.feedbacks,
      badgeColor: '#10b981',
    },
    {
      href: '/hotel/grm/mailbox',
      label: 'Mailbox',
      icon: Mail,
      badge: counts?.unreadMails,
      badgeColor: '#8b5cf6',
    },
    {
      href: '/hotel/letters',
      label: 'Letter Template',
      icon: FileText,
    },
    {
      href: '/hotel/grm/masters',
      label: 'Masters Config',
      icon: Settings,
    },
  ];

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
        padding: '10px 16px',
        background: 'var(--card-bg, #ffffff)',
        border: '1px solid var(--border-color, #e2e8f0)',
        borderRadius: 12,
        marginBottom: 20,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          flexWrap: 'wrap',
          overflowX: 'auto',
          maxWidth: '100%',
          paddingBottom: 2,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 6,
            background: 'rgba(236, 72, 153, 0.1)',
            color: '#ec4899',
            fontSize: 11,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.6px',
            marginRight: 4,
          }}
        >
          <Sparkles size={12} />
          GRM Suite
        </div>

        {tabs.map((tab) => {
          const isActive = pathname === tab.href;
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: isActive ? 700 : 500,
                textDecoration: 'none',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
                background: isActive ? 'var(--brand, #6366f1)' : 'transparent',
                color: isActive ? '#ffffff' : 'var(--text-sub, #64748b)',
                border: isActive
                  ? '1px solid var(--brand, #6366f1)'
                  : '1px solid transparent',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'var(--hover-bg, rgba(99, 102, 241, 0.08))';
                  e.currentTarget.style.color = 'var(--text-main, #0f172a)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--text-sub, #64748b)';
                }
              }}
            >
              <Icon size={14} style={{ opacity: isActive ? 1 : 0.8 }} />
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span
                  style={{
                    display: 'inline-block',
                    padding: '1px 6px',
                    borderRadius: 10,
                    fontSize: 10,
                    fontWeight: 700,
                    lineHeight: '14px',
                    background: isActive ? '#ffffff' : (tab.badgeColor || '#ef4444'),
                    color: isActive ? 'var(--brand, #6366f1)' : '#ffffff',
                    marginLeft: 2,
                  }}
                >
                  {tab.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

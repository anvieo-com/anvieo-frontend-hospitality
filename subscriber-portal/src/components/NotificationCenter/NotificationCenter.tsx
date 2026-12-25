'use client';

import React, { useState, useRef } from 'react';
import { Bell, X, Check, AlertTriangle, Info, CheckCircle, Clock, Package, Truck, RotateCcw, FileText, Wrench, Map, Home, Users, Wallet, BarChart2, Settings, LayoutGrid, Video, Activity, FolderClosed, FolderOpen, MessageSquare, ShoppingBag, Warehouse, Box, Building2, Calendar, Database, Globe, Heart, Layers, Monitor, PieChart, Shield, Star, Zap, Award, Briefcase, ShieldCheck, UserPlus, ShoppingCart, Target, Handshake, Megaphone, Ticket, CreditCard, Sparkles, BedDouble } from 'lucide-react';
import styles from './NotificationCenter.module.css';
import { useNotifications } from '@/hooks/useNotifications';
import { useBadge } from '@/components/BadgeProvider';

const iconMap: Record<string, React.ReactNode> = {
  info:    <Info size={14} className={styles.iconInfo} />,
  warning: <AlertTriangle size={14} className={styles.iconWarn} />,
  success: <CheckCircle size={14} className={styles.iconOk} />,
  error:   <X size={14} className={styles.iconErr} />,
};

const menuIconMap: Record<string, React.ReactNode> = {
  BedDouble:   <BedDouble size={14} />,
  Home:        <Home size={14} />,
  Package:     <Package size={14} />,
  Truck:       <Truck size={14} />,
  Users:       <Users size={14} />,
  Wallet:      <Wallet size={14} />,
  BarChart2:   <BarChart2 size={14} />,
  Settings:    <Settings size={14} />,
  LayoutGrid:  <LayoutGrid size={14} />,
  FileText:    <FileText size={14} />,
  Video:       <Video size={14} />,
  Activity:    <Activity size={14} />,
  Clock:       <Clock size={14} />,
  FolderClosed:<FolderClosed size={14} />,
  FolderOpen:  <FolderOpen size={14} />,
  MessageSquare: <MessageSquare size={14} />,
  Tool:        <Wrench size={14} />,
  ShoppingBag: <ShoppingBag size={14} />,
  Warehouse:   <Warehouse size={14} />,
  Box:         <Box size={14} />,
  Building2:   <Building2 size={14} />,
  Calendar:    <Calendar size={14} />,
  Database:    <Database size={14} />,
  Globe:       <Globe size={14} />,
  Heart:       <Heart size={14} />,
  Layers:      <Layers size={14} />,
  Map:         <Map size={14} />,
  Monitor:     <Monitor size={14} />,
  PieChart:    <PieChart size={14} />,
  Shield:      <Shield size={14} />,
  Star:        <Star size={14} />,
  Zap:         <Zap size={14} />,
  Award:       <Award size={14} />,
  Briefcase:   <Briefcase size={14} />,
  ShieldCheck: <ShieldCheck size={14} />,
  UserPlus:    <UserPlus size={14} />,
  Bell:        <Bell size={14} />,
  Wrench:      <Wrench size={14} />,
  ShoppingCart: <ShoppingCart size={14} />,
  Target:      <Target size={14} />,
  Handshake:   <Handshake size={14} />,
  Megaphone:   <Megaphone size={14} />,
  Ticket:      <Ticket size={14} />,
  CreditCard:  <CreditCard size={14} />,
  Sparkles:    <Sparkles size={14} />,
};

export default function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const { notifications, unreadCount: unread, servicePendingCount, markAsRead, markAllAsRead } = useNotifications();
  const { menuBadgeItems, totalBadgeCount } = useBadge();
  const notifRef = useRef<HTMLDivElement>(null);

  const handleMarkAllRead = () => markAllAsRead();

  const totalCount = unread + totalBadgeCount;

  return (
    <div className={styles.centerWrap}>
      <div className={styles.dropWrap} ref={notifRef}>
        <button
          type="button"
          className={styles.iconBtn}
          onClick={() => setOpen(p => !p)}
          title="Notifikasi"
          aria-label="Notifikasi"
          data-keep-color="true"
          data-header-icon="true"
          style={{ background: 'transparent', border: 'none' }}
        >
          <Bell size={20} strokeWidth={1.9} />
          {totalCount > 0 && (
            <span
              className={styles.badge}
              data-keep-color="true"
              style={{ background: '#ef4444', backgroundColor: '#ef4444', color: '#ffffff' }}
            >
              {totalCount > 99 ? '99+' : totalCount}
            </span>
          )}
        </button>

        {open && (
          <div className={styles.notifPanel}>
            <div className={styles.panelHeader}>
              <span>Notifikasi</span>
              {notifications.some(n => !n.is_read) && (
                <button className={styles.manageLink} onClick={handleMarkAllRead}>
                  <Check size={12} /> Tandai semua dibaca
                </button>
              )}
            </div>

            <div className={styles.notifList}>
              {/* Menu Badge Items */}
              {menuBadgeItems.map((item) => (
                <a 
                  key={`badge-${item.path}`} 
                  href={item.path} 
                  className={styles.notifItem}
                  style={{ position: 'relative' }}
                >
                  <span className={styles.notifIconWrap} style={{ color: '#ef4444' }}>
                    {menuIconMap[item.icon] || <Bell size={14} />}
                  </span>
                  <div className={styles.notifBody} style={{ flex: 1 }}>
                    <p className={styles.notifTitle}>{item.title}</p>
                    <p className={styles.notifMsg}>{item.count} item menunggu tindakan</p>
                  </div>
                  <span style={{ 
                    position: 'absolute',
                    top: 8,
                    right: 12,
                    fontSize: 11, 
                    fontWeight: 700, 
                    color: 'white',
                    background: '#ef4444',
                    minWidth: 22,
                    height: 22,
                    borderRadius: 11,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 6px'
                  }}>
                    {item.count}
                  </span>
                </a>
              ))}

              {/* Regular Notifications */}
              {notifications.map((n) => (
                <a 
                  key={n.id} 
                  href={n.link || '#'} 
                  className={`${styles.notifItem} ${!n.is_read ? styles.unread : ''}`}
                  onClick={() => !n.is_read && markAsRead(n.id)}
                >
                  <span className={styles.notifIconWrap}>
                    {n.source === 'audit_trail' ? (
                      <Activity size={14} color="#3b82f6" />
                    ) : (
                      iconMap[n.type || 'info'] || iconMap.info
                    )}
                  </span>
                  <div className={styles.notifBody}>
                    <p className={styles.notifTitle}>{n.title}</p>
                    <p className={styles.notifMsg}>{n.message}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <p className={styles.notifTime}>
                        {new Date(n.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      {n.module_name && (
                        <span style={{ fontSize: 9, fontWeight: 600, color: '#3b82f6', background: '#eff6ff', padding: '0 5px', borderRadius: 8 }}>
                          {n.module_name}
                        </span>
                      )}
                      {n.menu_name && (
                        <span style={{ fontSize: 9, color: '#64748b' }}>
                          {n.menu_name}
                        </span>
                      )}
                    </div>
                  </div>
                </a>
              ))}

              {notifications.length === 0 && menuBadgeItems.length === 0 && (
                <p className={styles.emptyMsg}>Tidak ada notifikasi baru.</p>
              )}
            </div>

            <div className={styles.panelFooter}>
              <span className={styles.footerLink}>Notifikasi terbaru</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

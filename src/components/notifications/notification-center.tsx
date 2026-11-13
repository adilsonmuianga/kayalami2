'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, Check, CheckCircle2, AlertCircle, Info, ExternalLink } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import './notifications.css';

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

function timeAgo(dateString: string): string {
  const diff = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'agora mesmo';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'ontem';
  return `há ${days} dias`;
}

export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // Non-blocking
    }
  };

  useEffect(() => {
    fetchNotifications();
    const supabase = createClient();
    const channel = supabase
      .channel('notifications-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'system_notifications' },
        () => {
          fetchNotifications();
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        fetchNotifications();
      }
    }, 4000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, []);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const markAllAsRead = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
        );
        setUnreadCount(0);
      }
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Non-blocking
    }
  };

  const getIcon = (title: string) => {
    const lower = title.toLowerCase();
    if (lower.includes('aprovado') || lower.includes('publicado') || lower.includes('sucesso')) {
      return <CheckCircle2 size={16} className="ka-notif-ic-success" />;
    }
    if (lower.includes('revisão') || lower.includes('atenção') || lower.includes('alteração')) {
      return <AlertCircle size={16} className="ka-notif-ic-warning" />;
    }
    return <Info size={16} className="ka-notif-ic-info" />;
  };

  return (
    <div className="ka-notif-container" ref={dropdownRef}>
      <button
        type="button"
        className="ka-notif-bell-btn"
        onClick={() => setOpen(!open)}
        aria-label={`Notificações ${unreadCount > 0 ? `(${unreadCount} novas)` : ''}`}
        aria-expanded={open}
      >
        <Bell size={18} />
        {unreadCount > 0 && <span className="ka-notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      {open && (
        <div className="ka-notif-dropdown" role="region" aria-label="Centro de Notificações">
          <div className="ka-notif-header">
            <div>
              <strong>Notificações</strong>
              {unreadCount > 0 && <span className="ka-notif-unread-pill">{unreadCount} novas</span>}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="ka-notif-mark-btn"
                onClick={markAllAsRead}
                disabled={loading}
              >
                <Check size={14} /> Marcar lidas
              </button>
            )}
          </div>

          <div className="ka-notif-list">
            {notifications.length === 0 ? (
              <div className="ka-notif-empty">
                <Bell size={28} opacity={0.3} />
                <p>Nenhuma notificação por agora.</p>
              </div>
            ) : (
              notifications.map((n) => {
                const isUnread = !n.read_at;
                return (
                  <div
                    key={n.id}
                    className={`ka-notif-item ${isUnread ? 'is-unread' : ''}`}
                    onClick={() => isUnread && markAsRead(n.id)}
                  >
                    <div className="ka-notif-icon-wrap">{getIcon(n.title)}</div>
                    <div className="ka-notif-content">
                      <div className="ka-notif-top-line">
                        <span className="ka-notif-title">{n.title}</span>
                        <span className="ka-notif-time">{timeAgo(n.created_at)}</span>
                      </div>
                      <p className="ka-notif-body">{n.body}</p>
                      {n.link && (
                        <Link
                          href={n.link}
                          className="ka-notif-link"
                          onClick={() => {
                            if (isUnread) markAsRead(n.id);
                            setOpen(false);
                          }}
                        >
                          Ver detalhes <ExternalLink size={12} />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { CalendarPlus, Calendar, Download, ChevronDown } from 'lucide-react';
import { useLanguage } from '@/components/i18n/language-context';

interface AddToCalendarProps {
  title: string;
  summary: string;
  location?: string | null;
  startsAt: string | null;
  endsAt?: string | null;
  url?: string;
}

function formatIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export function AddToCalendar({
  title,
  summary,
  location,
  startsAt,
  endsAt,
  url,
}: AddToCalendarProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  if (!startsAt) return null;

  const startDate = new Date(startsAt);
  // Default to 2 hours if no end date
  const endDate = endsAt ? new Date(endsAt) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

  // 1. Google Calendar URL
  const googleStartDate = formatIcsDate(startDate);
  const googleEndDate = formatIcsDate(endDate);
  const fullDetails = `${summary || ''}\n\nMais informações: ${url || 'https://kayalami.co.mz'}\nOrganização: KAYALAMI — Associação de Artistas de Moçambique`;
  const googleCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    title
  )}&dates=${googleStartDate}/${googleEndDate}&details=${encodeURIComponent(
    fullDetails
  )}&location=${encodeURIComponent(location || 'Maputo, Moçambique')}`;

  // 2. ICS File Generator (Apple, Outlook, Android)
  const handleDownloadIcs = () => {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//KAYALAMI//Agenda Cultural//PT',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:kyl-event-${Date.now()}@kayalami.co.mz`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART:${formatIcsDate(startDate)}`,
      `DTEND:${formatIcsDate(endDate)}`,
      `SUMMARY:${title.replace(/[\r\n]/g, ' ')}`,
      `DESCRIPTION:${fullDetails.replace(/[\r\n]/g, '\\n')}`,
      `LOCATION:${(location || 'Maputo, Moçambique').replace(/[\r\n]/g, ' ')}`,
      `URL:${url || 'https://kayalami.co.mz'}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `${title.toLowerCase().replace(/[^a-z0-9]/g, '-')}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setOpen(false);
  };

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative', display: 'inline-block', width: '100%', marginTop: '12px' }}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="button button-outline"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          cursor: 'pointer',
        }}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <CalendarPlus size={16} />
        <span>{t('calendar.addToCalendar', 'Adicionar à Agenda')}</span>
        <ChevronDown size={14} style={{ opacity: 0.7 }} />
      </button>

      {open && (
        <div
          role="menu"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            background: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #d4ded8',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            zIndex: 100,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <a
            href={googleCalUrl}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            onClick={() => setOpen(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 16px',
              fontSize: '0.88rem',
              color: '#121815',
              textDecoration: 'none',
              borderBottom: '1px solid #f0f4f1',
              transition: 'background 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f7faf8')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
          >
            <Calendar size={16} color="#008751" />
            <span>{t('calendar.google', 'Google Calendar')}</span>
          </a>

          <button
            type="button"
            role="menuitem"
            onClick={handleDownloadIcs}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 16px',
              fontSize: '0.88rem',
              color: '#121815',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              textAlign: 'left',
              width: '100%',
              transition: 'background 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f7faf8')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <Download size={16} color="#008751" />
            <span>{t('calendar.ics', 'Apple / Outlook (.ICS)')}</span>
          </button>
        </div>
      )}
    </div>
  );
}

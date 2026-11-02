import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
export function safeHref(value: unknown, fallback = '#') {
  if (typeof value !== 'string') return fallback;
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value;
  try { const url = new URL(value); return ['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol) ? value : fallback; } catch { return fallback; }
}
export function maputoDate(value: string | null | undefined, options: Intl.DateTimeFormatOptions = { day:'numeric', month:'long', year:'numeric' }) {
  if (!value || Number.isNaN(new Date(value).valueOf())) return 'Data a anunciar';
  return new Intl.DateTimeFormat('pt-MZ', { timeZone:'Africa/Maputo', ...options }).format(new Date(value));
}

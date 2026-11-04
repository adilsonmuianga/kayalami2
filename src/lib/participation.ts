import type { Event, Opportunity } from './types';

export function eventPeriod(event: Pick<Event, 'starts_at' | 'ends_at' | 'event_status'>, now: number): 'upcoming' | 'past' | 'undated' {
  if (event.event_status === 'completed') return 'past';
  if (!event.starts_at) return 'undated';
  // An event without an end time remains current through its day in Maputo (UTC+2).
  const end = event.ends_at ? Date.parse(event.ends_at) : Date.parse(new Date(Date.parse(event.starts_at) + 2 * 3600000).toISOString().slice(0, 10) + 'T23:59:59.999+02:00');
  return end < now ? 'past' : 'upcoming';
}

export function opportunityState(opportunity: Pick<Opportunity, 'deadline' | 'applications_closed' | 'application_url' | 'participation_method'>, now: number): 'open' | 'closed' | 'unannounced' {
  if (opportunity.applications_closed || (opportunity.deadline && Date.parse(opportunity.deadline) <= now)) return 'closed';
  if (!opportunity.application_url && !opportunity.participation_method?.trim()) return 'unannounced';
  return 'open';
}

import type { Event, Opportunity } from '@/lib/types';
import { eventPeriod, opportunityState } from '@/lib/participation';
import { safeHref } from '@/lib/utils';

export function ParticipationDetails({event,opportunity,now}:{event:Event|null;opportunity:Opportunity|null;now:number}) {
  if (event) {
    const closed = eventPeriod(event, now) === 'past' || event.event_status === 'cancelled';
    return <section className="participation-details" aria-label="Informações de participação"><h2>Planear a participação</h2><dl><div><dt>Local</dt><dd>{event.location || 'Local por anunciar.'}</dd></div><div><dt>Condições e acesso</dt><dd>{event.participation_conditions || 'Condições de participação por anunciar. Contacte a associação para confirmar.'}</dd></div><div><dt>Como participar</dt><dd>{closed ? event.event_status === 'cancelled' ? 'Este evento foi cancelado.' : 'Este evento já terminou.' : event.participation_url ? <a className="text-link" href={safeHref(event.participation_url)} target="_blank" rel="noopener noreferrer">Inscrição e informações de participação ↗</a> : 'Forma de participação por anunciar.'}</dd></div></dl></section>;
  }
  if (!opportunity) return null;
  const state = opportunityState(opportunity,now);
  return <section className="participation-details" aria-label="Condições da oportunidade"><h2>Antes de participar</h2><p className="status-tag">{state==='closed'?'Candidaturas encerradas':state==='open'?'Candidaturas abertas':'Abertura por anunciar'}</p><dl><div><dt>Local ou formato</dt><dd>{opportunity.location || 'Por anunciar.'}</dd></div><div><dt>Quem pode participar e condições</dt><dd>{opportunity.eligibility || 'Requisitos por anunciar. Confirme com a entidade promotora.'}</dd></div><div><dt>Como participar</dt><dd>{opportunity.participation_method || (opportunity.application_url ? 'Consulte as instruções na ligação de candidatura.' : 'Forma de candidatura por anunciar.')}</dd></div></dl>{state==='closed'&&<p>O prazo terminou ou a entidade promotora encerrou as candidaturas. Esta página mantém-se disponível para consulta.</p>}</section>;
}

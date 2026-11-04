import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:vi.fn()})}));
import {ContactForm} from '@/components/public/contact-form';
import {ParticipationDetails} from '@/components/public/participation-details';
import {ArtistProfileForm} from '@/components/artist/profile-form';
import type {Event,Opportunity} from '@/lib/types';

describe('context and participation presentation',()=>{
  it('identifies the selected artist and prefills the collaboration subject',()=>{
    const html=renderToStaticMarkup(<ContactForm artist={{id:'11111111-1111-4111-8111-111111111111',name:'Maria Artista',slug:'maria'}}/>);
    expect(html).toContain('Colaboração com Maria Artista');
    expect(html).toContain('Proposta de colaboração com Maria Artista');
    expect(html).toContain('/artistas/maria');
  });
  it('does not offer event registration after the event or cancellation',()=>{
    const event={starts_at:'2026-11-01T18:00:00+02:00',ends_at:null,event_status:'cancelled',location:'Maputo',participation_conditions:'Entrada livre.',participation_url:'https://example.invalid/register'} as Event;
    const html=renderToStaticMarkup(<ParticipationDetails event={event} opportunity={null} now={Date.parse('2026-11-04T12:00:00+02:00')}/>);
    expect(html).toContain('Maputo');expect(html).toContain('Entrada livre.');expect(html).toContain('cancelado');expect(html).not.toContain('href="https://example.invalid/register"');
  });
  it('shows closed opportunities as reference with eligibility and participation method',()=>{
    const opportunity={deadline:'2026-11-01T18:00:00+02:00',application_url:'https://example.invalid/apply',location:'Online',eligibility:'Artistas de Moçambique.',participation_method:'Enviar portefólio.'} as Opportunity;
    const html=renderToStaticMarkup(<ParticipationDetails event={null} opportunity={opportunity} now={Date.parse('2026-11-04T12:00:00+02:00')}/>);
    expect(html).toContain('Candidaturas encerradas');expect(html).toContain('Online');expect(html).toContain('Artistas de Moçambique.');expect(html).toContain('Enviar portefólio.');
  });
  it('shows team corrections and explains that the approved profile stays public',()=>{
    const html=renderToStaticMarkup(<ArtistProfileForm artist={{name:'Maria',biography:'',specialty:'',location:'',status:'changes_requested',review_comment:'Acrescenta a tua técnica artística.',public_consent:true,live:true,version:3}}/>);
    expect(html).toContain('Precisa de alterações');expect(html).toContain('Acrescenta a tua técnica artística.');expect(html).toContain('A versão aprovada continua na montra');expect(html.toLowerCase()).toContain('novalidate');expect(html).toContain('Fotografia de capa');
  });
});

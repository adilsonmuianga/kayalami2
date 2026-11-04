import {describe,expect,it} from 'vitest';
import {eventPeriod,opportunityState} from '@/lib/participation';
import {artistProfileSchema} from '@/lib/artist-validation';
import {eventSchema,opportunitySchema} from '@/lib/validations/content';

describe('event periods in Maputo',()=>{
  const event={starts_at:'2026-11-04T10:00:00+02:00',ends_at:null,event_status:'scheduled' as const};
  it('keeps an event without end time current until the end of its day in Maputo',()=>{
    expect(eventPeriod(event,Date.parse('2026-11-04T23:59:59+02:00'))).toBe('upcoming');
    expect(eventPeriod(event,Date.parse('2026-11-05T00:00:00+02:00'))).toBe('past');
  });
  it('respects an explicit end, including multi-day events',()=>{
    expect(eventPeriod({...event,ends_at:'2026-11-06T19:00:00+02:00'},Date.parse('2026-11-05T12:00:00+02:00'))).toBe('upcoming');
    expect(eventPeriod({...event,ends_at:'2026-11-04T12:00:00+02:00'},Date.parse('2026-11-04T12:00:01+02:00'))).toBe('past');
  });
  it('treats completed events as past and missing dates as unannounced',()=>{
    expect(eventPeriod({...event,event_status:'completed'},0)).toBe('past');
    expect(eventPeriod({...event,starts_at:null},Date.now())).toBe('undated');
  });
});

describe('opportunity applications',()=>{
  const now=Date.parse('2026-11-04T12:00:00+02:00');
  const opportunity={deadline:'2026-11-04T13:00:00+02:00',application_url:'https://example.invalid/apply'};
  it('closes applications exactly at the deadline',()=>{
    expect(opportunityState(opportunity,now)).toBe('open');
    expect(opportunityState(opportunity,Date.parse(opportunity.deadline))).toBe('closed');
  });
  it('lets the promoter close applications early',()=>expect(opportunityState({...opportunity,applications_closed:true},now)).toBe('closed'));
  it('does not claim applications are open without a way to participate',()=>{
    expect(opportunityState({deadline:null,application_url:null},now)).toBe('unannounced');
    expect(opportunityState({deadline:null,application_url:null,participation_method:'Enviar proposta à entidade.'},now)).toBe('open');
  });
});

describe('incomplete artist drafts',()=>{
  const draft={name:'',biography:'',specialty:'',location:'',public_consent:false,submit:false};
  it('saves an empty private draft',()=>expect(artistProfileSchema.safeParse(draft).success).toBe(true));
  it('requires identity, biography, specialty and consent when submitting',()=>{
    const result=artistProfileSchema.safeParse({...draft,submit:true});
    expect(result.success).toBe(false);
    if(!result.success)expect(result.error.issues.map(issue=>issue.path[0])).toEqual(expect.arrayContaining(['name','biography','specialty','public_consent']));
  });
  it('accepts a complete submission with cover and version',()=>expect(artistProfileSchema.safeParse({...draft,name:'Artista',biography:'Uma biografia completa e revista.',specialty:'Música',public_consent:true,submit:true,cover_url:'https://example.invalid/cover.webp',version:4}).success).toBe(true));
  it('validates event and opportunity participation fields on partial updates',()=>{
    expect(eventSchema.partial().safeParse({participation_url:'javascript:alert(1)'}).success).toBe(false);
    expect(opportunitySchema.partial().safeParse({eligibility:'Artistas residentes em Moçambique.',location:'Maputo / online',participation_method:'Enviar um portefólio.',applications_closed:true}).success).toBe(true);
  });
});

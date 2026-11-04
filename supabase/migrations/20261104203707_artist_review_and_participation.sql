-- Keep the approved profile and portfolio readable while a separate draft is reviewed.
create table public.artist_profile_drafts (
 id uuid primary key default gen_random_uuid(),
 artist_id uuid not null unique references public.artists(id) on delete cascade,
 owner_id uuid references auth.users(id) on delete cascade,
 name text not null default '' check(char_length(name)<=160),
 biography text not null default '' check(char_length(biography)<=30000),
 specialty text not null default '' check(char_length(specialty)<=160),
 location text not null default '' check(char_length(location)<=200),
 image_url text, cover_url text, public_consent boolean not null default false,
 state text not null default 'draft' check(state in ('draft','pending_review','changes_requested','approved')),
 review_comment text not null default '' check(char_length(review_comment)<=4000),
 reviewed_by uuid references auth.users(id) on delete set null,
 submitted_at timestamptz, updated_at timestamptz not null default now(),
 version integer not null default 1 check(version>0)
);
create index artist_profile_drafts_owner_idx on public.artist_profile_drafts(owner_id);
create index artist_profile_drafts_queue_idx on public.artist_profile_drafts(state,updated_at);
create index artist_profile_drafts_reviewer_idx on public.artist_profile_drafts(reviewed_by);
alter table public.artist_profile_drafts enable row level security;
revoke all on public.artist_profile_drafts from anon,authenticated;
grant select,insert,update on public.artist_profile_drafts to authenticated;
create policy draft_read on public.artist_profile_drafts for select to authenticated
 using(owner_id=(select auth.uid()) or private.can_write('content.edit'));
create policy draft_insert on public.artist_profile_drafts for insert to authenticated
 with check(private.can_write('content.edit') or (owner_id=(select auth.uid()) and exists(select 1 from public.artists a where a.id=artist_id and a.owner_id=(select auth.uid()) and a.deleted_at is null)));
create policy draft_update on public.artist_profile_drafts for update to authenticated
 using(owner_id=(select auth.uid()) or private.can_write('content.edit'))
 with check(owner_id=(select auth.uid()) or private.can_write('content.edit'));

create function private.guard_artist_draft() returns trigger language plpgsql security invoker set search_path='' as $$
declare a public.artists; staff boolean; publisher boolean;
begin
 select * into a from public.artists where id=new.artist_id;
 staff:=private.can_write('content.edit'); publisher:=private.can_write('content.publish');
 if auth.uid() is null or a.id is null or a.deleted_at is not null or a.status in ('trashed','archived','disabled') then raise exception 'Profile unavailable' using errcode='42501'; end if;
 if new.owner_id is distinct from a.owner_id or (not staff and a.owner_id is distinct from auth.uid()) then raise exception 'Draft ownership denied' using errcode='42501'; end if;
 if TG_OP='UPDATE' and (new.id<>old.id or new.artist_id<>old.artist_id or new.owner_id is distinct from old.owner_id) then raise exception 'Protected draft identity' using errcode='42501'; end if;
 if not staff then
  if new.state not in ('draft','pending_review') then raise exception 'Review requires staff' using errcode='42501'; end if;
  if TG_OP='INSERT' then new.review_comment:='';new.reviewed_by:=null;
  else new.review_comment:=old.review_comment;new.reviewed_by:=old.reviewed_by; end if;
 elsif new.state='approved' and not publisher then raise exception 'Publishing MFA required' using errcode='42501';
 end if;
 if new.state='changes_requested' and char_length(trim(new.review_comment))<3 then raise exception 'Explain requested changes' using errcode='23514'; end if;
 if new.state in ('pending_review','approved') and (char_length(trim(new.name))<2 or char_length(trim(new.biography))<20 or char_length(trim(new.specialty))<2 or not new.public_consent) then raise exception 'Complete profile and consent before review' using errcode='23514'; end if;
 if (new.image_url is distinct from a.image_url and coalesce(new.image_url,'')<>'' and new.image_url !~ '^https://') then
  if new.image_url !~ '^/api/media/[0-9a-f-]{36}$' or not exists(select 1 from public.media_assets m where m.id::text=split_part(new.image_url,'/',4) and (m.owner_id=auth.uid() or staff)) then raise exception 'Photo ownership denied' using errcode='42501'; end if;
 end if;
 if (new.cover_url is distinct from a.cover_url and coalesce(new.cover_url,'')<>'' and new.cover_url !~ '^https://') then
  if new.cover_url !~ '^/api/media/[0-9a-f-]{36}$' or not exists(select 1 from public.media_assets m where m.id::text=split_part(new.cover_url,'/',4) and (m.owner_id=auth.uid() or staff)) then raise exception 'Cover ownership denied' using errcode='42501'; end if;
 end if;
 if new.state='pending_review' then new.submitted_at:=now(); end if;
 new.updated_at:=clock_timestamp();new.version:=case when TG_OP='INSERT' then 1 else old.version+1 end;
 return new;
end $$;
revoke all on function private.guard_artist_draft() from public;
create trigger guard_artist_draft before insert or update on public.artist_profile_drafts for each row execute function private.guard_artist_draft();
create trigger audit_change after insert or update or delete on public.artist_profile_drafts for each row execute function private.record_change();

-- Only trusted trigger events can insert a notification. Recipients can mark it read.
revoke insert,delete,update on public.system_notifications from authenticated;
grant update(read_at) on public.system_notifications to authenticated;
create function private.artist_review_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if new.owner_id is not null and (TG_OP='INSERT' or new.state is distinct from old.state) and new.state in ('changes_requested','approved') then
  if not private.can_write('content.edit') then raise exception 'Review permission required' using errcode='42501'; end if;
  insert into public.system_notifications(user_id,title,message) values(new.owner_id,
   case when new.state='approved' then 'Perfil aprovado' else 'O teu perfil precisa de alterações' end,
   case when new.state='approved' then 'A equipa aprovou a nova versão do teu perfil e portefólio.' else new.review_comment end);
 end if;
 -- Consent withdrawal takes effect immediately, including when an approved version exists.
 if not new.public_consent and (TG_OP='INSERT' or old.public_consent) then
  update public.artists set public_consent=false where id=new.artist_id and public_consent;
 end if;
 return new;
end $$;
revoke all on function private.artist_review_notice() from public;
create trigger artist_review_notice after insert or update on public.artist_profile_drafts for each row execute function private.artist_review_notice();

-- Owners use drafts for published profiles; direct writes cannot replace the live version.
drop policy artist_owner_update on public.artists;
create policy artist_owner_update on public.artists for update to authenticated
 using(owner_id=(select auth.uid()) and deleted_at is null and status in ('draft','pending_review') and not private.has_permission('admin.read'))
 with check(owner_id=(select auth.uid()) and status in ('draft','pending_review') and deleted_at is null);

alter table public.artist_works add column is_approved boolean not null default true;
alter table public.artist_works add column pending_removal boolean not null default false;
create function private.guard_artist_work_review() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or private.can_write('content.publish') then return coalesce(new,old); end if;
 if TG_OP='DELETE' then
  if old.is_approved then raise exception 'Request removal before approval' using errcode='42501'; end if;
  return old;
 end if;
 if TG_OP='INSERT' then new.is_approved:=false;new.pending_removal:=false;
 elsif new.is_approved is distinct from old.is_approved or new.artist_id<>old.artist_id or
  (old.is_approved and (new.title<>old.title or new.description<>old.description or new.media_asset_id is distinct from old.media_asset_id or new.external_url is distinct from old.external_url or new.sort_order<>old.sort_order)) then
  raise exception 'Approved works require staff publication' using errcode='42501';
 end if;
 return new;
end $$;
revoke all on function private.guard_artist_work_review() from public;
create trigger guard_artist_work_review before insert or update or delete on public.artist_works for each row execute function private.guard_artist_work_review();
drop policy public_artist_works on public.artist_works;
create policy public_artist_works on public.artist_works for select to anon,authenticated using(is_approved and exists(select 1 from public.artists a where a.id=artist_id and private.is_published(a.status,a.published_at,a.deleted_at) and a.is_active and a.public_consent) and (media_asset_id is null or exists(select 1 from public.media_assets m where m.id=media_asset_id and m.is_public)));

-- Portfolio changes queue review without modifying the approved profile or works.
create or replace function private.review_related_change() returns trigger language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if auth.uid() is null then return coalesce(new,old); end if;
 if TG_TABLE_NAME='artist_works' then
  if private.can_write('content.publish') then
   if TG_OP='DELETE' then return old; end if;
   if new.is_approved and not new.pending_removal then return new; end if;
  end if;
  target:=case when TG_OP='DELETE' then old.artist_id else new.artist_id end;
  insert into public.artist_profile_drafts(artist_id,owner_id,name,biography,specialty,location,image_url,cover_url,public_consent,state)
   select id,owner_id,name,biography,specialty,location,image_url,cover_url,public_consent,
    case when char_length(trim(name))>=2 and char_length(trim(biography))>=20 and char_length(trim(specialty))>=2 and public_consent then 'pending_review' else 'draft' end
   from public.artists where id=target
   on conflict(artist_id) do update set state=case when char_length(trim(public.artist_profile_drafts.name))>=2 and char_length(trim(public.artist_profile_drafts.biography))>=20 and char_length(trim(public.artist_profile_drafts.specialty))>=2 and public.artist_profile_drafts.public_consent then 'pending_review' else 'draft' end;
 else
  if private.can_write('content.publish') then return coalesce(new,old); end if;
  target:=case when TG_OP='DELETE' then old.page_id else new.page_id end;
  update public.pages set status='pending_review',published_at=null where id=target and status in ('published','scheduled');
 end if;
 return coalesce(new,old);
end $$;

create function public.review_artist_profile(p_draft_id uuid,p_version integer,p_decision text,p_comment text default '') returns uuid language plpgsql security invoker set search_path='' as $$
declare d public.artist_profile_drafts;
begin
 if auth.uid() is null or not private.can_write('content.edit') then raise exception 'Staff MFA required' using errcode='42501'; end if;
 if p_decision not in ('approve','request_changes') then raise exception 'Invalid decision' using errcode='22023'; end if;
 select * into d from public.artist_profile_drafts where id=p_draft_id for update;
 if d.id is null or d.state<>'pending_review' or d.version<>p_version then raise exception 'Draft changed; reload review' using errcode='40001'; end if;
 perform 1 from public.artists where id=d.artist_id and deleted_at is null and status not in ('trashed','archived','disabled') for update;
 if not found then raise exception 'Profile unavailable' using errcode='42501'; end if;
 if p_decision='request_changes' then
  if char_length(trim(p_comment)) not between 3 and 4000 then raise exception 'Explain requested changes' using errcode='22023'; end if;
  update public.artist_profile_drafts set state='changes_requested',review_comment=trim(p_comment),reviewed_by=auth.uid() where id=d.id;
 else
  if not private.can_write('content.publish') then raise exception 'Publishing MFA required' using errcode='42501'; end if;
  -- Stable private photo references must be published by the authorized media workflow first.
  if exists(select 1 from unnest(array[d.image_url,d.cover_url]) u where u like '/api/media/%' and not exists(select 1 from public.media_assets m where m.id::text=split_part(u,'/',4) and m.is_public)) or exists(select 1 from public.artist_works w join public.media_assets m on m.id=w.media_asset_id where w.artist_id=d.artist_id and not w.pending_removal and not m.is_public) then raise exception 'Publish approved media first' using errcode='23514'; end if;
  update public.artists set name=d.name,biography=d.biography,specialty=d.specialty,location=d.location,image_url=d.image_url,cover_url=d.cover_url,public_consent=d.public_consent,status='published',published_at=now() where id=d.artist_id;
  delete from public.artist_works where artist_id=d.artist_id and pending_removal;
  update public.artist_works set is_approved=true where artist_id=d.artist_id and not is_approved;
  update public.artist_profile_drafts set state='approved',review_comment=trim(p_comment),reviewed_by=auth.uid() where id=d.id;
 end if;
 return d.artist_id;
end $$;
revoke all on function public.review_artist_profile(uuid,integer,text,text) from public;
grant execute on function public.review_artist_profile(uuid,integer,text,text) to authenticated;

alter table public.events add column participation_conditions text not null default '' check(char_length(participation_conditions)<=5000);
alter table public.events add column participation_url text;
alter table public.opportunities add column location text not null default '' check(char_length(location)<=300);
alter table public.opportunities add column eligibility text not null default '' check(char_length(eligibility)<=5000);
alter table public.opportunities add column participation_method text not null default '' check(char_length(participation_method)<=5000);
alter table public.opportunities add column applications_closed boolean not null default false;
alter table public.contact_submissions add column artist_id uuid references public.artists(id) on delete set null;
create index contact_submissions_artist_idx on public.contact_submissions(artist_id);
create function private.submit_collaboration(p_artist_id uuid,p_name text,p_email text,p_subject text,p_message text,p_consent boolean,p_rate_key text) returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid; a public.artists;
begin
 select * into a from public.artists where id=p_artist_id and private.is_published(status,published_at,deleted_at) and is_active and public_consent;
 if a.id is null then raise exception 'Artist unavailable' using errcode='22023'; end if;
 target:=private.submit_contact(p_name,p_email,p_subject,p_message,p_consent,p_rate_key);
 update public.contact_submissions set artist_id=a.id where id=target;
 return target;
end $$;
create function public.submit_collaboration(p_artist_id uuid,p_name text,p_email text,p_subject text,p_message text,p_consent boolean,p_rate_key text) returns uuid language sql security invoker set search_path='' as $$ select private.submit_collaboration(p_artist_id,p_name,p_email,p_subject,p_message,p_consent,p_rate_key) $$;
revoke all on function private.submit_collaboration(uuid,text,text,text,text,boolean,text),public.submit_collaboration(uuid,text,text,text,text,boolean,text) from public;
grant execute on function private.submit_collaboration(uuid,text,text,text,text,boolean,text),public.submit_collaboration(uuid,text,text,text,text,boolean,text) to anon,authenticated;
notify pgrst,'reload schema';

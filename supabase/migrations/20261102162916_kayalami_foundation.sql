-- KAYALAMI 360. Staff authorization is database-backed and never user_metadata.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, anon;

create type public.editorial_status as enum ('draft','pending_review','scheduled','published','unpublished','archived','disabled','trashed');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '' check(char_length(full_name)<=160),
 avatar_url text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.roles (id uuid primary key default gen_random_uuid(), name text not null unique check(name in ('super_admin','admin','editor','publisher','media_manager','viewer')), description text not null default '');
create table public.permissions (id uuid primary key default gen_random_uuid(), name text not null unique);
create table public.role_permissions (role_id uuid references public.roles(id) on delete cascade, permission_id uuid references public.permissions(id) on delete cascade, primary key(role_id,permission_id));
create table public.user_roles (user_id uuid references auth.users(id) on delete cascade, role_id uuid references public.roles(id) on delete cascade, granted_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), primary key(user_id,role_id));
create index user_roles_role_idx on public.user_roles(role_id);
insert into public.roles(name,description) values ('super_admin','Gestão integral e permissões'),('admin','Gestão operacional'),('editor','Criar e submeter conteúdos'),('publisher','Edição e publicação'),('media_manager','Biblioteca multimédia'),('viewer','Consulta administrativa');
insert into public.permissions(name) values ('admin.read'),('content.edit'),('content.publish'),('settings.edit'),('media.edit'),('messages.read'),('messages.edit'),('users.manage'),('audit.read');
insert into public.role_permissions(role_id,permission_id)
 select r.id,p.id from public.roles r cross join public.permissions p where
 r.name='super_admin' or
 (r.name='admin' and p.name<>'users.manage') or
 (r.name='editor' and p.name in ('admin.read','content.edit')) or
 (r.name='publisher' and p.name in ('admin.read','content.edit','content.publish')) or
 (r.name='media_manager' and p.name in ('admin.read','media.edit')) or
 (r.name='viewer' and p.name='admin.read');

create function private.has_permission(requested text) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.user_roles ur join public.role_permissions rp on rp.role_id=ur.role_id join public.permissions p on p.id=rp.permission_id where ur.user_id=auth.uid() and p.name=requested)
$$;
create function private.can_write(requested text) returns boolean language sql stable security invoker set search_path='' as $$
 select (auth.jwt()->>'aal')='aal2' and private.has_permission(requested)
$$;
revoke all on function private.has_permission(text),private.can_write(text) from public;
grant execute on function private.has_permission(text),private.can_write(text) to authenticated,anon;

create table public.media_assets (
 id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id) on delete set null,
 bucket text not null check(bucket in ('media-public','media-private')), path text not null,
 original_name text not null, mime_type text not null check(mime_type in ('image/jpeg','image/png','image/webp','image/avif','application/pdf')),
 size_bytes bigint not null check(size_bytes>0 and size_bytes<=10485760), alt_text text not null default '', credit text not null default '',
 is_public boolean not null default false, version integer not null default 1 check(version>0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(bucket,path),
 check((bucket='media-public')=is_public)
);
create index media_assets_owner_idx on public.media_assets(owner_id);
create table public.artistic_categories (id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique check(slug~'^[a-z0-9]+(?:-[a-z0-9]+)*$'), sort_order integer not null default 0);
create table public.artists (
 id uuid primary key default gen_random_uuid(), owner_id uuid unique references auth.users(id) on delete set null,
 slug text not null unique check(slug~'^[a-z0-9]+(?:-[a-z0-9]+)*$'), name text not null check(char_length(name) between 2 and 160),
 biography text not null default '' check(char_length(biography)<=30000), specialty text not null default '', location text not null default '',
 image_url text, cover_url text, status public.editorial_status not null default 'draft',
 is_featured boolean not null default false, is_active boolean not null default true, public_consent boolean not null default false,
 published_at timestamptz, archived_at timestamptz, deleted_at timestamptz, sort_order integer not null default 0,
 created_by uuid references auth.users(id) on delete set null, updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), is_demo boolean not null default false,
 seo_title text, seo_description text
);
create index artists_public_idx on public.artists(status,is_active,public_consent,published_at) where deleted_at is null;
create table public.artist_private_details (
 artist_id uuid primary key references public.artists(id) on delete cascade,
 email text, phone text, consent_record text, membership_notes text, updated_at timestamptz not null default now()
);
create table public.artist_categories (id uuid primary key default gen_random_uuid(), artist_id uuid references public.artists(id) on delete cascade, category_id uuid references public.artistic_categories(id) on delete restrict, unique(artist_id,category_id));
create table public.artist_works (
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references public.artists(id) on delete cascade,
 title text not null, description text not null default '', media_asset_id uuid references public.media_assets(id) on delete restrict,
 external_url text, sort_order integer not null default 0, created_at timestamptz not null default now()
);

create table public.projects (
 id uuid primary key default gen_random_uuid(), slug text not null unique check(slug~'^[a-z0-9]+(?:-[a-z0-9]+)*$'), title text not null check(char_length(title) between 2 and 200),
 summary text not null default '', body text not null default '', image_url text, status public.editorial_status not null default 'draft',
 project_status text not null default 'planned' check(project_status in ('planned','ongoing','completed')),
 is_featured boolean not null default false, published_at timestamptz, archived_at timestamptz, deleted_at timestamptz, sort_order integer not null default 0,
 created_by uuid references auth.users(id) on delete set null, updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), is_demo boolean not null default false, seo_title text, seo_description text
);
create table public.events (
 id uuid primary key default gen_random_uuid(), slug text not null unique check(slug~'^[a-z0-9]+(?:-[a-z0-9]+)*$'), title text not null check(char_length(title) between 2 and 200),
 summary text not null default '', body text not null default '', image_url text, status public.editorial_status not null default 'draft',
 starts_at timestamptz, ends_at timestamptz, location text not null default '', event_status text not null default 'scheduled' check(event_status in ('scheduled','ongoing','completed','cancelled')),
 is_featured boolean not null default false, published_at timestamptz, archived_at timestamptz, deleted_at timestamptz, sort_order integer not null default 0,
 created_by uuid references auth.users(id) on delete set null, updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), is_demo boolean not null default false, seo_title text, seo_description text,
 check(ends_at is null or starts_at is null or ends_at>=starts_at)
);
create table public.posts (
 id uuid primary key default gen_random_uuid(), slug text not null unique check(slug~'^[a-z0-9]+(?:-[a-z0-9]+)*$'), title text not null check(char_length(title) between 2 and 200),
 summary text not null default '', body text not null default '', image_url text, status public.editorial_status not null default 'draft',
 is_featured boolean not null default false, published_at timestamptz, archived_at timestamptz, deleted_at timestamptz, sort_order integer not null default 0,
 created_by uuid references auth.users(id) on delete set null, updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), is_demo boolean not null default false, seo_title text, seo_description text
);
create table public.opportunities (
 id uuid primary key default gen_random_uuid(), slug text not null unique check(slug~'^[a-z0-9]+(?:-[a-z0-9]+)*$'), title text not null check(char_length(title) between 2 and 200),
 summary text not null default '', body text not null default '', image_url text, status public.editorial_status not null default 'draft',
 deadline timestamptz, promoter text not null default '', application_url text,
 is_featured boolean not null default false, published_at timestamptz, archived_at timestamptz, deleted_at timestamptz, sort_order integer not null default 0,
 created_by uuid references auth.users(id) on delete set null, updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), is_demo boolean not null default false, seo_title text, seo_description text
);
create table public.project_artists (id uuid primary key default gen_random_uuid(), project_id uuid references public.projects(id) on delete cascade, artist_id uuid references public.artists(id) on delete restrict, unique(project_id,artist_id));
create table public.event_artists (id uuid primary key default gen_random_uuid(), event_id uuid references public.events(id) on delete cascade, artist_id uuid references public.artists(id) on delete restrict, unique(event_id,artist_id));
create table public.post_categories (id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique);
create table public.post_category_assignments (id uuid primary key default gen_random_uuid(), post_id uuid references public.posts(id) on delete cascade, category_id uuid references public.post_categories(id) on delete restrict, unique(post_id,category_id));

create table public.site_settings (id uuid primary key default gen_random_uuid(), key text not null unique, value jsonb not null default '{}' check(jsonb_typeof(value)='object'), updated_at timestamptz not null default now(), updated_by uuid references auth.users(id) on delete set null);
create table public.pages (
 id uuid primary key default gen_random_uuid(), slug text not null unique check(slug~'^[a-z0-9]+(?:-[a-z0-9]+)*$'), title text not null,
 summary text not null default '', body text not null default '', image_url text, status public.editorial_status not null default 'draft',
 is_featured boolean not null default false, published_at timestamptz, archived_at timestamptz, deleted_at timestamptz, sort_order integer not null default 0,
 created_by uuid references auth.users(id) on delete set null, updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), is_demo boolean not null default false, seo_title text, seo_description text
);
create table public.page_sections (
 id uuid primary key default gen_random_uuid(), page_id uuid not null references public.pages(id) on delete cascade,
 type text not null check(type in ('hero','heading','text','image','video','gallery','cards','artists','events','projects','posts','opportunities','partners','cta','faq','statistics','divider','institutional')),
 content jsonb not null default '{}' check(jsonb_typeof(content)='object'), sort_order integer not null default 0,
 is_active boolean not null default true, updated_at timestamptz not null default now()
);
create index page_sections_page_idx on public.page_sections(page_id,sort_order);
create table public.navigation_menus (id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, is_active boolean not null default true);
create table public.navigation_items (id uuid primary key default gen_random_uuid(), menu_id uuid not null references public.navigation_menus(id) on delete cascade, parent_id uuid references public.navigation_items(id) on delete cascade, label text not null, href text not null check(href~'^(/[^/]|/$|https://|mailto:|tel:)'), sort_order integer not null default 0, is_active boolean not null default true);
create index navigation_items_menu_idx on public.navigation_items(menu_id,sort_order);
create table public.feature_flags (id uuid primary key default gen_random_uuid(), key text not null unique, enabled boolean not null default false, description text not null default '');
create table public.seo_redirects (id uuid primary key default gen_random_uuid(), from_path text not null unique check(from_path like '/%'), to_path text not null check(to_path like '/%'), is_active boolean not null default true, check(from_path<>to_path));

create table public.galleries (id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique, description text not null default '', image_url text, status public.editorial_status not null default 'draft', published_at timestamptz, deleted_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), created_by uuid references auth.users(id) on delete set null, updated_by uuid references auth.users(id) on delete set null, is_demo boolean not null default false);
create table public.gallery_items (id uuid primary key default gen_random_uuid(), gallery_id uuid not null references public.galleries(id) on delete cascade, media_asset_id uuid not null references public.media_assets(id) on delete restrict, caption text not null default '', sort_order integer not null default 0, unique(gallery_id,media_asset_id));
create table public.partners (id uuid primary key default gen_random_uuid(), name text not null, description text not null default '', image_url text, media_asset_id uuid references public.media_assets(id) on delete restrict, website_url text, is_active boolean not null default true, sort_order integer not null default 0);
create table public.team_members (id uuid primary key default gen_random_uuid(), name text not null, position text not null, biography text not null default '', image_url text, is_active boolean not null default false, public_consent boolean not null default false, sort_order integer not null default 0);
create table public.social_links (id uuid primary key default gen_random_uuid(), label text not null, url text not null, is_active boolean not null default true, sort_order integer not null default 0);
create table public.contact_submissions (id uuid primary key default gen_random_uuid(), name text not null, email text not null, subject text not null, message text not null, status text not null default 'new' check(status in ('new','in_progress','answered','archived')), privacy_consent boolean not null check(privacy_consent), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table private.contact_rate_limits (key_hash text primary key, window_started timestamptz not null default now(), attempts integer not null default 1);
alter table private.contact_rate_limits enable row level security;
create table public.audit_logs (id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id) on delete set null, table_name text not null, record_id uuid, action text not null, changed_fields text[] not null default '{}', created_at timestamptz not null default now());
create table public.content_revisions (id uuid primary key default gen_random_uuid(), table_name text not null, record_id uuid not null, snapshot jsonb not null, created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now());
create table public.page_revisions (id uuid primary key default gen_random_uuid(), page_id uuid not null references public.pages(id) on delete cascade, snapshot jsonb not null, created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now());
create table public.system_notifications (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade, title text not null, message text not null default '', read_at timestamptz, created_at timestamptz not null default now());
create index audit_logs_recent_idx on public.audit_logs(created_at desc);
create index content_revisions_record_idx on public.content_revisions(table_name,record_id,created_at desc);
create index contact_submissions_status_idx on public.contact_submissions(status,created_at desc);

create function private.is_published(s public.editorial_status, p timestamptz, d timestamptz) returns boolean language sql stable set search_path='' as $$
 select s in ('published','scheduled') and p is not null and p<=now() and d is null
$$;
revoke all on function private.is_published(public.editorial_status,timestamptz,timestamptz) from public;
grant execute on function private.is_published(public.editorial_status,timestamptz,timestamptz) to anon,authenticated;

create function private.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
 begin insert into public.profiles(id,full_name) values(new.id,coalesce(left(new.raw_user_meta_data->>'full_name',160),'')) on conflict (id) do nothing; return new; end
$$;
create or replace function public.on_signup() returns trigger language plpgsql security definer as $$
 begin insert into public.profiles(id,full_name) values(new.id,coalesce(left(new.raw_user_meta_data->>'full_name',160),'')) on conflict (id) do nothing; return new; end
$$;

create function private.guard_content() returns trigger language plpgsql set search_path='' as $$
 declare old_json jsonb; new_json jsonb; staff_editor boolean; owner_edit boolean;
 begin
  -- SQL migrations/seeds and service operations run without an end-user JWT.
  if auth.uid() is null and current_user in ('postgres','supabase_admin','service_role') then return new; end if;
  staff_editor:=private.can_write(case when TG_TABLE_NAME='galleries' then 'media.edit' else 'content.edit' end);
  if TG_TABLE_NAME='artists' then
   if TG_OP='UPDATE' then old_json:=to_jsonb(old); end if;
   owner_edit:=not private.has_permission('admin.read') and new.owner_id=auth.uid() and (TG_OP='INSERT' or (old_json->>'owner_id')::uuid=auth.uid());
   if owner_edit then
    if TG_OP='INSERT' and (new.status not in ('draft','pending_review') or new.is_featured or not new.is_active) then raise exception 'Artist publication requires staff approval' using errcode='42501'; end if;
    if TG_OP='UPDATE' and (new.owner_id is distinct from (old_json->>'owner_id')::uuid or new.is_active is distinct from (old_json->>'is_active')::boolean or new.is_featured is distinct from (old_json->>'is_featured')::boolean or new.deleted_at is distinct from (old_json->>'deleted_at')::timestamptz) then raise exception 'Protected artist fields' using errcode='42501'; end if;
    if new.status not in ('draft','pending_review') then new.status:='pending_review'; end if;
    new.published_at:=null;
   elsif not staff_editor then raise exception 'Content permission denied' using errcode='42501'; end if;
  elsif not staff_editor then raise exception 'Content permission denied' using errcode='42501'; end if;
  if new.status in ('published','scheduled') and (TG_OP='INSERT' or new.status is distinct from old.status) and not private.can_write('content.publish') then raise exception 'Publishing permission denied' using errcode='42501'; end if;
  if TG_OP='UPDATE' and new.status in ('published','scheduled') and not private.can_write('content.publish') then new.status:='pending_review'; new.published_at:=null; end if;
  if TG_OP='UPDATE' and old.status<>new.status then
   if old.status='trashed' and new.status<>'draft' then raise exception 'Restore to draft before publishing' using errcode='23514'; end if;
   if old.status='archived' and new.status not in ('draft','trashed') then raise exception 'Restore archived content before publishing' using errcode='23514'; end if;
   if new.status='pending_review' and old.status in ('archived','trashed') then raise exception 'Restore before review' using errcode='23514'; end if;
   if new.status='unpublished' and old.status not in ('published','scheduled','disabled','unpublished') then raise exception 'Only published content can be unpublished' using errcode='23514'; end if;
  end if;
  if new.status='scheduled' and (new.published_at is null or new.published_at<=now()) then raise exception 'Schedule requires a future date' using errcode='23514'; end if;
  if new.status='published' and new.published_at is null then new.published_at:=now(); end if;
  if new.status='trashed' then new.deleted_at:=coalesce(new.deleted_at,now()); elsif TG_OP='UPDATE' and old.status='trashed' then new.deleted_at:=null; end if;
  new.updated_at:=now(); new.updated_by:=auth.uid();
  if TG_OP='INSERT' then new.created_by:=auth.uid(); end if;
  return new;
 end
$$;

create function private.record_change() returns trigger language plpgsql security definer set search_path='' as $$
 declare row_data jsonb; previous jsonb; changed text[];
 begin
  row_data:=case when TG_OP='DELETE' then to_jsonb(old) else to_jsonb(new) end;
  previous:=case when TG_OP='INSERT' then '{}'::jsonb else to_jsonb(old) end;
  select array_agg(key) into changed from jsonb_each(row_data) where value is distinct from previous->key;
  insert into public.audit_logs(actor_id,table_name,record_id,action,changed_fields) values(auth.uid(),TG_TABLE_NAME,(row_data->>'id')::uuid,TG_OP,coalesce(changed,'{}'));
  if TG_TABLE_NAME in ('artists','events','projects','posts','opportunities','pages','galleries') and TG_OP in ('UPDATE','DELETE') then
   insert into public.content_revisions(table_name,record_id,snapshot,created_by) values(TG_TABLE_NAME,(previous->>'id')::uuid,previous,auth.uid());
  end if;
  if TG_TABLE_NAME='pages' and TG_OP='UPDATE' then
   insert into public.page_revisions(page_id,snapshot,created_by) values(old.id,previous || jsonb_build_object('sections',(select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) from public.page_sections s where s.page_id=old.id)),auth.uid());
  end if;
  return case when TG_OP='DELETE' then old else new end;
 end
$$;
revoke all on function private.handle_new_user(),private.guard_content(),private.record_change() from public;

-- Every exposed table is protected before privileges are granted.
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='public' loop execute format('alter table public.%I enable row level security',t); end loop;
 for t in select unnest(array['artists','events','projects','posts','opportunities','pages','galleries']) loop
  execute format('create trigger guard_content before insert or update on public.%I for each row execute function private.guard_content()',t);
  execute format('create index %I on public.%I(status,published_at) where deleted_at is null',t||'_publication_idx',t);
 end loop;
 for t in select unnest(array['artists','events','projects','posts','opportunities','pages','page_sections','galleries','media_assets','site_settings','navigation_menus','navigation_items','partners','team_members','social_links','contact_submissions','user_roles']) loop
  execute format('create trigger audit_change after insert or update or delete on public.%I for each row execute function private.record_change()',t);
 end loop;
end $$;

-- Staff policies: separate write permissions; all staff writes require MFA.
do $$ declare t text; perm text; begin
 for t in select unnest(array['artists','events','projects','posts','opportunities','pages','page_sections','artistic_categories','artist_categories','artist_works','event_artists','project_artists','post_categories','post_category_assignments','partners','team_members','social_links','galleries','gallery_items','media_assets','site_settings','navigation_menus','navigation_items','feature_flags','seo_redirects']) loop
  perm:=case when t in ('media_assets','galleries','gallery_items') then 'media.edit' when t in ('site_settings','navigation_menus','navigation_items','feature_flags','seo_redirects') then 'settings.edit' else 'content.edit' end;
  execute format('create policy staff_read on public.%I for select to authenticated using (private.has_permission(''admin.read''))',t);
  execute format('create policy staff_insert on public.%I for insert to authenticated with check (private.can_write(%L))',t,perm);
  execute format('create policy staff_update on public.%I for update to authenticated using (private.can_write(%L)) with check (private.can_write(%L))',t,perm,perm);
  -- Recovery requires soft deletion. Physical content deletion is intentionally unavailable via API/RLS.
  if t not in ('artists','events','projects','posts','opportunities','pages','galleries','media_assets') then
   execute format('create policy staff_delete on public.%I for delete to authenticated using (private.can_write(%L))',t,perm);
  end if;
 end loop;
end $$;
create policy profile_read on public.profiles for select to authenticated using(id=auth.uid() or private.has_permission('users.manage'));
create policy profile_update on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy roles_read on public.roles for select to authenticated using(true);
create policy permissions_read on public.permissions for select to authenticated using(private.has_permission('admin.read'));
create policy role_permissions_read on public.role_permissions for select to authenticated using(private.has_permission('admin.read'));
create policy user_roles_read on public.user_roles for select to authenticated using(user_id=auth.uid() or private.has_permission('users.manage'));
-- No direct user_roles writes: role changes go through a narrowly checked RPC.
create policy artist_owner_read on public.artists for select to authenticated using(owner_id=auth.uid());
create policy artist_owner_insert on public.artists for insert to authenticated with check(owner_id=auth.uid() and not private.has_permission('admin.read') and status in ('draft','pending_review') and not is_featured and is_active);
create policy artist_owner_update on public.artists for update to authenticated using(owner_id=auth.uid() and deleted_at is null and not private.has_permission('admin.read')) with check(owner_id=auth.uid() and status in ('draft','pending_review') and deleted_at is null);
create policy artist_private_read on public.artist_private_details for select to authenticated using(private.has_permission('content.edit') or exists(select 1 from public.artists a where a.id=artist_id and a.owner_id=auth.uid()));
create policy artist_private_insert on public.artist_private_details for insert to authenticated with check(private.can_write('content.edit') or exists(select 1 from public.artists a where a.id=artist_id and a.owner_id=auth.uid()));
create policy artist_private_update on public.artist_private_details for update to authenticated using(private.can_write('content.edit') or exists(select 1 from public.artists a where a.id=artist_id and a.owner_id=auth.uid())) with check(private.can_write('content.edit') or exists(select 1 from public.artists a where a.id=artist_id and a.owner_id=auth.uid()));
create policy artist_work_owner_read on public.artist_works for select to authenticated using(exists(select 1 from public.artists a where a.id=artist_id and a.owner_id=auth.uid()));
create policy artist_work_owner_insert on public.artist_works for insert to authenticated with check(exists(select 1 from public.artists a where a.id=artist_id and a.owner_id=auth.uid()) and (media_asset_id is null or exists(select 1 from public.media_assets m where m.id=media_asset_id and m.owner_id=auth.uid())));
create policy artist_work_owner_update on public.artist_works for update to authenticated using(exists(select 1 from public.artists a where a.id=artist_id and a.owner_id=auth.uid())) with check(exists(select 1 from public.artists a where a.id=artist_id and a.owner_id=auth.uid()) and (media_asset_id is null or exists(select 1 from public.media_assets m where m.id=media_asset_id and m.owner_id=auth.uid())));
create policy artist_work_owner_delete on public.artist_works for delete to authenticated using(exists(select 1 from public.artists a where a.id=artist_id and a.owner_id=auth.uid()));
create policy media_owner_read on public.media_assets for select to authenticated using(owner_id=auth.uid());
create policy media_owner_insert on public.media_assets for insert to authenticated with check(owner_id=auth.uid() and bucket='media-private' and not is_public and split_part(path,'/',1)=auth.uid()::text);
create policy media_owner_update on public.media_assets for update to authenticated using(owner_id=auth.uid() and bucket='media-private') with check(owner_id=auth.uid() and bucket='media-private' and not is_public and split_part(path,'/',1)=auth.uid()::text);

-- Public reads are driven by publication, consent, active state and parent visibility.
create policy public_artists on public.artists for select to anon,authenticated using(private.is_published(status,published_at,deleted_at) and is_active and public_consent);
do $$ declare t text; begin
 for t in select unnest(array['events','projects','posts','opportunities','pages','galleries']) loop execute format('create policy public_read on public.%I for select to anon,authenticated using (private.is_published(status,published_at,deleted_at))',t); end loop;
 for t in select unnest(array['artistic_categories','post_categories']) loop execute format('create policy public_read on public.%I for select to anon,authenticated using (true)',t); end loop;
 for t in select unnest(array['partners','social_links','navigation_menus','seo_redirects']) loop execute format('create policy public_read on public.%I for select to anon,authenticated using (is_active)',t); end loop;
end $$;
create policy public_team on public.team_members for select to anon,authenticated using(is_active and public_consent);
create policy public_settings on public.site_settings for select to anon,authenticated using(key='global');
create policy public_sections on public.page_sections for select to anon,authenticated using(is_active and exists(select 1 from public.pages p where p.id=page_id and private.is_published(p.status,p.published_at,p.deleted_at)));
create policy public_navigation_items on public.navigation_items for select to anon,authenticated using(is_active and exists(select 1 from public.navigation_menus m where m.id=menu_id and m.is_active));
create policy public_artist_categories on public.artist_categories for select to anon,authenticated using(exists(select 1 from public.artists a where a.id=artist_id and private.is_published(a.status,a.published_at,a.deleted_at) and a.is_active and a.public_consent));
create policy public_artist_works on public.artist_works for select to anon,authenticated using(exists(select 1 from public.artists a where a.id=artist_id and private.is_published(a.status,a.published_at,a.deleted_at) and a.is_active and a.public_consent) and (media_asset_id is null or exists(select 1 from public.media_assets m where m.id=media_asset_id and m.is_public)));
create policy public_gallery_items on public.gallery_items for select to anon,authenticated using(exists(select 1 from public.galleries g where g.id=gallery_id and private.is_published(g.status,g.published_at,g.deleted_at)) and exists(select 1 from public.media_assets m where m.id=media_asset_id and m.is_public));
create policy public_media on public.media_assets for select to anon,authenticated using(is_public and bucket='media-public');
create policy public_event_artists on public.event_artists for select to anon,authenticated using(exists(select 1 from public.events e where e.id=event_id and private.is_published(e.status,e.published_at,e.deleted_at)) and exists(select 1 from public.artists a where a.id=artist_id and private.is_published(a.status,a.published_at,a.deleted_at) and a.is_active and a.public_consent));
create policy public_project_artists on public.project_artists for select to anon,authenticated using(exists(select 1 from public.projects p where p.id=project_id and private.is_published(p.status,p.published_at,p.deleted_at)) and exists(select 1 from public.artists a where a.id=artist_id and private.is_published(a.status,a.published_at,a.deleted_at) and a.is_active and a.public_consent));
create policy public_post_assignments on public.post_category_assignments for select to anon,authenticated using(exists(select 1 from public.posts p where p.id=post_id and private.is_published(p.status,p.published_at,p.deleted_at)));
create policy messages_read on public.contact_submissions for select to authenticated using(private.has_permission('messages.read'));
create policy messages_update on public.contact_submissions for update to authenticated using(private.can_write('messages.edit')) with check(private.can_write('messages.edit'));
create policy audit_read on public.audit_logs for select to authenticated using(private.has_permission('audit.read'));
create policy revisions_read on public.content_revisions for select to authenticated using(private.has_permission('content.edit'));
create policy page_revisions_read on public.page_revisions for select to authenticated using(private.has_permission('content.edit'));
create policy notifications_read on public.system_notifications for select to authenticated using(user_id=auth.uid());
create policy notifications_update on public.system_notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());

grant select on all tables in schema public to anon,authenticated;
grant insert,update,delete on all tables in schema public to authenticated;
-- Revoke writes on immutable security records, even if RLS is accidentally relaxed later.
revoke insert,update,delete on public.roles,public.permissions,public.role_permissions,public.user_roles,public.audit_logs,public.content_revisions,public.page_revisions from authenticated;
revoke all on public.profiles,public.user_roles,public.roles,public.permissions,public.role_permissions,public.artist_private_details,public.contact_submissions,public.audit_logs,public.content_revisions,public.page_revisions,public.system_notifications,public.feature_flags from anon;

create function public.get_my_roles() returns table(role text) language sql stable security invoker set search_path='' as $$ select r.name from public.roles r join public.user_roles ur on ur.role_id=r.id where ur.user_id=auth.uid() $$;
revoke all on function public.get_my_roles() from public;
grant execute on function public.get_my_roles() to authenticated;

-- Privileged implementation stays outside the exposed schema. The public wrapper
-- is invoker-only; authorization and MFA are rechecked inside the private RPC.
create function private.assign_role(target_user uuid,requested_role text,revoke_role boolean) returns void language plpgsql security definer set search_path='' as $$
 declare target_role uuid;
 begin
  if auth.uid() is null or not private.can_write('users.manage') then raise exception 'Super Admin MFA required' using errcode='42501'; end if;
  select id into target_role from public.roles where name=requested_role;
  if target_role is null then raise exception 'Unknown role' using errcode='22023'; end if;
  if target_user=auth.uid() then raise exception 'Self role changes are forbidden' using errcode='42501'; end if;
  if revoke_role then delete from public.user_roles where user_id=target_user and role_id=target_role;
  else insert into public.user_roles(user_id,role_id,granted_by) values(target_user,target_role,auth.uid()) on conflict do nothing; end if;
 end
$$;
create function public.assign_user_role(target_user uuid,requested_role text,revoke_role boolean default false) returns void language sql security invoker set search_path='' as $$ select private.assign_role(target_user,requested_role,revoke_role) $$;
revoke all on function private.assign_role(uuid,text,boolean),public.assign_user_role(uuid,text,boolean) from public;
grant execute on function private.assign_role(uuid,text,boolean),public.assign_user_role(uuid,text,boolean) to authenticated;

create function private.submit_contact(p_name text,p_email text,p_subject text,p_message text,p_consent boolean,p_rate_key text) returns uuid language plpgsql security definer set search_path='' as $$
 declare submission uuid; attempts_now integer; email_key text;
 begin
  if not p_consent or char_length(trim(p_name)) not between 2 and 160 or char_length(p_email)>254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or char_length(p_subject) not between 2 and 200 or char_length(p_message) not between 10 and 10000 or p_rate_key !~ '^[a-f0-9]{64}$' then raise exception 'Invalid contact form' using errcode='22023'; end if;
  insert into private.contact_rate_limits(key_hash) values(p_rate_key) on conflict(key_hash) do update set
   attempts=case when private.contact_rate_limits.window_started<now()-interval '1 hour' then 1 else private.contact_rate_limits.attempts+1 end,
   window_started=case when private.contact_rate_limits.window_started<now()-interval '1 hour' then now() else private.contact_rate_limits.window_started end returning attempts into attempts_now;
  if attempts_now>5 then raise exception 'Contact rate limit' using errcode='P0001'; end if;
  email_key:=md5(lower(trim(p_email)))||md5('email:'||lower(trim(p_email)));
  insert into private.contact_rate_limits(key_hash) values(email_key) on conflict(key_hash) do update set
   attempts=case when private.contact_rate_limits.window_started<now()-interval '1 hour' then 1 else private.contact_rate_limits.attempts+1 end,
   window_started=case when private.contact_rate_limits.window_started<now()-interval '1 hour' then now() else private.contact_rate_limits.window_started end returning attempts into attempts_now;
  if attempts_now>5 then raise exception 'Contact rate limit' using errcode='P0001'; end if;
  insert into public.contact_submissions(name,email,subject,message,privacy_consent) values(trim(p_name),lower(trim(p_email)),trim(p_subject),trim(p_message),true) returning id into submission;
  -- Remove stale hashes: never store raw IP addresses or long-lived tracking IDs.
  delete from private.contact_rate_limits where window_started<now()-interval '2 days';
  return submission;
 end
$$;
create function public.submit_contact(p_name text,p_email text,p_subject text,p_message text,p_consent boolean,p_rate_key text) returns uuid language sql security invoker set search_path='' as $$ select private.submit_contact(p_name,p_email,p_subject,p_message,p_consent,p_rate_key) $$;
revoke all on function private.submit_contact(text,text,text,text,boolean,text),public.submit_contact(text,text,text,text,boolean,text) from public;
grant execute on function private.submit_contact(text,text,text,text,boolean,text),public.submit_contact(text,text,text,text,boolean,text) to anon,authenticated;

-- Bucket content rules are duplicated in API magic-byte checks and database limits.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('media-public','media-public',true,10485760,array['image/jpeg','image/png','image/webp','image/avif','application/pdf']),
 ('media-private','media-private',false,10485760,array['image/jpeg','image/png','image/webp','image/avif','application/pdf']) on conflict(id) do nothing;
create policy kayalami_storage_public_read on storage.objects for select to anon,authenticated using(bucket_id='media-public');
create policy kayalami_storage_private_read on storage.objects for select to authenticated using(bucket_id='media-private' and (split_part(name,'/',1)=auth.uid()::text or private.has_permission('media.edit')));
create policy kayalami_storage_insert on storage.objects for insert to authenticated with check(split_part(name,'/',1)=auth.uid()::text and ((bucket_id='media-public' and private.can_write('media.edit')) or (bucket_id='media-private' and (not private.has_permission('admin.read') or private.can_write('media.edit')))));
-- Uploads use immutable versioned object paths. No overwrite/delete through browser
-- permissions: referenced assets remain recoverable. A reviewed cleanup job is required.

create function private.review_related_change() returns trigger language plpgsql security definer set search_path='' as $$
 declare target uuid;
 begin
  if auth.uid() is null or private.can_write('content.publish') then return coalesce(new,old); end if;
  if TG_TABLE_NAME='artist_works' then
   target:=case when TG_OP='DELETE' then old.artist_id else new.artist_id end;
   update public.artists set status='pending_review',published_at=null where id=target and status in ('published','scheduled');
  else
   target:=case when TG_OP='DELETE' then old.page_id else new.page_id end;
   update public.pages set status='pending_review',published_at=null where id=target and status in ('published','scheduled');
  end if;
  return coalesce(new,old);
 end $$;
revoke all on function private.review_related_change() from public;
create trigger review_portfolio after insert or update or delete on public.artist_works for each row execute function private.review_related_change();
create trigger review_sections after insert or update or delete on public.page_sections for each row execute function private.review_related_change();

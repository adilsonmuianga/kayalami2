begin;
create extension if not exists pgtap with schema extensions;
set search_path=public,extensions;
select plan(25);

insert into auth.users(id,email,raw_user_meta_data) values
 ('aaaaaaaa-0000-4000-8000-000000000001','rls-artist-a@example.test','{"role":"super_admin"}'),
 ('aaaaaaaa-0000-4000-8000-000000000002','rls-artist-b@example.test','{}'),
 ('aaaaaaaa-0000-4000-8000-000000000003','rls-editor@example.test','{}'),
 ('aaaaaaaa-0000-4000-8000-000000000004','rls-admin@example.test','{}'),
 ('aaaaaaaa-0000-4000-8000-000000000005','rls-viewer@example.test','{}');
insert into public.user_roles(user_id,role_id) select 'aaaaaaaa-0000-4000-8000-000000000003',id from public.roles where name='editor';
insert into public.user_roles(user_id,role_id) select 'aaaaaaaa-0000-4000-8000-000000000004',id from public.roles where name='super_admin';
insert into public.user_roles(user_id,role_id) select 'aaaaaaaa-0000-4000-8000-000000000005',id from public.roles where name='viewer';
insert into public.artists(id,owner_id,slug,name,status,is_active,public_consent,published_at) values
 ('bbbbbbbb-0000-4000-8000-000000000001','aaaaaaaa-0000-4000-8000-000000000001','rls-test-a','Artist A','draft',true,false,null),
 ('bbbbbbbb-0000-4000-8000-000000000002','aaaaaaaa-0000-4000-8000-000000000002','rls-test-b','Artist B','published',true,true,now()),
 ('bbbbbbbb-0000-4000-8000-000000000003',null,'rls-test-inactive','Inactive','published',false,true,now()),
 ('bbbbbbbb-0000-4000-8000-000000000004',null,'rls-test-no-consent','No consent','published',true,false,now());
insert into public.artist_private_details(artist_id,email) values ('bbbbbbbb-0000-4000-8000-000000000002','private@example.test');
insert into public.posts(id,slug,title,status,published_at) values ('cccccccc-0000-4000-8000-000000000001','rls-test-post','Test post','published',now());
insert into public.media_assets(id,owner_id,bucket,path,original_name,mime_type,size_bytes)
values ('dddddddd-0000-4000-8000-000000000001','aaaaaaaa-0000-4000-8000-000000000001','media-private','aaaaaaaa-0000-4000-8000-000000000001/transaction-only.webp','transaction-only.webp','image/webp',1);

set local role anon;
select is((select count(*)::integer from public.artists where slug like 'rls-test-%'),1,'anon reads only published active consenting artists');
select throws_ok($$insert into public.posts(slug,title) values ('rls-illegal','Illegal')$$,'42501',null,'anon cannot insert content');
select throws_ok($$select * from public.artist_private_details$$,'42501',null,'anon cannot read private artist details');
select throws_ok($$select * from public.contact_submissions$$,'42501',null,'anon cannot list messages');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1","user_metadata":{"role":"super_admin"}}',true);
select is((select count(*)::integer from public.get_my_roles()),0,'user_metadata cannot grant staff roles');
select is((select count(*)::integer from public.artists where id='bbbbbbbb-0000-4000-8000-000000000001'),1,'artist can read own draft');
select lives_ok($$update public.artists set biography='My updated biography',status='pending_review' where id='bbbbbbbb-0000-4000-8000-000000000001'$$,'artist edits own draft');
select throws_ok($$update public.artists set is_featured=true where id='bbbbbbbb-0000-4000-8000-000000000001'$$,'42501',null,'artist cannot feature self');
select throws_ok($$update public.artists set owner_id='aaaaaaaa-0000-4000-8000-000000000002' where id='bbbbbbbb-0000-4000-8000-000000000001'$$,'42501',null,'artist cannot change owner');
select is_empty($$update public.artists set biography='Tampered' where id='bbbbbbbb-0000-4000-8000-000000000002' returning id$$,'artist cannot modify another profile');
select is((select count(*)::integer from public.artist_private_details),0,'artist cannot access another private record');
select throws_ok($$insert into public.user_roles(user_id,role_id) select 'aaaaaaaa-0000-4000-8000-000000000001',id from public.roles where name='super_admin'$$,'42501',null,'artist cannot escalate privileges');

select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}',true);
select throws_ok($$insert into public.posts(slug,title) values ('rls-editor-aal1','MFA required')$$,'42501',null,'staff write requires MFA');
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2"}',true);
select lives_ok($$insert into public.posts(slug,title,status) values ('rls-editor-draft','Editor draft','draft')$$,'editor MFA may create draft');
select throws_ok($$insert into public.posts(slug,title,status,published_at) values ('rls-editor-publish','Forbidden','published',now())$$,'42501',null,'editor cannot publish');
select lives_ok($$update public.posts set body='Editorial update' where id='cccccccc-0000-4000-8000-000000000001'$$,'editor can propose edits to published post');
select is((select status::text from public.posts where id='cccccccc-0000-4000-8000-000000000001'),'pending_review','editor changes remove immediate public visibility');
select throws_ok($$select public.assign_user_role('aaaaaaaa-0000-4000-8000-000000000001','super_admin',false)$$,'42501',null,'editor cannot assign staff roles');

select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}',true);
select is_empty($$update public.posts set title='Viewer edit' where slug='rls-editor-draft' returning id$$,'viewer cannot modify content');
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-4000-8000-000000000004","role":"authenticated","aal":"aal2"}',true);
select lives_ok($$update public.artists set status='published',public_consent=true,published_at=now() where id='bbbbbbbb-0000-4000-8000-000000000001'$$,'super admin MFA can publish approved artist');
select throws_ok($$select public.assign_user_role('aaaaaaaa-0000-4000-8000-000000000004','super_admin',true)$$,'42501',null,'super admin cannot alter own roles');
select ok((select exists(select 1 from public.audit_logs where table_name='artists' and record_id='bbbbbbbb-0000-4000-8000-000000000001')),'changes produce an audit record');
select lives_ok($$insert into public.artist_works(artist_id,title,media_asset_id) values ('bbbbbbbb-0000-4000-8000-000000000001','Uploaded work','dddddddd-0000-4000-8000-000000000001')$$,'work accepts an uploaded image alone');
select lives_ok($$insert into public.artist_works(artist_id,title,external_url) values ('bbbbbbbb-0000-4000-8000-000000000001','Linked work','https://example.invalid/work')$$,'work accepts a link alone');
select throws_ok($$insert into public.artist_works(artist_id,title,media_asset_id,external_url) values ('bbbbbbbb-0000-4000-8000-000000000001','Dual source work','dddddddd-0000-4000-8000-000000000001','https://example.invalid/work')$$,'23514',null,'database rejects upload and link together');
select * from finish();
rollback;

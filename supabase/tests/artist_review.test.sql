begin;
create extension if not exists pgtap with schema extensions;
set search_path=public,extensions;
select no_plan();
insert into auth.users(id,email,raw_user_meta_data) values
 ('f6600000-0000-4000-8000-000000000001','review-owner@example.test','{}'),
 ('f6600000-0000-4000-8000-000000000002','review-other@example.test','{}'),
 ('f6600000-0000-4000-8000-000000000003','review-editor@example.test','{}'),
 ('f6600000-0000-4000-8000-000000000004','review-publisher@example.test','{}');
insert into public.user_roles(user_id,role_id) select 'f6600000-0000-4000-8000-000000000003',id from public.roles where name='editor';
insert into public.user_roles(user_id,role_id) select 'f6600000-0000-4000-8000-000000000004',id from public.roles where name='super_admin';
insert into public.artists(id,owner_id,slug,name,biography,specialty,status,public_consent,published_at) values
 ('f6600001-0000-4000-8000-000000000001','f6600000-0000-4000-8000-000000000001','review-approved-test','Approved artist','A complete biography already approved.','Música','published',true,now()),
 ('f6600001-0000-4000-8000-000000000002','f6600000-0000-4000-8000-000000000002','review-hidden-test','Hidden artist','','','draft',false,null);
insert into public.artist_works(id,artist_id,title,external_url) values ('f6600002-0000-4000-8000-000000000001','f6600001-0000-4000-8000-000000000001','Approved work','https://example.invalid/approved');
insert into public.media_assets(id,owner_id,bucket,path,original_name,mime_type,size_bytes) values
 ('f6600003-0000-4000-8000-000000000001','f6600000-0000-4000-8000-000000000001','media-private','f6600000-0000-4000-8000-000000000001/review.webp','review.webp','image/webp',46);

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"f6600000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}',true);
select lives_ok($$insert into public.artist_profile_drafts(id,artist_id,owner_id,name,biography,specialty,public_consent,state) values ('f6600004-0000-4000-8000-000000000001','f6600001-0000-4000-8000-000000000001','f6600000-0000-4000-8000-000000000001','Changed artist','Changed biography, awaiting approval.','Música',true,'pending_review')$$,'owner submits a separate draft');
select is((select name from public.artists where id='f6600001-0000-4000-8000-000000000001'),'Approved artist','submitted draft does not change live name');
select is((select status::text from public.artists where id='f6600001-0000-4000-8000-000000000001'),'published','submitted draft keeps approved profile published');
select is_empty($$update public.artists set name='Bypass review' where id='f6600001-0000-4000-8000-000000000001' returning id$$,'owner cannot directly replace an approved profile');
select throws_ok($$update public.artist_profile_drafts set state='approved' where id='f6600004-0000-4000-8000-000000000001'$$,'42501',null,'owner cannot approve a draft');
select throws_ok($$select public.review_artist_profile('f6600004-0000-4000-8000-000000000001',1,'approve','')$$,'42501',null,'owner cannot call staff review RPC');
select lives_ok($$insert into public.artist_works(id,artist_id,title,external_url,is_approved) values ('f6600002-0000-4000-8000-000000000002','f6600001-0000-4000-8000-000000000001','New private work','https://example.invalid/new',true)$$,'owner can add a work to the draft');
select is((select is_approved from public.artist_works where id='f6600002-0000-4000-8000-000000000002'),false,'owner cannot self-approve a new work');
select throws_ok($$delete from public.artist_works where id='f6600002-0000-4000-8000-000000000001'$$,'42501',null,'approved works require reviewed removal');
select lives_ok($$update public.artist_works set pending_removal=true where id='f6600002-0000-4000-8000-000000000001'$$,'owner can request removal without deleting approved work');

set local role anon;
select throws_ok($$select * from public.artist_profile_drafts$$,'42501',null,'anonymous users cannot access private drafts');
select is((select count(*)::integer from public.artists where slug='review-approved-test'),1,'approved profile stays public through portfolio changes');
select is((select count(*)::integer from public.artist_works where artist_id='f6600001-0000-4000-8000-000000000001'),1,'public sees approved work pending removal but not new work');
select lives_ok($$select public.submit_collaboration('f6600001-0000-4000-8000-000000000001','Test visitor','review-visitor@example.test','Collaboration request','A transaction-only collaboration test.',true,repeat('a',64))$$,'public collaboration accepts a visible artist');
select throws_ok($$select public.submit_collaboration('f6600001-0000-4000-8000-000000000002','Test visitor','review-visitor@example.test','Collaboration request','A transaction-only collaboration test.',true,repeat('b',64))$$,'22023',null,'collaboration refuses an unpublished artist');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"f6600000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}',true);
select is((select count(*)::integer from public.artist_profile_drafts),0,'another artist cannot read the draft');
select is_empty($$update public.artist_profile_drafts set name='Tampered' where id='f6600004-0000-4000-8000-000000000001' returning id$$,'another artist cannot edit the draft');
select lives_ok($$insert into public.artist_profile_drafts(id,artist_id,owner_id) values ('f6600004-0000-4000-8000-000000000002','f6600001-0000-4000-8000-000000000002','f6600000-0000-4000-8000-000000000002')$$,'incomplete empty draft can be saved');
select throws_ok($$update public.artist_profile_drafts set state='pending_review' where id='f6600004-0000-4000-8000-000000000002'$$,'23514',null,'incomplete draft cannot be submitted');
select throws_ok($$update public.artist_profile_drafts set image_url='/api/media/f6600003-0000-4000-8000-000000000001' where id='f6600004-0000-4000-8000-000000000002'$$,'42501',null,'draft refuses an image belonging to another artist');

select set_config('request.jwt.claims','{"sub":"f6600000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}',true);
select throws_ok($$select public.review_artist_profile('f6600004-0000-4000-8000-000000000001',3,'request_changes','Improve the biography.')$$,'42501',null,'review decisions require MFA');
select set_config('request.jwt.claims','{"sub":"f6600000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2"}',true);
select throws_ok($$select public.review_artist_profile('f6600004-0000-4000-8000-000000000001',3,'approve','')$$,'42501',null,'editor cannot publish a submitted draft');
select throws_ok($$select public.review_artist_profile('f6600004-0000-4000-8000-000000000001',3,'request_changes','')$$,'22023',null,'requesting changes requires an explanatory comment');
select lives_ok($$select public.review_artist_profile('f6600004-0000-4000-8000-000000000001',3,'request_changes','Explain the artistic process in the biography.')$$,'editor can request changes with a comment');
select is((select state from public.artist_profile_drafts where id='f6600004-0000-4000-8000-000000000001'),'changes_requested','draft records requested changes separately');

select set_config('request.jwt.claims','{"sub":"f6600000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}',true);
select is((select count(*)::integer from public.system_notifications),1,'artist receives a private notification of requested changes');
select is((select message from public.system_notifications limit 1),'Explain the artistic process in the biography.','notification contains the team comment');
select throws_ok($$update public.system_notifications set title='Forged message'$$,'42501',null,'artist cannot forge notification contents');
select lives_ok($$update public.system_notifications set read_at=now()$$,'artist can mark own notification as read');
select lives_ok($$update public.artist_profile_drafts set state='pending_review',biography='A revised biography describing the artistic process.',image_url='/api/media/f6600003-0000-4000-8000-000000000001' where id='f6600004-0000-4000-8000-000000000001'$$,'artist revises and resubmits with own photo');

select set_config('request.jwt.claims','{"sub":"f6600000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal2"}',true);
select is((select artist_id from public.contact_submissions where email='review-visitor@example.test'),'f6600001-0000-4000-8000-000000000001'::uuid,'saved collaboration retains the structured artist reference');
select throws_ok($$select public.review_artist_profile('f6600004-0000-4000-8000-000000000001',3,'approve','')$$,'40001',null,'stale review cannot approve a newer draft');
select throws_ok($$select public.review_artist_profile('f6600004-0000-4000-8000-000000000001',5,'approve','')$$,'23514',null,'approval refuses an unpublished private photo');
select lives_ok($$update public.media_assets set is_public=true,bucket='media-public' where id='f6600003-0000-4000-8000-000000000001'$$,'authorized staff can publish the approved photo');
select lives_ok($$select public.review_artist_profile('f6600004-0000-4000-8000-000000000001',5,'approve','Approved after correction.')$$,'publisher approves profile and portfolio atomically');
select is((select name from public.artists where id='f6600001-0000-4000-8000-000000000001'),'Changed artist','approval replaces the live name');
select is((select count(*)::integer from public.artist_works where id='f6600002-0000-4000-8000-000000000001'),0,'approval applies the requested removal');
select is((select is_approved from public.artist_works where id='f6600002-0000-4000-8000-000000000002'),true,'approval publishes the new work');

select set_config('request.jwt.claims','{"sub":"f6600000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}',true);
select is((select count(*)::integer from public.system_notifications),2,'artist receives a notification of approval');
select lives_ok($$update public.artist_profile_drafts set state='draft',public_consent=false,name='' where id='f6600004-0000-4000-8000-000000000001'$$,'owner can withdraw consent while saving an incomplete draft');
set local role anon;
select is((select count(*)::integer from public.artists where id='f6600001-0000-4000-8000-000000000001'),0,'withdrawing consent immediately hides the approved profile');
select is((select count(*)::integer from public.artist_works where artist_id='f6600001-0000-4000-8000-000000000001'),0,'withdrawing consent also hides the approved portfolio');
select throws_ok($$select * from public.system_notifications$$,'42501',null,'notifications are never public');
select * from finish();
rollback;

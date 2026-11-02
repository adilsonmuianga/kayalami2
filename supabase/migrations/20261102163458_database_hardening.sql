-- Additive foreign-key indexes only. Existing tested RLS policies remain unchanged.
create index if not exists artist_categories_category_id_lookup_idx on public.artist_categories(category_id);
create index if not exists artist_works_artist_id_lookup_idx on public.artist_works(artist_id);
create index if not exists artist_works_media_asset_id_lookup_idx on public.artist_works(media_asset_id);
create index if not exists artists_created_by_lookup_idx on public.artists(created_by);
create index if not exists artists_updated_by_lookup_idx on public.artists(updated_by);
create index if not exists audit_logs_actor_id_lookup_idx on public.audit_logs(actor_id);
create index if not exists content_revisions_created_by_lookup_idx on public.content_revisions(created_by);
create index if not exists event_artists_artist_id_lookup_idx on public.event_artists(artist_id);
create index if not exists events_created_by_lookup_idx on public.events(created_by);
create index if not exists events_updated_by_lookup_idx on public.events(updated_by);
create index if not exists galleries_created_by_lookup_idx on public.galleries(created_by);
create index if not exists galleries_updated_by_lookup_idx on public.galleries(updated_by);
create index if not exists gallery_items_media_asset_id_lookup_idx on public.gallery_items(media_asset_id);
create index if not exists navigation_items_parent_id_lookup_idx on public.navigation_items(parent_id);
create index if not exists opportunities_created_by_lookup_idx on public.opportunities(created_by);
create index if not exists opportunities_updated_by_lookup_idx on public.opportunities(updated_by);
create index if not exists page_revisions_created_by_lookup_idx on public.page_revisions(created_by);
create index if not exists page_revisions_page_id_lookup_idx on public.page_revisions(page_id);
create index if not exists pages_created_by_lookup_idx on public.pages(created_by);
create index if not exists pages_updated_by_lookup_idx on public.pages(updated_by);
create index if not exists partners_media_asset_id_lookup_idx on public.partners(media_asset_id);
create index if not exists post_category_assignments_category_id_lookup_idx on public.post_category_assignments(category_id);
create index if not exists posts_created_by_lookup_idx on public.posts(created_by);
create index if not exists posts_updated_by_lookup_idx on public.posts(updated_by);
create index if not exists project_artists_artist_id_lookup_idx on public.project_artists(artist_id);
create index if not exists projects_created_by_lookup_idx on public.projects(created_by);
create index if not exists projects_updated_by_lookup_idx on public.projects(updated_by);
create index if not exists role_permissions_permission_id_lookup_idx on public.role_permissions(permission_id);
create index if not exists site_settings_updated_by_lookup_idx on public.site_settings(updated_by);
create index if not exists system_notifications_user_id_lookup_idx on public.system_notifications(user_id);
create index if not exists user_roles_granted_by_lookup_idx on public.user_roles(granted_by);

-- Explicit deny is equivalent to the previous default-deny behavior.
create policy deny_direct_rate_limit_access on private.contact_rate_limits for all to anon,authenticated using(false) with check(false);

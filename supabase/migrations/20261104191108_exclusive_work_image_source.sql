-- Enforce one source on new writes without deleting or rewriting legacy works.
-- Existing dual-source rows can be corrected through the exclusive form.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.artist_works'::regclass
      and conname = 'artist_works_one_image_source'
  ) then
    alter table public.artist_works
      add constraint artist_works_one_image_source
      check (media_asset_id is null or nullif(btrim(external_url), '') is null)
      not valid;
  end if;
end $$;

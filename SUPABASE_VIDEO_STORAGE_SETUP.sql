-- Run once in Supabase SQL Editor to enable admin-only video uploads.
-- Public read is enabled so the in-app HTML5 player can stream authorised videos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'novocain-videos',
  'novocain-videos',
  true,
  524288000,
  array['video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public NOVOCAIN video playback" on storage.objects;
create policy "Public NOVOCAIN video playback"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'novocain-videos');

drop policy if exists "Admins upload NOVOCAIN videos" on storage.objects;
create policy "Admins upload NOVOCAIN videos"
on storage.objects for insert
to authenticated
with check (bucket_id = 'novocain-videos' and (select public.is_admin()));

drop policy if exists "Admins update NOVOCAIN videos" on storage.objects;
create policy "Admins update NOVOCAIN videos"
on storage.objects for update
to authenticated
using (bucket_id = 'novocain-videos' and (select public.is_admin()))
with check (bucket_id = 'novocain-videos' and (select public.is_admin()));

drop policy if exists "Admins delete NOVOCAIN videos" on storage.objects;
create policy "Admins delete NOVOCAIN videos"
on storage.objects for delete
to authenticated
using (bucket_id = 'novocain-videos' and (select public.is_admin()));

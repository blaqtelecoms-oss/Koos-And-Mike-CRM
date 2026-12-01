-- WhatsApp media: voice notes, photos, videos and documents sent from the inbox.
-- Meta downloads the file from a public URL, so the bucket is public like
-- 'social-media'; the message row links the stored file.

alter table public.whatsapp_messages
  add column if not exists media_url text,
  add column if not exists media_type text,
  add column if not exists media_mime text,
  add column if not exists media_name text;

insert into storage.buckets (id, name, public)
values ('whatsapp-media', 'whatsapp-media', true)
on conflict (id) do nothing;

drop policy if exists "public read whatsapp media" on storage.objects;
create policy "public read whatsapp media" on storage.objects
  for select to anon using (bucket_id = 'whatsapp-media');

drop policy if exists "auth read whatsapp media" on storage.objects;
create policy "auth read whatsapp media" on storage.objects
  for select to authenticated using (bucket_id = 'whatsapp-media');

drop policy if exists "auth write whatsapp media" on storage.objects;
create policy "auth write whatsapp media" on storage.objects
  for insert to authenticated with check (bucket_id = 'whatsapp-media');

drop policy if exists "auth update whatsapp media" on storage.objects;
create policy "auth update whatsapp media" on storage.objects
  for update to authenticated using (bucket_id = 'whatsapp-media');

drop policy if exists "auth delete whatsapp media" on storage.objects;
create policy "auth delete whatsapp media" on storage.objects
  for delete to authenticated using (bucket_id = 'whatsapp-media');

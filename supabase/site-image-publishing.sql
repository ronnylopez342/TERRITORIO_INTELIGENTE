-- Run once in the Supabase SQL editor for the project used by the site.
-- Public visitors can read the photo bucket; only the Vercel server uses the
-- service-role key to upload files and update the private override table.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ti-site-images',
  'ti-site-images',
  true,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.site_image_overrides (
  id text primary key check (id ~ '^img-[a-f0-9]{16}$'),
  storage_path text not null check (storage_path ~ '^images/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  updated_at timestamptz not null default now()
);

alter table public.site_image_overrides enable row level security;
revoke all on public.site_image_overrides from anon, authenticated;
grant select, insert, update, delete on public.site_image_overrides to service_role;

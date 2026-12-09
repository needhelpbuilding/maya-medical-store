-- Maya Medical Store: product images for the price list cards.
-- Run after 20261209000000_init.sql.
--
-- * products.image_path: optional, "<product id>/<random>.(jpg|png|webp)".
-- * Bucket "product-images": public to view by URL, cannot be listed,
--   upload / replace / delete by admins only, 2 MB, JPEG / PNG / WebP.

alter table public.products
  add column if not exists image_path text
    check (image_path is null or image_path ~ '^[0-9a-f-]{36}/[0-9a-z-]{1,64}\.(jpg|png|webp)$');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "admins read product images" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin()));
create policy "admins upload product images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select private.is_admin()));
create policy "admins update product images" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin()))
  with check (bucket_id = 'product-images' and (select private.is_admin()));
create policy "admins delete product images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin()));

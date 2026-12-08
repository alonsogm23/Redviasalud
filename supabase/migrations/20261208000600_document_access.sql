drop policy agreement_object_read on storage.objects;
create policy agreement_object_read on storage.objects for select to authenticated using (
  bucket_id = 'agreements' and (
    ((select private.is_staff()) and private.agreement_access(private.storage_agreement(name))) or
    exists (
      select 1 from public.agreement_documents d
      where d.object_path = storage.objects.name and private.agreement_access(d.agreement_id)
    )
  )
);

drop policy agreement_orphan_remove on storage.objects;
create policy agreement_orphan_remove on storage.objects for delete to authenticated using (
  bucket_id = 'agreements' and (select private.is_staff()) and owner_id = (select auth.uid())::text
  and not exists (select 1 from public.agreement_documents d where d.object_path = storage.objects.name)
);

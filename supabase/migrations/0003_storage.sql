-- =============================================================================
-- 0003_storage.sql
-- 録音音声用 Storage バケットと、テナント分離されたアクセスポリシー。
--
-- オブジェクトパス規約: {org_id}/{staff_id}/{recording_id}.{ext}
--   先頭セグメント（org_id）でテナントを判定する。
-- =============================================================================

-- プライベートバケット作成（冪等）
insert into storage.buckets (id, name, public)
values ('recordings', 'recordings', false)
on conflict (id) do nothing;

-- 既存ポリシーの再作成に備えて削除（冪等運用のため）
drop policy if exists "recordings_read"   on storage.objects;
drop policy if exists "recordings_insert" on storage.objects;
drop policy if exists "recordings_update" on storage.objects;
drop policy if exists "recordings_delete" on storage.objects;

-- 読み取り: 自店舗のオブジェクトのみ。スタッフは自分のフォルダのみ、管理者は店舗内全体。
create policy "recordings_read" on storage.objects
  for select using (
    bucket_id = 'recordings'
    and (storage.foldername(name))[1] = public.current_org_id()::text
    and (
      public.is_admin()
      or (storage.foldername(name))[2] = auth.uid()::text
    )
  );

-- アップロード: 自店舗・自分のフォルダ（管理者は店舗内どこでも）
create policy "recordings_insert" on storage.objects
  for insert with check (
    bucket_id = 'recordings'
    and (storage.foldername(name))[1] = public.current_org_id()::text
    and (
      public.is_admin()
      or (storage.foldername(name))[2] = auth.uid()::text
    )
  );

create policy "recordings_update" on storage.objects
  for update using (
    bucket_id = 'recordings'
    and (storage.foldername(name))[1] = public.current_org_id()::text
    and (
      public.is_admin()
      or (storage.foldername(name))[2] = auth.uid()::text
    )
  );

create policy "recordings_delete" on storage.objects
  for delete using (
    bucket_id = 'recordings'
    and (storage.foldername(name))[1] = public.current_org_id()::text
    and (
      public.is_admin()
      or (storage.foldername(name))[2] = auth.uid()::text
    )
  );

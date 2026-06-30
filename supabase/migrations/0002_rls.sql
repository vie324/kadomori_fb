-- =============================================================================
-- 0002_rls.sql
-- Row Level Security によるテナント（店舗）分離とロールベースアクセス制御
--
-- 方針:
--   * 全テーブルに org_id を持たせ、現在ユーザーの org_id と一致する行のみ可視。
--   * org_id / role はヘルパ関数で public.users から取得する（SECURITY DEFINER で
--     users テーブルへの RLS 再帰を回避）。
--   * カスタム JWT クレーム（auth.jwt() ->> 'org_id'）を使う構成も可能だが、
--     アクセストークンフックの設定が必要なため、本番ではヘルパ関数方式を既定とする。
-- =============================================================================

-- -----------------------------------------------------------------------------
-- ヘルパ関数（SECURITY DEFINER）
-- -----------------------------------------------------------------------------
create or replace function public.current_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select org_id from public.users where id = auth.uid();
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role::text from public.users where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role in ('admin', 'owner') from public.users where id = auth.uid()),
    false
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role = 'owner' from public.users where id = auth.uid()),
    false
  );
$$;

-- -----------------------------------------------------------------------------
-- RLS 有効化
-- -----------------------------------------------------------------------------
alter table public.organizations          enable row level security;
alter table public.users                  enable row level security;
alter table public.evaluation_criteria    enable row level security;
alter table public.criteria_items         enable row level security;
alter table public.talk_references        enable row level security;
alter table public.recordings             enable row level security;
alter table public.transcripts            enable row level security;
alter table public.evaluations            enable row level security;
alter table public.evaluation_item_scores enable row level security;

-- -----------------------------------------------------------------------------
-- organizations
--   自店舗のみ閲覧可。更新はオーナーのみ。
-- -----------------------------------------------------------------------------
create policy org_select on public.organizations
  for select using (id = public.current_org_id());

create policy org_update on public.organizations
  for update using (id = public.current_org_id() and public.is_owner())
  with check (id = public.current_org_id() and public.is_owner());

-- -----------------------------------------------------------------------------
-- users
--   自店舗のメンバーを閲覧可。自分の行は更新可。管理者/オーナーは店舗内ユーザー管理可。
-- -----------------------------------------------------------------------------
create policy users_select on public.users
  for select using (org_id = public.current_org_id());

create policy users_update_self on public.users
  for update using (id = auth.uid())
  with check (id = auth.uid() and org_id = public.current_org_id());

create policy users_admin_manage on public.users
  for all using (org_id = public.current_org_id() and public.is_owner())
  with check (org_id = public.current_org_id() and public.is_owner());

-- -----------------------------------------------------------------------------
-- evaluation_criteria / criteria_items / talk_references
--   閲覧は店舗内全員。作成・編集・削除は管理者以上。
-- -----------------------------------------------------------------------------
create policy criteria_select on public.evaluation_criteria
  for select using (org_id = public.current_org_id());
create policy criteria_admin_write on public.evaluation_criteria
  for all using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

create policy criteria_items_select on public.criteria_items
  for select using (org_id = public.current_org_id());
create policy criteria_items_admin_write on public.criteria_items
  for all using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

create policy talk_refs_select on public.talk_references
  for select using (org_id = public.current_org_id());
create policy talk_refs_admin_write on public.talk_references
  for all using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

-- -----------------------------------------------------------------------------
-- recordings
--   スタッフは自分の録音のみ。管理者以上は店舗内すべて。
-- -----------------------------------------------------------------------------
create policy recordings_select on public.recordings
  for select using (
    org_id = public.current_org_id()
    and (public.is_admin() or staff_id = auth.uid())
  );

create policy recordings_insert on public.recordings
  for insert with check (
    org_id = public.current_org_id()
    and (public.is_admin() or staff_id = auth.uid())
  );

create policy recordings_update on public.recordings
  for update using (
    org_id = public.current_org_id()
    and (public.is_admin() or staff_id = auth.uid())
  )
  with check (org_id = public.current_org_id());

create policy recordings_delete on public.recordings
  for delete using (
    org_id = public.current_org_id()
    and (public.is_admin() or staff_id = auth.uid())
  );

-- -----------------------------------------------------------------------------
-- transcripts
--   閲覧はひも付く録音の可視性に従う。編集は管理者以上。
-- -----------------------------------------------------------------------------
create policy transcripts_select on public.transcripts
  for select using (
    org_id = public.current_org_id()
    and exists (
      select 1 from public.recordings r
      where r.id = transcripts.recording_id
        and (public.is_admin() or r.staff_id = auth.uid())
    )
  );

create policy transcripts_admin_write on public.transcripts
  for all using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

-- -----------------------------------------------------------------------------
-- evaluations
--   スタッフは「自分の録音」かつ「承認済み」のみ閲覧可。
--   管理者以上は店舗内すべてを閲覧・編集可。
-- -----------------------------------------------------------------------------
create policy evaluations_select on public.evaluations
  for select using (
    org_id = public.current_org_id()
    and (
      public.is_admin()
      or (
        status = 'approved'
        and exists (
          select 1 from public.recordings r
          where r.id = evaluations.recording_id and r.staff_id = auth.uid()
        )
      )
    )
  );

create policy evaluations_admin_write on public.evaluations
  for all using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

-- -----------------------------------------------------------------------------
-- evaluation_item_scores
--   親 evaluation の可視性に従う。編集は管理者以上。
-- -----------------------------------------------------------------------------
create policy item_scores_select on public.evaluation_item_scores
  for select using (
    org_id = public.current_org_id()
    and exists (
      select 1 from public.evaluations e
      where e.id = evaluation_item_scores.evaluation_id
        and (
          public.is_admin()
          or (
            e.status = 'approved'
            and exists (
              select 1 from public.recordings r
              where r.id = e.recording_id and r.staff_id = auth.uid()
            )
          )
        )
    )
  );

create policy item_scores_admin_write on public.evaluation_item_scores
  for all using (org_id = public.current_org_id() and public.is_admin())
  with check (org_id = public.current_org_id() and public.is_admin());

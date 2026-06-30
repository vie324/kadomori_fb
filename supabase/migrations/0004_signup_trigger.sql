-- =============================================================================
-- 0004_signup_trigger.sql
-- 新規 auth.users 作成時に public.users プロフィール行を自動生成する。
--
-- サインアップ時のメタデータ（raw_user_meta_data）から org_id / role / name を読む。
--   * org_id が無い場合は何もしない（アプリ側でオンボーディング時に作成）。
--   * 最初のオーナー登録など、org を新規作成するフローはアプリの server action で
--     service-role クライアントを用いて行い、そこで org_id をメタデータに設定する。
-- =============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org_id uuid;
  v_role   text;
  v_name   text;
begin
  v_org_id := nullif(new.raw_user_meta_data ->> 'org_id', '')::uuid;
  v_role   := coalesce(nullif(new.raw_user_meta_data ->> 'role', ''), 'staff');
  v_name   := coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1));

  if v_org_id is not null then
    insert into public.users (id, org_id, role, name, email)
    values (new.id, v_org_id, v_role::user_role, v_name, new.email)
    on conflict (id) do update
      set org_id = excluded.org_id,
          role   = excluded.role,
          name   = excluded.name,
          email  = excluded.email;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

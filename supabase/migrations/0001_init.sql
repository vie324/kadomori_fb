-- =============================================================================
-- 0001_init.sql
-- 鍼灸整体院 トーク・カウンセリング評価システム
-- スキーマ定義（テーブル・型・インデックス・更新トリガ）
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- ENUM 型
-- -----------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('staff', 'admin', 'owner');
exception when duplicate_object then null; end $$;

do $$ begin
  create type criteria_type as enum ('counseling', 'talk');
exception when duplicate_object then null; end $$;

do $$ begin
  create type recording_status as enum ('uploaded', 'transcribing', 'transcribed', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type transcript_status as enum ('pending', 'processing', 'ready', 'edited', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type evaluation_status as enum ('ai_draft', 'admin_review', 'approved');
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- updated_at 自動更新トリガ関数
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- organizations（店舗 / テナント）
-- -----------------------------------------------------------------------------
create table if not exists public.organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger trg_organizations_updated
  before update on public.organizations
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- users（auth.users と連携するプロフィール）
-- -----------------------------------------------------------------------------
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  org_id      uuid not null references public.organizations(id) on delete cascade,
  role        user_role not null default 'staff',
  name        text not null default '',
  email       text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists idx_users_org on public.users(org_id);

create trigger trg_users_updated
  before update on public.users
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- evaluation_criteria（評価軸テンプレート）
--   type='counseling' … カウンセリング評価軸
--   type='talk'       … トーク評価軸（参考軸）
--   version でバージョン管理、is_active で有効版を表現
-- -----------------------------------------------------------------------------
create table if not exists public.evaluation_criteria (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations(id) on delete cascade,
  type         criteria_type not null,
  name         text not null,
  version      integer not null default 1,
  is_active    boolean not null default true,
  created_by   uuid references public.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_criteria_org on public.evaluation_criteria(org_id);
create index if not exists idx_criteria_org_type_active
  on public.evaluation_criteria(org_id, type, is_active);

create trigger trg_criteria_updated
  before update on public.evaluation_criteria
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- criteria_items（評価項目 / ルーブリック）
-- -----------------------------------------------------------------------------
create table if not exists public.criteria_items (
  id           uuid primary key default gen_random_uuid(),
  criteria_id  uuid not null references public.evaluation_criteria(id) on delete cascade,
  org_id       uuid not null references public.organizations(id) on delete cascade,
  label        text not null,
  description  text not null default '',   -- ルーブリック（評価基準）
  max_score    integer not null default 5,
  weight       numeric not null default 1.0,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_criteria_items_criteria on public.criteria_items(criteria_id);
create index if not exists idx_criteria_items_org on public.criteria_items(org_id);

create trigger trg_criteria_items_updated
  before update on public.criteria_items
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- talk_references（トーク参考軸）
--   理想の流れ・模範スクリプト・キーフレーズ・NGワードを保持し、
--   AI 評価プロンプトへ動的に注入する。
-- -----------------------------------------------------------------------------
create table if not exists public.talk_references (
  id           uuid primary key default gen_random_uuid(),
  criteria_id  uuid not null unique references public.evaluation_criteria(id) on delete cascade,
  org_id       uuid not null references public.organizations(id) on delete cascade,
  ideal_flow   text not null default '',
  model_script text not null default '',
  key_phrases  jsonb not null default '[]'::jsonb,  -- 文字列配列
  ng_words     jsonb not null default '[]'::jsonb,  -- 文字列配列
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_talk_refs_criteria on public.talk_references(criteria_id);
create index if not exists idx_talk_refs_org on public.talk_references(org_id);

create trigger trg_talk_refs_updated
  before update on public.talk_references
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- recordings（録音）
-- -----------------------------------------------------------------------------
create table if not exists public.recordings (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations(id) on delete cascade,
  staff_id     uuid not null references public.users(id) on delete cascade,
  type         criteria_type not null,
  title        text not null default '',
  audio_path   text not null,              -- Storage 内のオブジェクトパス
  status       recording_status not null default 'uploaded',
  error        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_recordings_org on public.recordings(org_id);
create index if not exists idx_recordings_staff on public.recordings(staff_id);

create trigger trg_recordings_updated
  before update on public.recordings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- transcripts（文字起こし）
--   raw_text     … Whisper の生出力
--   edited_text  … 管理者が手動修正したテキスト
--   speaker_labels … 話者ラベル（カウンセラー/患者）の手動付与結果
-- -----------------------------------------------------------------------------
create table if not exists public.transcripts (
  id             uuid primary key default gen_random_uuid(),
  recording_id   uuid not null unique references public.recordings(id) on delete cascade,
  org_id         uuid not null references public.organizations(id) on delete cascade,
  raw_text       text not null default '',
  edited_text    text,
  speaker_labels jsonb not null default '[]'::jsonb,
  status         transcript_status not null default 'pending',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists idx_transcripts_org on public.transcripts(org_id);

create trigger trg_transcripts_updated
  before update on public.transcripts
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- evaluations（評価）
--   ai_feedback / admin_feedback はサマリ（全体所見など）を JSON で保持。
--   項目別は evaluation_item_scores に分解。
-- -----------------------------------------------------------------------------
create table if not exists public.evaluations (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations(id) on delete cascade,
  recording_id uuid not null references public.recordings(id) on delete cascade,
  criteria_id  uuid not null references public.evaluation_criteria(id) on delete restrict,
  status       evaluation_status not null default 'ai_draft',
  ai_feedback  jsonb not null default '{}'::jsonb,
  admin_feedback jsonb not null default '{}'::jsonb,
  total_score  numeric,
  reviewed_by  uuid references public.users(id) on delete set null,
  approved_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_evaluations_org on public.evaluations(org_id);
create index if not exists idx_evaluations_recording on public.evaluations(recording_id);
create index if not exists idx_evaluations_status on public.evaluations(org_id, status);

create trigger trg_evaluations_updated
  before update on public.evaluations
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- evaluation_item_scores（項目別スコア）
--   AI と管理者のスコア・コメントを並列で保持し差分を表現。
--   admin_action で AI 提案の採用/却下を記録。
-- -----------------------------------------------------------------------------
do $$ begin
  create type admin_action as enum ('pending', 'accepted', 'rejected', 'modified');
exception when duplicate_object then null; end $$;

create table if not exists public.evaluation_item_scores (
  id                uuid primary key default gen_random_uuid(),
  evaluation_id     uuid not null references public.evaluations(id) on delete cascade,
  org_id            uuid not null references public.organizations(id) on delete cascade,
  criteria_item_id  uuid not null references public.criteria_items(id) on delete cascade,
  ai_score          numeric,
  admin_score       numeric,
  ai_comment        text not null default '',
  admin_comment     text not null default '',
  ai_good_points    text not null default '',
  ai_improvement_points text not null default '',
  ai_suggested_script   text not null default '',
  admin_action      admin_action not null default 'pending',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists idx_item_scores_eval on public.evaluation_item_scores(evaluation_id);
create index if not exists idx_item_scores_org on public.evaluation_item_scores(org_id);

create trigger trg_item_scores_updated
  before update on public.evaluation_item_scores
  for each row execute function public.set_updated_at();

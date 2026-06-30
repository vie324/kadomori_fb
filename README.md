# 鍼灸整体院 トーク・カウンセリング評価システム

鍼灸整体院のスタッフが行う「初回カウンセリング」「施術中のトーク」を録音から文字起こしし、
**AIが一次フィードバック → 管理者が最終フィードバック** という流れでスタッフを育成する
SaaS型評価システムです。

## 技術スタック

- **フロントエンド**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **DB / 認証 / ストレージ**: Supabase (PostgreSQL + Auth + Storage、RLS でテナント分離)
- **文字起こし**: OpenAI Whisper API
- **AI一次フィードバック**: Anthropic Claude API（既定 `claude-sonnet-4-6`、構造化JSON出力）
- **ホスティング想定**: Vercel

## 主な機能

| ロール | できること |
|---|---|
| staff（スタッフ） | 自分の録音アップロード、自分の承認済み評価の閲覧・スコア推移 |
| admin（管理者） | 評価軸の作成/編集、全スタッフの評価閲覧、文字起こし修正、AI評価の修正・承認 |
| owner（オーナー） | admin権限 + 店舗・メンバー管理 |

1. **評価軸のカスタマイズ**: カウンセリング軸（項目・配点・ルーブリック・重み）と
   トーク軸（理想の流れ・模範スクリプト・キーフレーズ・NGワード）を店舗ごとに編集。
2. **録音アップロード & 文字起こし**: mp3/m4a/wav を Storage に保存 → Whisper で文字起こし →
   管理者が手動修正・話者ラベル付与。
3. **AI一次フィードバック**: 文字起こし＋評価軸を Claude に渡し、項目別スコア・良かった点・
   改善点・改善トーク例を構造化（JSON）で取得。**UI上で「下書き」と明示**。
4. **管理者による最終フィードバック**: AI評価を確認・上書き・採否記録し、承認するとスタッフへ公開。
5. **スタッフ向け結果画面**: 承認済みのみ閲覧、スコア推移グラフ。

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数

`.env.example` をコピーして `.env.local` を作成し、各値を設定します。

```bash
cp .env.example .env.local
```

| 変数 | 説明 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase プロジェクトの API 設定 |
| `SUPABASE_SERVICE_ROLE_KEY` | サーバー専用。サインアップ時のテナント作成等で使用（**公開厳禁**） |
| `SUPABASE_STORAGE_BUCKET` | 録音バケット名（既定 `recordings`） |
| `OPENAI_API_KEY` / `WHISPER_MODEL` | 文字起こし用（既定 `whisper-1`） |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | AI評価用（既定 `claude-sonnet-4-6`） |

### 3. データベースのマイグレーション

`supabase/migrations/` の SQL を順番に適用します。

- Supabase CLI を使う場合: `supabase db push`
- ダッシュボードの SQL Editor で実行する場合は `0001` → `0002` → `0003` → `0004` の順に貼り付け実行。

| ファイル | 内容 |
|---|---|
| `0001_init.sql` | テーブル・型・インデックス・更新トリガ |
| `0002_rls.sql` | RLS（テナント分離・ロール制御）とヘルパ関数 |
| `0003_storage.sql` | 録音用 Storage バケットとアクセスポリシー |
| `0004_signup_trigger.sql` | サインアップ時の `public.users` 自動生成トリガ |

### 4. 起動

```bash
npm run dev
```

`http://localhost:3000` を開き、「店舗の新規登録」からオーナーアカウントを作成してください。

## 使い方の流れ

1. オーナーが店舗登録 → 「メンバー管理」でスタッフ/管理者を追加。
2. 管理者が「評価軸の管理」でカウンセリング軸・トーク軸を作成。
3. スタッフ（または管理者）が録音をアップロード → 自動で文字起こし。
4. 管理者が文字起こしを修正・話者ラベル付与 → 「AI一次フィードバックを生成」。
5. 管理者が「評価レビュー」で各項目を確認・上書き → 承認。
6. スタッフは「評価結果」で承認済みのフィードバックとスコア推移を確認。

## アーキテクチャのポイント

- **テナント分離**: 全テーブルに `org_id` を持たせ、RLS で `org_id = current_org_id()` を強制。
  ヘルパ関数は `SECURITY DEFINER` で `public.users` を参照し、RLS 再帰を回避。
- **権限制御**: スタッフは自分の録音・承認済み評価のみ、管理者以上は店舗内全体を閲覧/編集。
- **AI出力の安全なパース**: Claude へ JSON スキーマ（`output_config.format`）を指定し、
  さらにコードフェンス混入や JSON 破損時のフォールバック解析を実装（`src/lib/ai/anthropic.ts`）。
- **AIプロンプトの動的構築**: DBの評価項目（ルーブリック・配点）とトーク参考軸を構造化して
  プロンプトに注入（`src/lib/ai/prompt.ts`）。

## ディレクトリ構成

```
supabase/migrations/      … スキーマ・RLS・Storage・トリガ
src/lib/                  … Supabaseクライアント / 認証 / AI(プロンプト・Claude・Whisper) / 型
src/components/           … UIコンポーネント（フォーム・チャート・バッジ等）
src/app/                  … App Router（認証ページ / (app)配下に認証必須ページ / api ルート）
  ├─ (app)/dashboard      … ダッシュボード
  ├─ (app)/recordings     … 録音一覧・アップロード・詳細（文字起こし編集）
  ├─ (app)/admin/criteria … 評価軸 CRUD（管理者）
  ├─ (app)/admin/evaluations … 評価レビュー・承認（管理者）
  ├─ (app)/admin/members  … メンバー管理（オーナー）
  └─ (app)/results        … スタッフ向け結果・スコア推移
  └─ api/                 … recordings / transcribe / evaluate / criteria / evaluations / users
```

## 注意事項

- 文字起こしジョブはアップロード後に同期的に実行する単純化版です。録音が長い場合は
  Supabase Edge Function やキューによる本格的な非同期化を検討してください。
- 話者分離は文字起こし後に手動でラベル付与する方式です（Whisper 単体は話者分離非対応）。
- `SUPABASE_SERVICE_ROLE_KEY` と各 API キーはサーバー側専用です。クライアントに露出させないこと。

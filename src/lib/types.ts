// アプリ全体で共有するドメイン型（DB スキーマと対応）

export type UserRole = "staff" | "admin" | "owner";
export type CriteriaType = "counseling" | "talk";
export type RecordingStatus =
  | "uploaded"
  | "transcribing"
  | "transcribed"
  | "failed";
export type TranscriptStatus =
  | "pending"
  | "processing"
  | "ready"
  | "edited"
  | "failed";
export type EvaluationStatus = "ai_draft" | "admin_review" | "approved";
export type AdminAction = "pending" | "accepted" | "rejected" | "modified";

export interface Organization {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface AppUser {
  id: string;
  org_id: string;
  role: UserRole;
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface EvaluationCriteria {
  id: string;
  org_id: string;
  type: CriteriaType;
  name: string;
  version: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CriteriaItem {
  id: string;
  criteria_id: string;
  org_id: string;
  label: string;
  description: string;
  max_score: number;
  weight: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TalkReference {
  id: string;
  criteria_id: string;
  org_id: string;
  ideal_flow: string;
  model_script: string;
  key_phrases: string[];
  ng_words: string[];
  created_at: string;
  updated_at: string;
}

export interface Recording {
  id: string;
  org_id: string;
  staff_id: string;
  type: CriteriaType;
  title: string;
  audio_path: string;
  status: RecordingStatus;
  error: string | null;
  created_at: string;
  updated_at: string;
}

export interface SpeakerSegment {
  speaker: "counselor" | "patient" | "unknown";
  text: string;
}

export interface Transcript {
  id: string;
  recording_id: string;
  org_id: string;
  raw_text: string;
  edited_text: string | null;
  speaker_labels: SpeakerSegment[];
  status: TranscriptStatus;
  created_at: string;
  updated_at: string;
}

// AI / 管理者フィードバックのサマリ部分（evaluations.ai_feedback / admin_feedback）
export interface FeedbackSummary {
  overall_comment?: string;
  strengths?: string[];
  priorities?: string[];
}

export interface Evaluation {
  id: string;
  org_id: string;
  recording_id: string;
  criteria_id: string;
  status: EvaluationStatus;
  ai_feedback: FeedbackSummary;
  admin_feedback: FeedbackSummary;
  total_score: number | null;
  reviewed_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EvaluationItemScore {
  id: string;
  evaluation_id: string;
  org_id: string;
  criteria_item_id: string;
  ai_score: number | null;
  admin_score: number | null;
  ai_comment: string;
  admin_comment: string;
  ai_good_points: string;
  ai_improvement_points: string;
  ai_suggested_script: string;
  admin_action: AdminAction;
  created_at: string;
  updated_at: string;
}

// Claude から受け取る構造化出力の形（1 項目分）
export interface AiItemResult {
  criteria_item_id: string;
  score: number;
  good_points: string;
  improvement_points: string;
  suggested_script: string;
}

export interface AiEvaluationResult {
  overall_comment: string;
  strengths: string[];
  priorities: string[];
  items: AiItemResult[];
}

/**
 * frontend/src/types/verity.ts
 * TypeScript contracts mirroring src/schemas.py frozen models 1:1,
 * plus forensic API response structures.
 */

export type EntityType = "person" | "phone" | "place" | "date" | "amount" | "org";
export type ContradictionType = "date" | "alibi" | "amount" | "other";
export type AnswerStatus = "answered" | "not_found";

export interface Citation {
  doc_id: string;
  page: number;
  quote: string;
}

export interface Chunk {
  chunk_id: string;
  doc_id: string;
  page: number;
  text: string;
}

export interface Entity {
  entity_id: string;
  type: EntityType;
  value: string;
  citations: Citation[];
}

export interface Event {
  event_id: string;
  date: string | null;
  description: string;
  entity_ids: string[];
  citations: Citation[];
}

export interface Contradiction {
  contradiction_id: string;
  type: ContradictionType;
  statement_a: Citation;
  statement_b: Citation;
  explanation: string;
  verified: boolean | null;
  pass1_candidate?: boolean;
  verdict_reason?: string;
}

export interface Answer {
  answer: string;
  status: AnswerStatus;
  citations: Citation[];
}

export interface QARecord {
  id?: number;
  case_id?: string;
  question: string;
  answer: string;
  status: AnswerStatus;
  citations: Citation[];
  timestamp?: string;
}

export interface EvalMetricSet {
  precision: number;
  recall: number;
  f1: number;
}

export interface CaseSummary {
  case_id: string;
  name: string;
  description: string;
  created_at?: string;
  document_count: number;
  chunk_count?: number;
  documents?: {
    doc_id: string;
    filename: string;
    title?: string;
    page_count?: number;
  }[];
  entity_count: number;
  event_count: number;
  verified_contradictions: number;
  pruned_contradictions: number;
  eval_metrics?: {
    extraction?: {
      v1: EvalMetricSet;
      v2: EvalMetricSet;
      v3: EvalMetricSet;
    };
    contradictions?: {
      p1_candidates: number;
      p2_verified: number;
      precision: number;
      recall: number;
    };
    qa?: {
      total: number;
      correct_answers: number;
      correct_rejections: number;
      accuracy: number;
    };
  };
}

export interface TimelineResponse {
  case_id: string;
  cot_reasoning: string;
  events: Event[];
}

export interface ContradictionsResponse {
  case_id: string;
  verified_contradictions: Contradiction[];
  pruned_candidates: Contradiction[];
}

export interface GraphNode {
  id: string;
  label: string;
  type: EntityType;
  color: string;
  citations: Citation[];
}

export interface GraphEdge {
  source: string;
  target: string;
  label: string;
  relation?: string;
  weight?: number;
  citations: Citation[];
}

export interface GraphResponse {
  case_id: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface EntityNeighbor {
  id: string;
  label: string;
  type: EntityType;
  color: string;
  relation: string;
  edge_label: string;
  weight: number;
}

export interface EntityChunk {
  chunk_id: string;
  doc_id: string;
  page: number;
  text: string;
}

export interface EntityDetailResponse {
  entity: {
    entity_id: string;
    id: string;
    label: string;
    type: EntityType;
    color: string;
    citations: Citation[];
  };
  neighbors: EntityNeighbor[];
  chunks: EntityChunk[];
  citations: Citation[];
}

export interface DocumentPageResponse {
  doc_id: string;
  page: number;
  filename: string;
  text: string;
  full_text?: string;
  chunk_id: string;
  chunk_count?: number;
  chunks?: any[];
  highlight?: string | null;
  highlight_span: {
    start: number;
    end: number;
    matched_text: string;
    exact_match: boolean;
  } | null;
}

export interface ActiveEvidenceFocus {
  docId: string | null;
  page: number | null;
  highlightQuote: string | null;
  selectedEntityId: string | null;
}

export interface CaseItem {
  case_id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface UploadResponse {
  message: string;
  case_id: string;
  documents: {
    doc_id: string;
    filename: string;
    chunk_count: number;
  }[];
  total_chunks: number;
}

export type WorkspaceMode = "notebook" | "brief";

export interface StageExecutionInfo {
  stage: number;
  name: string;
  status: "READY" | "RUNNING" | "VERIFIED" | "STALE" | "ERROR";
  latency_ms?: number;
  chunk_count?: number;
  entity_count?: number;
  event_count?: number;
  clash_count?: number;
  prompt_version?: string;
  error?: string;
}

export interface EvidenceCell {
  id: string;
  question: string;
  answer: string;
  status: AnswerStatus;
  citations: Citation[];
  timestamp: string;
  isPinned: boolean;
  latencyMs?: number;
  createdAt?: string;
}

export interface PipelineRunResponse {
  message: string;
  case_id: string;
  summary: CaseSummary;
  stages?: StageExecutionInfo[];
}

/**
 * frontend/src/services/api.ts
 * Type-safe API client for Verity Forensic Intelligence Backend.
 * Seamlessly resolves between http://127.0.0.1:8000 and http://localhost:8000 with clear diagnostics.
 */

import {
  CaseSummary,
  TimelineResponse,
  ContradictionsResponse,
  GraphResponse,
  EntityDetailResponse,
  DocumentPageResponse,
  Entity,
  Answer,
  QARecord,
  CaseItem,
  UploadResponse,
  PipelineRunResponse,
} from "../types/verity";

const ENV_URL = ((import.meta as any).env?.VITE_API_URL || "").trim().replace(/\/$/, "");
const IS_BROWSER = typeof window !== "undefined" && Boolean(window.location?.origin);
const IS_LOCAL_HOST =
  IS_BROWSER &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

const CANDIDATE_HOSTS: string[] = [
  ENV_URL,
  IS_BROWSER && !IS_LOCAL_HOST ? window.location.origin : "",
  "http://127.0.0.1:8000",
  "http://localhost:8000",
].filter(Boolean) as string[];

let activeBaseHost =
  ENV_URL || (IS_BROWSER && !IS_LOCAL_HOST ? window.location.origin : "http://127.0.0.1:8000");

export function getActiveHost(): string {
  return activeBaseHost;
}

export function getApiBase(): string {
  // Use explicit external API URL when configured (e.g. Render/Railway backend + Vercel frontend)
  if (ENV_URL) {
    return `${ENV_URL}/api`;
  }
  // In browser (Vercel full-stack serverless /api or Vite dev proxy), relative '/api' is same-origin
  if (IS_BROWSER) {
    return "/api";
  }
  return `${activeBaseHost.replace(/\/$/, "")}/api`;
}

export async function checkBackendHealth(): Promise<boolean> {
  // Check same-origin or configured VITE_API_URL first (works cleanly on Vercel and via Vite proxy)
  try {
    const res = await fetch(`${getApiBase()}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      if (ENV_URL) {
        activeBaseHost = ENV_URL;
      } else if (IS_BROWSER && !IS_LOCAL_HOST) {
        activeBaseHost = window.location.origin;
      }
      return true;
    }
  } catch {
    // Fallback to candidate local hosts during dev
  }

  if (!IS_LOCAL_HOST && ENV_URL) {
    return false;
  }

  for (const host of CANDIDATE_HOSTS) {
    try {
      const res = await fetch(`${host.replace(/\/$/, "")}/api/health`, {
        method: "GET",
        signal: AbortSignal.timeout(1500),
      });
      if (res.ok) {
        activeBaseHost = host;
        return true;
      }
    } catch {
      // try next
    }
  }
  return false;
}

export class BackendOfflineError extends Error {
  public originalMessage?: string;
  public url?: string;
  public method?: string;

  constructor(host: string, originalMessage?: string, url?: string, method?: string) {
    const detail = originalMessage ? ` (${originalMessage})` : "";
    const endpoint = url ? ` [${method || "GET"} ${url}]` : "";
    super(
      `Cannot connect to backend (${host})${endpoint}${detail}. Please confirm FastAPI server is running with 'uvicorn src.api:app --reload --port 8000'.`
    );
    this.name = "BackendOfflineError";
    this.originalMessage = originalMessage;
    this.url = url;
    this.method = method;
  }
}

export function isConnectionError(err: unknown): boolean {
  if (err instanceof BackendOfflineError) return true;
  if (!(err instanceof Error)) return false;
  if (err.name === "AbortError" || err.name === "TimeoutError") return false;
  const msg = err.message.toLowerCase();
  return (
    err instanceof TypeError ||
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("load failed") ||
    msg.includes("err_connection_refused") ||
    msg.includes("cannot connect to backend")
  );
}

async function safeFetch(url: string, init?: RequestInit): Promise<Response> {
  const method = init?.method || "GET";
  try {
    return await fetch(url, init);
  } catch (err: any) {
    const errMsg = err?.message || String(err || "Fetch failed");
    console.error(`Fetch exception on [${method} ${url}]:`, err);

    if (err?.name === "AbortError" || err?.name === "TimeoutError") {
      throw new Error(`Request timed out (${method} ${url}): The server took too long to respond.`);
    }

    // For upload requests (POST /upload), preserve exact underlying failure reason instead of masking as offline
    if (url.includes("/upload") || method === "POST") {
      throw new Error(`Upload network error (${method} ${url}): ${errMsg}`);
    }

    if (isConnectionError(err)) {
      throw new BackendOfflineError(activeBaseHost, errMsg, url, method);
    }
    throw err instanceof Error ? err : new Error(`Request failed (${method} ${url}): ${errMsg}`);
  }
}

async function throwIfNotOk(res: Response, action: string): Promise<void> {
  if (res.ok) return;
  let detail = res.statusText || "Request failed";
  try {
    const body = await res.json();
    if (body?.detail) {
      detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } else if (body?.message) {
      detail = body.message;
    }
  } catch {
    // Fallback to statusText if body is not JSON
  }
  throw new Error(`${action} (HTTP ${res.status}): ${detail}`);
}

export async function fetchAllCases(): Promise<CaseItem[]> {
  const res = await safeFetch(`${getApiBase()}/cases`);
  await throwIfNotOk(res, "Failed to fetch cases");
  const data = await res.json();
  return data.cases || [];
}

export async function createNewCase(
  caseId: string,
  name: string,
  description: string = ""
): Promise<any> {
  const res = await safeFetch(`${getApiBase()}/cases`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ case_id: caseId, name, description }),
  });
  await throwIfNotOk(res, "Failed to create case");
  return res.json();
}

export async function uploadCasePDFs(caseId: string, files: File[]): Promise<UploadResponse> {
  const formData = new FormData();
  for (const file of files) {
    try {
      // Read into an in-memory Blob so Chromium's network service never hits net::ERR_FAILED on OS/OneDrive file handles
      const buffer = await file.arrayBuffer();
      const blob = new Blob([buffer], { type: file.type || "application/pdf" });
      formData.append("files", blob, file.name);
    } catch (readErr: any) {
      throw new Error(
        `Browser could not read '${file.name}' (${readErr?.message || readErr}). Close any app holding the file, ensure it is downloaded locally (not OneDrive cloud-only), or open http://localhost:5173 in Chrome/Edge.`
      );
    }
  }

  // Provide 120s timeout for large multi-megabyte PDF upload and text chunking
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120_000);

  try {
    const res = await safeFetch(`${getApiBase()}/cases/${caseId}/upload`, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });
    await throwIfNotOk(res, "Failed to upload documents");
    return res.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function loadSampleBlackwoodHeist(caseId: string = "blackwood-heist"): Promise<any> {
  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/load-sample`, {
    method: "POST",
  });
  await throwIfNotOk(res, "Failed to load sample");
  return res.json();
}

export async function fetchCaseSummary(caseId: string = "blackwood-heist"): Promise<CaseSummary> {
  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/summary`);
  await throwIfNotOk(res, "Failed to fetch summary");
  return res.json();
}

export async function fetchEntities(caseId: string = "blackwood-heist"): Promise<Entity[]> {
  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/entities`);
  await throwIfNotOk(res, "Failed to fetch entities");
  return res.json();
}

export async function fetchTimeline(caseId: string = "blackwood-heist"): Promise<TimelineResponse> {
  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/timeline`);
  await throwIfNotOk(res, "Failed to fetch timeline");
  return res.json();
}

export async function fetchContradictions(caseId: string = "blackwood-heist"): Promise<ContradictionsResponse> {
  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/contradictions`);
  await throwIfNotOk(res, "Failed to fetch contradictions");
  return res.json();
}

export async function fetchKnowledgeGraph(caseId: string = "blackwood-heist"): Promise<GraphResponse> {
  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/graph`);
  await throwIfNotOk(res, "Failed to fetch graph");
  return res.json();
}

export async function fetchEntityDetail(
  caseId: string = "blackwood-heist",
  entityId: string
): Promise<EntityDetailResponse> {
  const res = await safeFetch(
    `${getApiBase()}/cases/${caseId}/entities/${encodeURIComponent(entityId)}`
  );
  await throwIfNotOk(res, "Failed to fetch entity details");
  return res.json();
}

export async function askForensicQuestion(
  caseId: string = "blackwood-heist",
  question: string
): Promise<Answer & { latency_ms?: number }> {
  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/qa`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  await throwIfNotOk(res, "Failed to ask question");
  return res.json();
}

export async function fetchQAHistory(caseId: string = "blackwood-heist"): Promise<QARecord[]> {
  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/qa/history`);
  await throwIfNotOk(res, "Failed to fetch QA history");
  return res.json();
}

export async function fetchDocumentPage(
  caseId: string = "blackwood-heist",
  docId: string,
  page: number,
  highlight?: string
): Promise<DocumentPageResponse> {
  const params = highlight ? `?highlight=${encodeURIComponent(highlight)}` : "";
  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/documents/${docId}/page/${page}${params}`);
  await throwIfNotOk(res, "Failed to fetch document page");
  return res.json();
}

export async function runPipeline(
  caseId: string = "blackwood-heist",
  optionsOrVersion?: { prompt_version?: string; stage?: number } | string,
  maybeStage?: number
): Promise<PipelineRunResponse> {
  let prompt_version = "v3";
  let stage: number | undefined = undefined;

  if (typeof optionsOrVersion === "object" && optionsOrVersion !== null) {
    if (optionsOrVersion.prompt_version) prompt_version = optionsOrVersion.prompt_version;
    if (optionsOrVersion.stage !== undefined) stage = optionsOrVersion.stage;
  } else if (typeof optionsOrVersion === "string") {
    prompt_version = optionsOrVersion;
    stage = maybeStage;
  }

  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt_version, stage }),
  });
  await throwIfNotOk(res, "Failed to run pipeline");
  return res.json();
}

export interface LLMStatus {
  provider: "gemini" | "ollama" | "openai" | "mock" | string;
  model: string;
  mock_active: boolean;
  gemini_configured: boolean;
  openai_configured: boolean;
  ollama_available: boolean;
  ollama_base_url: string;
  ollama_model: string;
}

export async function fetchLLMStatus(): Promise<LLMStatus> {
  const res = await safeFetch(`${getApiBase()}/llm/status`);
  await throwIfNotOk(res, "Failed to fetch LLM provider status");
  return res.json();
}

export async function setLLMProvider(
  provider: string,
  model?: string
): Promise<{ message: string; status: LLMStatus }> {
  const res = await safeFetch(`${getApiBase()}/llm/provider`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provider, model }),
  });
  await throwIfNotOk(res, "Failed to update LLM provider");
  return res.json();
}

export async function fetchDossierReport(caseId: string = "blackwood-heist"): Promise<string> {
  const res = await safeFetch(`${getApiBase()}/cases/${caseId}/report`);
  await throwIfNotOk(res, "Failed to fetch dossier report");
  const data = await res.json();
  return data.dossier_markdown || data.markdown || "";
}

export function getDossierPrintUrl(caseId: string): string {
  return `${getApiBase()}/cases/${caseId}/report/print`;
}

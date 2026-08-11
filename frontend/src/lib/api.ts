import type {
  Clip,
  Moment,
  Profile,
  Project,
  ProjectStatusView,
  Usage,
  PlanLimits,
  SubtitleStyle,
  AspectRatio,
} from "../types";

const TOKEN_KEY = "clipforge_token";
const API_BASE = import.meta.env.VITE_API_URL ?? "";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/api${path}`, { ...options, headers });
  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json().catch(() => ({})) : {};

  if (!res.ok) {
    throw new ApiError(
      (data as { error?: string }).error || "Request failed.",
      res.status,
      (data as { details?: unknown }).details,
    );
  }
  return data as T;
}

export const api = {
  // Auth
  signup: (body: { email: string; password: string; name: string }) =>
    request<{ token: string; profile: Profile }>("/auth/signup", { method: "POST", body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; profile: Profile }>("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),
  me: () => request<{ profile: Profile }>("/auth/me"),
  updateProfile: (body: { name?: string; avatar_url?: string }) =>
    request<{ profile: Profile }>("/auth/me", { method: "PATCH", body: JSON.stringify(body) }),
  forgot: (email: string) =>
    request<{ message: string }>("/auth/forgot", { method: "POST", body: JSON.stringify({ email }) }),
  oauth: (body: { email: string; name?: string; avatar_url?: string }) =>
    request<{ token: string; profile: Profile }>("/auth/oauth", { method: "POST", body: JSON.stringify(body) }),

  // Projects
  listProjects: () => request<{ projects: Project[] }>("/projects"),
  getProject: (id: string) => request<{ project: Project }>(`/projects/${id}`),
  createProject: (body: { source_url?: string; source_type: "youtube" | "upload"; title?: string; count?: number }) =>
    request<{ project: Project }>("/projects", { method: "POST", body: JSON.stringify(body) }),
  uploadProject: (form: FormData) =>
    request<{ project: Project }>("/projects/upload", { method: "POST", body: form }),
  projectStatus: (id: string) => request<ProjectStatusView>(`/projects/${id}/status`),
  projectMoments: (id: string) => request<{ moments: Moment[] }>(`/projects/${id}/moments`),
  projectClips: (id: string) => request<{ clips: Clip[] }>(`/projects/${id}/clips`),
  selectMoments: (id: string, ids: string[]) =>
    request<{ ok: true }>(`/projects/${id}/moments/select`, { method: "POST", body: JSON.stringify({ ids }) }),
  generate: (id: string) =>
    request<{ message: string }>(`/projects/${id}/generate`, { method: "POST" }),
  retryProject: (id: string) =>
    request<{ message: string }>(`/projects/${id}/retry`, { method: "POST" }),
  deleteProject: (id: string) => request<{ ok: true }>(`/projects/${id}`, { method: "DELETE" }),

  // Clips
  getClip: (id: string) => request<{ clip: Clip }>(`/clips/${id}`),
  renderClip: (
    id: string,
    body: { subtitle_style?: SubtitleStyle; aspect_ratio?: AspectRatio; title?: string; hook?: string; trimStart?: number; trimEnd?: number; captionText?: string },
  ) => request<{ clip: Clip }>(`/clips/${id}/render`, { method: "POST", body: JSON.stringify(body) }),
  retryClip: (id: string) => request<{ clip: Clip }>(`/clips/${id}/retry`, { method: "POST" }),
  clipHooks: (id: string) =>
    request<{ hooks: string[]; titles: string[]; description: string; hashtags: string[] }>(`/clips/${id}/hooks`, { method: "POST" }),

  // Usage
  usage: () => request<{ usage: Usage; limits: PlanLimits; plan: string }>("/usage"),

  // Misc
  health: () => request<Record<string, unknown>>("/health"),
};

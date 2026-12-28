import type { AttendanceRecord, PayrollRules, PayrollSummary } from "@shared/types";

/** 后端 origin；空字符串表示同源（Vite 开发代理 / 同域部署） */
export const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      credentials: "include",
      ...init,
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(0, "无法连接服务器，请检查网络");
  }

  if (res.status === 204) return undefined as T;

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // 非 JSON 响应
  }

  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data
        ? String((data as { error: unknown }).error)
        : `请求失败（${res.status}）`;
    throw new ApiError(res.status, message);
  }
  return data as T;
}

export interface RecordInputPayload {
  checkIn: string | null;
  checkOut: string | null;
  note: string;
}

export interface BackupPayload {
  rules: PayrollRules;
  records: Record<string, AttendanceRecord>;
}

export interface ImportResult {
  rulesImported: boolean;
  imported: number;
  skipped: number;
}

export const api = {
  getRules: () => request<PayrollRules>("/api/rules"),

  saveRules: (rules: PayrollRules) =>
    request<PayrollRules>("/api/rules", { method: "PUT", body: JSON.stringify(rules) }),

  listRecords: (month?: string) =>
    request<AttendanceRecord[]>(
      `/api/records${month ? `?month=${encodeURIComponent(month)}` : ""}`,
    ),

  listMonths: () => request<string[]>("/api/records/months"),

  getRecord: async (date: string): Promise<AttendanceRecord | null> => {
    try {
      return await request<AttendanceRecord>(`/api/records/${date}`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  },

  saveRecord: (date: string, input: RecordInputPayload) =>
    request<AttendanceRecord>(`/api/records/${date}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),

  deleteRecord: (date: string) =>
    request<void>(`/api/records/${date}`, { method: "DELETE" }),

  getSalary: (month: string) =>
    request<PayrollSummary>(`/api/salary?month=${encodeURIComponent(month)}`),

  exportBackup: () => request<BackupPayload>("/api/export"),

  importBackup: (payload: unknown) =>
    request<ImportResult>("/api/import", { method: "POST", body: JSON.stringify(payload) }),
};

export function errorMessage(e: unknown, fallback = "操作失败"): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

import { createClient } from "@supabase/supabase-js";
import type {
  ApiResult,
  Requirement,
  RequirementInput,
  Status,
  UpdateInput,
} from "../../supabase/functions/_shared/domain";
import { demoFetch } from "./demo";
export const isDemo = import.meta.env.VITE_DEMO_MODE !== "false";
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
export const apiBase = isDemo
  ? "/api"
  : import.meta.env.VITE_API_BASE_URL ||
    (url ? `${url}/functions/v1/api` : "/api");
let configurationError = "";
function configureSupabase() {
  if (isDemo || !url || !key) return null;
  try {
    return createClient(url, key);
  } catch {
    configurationError =
      "VITE_SUPABASE_URL หรือ publishable key ไม่ถูกต้อง กรุณาตรวจสอบ .env";
    return null;
  }
}
export const supabase = configureSupabase();
export class RequestError extends Error {
  constructor(
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}
export async function sendApi(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<{ result: ApiResult<unknown>; status: number; elapsed: number }> {
  if (configurationError) throw new RequestError(configurationError);
  if (!isDemo && (!url || !key))
    throw new RequestError(
      "กรุณาตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_PUBLISHABLE_KEY",
    );
  const started = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15_000);
  try {
    const request = new Request(
      new URL(`${apiBase}${path}`, window.location.origin),
      {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(key && !isDemo ? { apikey: key } : {}),
        },
        ...(method === "POST" ? { body: JSON.stringify(body) } : {}),
        signal: controller.signal,
      },
    );
    const response = await (isDemo ? demoFetch(request) : fetch(request));
    const result = await response.json();
    if (typeof result?.success !== "boolean")
      throw new RequestError("API ส่งข้อมูลกลับในรูปแบบที่ไม่รองรับ");
    return {
      result,
      status: response.status,
      elapsed: Math.round(performance.now() - started),
    };
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError(
      "เชื่อมต่อ API ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อและลองอีกครั้ง",
    );
  } finally {
    clearTimeout(timer);
  }
}
async function call<T>(
  path: string,
  method?: string,
  body?: unknown,
): Promise<T> {
  const { result } = await sendApi(path, method, body);
  if (!result.success)
    throw new RequestError(result.error.message, result.error.fields);
  return result.data as T;
}
export const api = {
  list: (status?: Status) =>
    call<Requirement[]>(
      `/requirements${status ? `?status=${encodeURIComponent(status)}` : ""}`,
    ),
  create: (input: RequirementInput) =>
    call<Requirement>("/requirements", "POST", input),
  update: (input: UpdateInput) =>
    call<Requirement | { req_code: string; deleted: true }>(
      "/requirements/update",
      "POST",
      input,
    ),
};

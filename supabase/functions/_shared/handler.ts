import {
  FIELD_LIMITS,
  PRIORITIES,
  STATUSES,
  TEAMS,
  type RequirementInput,
  type RequirementStore,
  type Status,
  type UpdateInput,
} from "./domain.ts";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, traceparent, tracestate, baggage",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Cache-Control": "no-store",
};
class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}
function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
async function readBody(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > 32_000)
    throw new ApiError("PAYLOAD_TOO_LARGE", "ข้อมูลมีขนาดใหญ่เกินไป");
  try {
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body))
      throw new Error();
    return body as Record<string, unknown>;
  } catch {
    throw new ApiError("INVALID_JSON", "กรุณาส่ง JSON object ที่ถูกต้อง");
  }
}
function validateCreate(body: Record<string, unknown>): RequirementInput {
  const fields: Record<string, string> = {};
  const input = Object.fromEntries(
    ["requester_name", "team", "title", "impact", "priority"].map((key) => [
      key,
      text(body[key]),
    ]),
  ) as unknown as RequirementInput;
  for (const [key, max] of Object.entries(FIELD_LIMITS)) {
    const value = input[key as keyof typeof FIELD_LIMITS];
    if (!value || value.length > max)
      fields[key] = `กรุณากรอกข้อมูล 1–${max} ตัวอักษร`;
  }
  if (!TEAMS.includes(input.team)) fields.team = "กรุณาเลือกทีมที่รองรับ";
  if (!PRIORITIES.includes(input.priority))
    fields.priority = "กรุณาเลือกระดับความเร่งด่วน";
  if (Object.keys(fields).length)
    throw new ApiError("VALIDATION_ERROR", "กรุณาตรวจสอบข้อมูลที่กรอก", fields);
  return input;
}
export function createHandler(store: RequirementStore) {
  return async (request: Request): Promise<Response> => {
    const json = (body: unknown) =>
      Response.json(body, { status: 200, headers: corsHeaders });
    if (request.method === "OPTIONS")
      return json({ success: true, data: null });
    try {
      // Supabase hosted URLs retain /functions/v1 before the function name.
      const path = new URL(request.url).pathname
        .replace(/^\/functions\/v1/, "")
        .replace(/\/$/, "");
      if (path === "/api/requirements" && request.method === "GET") {
        const query = new URL(request.url).searchParams.get("status");
        if (query !== null && !STATUSES.includes(query as Status))
          throw new ApiError("INVALID_STATUS", "สถานะไม่ถูกต้อง");
        return json({
          success: true,
          data: await store.list(
            query === null ? undefined : (query as Status),
          ),
        });
      }
      if (path === "/api/requirements" && request.method === "POST") {
        return json({
          success: true,
          data: await store.create(validateCreate(await readBody(request))),
        });
      }
      if (path === "/api/requirements/update" && request.method === "POST") {
        const body = await readBody(request);
        const input = {
          req_code: text(body.req_code),
          requester_name: text(body.requester_name),
          status: text(body.status),
        } as UpdateInput;
        if (
          !/^REQ-\d{3,}$/.test(input.req_code) ||
          !input.requester_name ||
          input.requester_name.length > 100 ||
          ![...STATUSES, "Cancelled"].includes(input.status)
        ) {
          throw new ApiError(
            "VALIDATION_ERROR",
            "กรุณาระบุรหัสงาน ชื่อผู้แจ้ง และสถานะที่ถูกต้อง",
          );
        }
        const row = await store.update(input);
        if (!row)
          throw new ApiError(
            "OWNER_MISMATCH_OR_NOT_FOUND",
            "ไม่พบรายการ หรือชื่อผู้แจ้งไม่ตรงกับเจ้าของรายการ",
          );
        return json({
          success: true,
          data:
            input.status === "Cancelled"
              ? { req_code: row.req_code, deleted: true }
              : row,
        });
      }
      throw new ApiError("ROUTE_NOT_FOUND", "ไม่พบเส้นทางหรือ HTTP method นี้");
    } catch (error) {
      if (error instanceof ApiError)
        return json({
          success: false,
          error: {
            code: error.code,
            message: error.message,
            ...(error.fields ? { fields: error.fields } : {}),
          },
        });
      console.error("Requirement API operation failed");
      return json({
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "ระบบไม่สามารถดำเนินการได้ กรุณาลองใหม่อีกครั้ง",
        },
      });
    }
  };
}

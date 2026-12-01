import { expect, test } from "vitest";
import { createHandler } from "../supabase/functions/_shared/handler";
import { databaseStore } from "./database-store";

test("a request can be created and then read through the HTTP API", async () => {
  const store = await databaseStore();
  const api = createHandler(store);
  const created = await api(
    new Request("http://localhost/api/requirements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requester_name: "มิ่ง",
        team: "Sales",
        title: "Export sales report",
        impact: "Save 3 hours weekly",
        priority: "High",
      }),
    }),
  );
  expect(created.status).toBe(200);
  expect(await created.json()).toMatchObject({
    success: true,
    data: { req_code: "REQ-001", status: "Pending" },
  });
  const list = await api(new Request("http://localhost/api/requirements"));
  expect(await list.json()).toMatchObject({
    success: true,
    data: [{ title: "Export sales report" }],
  });
  await store.close();
});

test("owner confirmation guards updates and cancellation, and filtering follows status changes", async () => {
  const store = await databaseStore();
  const api = createHandler(store);
  const send = async (path: string, body?: unknown) => {
    const response = await api(
      new Request(
        `http://localhost/functions/v1/api${path}`,
        body ? { method: "POST", body: JSON.stringify(body) } : {},
      ),
    );
    expect(response.status).toBe(200);
    return response.json();
  };
  try {
    const created = await send("/requirements", {
      requester_name: "มิ่ง",
      team: "Product",
      title: "New request",
      impact: "Reduce workload",
      priority: "Low",
      status: "Done",
      req_code: "REQ-999",
    });
    expect(created.data).toMatchObject({
      req_code: "REQ-001",
      status: "Pending",
    });
    expect(
      await send("/requirements/update", {
        req_code: "REQ-001",
        requester_name: "wrong",
        status: "Done",
      }),
    ).toMatchObject({
      success: false,
      error: { code: "OWNER_MISMATCH_OR_NOT_FOUND" },
    });
    expect(await send("/requirements?status=Pending")).toMatchObject({
      success: true,
      data: [{ status: "Pending" }],
    });
    expect(
      await send("/requirements/update", {
        req_code: "REQ-001",
        requester_name: "มิ่ง",
        status: "In Progress",
      }),
    ).toMatchObject({ success: true, data: { status: "In Progress" } });
    expect(await send("/requirements?status=Pending")).toEqual({
      success: true,
      data: [],
    });
    expect(await send("/requirements?status=In%20Progress")).toMatchObject({
      success: true,
      data: [{ req_code: "REQ-001" }],
    });
    expect(
      await send("/requirements/update", {
        req_code: "REQ-001",
        requester_name: "wrong",
        status: "Cancelled",
      }),
    ).toMatchObject({ success: false });
    expect(
      await send("/requirements/update", {
        req_code: "REQ-001",
        requester_name: "มิ่ง",
        status: "Cancelled",
      }),
    ).toEqual({ success: true, data: { req_code: "REQ-001", deleted: true } });
    expect(await send("/requirements")).toEqual({ success: true, data: [] });
    expect(
      await send("/requirements/update", {
        req_code: "REQ-001",
        requester_name: "มิ่ง",
        status: "Done",
      }),
    ).toMatchObject({ success: false });
    const next = await send("/requirements", {
      requester_name: "มิ่ง",
      team: "Product",
      title: "Second request",
      impact: "Reduce workload",
      priority: "Low",
    });
    expect(next.data.req_code).toBe("REQ-002");
  } finally {
    await store.close();
  }
});

test("concurrent requests receive unique codes and list returns newest first", async () => {
  const store = await databaseStore();
  const api = createHandler(store);
  try {
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, index) =>
        api(
          new Request("http://localhost/api/requirements", {
            method: "POST",
            body: JSON.stringify({
              requester_name: "QA",
              team: "Ops",
              title: `Request ${index}`,
              impact: "Save time",
              priority: "Medium",
            }),
          }),
        ).then((response) => response.json()),
      ),
    );
    const codes = results.map((result) => result.data.req_code);
    expect(new Set(codes).size).toBe(12);
    expect(codes).toContain("REQ-001");
    expect(codes).toContain("REQ-012");
    const response = await api(
      new Request("http://localhost/api/requirements"),
    );
    const { data } = await response.json();
    expect(data).toHaveLength(12);
    expect(Date.parse(data[0].created_at)).toBeGreaterThanOrEqual(
      Date.parse(data[11].created_at),
    );
  } finally {
    await store.close();
  }
});

test("sequence expands past 999 without truncating or reusing request codes", async () => {
  const store = await databaseStore();
  const api = createHandler(store);
  try {
    let last;
    for (let i = 0; i < 1001; i++) {
      const response = await api(
        new Request("http://localhost/api/requirements", {
          method: "POST",
          body: JSON.stringify({
            requester_name: "QA",
            team: "Ops",
            title: "Scale test",
            impact: "Unique references",
            priority: "Low",
          }),
        }),
      );
      last = await response.json();
      expect(last.success).toBe(true);
    }
    expect(last.data.req_code).toBe("REQ-1001");
  } finally {
    await store.close();
  }
}, 20000);

test.each([
  ["GET", "/api/requirements?status=unknown", undefined, "INVALID_STATUS"],
  ["GET", "/api/requirements?status=", undefined, "INVALID_STATUS"],
  ["PUT", "/api/requirements", undefined, "ROUTE_NOT_FOUND"],
  ["GET", "/api/missing", undefined, "ROUTE_NOT_FOUND"],
  ["POST", "/api/requirements", "{bad", "INVALID_JSON"],
  ["POST", "/api/requirements", "null", "INVALID_JSON"],
  ["POST", "/api/requirements", "[]", "INVALID_JSON"],
  ["POST", "/api/requirements", "{}", "VALIDATION_ERROR"],
  [
    "POST",
    "/api/requirements",
    JSON.stringify({
      requester_name: "QA",
      team: "Other",
      title: "Title",
      impact: "Impact",
      priority: "Critical",
    }),
    "VALIDATION_ERROR",
  ],
  [
    "POST",
    "/api/requirements",
    JSON.stringify({
      requester_name: "QA",
      team: "Sales",
      title: " ".repeat(8),
      impact: "Impact",
      priority: "High",
    }),
    "VALIDATION_ERROR",
  ],
  [
    "POST",
    "/api/requirements",
    JSON.stringify({
      requester_name: "QA",
      team: "Sales",
      title: "x".repeat(201),
      impact: "Impact",
      priority: "High",
    }),
    "VALIDATION_ERROR",
  ],
  [
    "POST",
    "/api/requirements/update",
    JSON.stringify({
      req_code: "REQ-001",
      requester_name: "QA",
      status: "Invalid",
    }),
    "VALIDATION_ERROR",
  ],
])(
  "returns HTTP 200 and CORS for invalid %s %s",
  async (method, path, body, code) => {
    // No database operation is reached for invalid input; failing DB detects accidental access.
    const unavailable = async (): Promise<never> => {
      throw new Error("Database unavailable");
    };
    const api = createHandler({
      list: unavailable,
      create: unavailable,
      update: unavailable,
    });
    const response = await api(
      new Request(`http://localhost${path}`, {
        method,
        ...(body ? { body } : {}),
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(await response.json()).toMatchObject({
      success: false,
      error: { code },
    });
  },
);

test("preflight and database outages preserve the response contract", async () => {
  const unavailable = async (): Promise<never> => {
    throw new Error("secret database diagnostic");
  };
  const api = createHandler({
    list: unavailable,
    create: unavailable,
    update: unavailable,
  });
  const options = await api(
    new Request("http://localhost/api/requirements", { method: "OPTIONS" }),
  );
  expect(options.status).toBe(200);
  expect(options.headers.get("Access-Control-Allow-Methods")).toContain("POST");
  expect(options.headers.get("Access-Control-Allow-Headers")).toContain(
    "apikey",
  );
  expect(await options.json()).toEqual({ success: true, data: null });
  const response = await api(new Request("http://localhost/api/requirements"));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    success: false,
    error: { code: "INTERNAL_ERROR" },
  });
});

test("GET returns all requests even when PostgREST caps pages below 1,000", async () => {
  const { createClient } = await import("@supabase/supabase-js");
  const { supabaseStore } =
    await import("../supabase/functions/_shared/supabase-store");
  // External PostgREST boundary fixture: this project caps each response to 2 rows.
  const rows = ["REQ-005", "REQ-004", "REQ-003", "REQ-002", "REQ-001"].map(
    (req_code) => ({
      id: req_code,
      req_code,
      requester_name: "QA",
      team: "Sales",
      title: "Page test",
      impact: "Complete totals",
      priority: "Low",
      status: "Pending",
      created_at: "2026-12-01T00:00:00Z",
    }),
  );
  const client = createClient("https://test.supabase.co", "test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input) => {
        const url = new URL(
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.href
              : input.url,
        );
        const offset = Number(url.searchParams.get("offset") ?? 0);
        return Response.json(rows.slice(offset, offset + 2));
      },
    },
  });
  const response = await createHandler(supabaseStore(client))(
    new Request("http://localhost/api/requirements"),
  );
  const result = await response.json();
  expect(result.success).toBe(true);
  expect(result.data.map((row: { req_code: string }) => row.req_code)).toEqual([
    "REQ-005",
    "REQ-004",
    "REQ-003",
    "REQ-002",
    "REQ-001",
  ]);
});

import { createClient } from "@supabase/supabase-js";
import { createHandler, corsHeaders } from "../_shared/handler.ts";
import { supabaseStore } from "../_shared/supabase-store.ts";

Deno.serve(async (request: Request) => {
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) throw new Error("Missing server configuration");
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    return await createHandler(supabaseStore(client))(request);
  } catch {
    return Response.json(
      {
        success: false,
        error: {
          code: "CONFIGURATION_ERROR",
          message: "API server is not configured",
        },
      },
      { status: 200, headers: corsHeaders },
    );
  }
});

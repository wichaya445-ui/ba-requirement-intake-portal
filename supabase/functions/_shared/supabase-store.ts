import type { SupabaseClient } from "@supabase/supabase-js";
import type { Requirement, RequirementStore } from "./domain.ts";
export function supabaseStore(client: SupabaseClient): RequirementStore {
  return {
    async list(status) {
      const rows: Requirement[] = [];
      // PostgREST defaults to at most 1,000 rows; fetch all pages for global stats.
      for (let offset = 0; ;) {
        let query = client
          .from("requirements")
          .select("*")
          .order("created_at", { ascending: false })
          .order("req_code", { ascending: false })
          .range(offset, offset + 999);
        if (status) query = query.eq("status", status);
        const { data, error } = await query;
        if (error) throw error;
        if (data.length === 0) return rows;
        rows.push(...(data as Requirement[]));
        offset += data.length;
      }
    },
    async create(input) {
      const { data, error } = await client
        .from("requirements")
        .insert(input)
        .select()
        .single();
      if (error) throw error;
      return data as Requirement;
    },
    async update(input) {
      // Owner match and mutation happen in a single SQL statement via PostgREST.
      const table = client.from("requirements");
      const query =
        input.status === "Cancelled"
          ? table.delete()
          : table.update({ status: input.status });
      const { data, error } = await query
        .eq("req_code", input.req_code)
        .eq("requester_name", input.requester_name)
        .select()
        .maybeSingle();
      if (error) throw error;
      return data as Requirement | null;
    },
  };
}

import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import type {
  Requirement,
  RequirementInput,
  Status,
  UpdateInput,
} from "../supabase/functions/_shared/domain";
export async function databaseStore() {
  const db = new PGlite();
  await db.exec(
    "create role anon; create role authenticated; create role service_role; create publication supabase_realtime;",
  );
  await db.exec(
    await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8"),
  );
  return {
    async list(status?: Status) {
      const result = await db.query<Requirement>(
        `select * from requirements ${status ? "where status=$1" : ""} order by created_at desc, req_code desc`,
        status ? [status] : [],
      );
      return result.rows;
    },
    async create(input: RequirementInput) {
      return (
        await db.query<Requirement>(
          "insert into requirements (requester_name, team, title, impact, priority) values ($1,$2,$3,$4,$5) returning *",
          [
            input.requester_name,
            input.team,
            input.title,
            input.impact,
            input.priority,
          ],
        )
      ).rows[0];
    },
    async update(input: UpdateInput) {
      const sql =
        input.status === "Cancelled"
          ? "delete from requirements where req_code=$1 and requester_name=$2 returning *"
          : "update requirements set status=$3 where req_code=$1 and requester_name=$2 returning *";
      return (
        (
          await db.query<Requirement>(
            sql,
            input.status === "Cancelled"
              ? [input.req_code, input.requester_name]
              : [input.req_code, input.requester_name, input.status],
          )
        ).rows[0] ?? null
      );
    },
    close: () => db.close(),
  };
}

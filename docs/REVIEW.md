# Code review

Compared implementation against baseline commit `922a141` (plan/spec) using the code-review skill, with independent Standards and Spec reviewers. The repository had no prior commits or existing project coding conventions.

## Standards

Initial review found three correctness issues (no documented-standard or strong heuristic smell findings):

1. Malformed Live Supabase URL could throw during module initialization before React rendered.
2. Switching API endpoints during an in-flight request could display its response under a different endpoint.
3. A Supabase Max Rows setting below 1,000 could truncate the requirement list and statistics.

Fixed by catching client initialization failures and displaying configuration feedback; disabling endpoint selection while busy; advancing pagination by actual returned count until an empty page. Reviewer inspected the working changes and reported no remaining actionable findings.

## Spec

Initial review identified pagination completeness and invalid Live configuration handling as partial implementations. Both were corrected. The reviewer confirmed no remaining actionable findings and no material scope creep. Hosted Supabase/PostgREST/Realtime acceptance remains outstanding until provisioning.

## Validation

- `npm run build`: passed TypeScript check and Vite production build.
- `npm test`: 18 tests passed.
- `deno check --config supabase/functions/api/deno.json supabase/functions/api/index.ts`: passed.
- API integration tests use Request/Response handlers and the production SQL in temporary PGlite/PostgreSQL. They cover create/list, status filtering and changes, owner mismatch on update/delete, cancellation, code uniqueness under concurrent calls, expansion beyond REQ-999, invalid JSON/input/routes, OPTIONS/CORS and database failures.
- Pagination regression uses the production Supabase SDK adapter with a simulated external PostgREST page cap through the same HTTP handler. Observed failing test before the fix, passing afterward. This fixture does not establish hosted PostgREST acceptance.
- Browser Demo: created REQ-007, observed updated statistics, rejected wrong owner name, changed status with matching name, filtered by Product, and sent GET through the API console (HTTP 200 JSON result).
- Browser keyboard: modal focuses first field; Escape closes and restores focus to the initiating button.
- Browser responsive: checked desktop 1440px and mobile 375px; mobile document scroll width equaled viewport width (375px).
- Browser invalid Live env: malformed Supabase URL showed a visible configuration error while Dashboard remained usable.

## Deployment limits

No hosted Supabase project or Lovable destination was identified/configured. Schema and Edge Function deployment, real cross-device Realtime, hosted grants/RLS and gateway acceptance have not been executed. Demo API is an in-browser HTTP handler, while Live API console uses network fetch. Name matching is a confirmation mechanism, not authenticated identity.

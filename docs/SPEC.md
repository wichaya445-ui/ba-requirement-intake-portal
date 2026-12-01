# BA Requirement Intake Portal

## Problem Statement

ทีม BA & BOS ต้องการช่องทางกลางรับแจ้ง Requirement จาก Sales, Marketing, Ops และ Product พร้อมติดตามสถานะและผลกระทบทางธุรกิจ

## Solution

เว็บ React TypeScript ที่มี Dashboard, ฟอร์มรับแจ้ง, การยืนยันเจ้าของเมื่อแก้สถานะ/ลบ, เอกสารและตัวทดลอง API พร้อม Supabase PostgreSQL และ Realtime

## User Stories

1. As a BA, I want to see total requests, so that I can understand workload.
2. As a BA, I want to see high-priority requests, so that I can triage urgent work.
3. As a BOS member, I want to see pending requests, so that I can plan next actions.
4. As a BA, I want to filter by status, so that I can focus on a workflow stage.
5. As a BA, I want to filter by team, so that I can focus on a department.
6. As a BA, I want newest-first cards, so that recent requests are visible.
7. As a requester, I want to submit my name, team, title, impact and priority, so that my need is actionable.
8. As a requester, I want an automatic unique code, so that I can reference my request.
9. As a requester, I want new work to start Pending, so that its workflow is predictable.
10. As a BA, I want textual priority labels and colors, so that I can distinguish urgency accessibly.
11. As a requester, I want to confirm my name when changing status, so that the ownership rule is enforced.
12. As a requester, I want to confirm my name before deleting, so that accidental cancellation is reduced.
13. As a developer, I want to list all or status-filtered requirements, so that integrations can read work.
14. As a developer, I want to create requirements via JSON, so that other tools can submit work.
15. As a developer, I want to update and cancel by request code and requester name, so that integrations follow the same rules.
16. As a developer, I want success/error JSON with HTTP 200 and CORS, so that clients can use the agreed contract.
17. As a developer, I want examples and a live API console, so that I can test all routes.
18. As a teammate, I want realtime changes, so that my view stays current.
19. As a mobile user, I want responsive controls and readable cards, so that I can work on small screens.
20. As a keyboard user, I want labelled fields and accessible dialogs, so that I can complete all actions.
21. As an operator, I want a clear demo/live indicator, so that I know where data is stored.
22. As an operator, I want SQL and env/deploy instructions, so that I can connect Supabase and build on Lovable.

## Implementation Decisions

- React, TypeScript, Vite, Tailwind CSS and Lucide React. API and UI share domain enums and validation contracts.
- requirements: UUID id, unique req_code, requester_name, team, title, impact, priority, status, timestamptz created_at.
- Teams: Sales, Marketing, Ops, Product. Priorities: High, Medium, Low. Stored statuses: Pending, In Progress, Done.
- A PostgreSQL sequence creates REQ-001 and expands beyond 999 without truncation; gaps after rollbacks/deletions are expected.
- GET /api/requirements optionally filters status; invalid status is a failure, not an empty successful list.
- POST /api/requirements accepts requester_name, team, title, impact, priority. Ignores caller-supplied code/status; defaults to Pending.
- POST /api/requirements/update accepts req_code, requester_name, status. Exact, case-sensitive name comparison after trimming input. Status Cancelled hard-deletes; normal statuses update. Name matching is a requested confirmation mechanism, not identity authentication.
- All handler responses, including OPTIONS, unknown routes, malformed JSON and exceptions, use HTTP 200 and success true/false. Platform/network failures outside the handler may return other statuses.
- Response: { success: true, data: ... } or { success: false, error: { code, message, fields? } }.
- Edge Function api provides hosted base /functions/v1/api; frontend and docs use configurable base URL. No unsupported claim of a same-origin /api route on static hosting.
- RLS allows public SELECT for this internal name-based portal and Realtime. No public direct mutations; writes go through Edge Function using backend-only service role credentials.
- Demo is isolated browser localStorage using the same HTTP handler and SQL-independent adapter. No silent fallback to demo on live failures.
- Native dialog handles focus trapping, Escape and focus restoration. Mutations have loading states, persistent inline errors and refresh the list.

## Testing Decisions

- User confirmed HTTP API as the main seam and browser UI testing.
- Tests invoke real Request/Response handlers using an ephemeral PostgreSQL engine and the production SQL/repository boundary. Assertions observe results via API, not internal call counts.
- Cover lifecycle, validation, name mismatch, all three routes, sorting/filtering, concurrent codes, malformed bodies and CORS/200 failures.
- This is a new project; there is no prior test suite to imitate.
- Hosted Supabase policies, gateway and cross-device Realtime need separate hosted acceptance after provisioning.

## Out of Scope

Authentication/SSO, role permissions, attachments, comments, notifications, audit history, soft-delete recovery, and deploying to accounts without an identified target project.

## Further Notes

No issue tracker is configured; this local spec is the implementation reference. Run /setup-matt-pocock-skills to configure issue publication. Real requesters' names are publicly readable under the requested name-based model; use a trusted internal environment, or add authentication before wider use.

# BA Requirement Intake Portal

เว็บรับแจ้งและติดตาม Requirement สำหรับทีม BA & BOS พัฒนาด้วย React + TypeScript + Vite + Tailwind CSS + Lucide React พร้อม Supabase PostgreSQL, Realtime และ Edge Function API

## เริ่มใช้งานในเครื่อง

ใช้ Node.js 22.12+ หรือ 24+ และ npm

```bash
npm ci
cp .env.example .env
npm run dev
```

เปิด URL ที่ Vite แสดง (ปกติ http://localhost:5173) ค่าเริ่มต้นเป็น **Demo** มีข้อมูลตัวอย่าง 6 งาน เก็บใน localStorage ของเบราว์เซอร์ ไม่มีการส่งข้อมูลไป Supabase สามารถสร้าง เปลี่ยนสถานะ และทดสอบ API Console ได้ทันที Demo ใช้ Request/Response handler ตัวเดียวกับ Edge Function แต่ทำงานในเบราว์เซอร์ ไม่ได้เปิด HTTP API ให้โปรแกรมภายนอกเรียก

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

production build อยู่ใน `dist/` มี lockfile สำหรับติดตั้งเวอร์ชันเดิม แท็บ Dashboard และ API Docs ใช้ hash URL จึงไม่ต้องตั้ง SPA rewrite สำหรับสองหน้านี้

## Environment variables

สร้าง `.env` จาก `.env.example` แล้วตั้งค่า:

| ตัวแปร                           | ตัวอย่าง / หน้าที่                                                                                                                         |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_DEMO_MODE`                | `true` ใช้ Demo; `false` ใช้ API จริง ต้องระบุ `false` อย่างชัดเจนเพื่อออกจาก Demo                                                             |
| `VITE_SUPABASE_URL`             | `https://PROJECT_REF.supabase.co` สำหรับ Realtime และสร้าง API base URL                                                                 |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key `sb_publishable_...` สำหรับ client; legacy anon key ใช้ได้ถ้าระบบเดิมจำเป็นต้องใช้                                            |
| `VITE_API_BASE_URL`             | ไม่บังคับ; default `${VITE_SUPABASE_URL}/functions/v1/api` ต้องจบด้วย `/api` และไม่ใส่ `/` ท้าย เช่น `http://127.0.0.1:54321/functions/v1/api` |

ตัวแปร `VITE_*` ถูกฝังใน frontend ตอน build ต้อง rebuild หลังแก้ค่า **ห้ามใส่ service role หรือ secret key ใน VITE variables** หาก Live ตั้งค่าไม่ครบหรือเชื่อมต่อล้มเหลว ระบบจะแสดงข้อผิดพลาด ไม่มีการเปลี่ยนไป Demo อัตโนมัติ

Edge Function ใช้ `SUPABASE_URL` และ `SUPABASE_SERVICE_ROLE_KEY` ซึ่ง Supabase จัดให้ใน runtime เท่านั้น ไม่ต้องคัดลอกลง `.env` หน้าบ้าน

## ตั้งค่า Supabase

1. สร้าง Supabase project เปล่าสำหรับแอปนี้
2. เปิด SQL Editor แล้วรัน `supabase/schema.sql` **ครั้งเดียว** สคริปต์สร้างตาราง sequence, constraints, indexes, RLS policy, grants และเพิ่มตารางเข้า `supabase_realtime` publication อย่ารันซ้ำบนตารางเดิมโดยไม่ตรวจสอบ
3. Deploy Edge Function ชื่อ `api` จากโฟลเดอร์ `supabase/functions/api` พร้อม shared modules โดยใช้ Supabase CLI หรือ workflow ของ Lovable ที่เชื่อม Supabase แล้ว

ตัวอย่าง CLI (ติดตั้ง Supabase CLI ตามเอกสารทางการก่อน):

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy api
```

`supabase/config.toml` ตั้ง `verify_jwt = false` ตามสัญญา API แบบไม่ login ที่ผู้ใช้ระบุ การตรวจชื่อเจ้าของทำใน handler; ไม่ใช้ชื่อแทน JWT authentication

สำหรับทดลอง Edge Function ในเครื่อง หลังตั้งค่า Supabase CLI/Docker:

```bash
supabase start
supabase functions serve api
```

สำหรับ local database ที่สร้างใหม่ ให้รัน schema ผ่าน SQL Editor ของ local Studio ก่อน ไม่มี migration อัตโนมัติในโปรเจกต์นี้ ปรับ URL และ publishable/anon key ให้ตรงกับ local stack

4. ตั้ง frontend `VITE_DEMO_MODE=false`, URL และ publishable key แล้ว rebuild
5. เปิดสองเบราว์เซอร์ สร้าง/แก้ไข/ลบรายการจากหน้าต่างหนึ่ง อีกหน้าต่างต้องอัปเดตเอง ตรวจสถานะ Realtime connected หาก subscription ขัดข้องมีปุ่มรีเฟรชและโหลดใหม่เมื่อกลับมาเชื่อมต่อ

### โมเดลการเข้าถึงข้อมูล

ตารางเปิด RLS และอนุญาต **SELECT สำหรับ anon/authenticated** เพื่อให้ portal และ Realtime อ่านได้ ส่วน INSERT/UPDATE/DELETE ทำได้ผ่าน Edge Function ที่ใช้ service role ฝั่ง backend เท่านั้น การตรวจ requester_name เปรียบเทียบแบบตรงตัวหลัง trim ไม่แยก ownership ตามบัญชีผู้ใช้ ใครที่ทราบชื่อผู้แจ้งก็สามารถใช้เงื่อนไขนี้ได้ตามข้อกำหนด จึงเหมาะกับข้อมูลของทีมภายในที่เชื่อใจกัน หากใช้กับข้อมูลลับหรือเปิดสาธารณะให้เพิ่ม Auth/SSO และ ownership policy ก่อน

ชื่อผู้แจ้งและ impact อ่านได้ผ่าน Data API ตาม SELECT policy นี้ CORS ไม่ใช่ระบบยืนยันตัวตน SQL ไม่สร้าง SECURITY DEFINER functions และไม่ให้ anon เขียนข้อมูลหรือใช้ sequence โดยตรง

## API ทั้ง 3 เส้น

Logical endpoints:

- `GET /api/requirements?status=Pending` (ไม่ส่ง status = ทั้งหมด)
- `POST /api/requirements`
- `POST /api/requirements/update`

Hosted URL จริงคือ `https://PROJECT_REF.supabase.co/functions/v1/api/requirements` และ `/requirements/update` ไม่ใช่ `/api` บน static frontend การ deploy frontend อย่างเดียวไม่เปิด API ต้อง deploy Edge Function ด้วย ถ้าต้องการ `/api` บนโดเมนเดียวกัน ให้ตั้ง reverse proxy เองแล้วกำหนด `VITE_API_BASE_URL`

ทุก response **ที่มาจาก application handler** คืน HTTP 200 รวม validation errors, malformed JSON, OPTIONS และ unknown route พร้อม CORS headers; ตรวจ `success` เสมอ ข้อผิดพลาดก่อนเข้า handler เช่น gateway, function boot failure, network หรือ timeout อาจคืนสถานะอื่นได้

```json
{ "success": true, "data": [] }
```

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "กรุณาตรวจสอบข้อมูลที่กรอก",
    "fields": { "title": "กรุณากรอกข้อมูล 1–200 ตัวอักษร" }
  }
}
```

สร้างงาน:

```bash
curl 'https://PROJECT_REF.supabase.co/functions/v1/api/requirements' \
  -H 'Content-Type: application/json' \
  -H 'apikey: YOUR_PUBLISHABLE_KEY' \
  -d '{"requester_name":"สมชาย ใจดี","team":"Sales","title":"รายงานยอดขาย","impact":"ลดเวลาสรุปรายงาน","priority":"High"}'
```

อัปเดตสถานะ:

```json
{
  "req_code": "REQ-001",
  "requester_name": "สมชาย ใจดี",
  "status": "In Progress"
}
```

ยกเลิก/ลบถาวร:

```json
{ "req_code": "REQ-001", "requester_name": "สมชาย ใจดี", "status": "Cancelled" }
```

response ลบสำเร็จ:

```json
{ "success": true, "data": { "req_code": "REQ-001", "deleted": true } }
```

- `team`: Sales | Marketing | Ops | Product
- `priority`: High | Medium | Low
- `status` ที่เก็บ: Pending | In Progress | Done; `Cancelled` เป็นคำสั่งลบ ไม่เก็บในตาราง
- ชื่อผู้แจ้ง 1–100 ตัวอักษร หัวข้อ 1–200 ตัวอักษร ผลกระทบ 1–4,000 ตัวอักษร (วัดด้วย JavaScript string length ใน API)
- `req_code` และ `status` ของ POST สร้างถูกกำหนดฝั่งฐานข้อมูล ไม่รับค่าที่ผู้เรียกพยายามส่งมาแทน
- รหัสอัตโนมัติเริ่ม REQ-001 ใช้ sequence รองรับคำขอพร้อมกันและขยายเกิน REQ-999 รหัสอาจมีช่องว่างจากการลบ/rollback และไม่ reuse
- GET เรียง `created_at` ล่าสุดก่อน; API adapter ขอทีละ 1,000 แถว และเลื่อน offset ตามจำนวนแถวที่ได้รับจนกว่าจะได้หน้าว่าง รองรับกรณีตั้ง Max Rows ต่ำกว่า 1,000
- Error codes: `VALIDATION_ERROR`, `INVALID_STATUS`, `INVALID_JSON`, `PAYLOAD_TOO_LARGE`, `OWNER_MISMATCH_OR_NOT_FOUND`, `ROUTE_NOT_FOUND`, `INTERNAL_ERROR`, `CONFIGURATION_ERROR`

ดูตัวอย่างและทดลองครบ 3 เส้นในแท็บ API Docs การทดสอบ POST ใน Live เปลี่ยนข้อมูลจริง

## ใช้งานกับ Lovable.dev

source ใช้ React/Vite/TypeScript/Tailwind ตาม stack ที่ขอ ไม่มี framework server ที่ต้องเปิดค้างสำหรับ frontend เตรียม SQL และ Supabase Edge Functions แยกไว้ครบ ให้ใช้โปรเจกต์นี้เป็น source อ้างอิงในการสร้าง/แก้ไขโปรเจกต์ Lovable และเชื่อม Supabase project เดียวกัน ตั้ง env ตามข้างต้น แล้วตรวจว่า API base ถูกต้องก่อน Publish

แนวทางย้าย source ผ่าน Git sync: สร้างโปรเจกต์ Lovable ก่อน แล้วเชื่อม GitHub ผ่าน Project settings → Git ให้ Lovable สร้าง repository ของโปรเจกต์ จากนั้นคัดลอก source ของโฟลเดอร์นี้ไปที่ root ของ repository ที่เชื่อมแล้ว (เก็บ `.git` และ metadata ของ Lovable ไว้) commit/push ไป branch ที่ Lovable กำลัง sync ตรวจผลใน Lovable ก่อน Publish โปรเจกต์นี้ต้องอยู่ที่ root เพื่อให้ platform พบ `package.json`

Git sync รองรับการส่งการแก้ไขจาก GitHub กลับเข้า Lovable ตาม [เอกสารทางการ](https://docs.lovable.dev/integrations/github) แต่การนำ repository เดิมเข้า Lovable ขึ้นกับ workflow ที่บัญชีรองรับ อย่าสมมติว่า upload ZIP หรือ import repository ใด ๆ ได้ทันที โปรเจกต์นี้ยังไม่ได้สร้าง/เผยแพร่บนบัญชี Lovable ของคุณ ขั้นตอนที่ต้องตรวจหลังนำโค้ดเข้า: `npm ci` → `npm run build` → deploy schema/function → ตั้ง Live env → ตรวจ API Console และ Realtime สองหน้าต่าง

## โครงสร้างโปรเจกต์

```text
src/
  App.tsx                         Dashboard, filters, statistics, Realtime
  components/
    Modal.tsx                     Native accessible dialog
    RequestForm.tsx               ฟอร์มแจ้ง Requirement
    ConfirmForm.tsx               ยืนยันเจ้าของเพื่อแก้สถานะ/ลบ
    ApiDocs.tsx                    เอกสารและ interactive API console
  lib/
    api.ts                        Live/Demo API client และ Supabase client
    demo.ts                       Browser-only demo store
  index.css                       Tailwind entry และ responsive design
supabase/
  schema.sql                      PostgreSQL schema, RLS และ publication
  config.toml                     Edge Function configuration
  functions/api/index.ts          Deno entrypoint
  functions/api/deno.json          Pinned Edge dependency import
  functions/_shared/
    domain.ts                     Types, enums และ limits
    handler.ts                    HTTP routes, validation, JSON/CORS contract
    supabase-store.ts             Production PostgREST adapter
 tests/
  api.test.ts                     API integration tests
  database-store.ts               Temporary PGlite/PostgreSQL test adapter
 docs/
  PLAN.md                         แผนและเกณฑ์ตรวจรับ
  SPEC.md                         สเปกอ้างอิง
```

## การตรวจสอบและข้อจำกัด

API tests เรียก HTTP Request/Response handler โดยใช้ PostgreSQL ชั่วคราว (PGlite) และ SQL schema จริง เพื่อทดสอบ lifecycle, validation, ชื่อไม่ตรง, filter, concurrent codes, รหัสเกิน 999 และ CORS/HTTP 200 การทดสอบไม่ใช้ Supabase gateway/PostgREST/Realtime server จริง จึงยังต้องตรวจ hosted acceptance หลังตั้งค่า project ไม่อ้างว่าการทดสอบในเครื่องยืนยันการ deploy แล้ว

ไม่มี issue tracker ตั้งค่าไว้ จึงเก็บสเปกใน `docs/SPEC.md` หากต้องการ publish issue ผ่านสกิล to-spec ให้รัน `/setup-matt-pocock-skills` ก่อน

เอกสารอ้างอิง: [Supabase Edge routing](https://supabase.com/docs/guides/functions/routing), [CORS](https://supabase.com/docs/guides/functions/cors), [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes)

ตรวจ Edge Function เพิ่มด้วย Deno: `deno check --config supabase/functions/api/deno.json supabase/functions/api/index.ts` (หรือ `npm exec --yes --package=deno -- deno check --config supabase/functions/api/deno.json supabase/functions/api/index.ts`)

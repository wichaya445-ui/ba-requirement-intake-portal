import { createHandler } from "../../supabase/functions/_shared/handler";
import type {
  Requirement,
  RequirementStore,
} from "../../supabase/functions/_shared/domain";
const KEY = "ba-intake-demo-v1";
const date = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toISOString();
const seed: Requirement[] = [
  {
    id: "demo-6",
    req_code: "REQ-006",
    requester_name: "พิมพ์ชนก",
    team: "Sales",
    title: "เพิ่ม Dashboard สรุปยอดขายรายเดือน",
    impact:
      "ช่วยให้ทีมติดตามเป้าหมายยอดขายและตัดสินใจได้เร็วขึ้น ลดเวลาสรุปรายงานจาก 3 ชั่วโมงเหลือ 15 นาที",
    priority: "High",
    status: "Pending",
    created_at: date(0),
  },
  {
    id: "demo-5",
    req_code: "REQ-005",
    requester_name: "ณัฐวุฒิ",
    team: "Ops",
    title: "ระบบแจ้งเตือนเมื่อสต็อกสินค้าใกล้หมด",
    impact: "ลดปัญหาสินค้าขาดสต็อกและการสูญเสียโอกาสทางการขาย พร้อมวางแผนสั่งซื้อได้ล่วงหน้า",
    priority: "High",
    status: "In Progress",
    created_at: date(1),
  },
  {
    id: "demo-4",
    req_code: "REQ-004",
    requester_name: "ชญานิษฐ์",
    team: "Marketing",
    title: "เชื่อมต่อข้อมูลแคมเปญจากทุกช่องทาง",
    impact: "รวมข้อมูลแคมเปญไว้ในที่เดียว เพื่อวิเคราะห์ผลตอบแทนและจัดสรรงบประมาณได้แม่นยำ",
    priority: "Medium",
    status: "In Progress",
    created_at: date(2),
  },
  {
    id: "demo-3",
    req_code: "REQ-003",
    requester_name: "ธนกร",
    team: "Product",
    title: "เพิ่มช่องทางรวบรวม Feedback จากผู้ใช้งาน",
    impact: "เก็บความคิดเห็นอย่างเป็นระบบ เพื่อจัดลำดับความสำคัญของฟีเจอร์ในการพัฒนารอบถัดไป",
    priority: "Medium",
    status: "Pending",
    created_at: date(3),
  },
  {
    id: "demo-2",
    req_code: "REQ-002",
    requester_name: "อรณิชา",
    team: "Sales",
    title: "ส่งออกข้อมูลลูกค้าเป็นไฟล์ CSV",
    impact: "ลดงานคัดลอกข้อมูลซ้ำ และช่วยให้ทีมเตรียมข้อมูลสำหรับติดต่อลูกค้าได้สะดวกขึ้น",
    priority: "Low",
    status: "Done",
    created_at: date(4),
  },
  {
    id: "demo-1",
    req_code: "REQ-001",
    requester_name: "กิตติพงษ์",
    team: "Ops",
    title: "ปรับปรุงหน้าค้นหาใบสั่งซื้อ",
    impact: "ค้นหาใบสั่งซื้อได้จากชื่อผู้ขายและช่วงวันที่ ช่วยลดระยะเวลาการตรวจสอบเอกสาร",
    priority: "Low",
    status: "Done",
    created_at: date(5),
  },
];
interface DemoState {
  rows: Requirement[];
  next: number;
}
function read(): DemoState {
  const saved = localStorage.getItem(KEY);
  if (saved) return JSON.parse(saved) as DemoState;
  const state = { rows: seed, next: 7 };
  localStorage.setItem(KEY, JSON.stringify(state));
  return state;
}
function save(state: DemoState) {
  localStorage.setItem(KEY, JSON.stringify(state));
  window.dispatchEvent(new Event("requirements-changed"));
}
const store: RequirementStore = {
  async list(status) {
    return read()
      .rows.filter((row) => !status || row.status === status)
      .sort(
        (a, b) =>
          b.created_at.localeCompare(a.created_at) ||
          b.req_code.localeCompare(a.req_code),
      );
  },
  async create(input) {
    const state = read();
    const row: Requirement = {
      ...input,
      id: crypto.randomUUID(),
      req_code: `REQ-${String(state.next++).padStart(3, "0")}`,
      status: "Pending",
      created_at: new Date().toISOString(),
    };
    state.rows.unshift(row);
    save(state);
    return row;
  },
  async update(input) {
    const state = read();
    const row = state.rows.find(
      (item) =>
        item.req_code === input.req_code &&
        item.requester_name === input.requester_name,
    );
    if (!row) return null;
    if (input.status === "Cancelled")
      state.rows = state.rows.filter((item) => item.id !== row.id);
    else row.status = input.status;
    save(state);
    return row;
  },
};
const handler = createHandler(store);
export async function demoFetch(request: Request): Promise<Response> {
  // Cross-tab demo writes are serialized where Web Locks is supported.
  if (navigator.locks && request.method === "POST")
    return navigator.locks.request(KEY, () => handler(request));
  return handler(request);
}

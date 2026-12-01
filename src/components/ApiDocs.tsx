import { useState, type FormEvent } from "react";
import {
  Braces,
  Check,
  Copy,
  LoaderCircle,
  Play,
  Terminal,
} from "lucide-react";
import { apiBase, isDemo, sendApi } from "../lib/api";
const endpoints = [
  {
    method: "GET",
    path: "/requirements",
    title: "ดึงรายการ Requirement",
    description: "ดึงรายการทั้งหมด เรียงจากล่าสุด หรือกรองด้วย query parameter status",
    body: null,
  },
  {
    method: "POST",
    path: "/requirements",
    title: "สร้าง Requirement ใหม่",
    description: "ระบบสร้าง req_code อัตโนมัติและตั้งสถานะเริ่มต้นเป็น Pending",
    body: {
      requester_name: "สมชาย ใจดี",
      team: "Sales",
      title: "เพิ่มรายงานยอดขายรายเดือน",
      impact: "ลดเวลาในการจัดทำรายงาน 3 ชั่วโมงต่อสัปดาห์",
      priority: "High",
    },
  },
  {
    method: "POST",
    path: "/requirements/update",
    title: "อัปเดตสถานะ / ยกเลิกงาน",
    description: 'ตรวจชื่อผู้แจ้งก่อนอัปเดต ใช้ status: "Cancelled" เพื่อลบรายการถาวร',
    body: {
      req_code: "REQ-001",
      requester_name: "กิตติพงษ์",
      status: "In Progress",
    },
  },
];
export function ApiDocs({ onChanged }: { onChanged: () => void }) {
  const [selected, setSelected] = useState(0);
  const [payload, setPayload] = useState(
    JSON.stringify(endpoints[1].body, null, 2),
  );
  const [status, setStatus] = useState("");
  const [result, setResult] = useState("ส่งคำขอเพื่อดู response ที่นี่");
  const [meta, setMeta] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const endpoint = endpoints[selected];
  function choose(index: number) {
    setSelected(index);
    setPayload(JSON.stringify(endpoints[index].body, null, 2));
    setMeta("");
    setResult("ส่งคำขอเพื่อดู response ที่นี่");
  }
  async function run(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMeta("");
    try {
      const body = endpoint.method === "POST" ? JSON.parse(payload) : undefined;
      const response = await sendApi(
        `${endpoint.path}${endpoint.method === "GET" && status ? `?status=${encodeURIComponent(status)}` : ""}`,
        endpoint.method,
        body,
      );
      setResult(JSON.stringify(response.result, null, 2));
      setMeta(`HTTP ${response.status} · ${response.elapsed} ms`);
      if (response.result.success && endpoint.method === "POST") onChanged();
    } catch (error) {
      setResult(
        error instanceof SyntaxError
          ? "JSON ไม่ถูกต้อง กรุณาตรวจสอบ payload"
          : error instanceof Error
            ? error.message
            : "ส่งคำขอไม่สำเร็จ",
      );
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${apiBase}${endpoint.path}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setResult("คัดลอกไม่สำเร็จ กรุณาคัดลอก URL จากช่องด้านบน");
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">DEVELOPER RESOURCES</div>
          <h1>
            API Documentation<span className="heading-dot">.</span>
          </h1>
          <p>เชื่อมต่อระบบของคุณเข้ากับ Requirement Portal</p>
        </div>
        <span className="version-pill">
          <Braces size={16} aria-hidden="true" /> REST API · v1
        </span>
      </div>
      <div className="api-notice">
        <Terminal size={20} aria-hidden="true" />
        <div>
          <strong>{isDemo ? "Demo API Console" : "Live API Console"}</strong>
          <p>
            {isDemo
              ? "คำขอทดสอบใช้ HTTP handler ในเบราว์เซอร์ และเปลี่ยนข้อมูล Demo เท่านั้น"
              : "คำขอทดสอบจะส่งไปยัง Supabase API จริง และเปลี่ยนข้อมูลจริง"}
          </p>
        </div>
      </div>
      <div className="docs-grid">
        <aside className="endpoint-list">
          <div className="section-label">ENDPOINTS</div>
          {endpoints.map((item, index) => (
            <button
              key={`${item.method}${item.path}`}
              className={`endpoint-button ${selected === index ? "active" : ""}`}
              disabled={busy}
              onClick={() => choose(index)}
              aria-pressed={selected === index}
            >
              <span className={`method ${item.method.toLowerCase()}`}>
                {item.method}
              </span>
              <span>{item.title}</span>
            </button>
          ))}
          <div className="contract-note">
            <strong>Response contract</strong>
            <p>
              HTTP 200 ทุก response จาก handler
              <br />
              ตรวจผลจาก <code>success</code> เสมอ
            </p>
            <p>
              รองรับ CORS และ OPTIONS
              <br />
              Content-Type: application/json
            </p>
          </div>
        </aside>
        <section className="api-panel">
          <div className="api-panel-heading">
            <h2>{endpoint.title}</h2>
            <p>{endpoint.description}</p>
          </div>
          <div className="url-bar">
            <span className={`method ${endpoint.method.toLowerCase()}`}>
              {endpoint.method}
            </span>
            <code>
              {apiBase}
              {endpoint.path}
            </code>
            <button
              className="icon-button"
              onClick={copy}
              aria-label="คัดลอก URL"
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
          <form onSubmit={run} className="api-console">
            {endpoint.method === "GET" ? (
              <label>
                Query parameter: status <span className="muted">(ไม่บังคับ)</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="">ทั้งหมด — ไม่ส่ง status</option>
                  <option>Pending</option>
                  <option>In Progress</option>
                  <option>Done</option>
                </select>
              </label>
            ) : (
              <label>
                Request body <span className="mono muted">JSON</span>
                <textarea
                  className="code-editor"
                  rows={10}
                  value={payload}
                  spellCheck={false}
                  onChange={(e) => setPayload(e.target.value)}
                  required
                />
              </label>
            )}
            {selected === 2 && (
              <p className="helper">
                status: Pending | In Progress | Done | Cancelled (ลบถาวร) ·
                ชื่อต้องตรงกับเจ้าของรายการ
              </p>
            )}
            <div className="console-actions">
              <span className="helper">
                {isDemo ? "กำลังใช้ข้อมูล Demo ในเครื่อง" : "คำขอนี้ทำงานกับข้อมูลจริง"}
              </span>
              <button className="button primary" disabled={busy}>
                {busy ? (
                  <LoaderCircle className="spin" size={16} />
                ) : (
                  <Play size={16} aria-hidden="true" />
                )}
                {busy ? "กำลังส่ง…" : "ทดสอบ API"}
              </button>
            </div>
          </form>
          <div className="response-heading">
            <strong>Response</strong>
            <span role="status">{meta}</span>
          </div>
          <pre className="response-code" aria-live="polite">
            {result}
          </pre>
        </section>
      </div>
      <section className="api-reference">
        <h2>รูปแบบข้อมูลและข้อผิดพลาด</h2>
        <p>
          team: Sales, Marketing, Ops, Product · priority: High, Medium, Low ·
          ชื่อผู้แจ้ง 1–100 ตัวอักษร · หัวข้อ 1–200 ตัวอักษร · ผลกระทบ 1–4,000 ตัวอักษร
        </p>
        <div className="reference-grid">
          <div>
            <h3>สำเร็จ</h3>
            <pre>
              {JSON.stringify(
                {
                  success: true,
                  data: { req_code: "REQ-007", status: "Pending" },
                },
                null,
                2,
              )}
            </pre>
          </div>
          <div>
            <h3>ไม่สำเร็จ</h3>
            <pre>
              {JSON.stringify(
                {
                  success: false,
                  error: {
                    code: "OWNER_MISMATCH_OR_NOT_FOUND",
                    message: "ไม่พบรายการ หรือชื่อผู้แจ้งไม่ตรงกับเจ้าของรายการ",
                  },
                },
                null,
                2,
              )}
            </pre>
          </div>
        </div>
        <p className="helper">
          data ของ GET เป็น array, POST สร้าง/อัปเดตเป็น object เต็ม, ลบเป็น{" "}
          {`{ req_code, deleted: true }`}. Network หรือ gateway errors อาจมี HTTP
          status อื่นได้
        </p>
      </section>
    </>
  );
}

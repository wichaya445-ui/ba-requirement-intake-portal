import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  CheckCheck,
  Clock3,
  Code2,
  FileText,
  LayoutDashboard,
  ListFilter,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react";
import {
  STATUSES,
  TEAMS,
  type Requirement,
  type Status,
  type UpdateInput,
} from "../supabase/functions/_shared/domain";
import { api, isDemo, supabase } from "./lib/api";
import { ApiDocs } from "./components/ApiDocs";
import { Modal } from "./components/Modal";
import { RequestForm } from "./components/RequestForm";
import { ConfirmForm } from "./components/ConfirmForm";
type Action =
  | { type: "create" }
  | { type: "update"; row: Requirement; status: UpdateInput["status"] };
const dateFormatter = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "2-digit",
});
function dateLabel(date: string) {
  return dateFormatter.format(new Date(date));
}
function getTab() {
  return window.location.hash === "#api-docs" ? "api-docs" : "dashboard";
}
export default function App() {
  const [tab, setTab] = useState(getTab);
  const [rows, setRows] = useState<Requirement[]>([]);
  const [status, setStatus] = useState("All");
  const [team, setTeam] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connection, setConnection] = useState(
    isDemo ? "Demo · ข้อมูลในเครื่อง" : "กำลังเชื่อมต่อ Realtime",
  );
  const [connected, setConnected] = useState(false);
  const [action, setAction] = useState<Action | null>(null);
  const [notice, setNotice] = useState("");
  const version = useRef(0);
  const mainRef = useRef<HTMLElement>(null);
  const previousTab = useRef(tab);
  const load = useCallback(async () => {
    const current = ++version.current;
    try {
      const data = await api.list();
      if (current === version.current) {
        setRows(data);
        setError("");
      }
    } catch (reason) {
      if (current === version.current)
        setError(reason instanceof Error ? reason.message : "โหลดข้อมูลไม่สำเร็จ");
    } finally {
      if (current === version.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
    const hash = () => setTab(getTab());
    const changed = () => {
      void load();
    };
    const storage = (event: StorageEvent) => {
      if (event.key === "ba-intake-demo-v1") changed();
    };
    const online = () => {
      changed();
    };
    window.addEventListener("hashchange", hash);
    window.addEventListener("online", online);
    window.addEventListener("requirements-changed", changed);
    window.addEventListener("storage", storage);
    const channel = supabase
      ?.channel("portal-requirements")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "requirements" },
        changed,
      )
      .subscribe((state) => {
        setConnected(state === "SUBSCRIBED");
        setConnection(
          state === "SUBSCRIBED"
            ? "Realtime connected"
            : state === "CHANNEL_ERROR" || state === "TIMED_OUT"
              ? "Realtime ขัดข้อง · กดรีเฟรชเพื่ออัปเดต"
              : "กำลังเชื่อมต่อ Realtime",
        );
        if (state === "SUBSCRIBED") changed();
      });
    return () => {
      ++version.current;
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("online", online);
      window.removeEventListener("requirements-changed", changed);
      window.removeEventListener("storage", storage);
      if (channel) void supabase?.removeChannel(channel);
    };
  }, [load]);
  useEffect(() => {
    if (previousTab.current !== tab) {
      previousTab.current = tab;
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [tab]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  const filtered = rows.filter(
    (row) =>
      (status === "All" || row.status === status) &&
      (team === "All" || row.team === team) &&
      `${row.req_code} ${row.title} ${row.requester_name} ${row.impact}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const stats = [
    {
      title: "งานทั้งหมด",
      english: "Total Requests",
      value: rows.length,
      icon: FileText,
      className: "total",
      detail: "Requirement ทั้งหมดในระบบ",
    },
    {
      title: "งานเร่งด่วน",
      english: "High Priority",
      value: rows.filter((row) => row.priority === "High").length,
      icon: Zap,
      className: "urgent",
      detail: "รายการที่มีความสำคัญสูง",
    },
    {
      title: "รอดำเนินการ",
      english: "Pending",
      value: rows.filter((row) => row.status === "Pending").length,
      icon: Clock3,
      className: "pending",
      detail: "รายการที่รอทีมรับดำเนินการ",
    },
  ];
  function saved() {
    setAction(null);
    setNotice(
      action?.type === "create"
        ? "แจ้ง Requirement ใหม่เรียบร้อยแล้ว"
        : action?.type === "update" && action.status === "Cancelled"
          ? "ลบรายการเรียบร้อยแล้ว"
          : "อัปเดตสถานะเรียบร้อยแล้ว",
    );
    void load();
  }
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        ข้ามไปเนื้อหา
      </a>
      <header className="header">
        <div className="header-inner">
          <a
            className="brand"
            href="#dashboard"
            aria-label="BA Requirement Intake Portal หน้า Dashboard"
          >
            <span className="brand-mark">
              <BriefcaseBusiness size={24} aria-hidden="true" />
            </span>
            <span>
              <strong>
                BA Requirement
                <span className="brand-second"> Intake Portal</span>
              </strong>
              <small>BA & BOS WORKSPACE</small>
            </span>
          </a>
          <nav aria-label="เมนูหลัก">
            <a
              href="#dashboard"
              className={tab === "dashboard" ? "nav-link active" : "nav-link"}
              aria-current={tab === "dashboard" ? "page" : undefined}
            >
              <LayoutDashboard size={17} aria-hidden="true" />
              Dashboard
            </a>
            <a
              href="#api-docs"
              className={tab === "api-docs" ? "nav-link active" : "nav-link"}
              aria-current={tab === "api-docs" ? "page" : undefined}
            >
              <Code2 size={19} aria-hidden="true" />
              API Docs
            </a>
          </nav>
          <div className="workspace-label">
            <Users size={17} aria-hidden="true" />
            <span>BA & BOS Team</span>
            <span className="avatar">BA</span>
          </div>
        </div>
      </header>
      <main id="main" ref={mainRef} tabIndex={-1} className="main-container">
        <div className="breadcrumb">
          <span>Workspace</span>
          <span>/</span>
          <strong>{tab === "dashboard" ? "Dashboard" : "API Docs"}</strong>
        </div>
        {tab === "dashboard" ? (
          <>
            <div className="page-heading">
              <div>
                <div className="eyebrow">REQUIREMENT MANAGEMENT</div>
                <h1>
                  ทุกความต้องการ เริ่มต้นที่นี่<span className="heading-dot">.</span>
                </h1>
                <p>พื้นที่กลางสำหรับรับแจ้งและติดตาม Requirement ของทีม BA & BOS</p>
              </div>
              <button
                className="button primary new-request"
                onClick={() => setAction({ type: "create" })}
              >
                <Plus size={19} aria-hidden="true" />
                แจ้ง Requirement ใหม่
              </button>
            </div>
            <section className="stats-grid" aria-label="สถิติ Requirement">
              {stats.map(({ icon: Icon, ...stat }) => (
                <article
                  className={`stat-card ${stat.className}`}
                  key={stat.title}
                >
                  <div className="stat-top">
                    <span>
                      {stat.title}
                      <small>{stat.english}</small>
                    </span>
                    <span className="stat-icon">
                      <Icon size={22} aria-hidden="true" />
                    </span>
                  </div>
                  <div className="stat-bottom">
                    <strong>
                      {loading || error
                        ? "—"
                        : String(stat.value).padStart(2, "0")}
                    </strong>
                    <span>{stat.detail}</span>
                  </div>
                </article>
              ))}
            </section>
            <section
              className="requests-section"
              aria-label="รายการ Requirement"
            >
              <div className="list-heading">
                <div>
                  <h2>
                    รายการ Requirement{" "}
                    <span className="count">{rows.length}</span>
                  </h2>
                  <p>ติดตามความคืบหน้าและจัดการทุกคำขอในที่เดียว</p>
                </div>
                <div className={`connection ${connected ? "connected" : ""}`}>
                  {isDemo ? (
                    <Activity size={15} aria-hidden="true" />
                  ) : connected ? (
                    <Wifi size={15} aria-hidden="true" />
                  ) : (
                    <WifiOff size={15} aria-hidden="true" />
                  )}
                  {connection}
                </div>
              </div>
              {isDemo && (
                <div className="demo-banner">
                  <span className="demo-tag">DEMO</span>
                  <span>ข้อมูลตัวอย่างสำหรับทดลองใช้งาน บันทึกเฉพาะในเบราว์เซอร์นี้</span>
                  <a href="#api-docs">
                    สำรวจ API <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </div>
              )}
              <div className="filter-bar">
                <div
                  className="status-tabs"
                  role="group"
                  aria-label="กรองตามสถานะ"
                >
                  {["All", ...STATUSES].map((item) => (
                    <button
                      key={item}
                      onClick={() => setStatus(item)}
                      className={status === item ? "selected" : ""}
                      aria-pressed={status === item}
                    >
                      {item === "All" ? "ทั้งหมด" : item}
                      <span>
                        {
                          rows.filter(
                            (row) => item === "All" || row.status === item,
                          ).length
                        }
                      </span>
                    </button>
                  ))}
                </div>
                <div className="filter-controls">
                  <label className="search-field">
                    <Search size={17} aria-hidden="true" />
                    <input
                      aria-label="ค้นหา Requirement"
                      placeholder="ค้นหา Requirement…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                  <label className="team-select">
                    <ListFilter size={17} aria-hidden="true" />
                    <select
                      aria-label="กรองตามทีม"
                      value={team}
                      onChange={(e) => setTeam(e.target.value)}
                    >
                      <option value="All">ทุกทีม</option>
                      {TEAMS.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="icon-button refresh"
                    aria-label="รีเฟรชรายการ"
                    disabled={loading}
                    onClick={() => {
                      setLoading(true);
                      void load();
                    }}
                  >
                    <RefreshCw size={17} className={loading ? "spin" : ""} />
                  </button>
                </div>
              </div>
              <div className="results-line">
                <span>
                  แสดง <strong>{filtered.length}</strong> รายการ
                  {status !== "All" || team !== "All" || search
                    ? " จากตัวกรองที่เลือก"
                    : "ทั้งหมด"}
                </span>
                <span>
                  <ArrowDownWideNarrow size={15} aria-hidden="true" />
                  ล่าสุดก่อน
                </span>
              </div>
              {error && (
                <div className="error-box page-error" role="alert">
                  <AlertCircle size={20} aria-hidden="true" />
                  <span>{error}</span>
                  <button
                    className="button secondary"
                    onClick={() => {
                      setLoading(true);
                      void load();
                    }}
                  >
                    ลองอีกครั้ง
                  </button>
                </div>
              )}
              {loading && (
                <div className="empty-state" role="status">
                  <LoaderCircle className="spin" />
                  <h3>กำลังโหลด Requirement…</h3>
                </div>
              )}
              {!loading && !error && filtered.length === 0 && (
                <div className="empty-state">
                  <Search size={32} aria-hidden="true" />
                  <h3>
                    {rows.length
                      ? "ไม่พบรายการที่ตรงกับการค้นหา"
                      : "พร้อมรับ Requirement แรกของทีม"}
                  </h3>
                  <p>
                    {rows.length
                      ? "ลองเปลี่ยนตัวกรองหรือคำค้นหาอีกครั้ง"
                      : "เริ่มต้นด้วยการแจ้งความต้องการใหม่ให้ทีม BA & BOS"}
                  </p>
                  <button
                    className="button secondary"
                    onClick={() =>
                      rows.length
                        ? (setSearch(""), setStatus("All"), setTeam("All"))
                        : setAction({ type: "create" })
                    }
                  >
                    {rows.length ? "ล้างตัวกรอง" : "แจ้ง Requirement ใหม่"}
                  </button>
                </div>
              )}
              {!loading && !error && (
                <div className="request-grid">
                  {filtered.map((row) => (
                    <article
                      className={`request-card ${row.priority.toLowerCase()}`}
                      key={row.id}
                    >
                      <div className="card-top">
                        <span className="request-code">{row.req_code}</span>
                        <span
                          className={`priority-badge ${row.priority.toLowerCase()}`}
                        >
                          <span className="priority-dot" />
                          {row.priority} Priority
                        </span>
                      </div>
                      <h3>{row.title}</h3>
                      <div className="impact-label">BUSINESS IMPACT</div>
                      <p className="impact">{row.impact}</p>
                      <div className="request-person">
                        <span
                          className={`person-avatar team-${row.team.toLowerCase()}`}
                        >
                          {row.requester_name.slice(0, 1)}
                        </span>
                        <span className="requester-name">
                          {row.requester_name}
                        </span>
                        <span
                          className={`team-badge team-${row.team.toLowerCase()}`}
                        >
                          {row.team}
                        </span>
                        <time dateTime={row.created_at}>
                          {dateLabel(row.created_at)}
                        </time>
                      </div>
                      <div className="card-footer">
                        <label
                          className={`status-select ${row.status.toLowerCase().replace(" ", "-")}`}
                        >
                          <span className="status-icon">
                            {row.status === "Done" ? (
                              <CheckCheck size={15} aria-hidden="true" />
                            ) : row.status === "In Progress" ? (
                              <LoaderCircle size={15} aria-hidden="true" />
                            ) : (
                              <Clock3 size={15} aria-hidden="true" />
                            )}
                          </span>
                          <select
                            aria-label={`สถานะ ${row.req_code}`}
                            value={row.status}
                            onChange={(e) =>
                              setAction({
                                type: "update",
                                row,
                                status: e.target.value as Status,
                              })
                            }
                          >
                            {STATUSES.map((item) => (
                              <option key={item}>{item}</option>
                            ))}
                          </select>
                        </label>
                        <button
                          className="delete-button"
                          aria-label={`ยกเลิกหรือลบรายการ ${row.req_code}`}
                          onClick={() =>
                            setAction({
                              type: "update",
                              row,
                              status: "Cancelled",
                            })
                          }
                        >
                          <Trash2 size={16} aria-hidden="true" />
                          <span>ยกเลิก / ลบ</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
            <div className="bottom-note">
              <ShieldIcon />
              <span>ทุก Requirement คือจุดเริ่มต้นของการพัฒนาที่ดีขึ้น</span>
            </div>
          </>
        ) : (
          <ApiDocs
            onChanged={() => {
              void load();
            }}
          />
        )}
      </main>
      <footer className="site-footer">
        <span>BA Requirement Intake Portal</span>
        <span>
          Built for better collaboration{" "}
          <span className="footer-divider">|</span> BA & BOS
        </span>
      </footer>
      {notice && (
        <div className="toast" role="status">
          <Check size={18} aria-hidden="true" />
          {notice}
        </div>
      )}
      {action && (
        <Modal
          title={
            action.type === "create"
              ? "แจ้ง Requirement ใหม่"
              : action.status === "Cancelled"
                ? "ยกเลิก / ลบรายการ"
                : "เปลี่ยนสถานะ Requirement"
          }
          subtitle={
            action.type === "create"
              ? "บอกความต้องการของคุณ เพื่อให้ทีมเริ่มต้นได้ตรงจุด"
              : "ยืนยันชื่อเจ้าของรายการก่อนดำเนินการ"
          }
          onClose={() => setAction(null)}
        >
          {action.type === "create" ? (
            <RequestForm onSaved={saved} onClose={() => setAction(null)} />
          ) : (
            <ConfirmForm
              row={action.row}
              status={action.status}
              onSaved={saved}
              onClose={() => setAction(null)}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
function ShieldIcon() {
  return <CheckCheck size={17} aria-hidden="true" />;
}

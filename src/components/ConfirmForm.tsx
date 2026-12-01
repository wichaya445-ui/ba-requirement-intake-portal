import { useRef, useState, type FormEvent } from "react";
import { LoaderCircle, ShieldCheck, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import type {
  Requirement,
  UpdateInput,
} from "../../supabase/functions/_shared/domain";
export function ConfirmForm({
  row,
  status,
  onSaved,
  onClose,
}: {
  row: Requirement;
  status: UpdateInput["status"];
  onSaved: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  const deleting = status === "Cancelled";
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.update({
        req_code: row.req_code,
        requester_name: name,
        status,
      });
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ดำเนินการไม่สำเร็จ");
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="form-body" aria-busy={busy}>
      <div className="request-summary">
        <span className="mono">{row.req_code}</span>
        <strong>{row.title}</strong>
        <p>
          {deleting
            ? "รายการนี้จะถูกลบถาวรและไม่สามารถกู้คืนได้"
            : `เปลี่ยนสถานะจาก ${row.status} เป็น ${status}`}
        </p>
      </div>
      <label>
        ยืนยันชื่อผู้แจ้ง
        <input
          autoFocus
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="กรอกชื่อผู้แจ้งให้ตรงกับรายการ"
          aria-describedby="owner-hint"
          aria-invalid={!!error}
        />
      </label>
      <p id="owner-hint" className="helper">
        กรอกชื่อให้ตรงทุกตัวอักษร ระบบจะตรวจสอบอีกครั้งก่อนดำเนินการ
      </p>
      {error && (
        <p className="error-box" role="alert" ref={errorRef} tabIndex={-1}>
          {error}
        </p>
      )}
      <div className="modal-actions">
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={onClose}
        >
          กลับ
        </button>
        <button
          className={`button ${deleting ? "danger" : "primary"}`}
          disabled={busy}
        >
          {busy ? (
            <LoaderCircle size={18} className="spin" />
          ) : deleting ? (
            <Trash2 size={18} aria-hidden="true" />
          ) : (
            <ShieldCheck size={18} aria-hidden="true" />
          )}
          {busy
            ? "กำลังดำเนินการ…"
            : deleting
              ? "ยืนยันลบรายการ"
              : "ยืนยันเปลี่ยนสถานะ"}
        </button>
      </div>
    </form>
  );
}

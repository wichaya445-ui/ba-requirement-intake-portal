import { useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, LoaderCircle } from "lucide-react";
import {
  FIELD_LIMITS,
  PRIORITIES,
  TEAMS,
  type RequirementInput,
} from "../../supabase/functions/_shared/domain";
import { api, RequestError } from "../lib/api";
export function RequestForm({
  onSaved,
  onClose,
}: {
  onSaved: () => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<RequirementInput>({
    requester_name: "",
    team: "Sales",
    title: "",
    impact: "",
    priority: "Medium",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const errorRef = useRef<HTMLDivElement>(null);
  const field = (name: keyof RequirementInput, value: string) =>
    setForm((previous) => ({ ...previous, [name]: value }));
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setFields({});
    try {
      await api.create(form);
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "บันทึกไม่สำเร็จ");
      if (reason instanceof RequestError) setFields(reason.fields);
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="form-body" aria-busy={busy}>
      {error && (
        <div className="error-box" role="alert" tabIndex={-1} ref={errorRef}>
          {error}
          {Object.keys(fields).length > 0 && (
            <ul>
              {Object.entries(fields).map(([name, message]) => (
                <li key={name}>
                  <a href={`#request-${name}`}>{message}</a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="form-grid">
        <label>
          ชื่อผู้แจ้ง <span className="required">*</span>
          <input
            id="request-requester_name"
            autoFocus
            required
            maxLength={FIELD_LIMITS.requester_name}
            value={form.requester_name}
            onChange={(e) => field("requester_name", e.target.value)}
            placeholder="ชื่อ–นามสกุลของคุณ"
            aria-invalid={!!fields.requester_name}
            aria-describedby={fields.requester_name ? "name-error" : undefined}
          />
          {fields.requester_name && (
            <small id="name-error" className="field-error">
              {fields.requester_name}
            </small>
          )}
        </label>
        <label>
          ทีม <span className="required">*</span>
          <select
            id="request-team"
            value={form.team}
            onChange={(e) => field("team", e.target.value)}
          >
            {TEAMS.map((team) => (
              <option key={team}>{team}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        หัวข้อ Requirement <span className="required">*</span>
        <input
          required
          id="request-title"
          maxLength={FIELD_LIMITS.title}
          value={form.title}
          onChange={(e) => field("title", e.target.value)}
          placeholder="คุณต้องการให้ระบบช่วยอะไร?"
          aria-invalid={!!fields.title}
          aria-describedby={fields.title ? "title-error" : undefined}
        />
        {fields.title && (
          <small id="title-error" className="field-error">
            {fields.title}
          </small>
        )}
      </label>
      <label>
        ผลกระทบทางธุรกิจ <span className="required">*</span>
        <textarea
          required
          rows={4}
          id="request-impact"
          maxLength={FIELD_LIMITS.impact}
          value={form.impact}
          onChange={(e) => field("impact", e.target.value)}
          placeholder="อธิบายปัญหา ประโยชน์ที่คาดหวัง หรือผลกระทบต่อทีม"
          aria-invalid={!!fields.impact}
          aria-describedby={fields.impact ? "impact-error" : undefined}
        />
        {fields.impact && (
          <small id="impact-error" className="field-error">
            {fields.impact}
          </small>
        )}
      </label>
      <fieldset>
        <legend>
          ระดับความเร่งด่วน <span className="required">*</span>
        </legend>
        <div className="priority-options">
          {PRIORITIES.map((priority) => (
            <label
              key={priority}
              className={`priority-choice ${priority.toLowerCase()} ${form.priority === priority ? "selected" : ""}`}
            >
              <input
                type="radio"
                name="priority"
                value={priority}
                checked={form.priority === priority}
                onChange={() => field("priority", priority)}
              />
              {priority}
              <span>
                {priority === "High"
                  ? "เร่งด่วน"
                  : priority === "Medium"
                    ? "ปานกลาง"
                    : "ทั่วไป"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="helper">งานใหม่จะเริ่มที่ Pending และได้รับรหัสงานอัตโนมัติ</p>
      <div className="modal-actions">
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={onClose}
        >
          ยกเลิก
        </button>
        <button className="button primary" disabled={busy}>
          {busy ? (
            <LoaderCircle className="spin" size={18} />
          ) : (
            <ArrowUpRight aria-hidden="true" size={18} />
          )}{" "}
          {busy ? "กำลังบันทึก…" : "ส่ง Requirement"}
        </button>
      </div>
    </form>
  );
}

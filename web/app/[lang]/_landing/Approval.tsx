// "AI drafts the plan. A clinician decides.": an example plan the visitor can switch between the AI's draft and
// the approved plan. Works without JavaScript: the switch is two radio buttons and CSS (landing.css, "Approval")
// shows the clinician's change, ticks the notes and presses the stamp.
import type { ReactNode } from "react";
import type { Landing } from "@/lib/landing-i18n";
import { Icon } from "../Icon";

// note: the demo-mode note (DemoNote.tsx), or nothing.
export function Approval({ A, note }: { A: Landing["approve"]; note: ReactNode }) {
  return (
    <section className="lp-sec lp-approve" aria-labelledby="lp-approve-title">
      <div className="lp-wrap lp-approve-grid">
        <div className="lp-approve-copy">
          <h2 id="lp-approve-title" className="lp-h2">
            {A.title}
          </h2>
          <p>{A.lead}</p>
          {note}
          <fieldset className="lp-switch">
            <legend className="lp-vh">{A.view}</legend>
            <label>
              <input type="radio" name="lp-plan" className="lp-p0" value="draft" defaultChecked />
              <span>{A.draft}</span>
            </label>
            <label>
              <input type="radio" name="lp-plan" className="lp-p1" value="approved" />
              <span>{A.approved}</span>
            </label>
          </fieldset>
        </div>

        <div className="lp-doc-wrap">
          <article className="lp-doc" aria-label={A.docTitle}>
            <header className="lp-doc-head">
              <p className="lp-doc-title">{A.docTitle}</p>
              <span className="lp-doc-tag">{A.example}</span>
            </header>
            <p className="lp-doc-state">
              <span className="lp-doc-draft">
                <Icon name="eyeOff" />
                {A.draftBadge}
              </span>
              <span className="lp-doc-sent">
                <Icon name="check" />
                {A.sent}
              </span>
            </p>
            <dl className="lp-doc-rows">
              {A.rows.map((r, i) => (
                <div key={i} className={r.approved ? "lp-doc-row lp-doc-edited" : "lp-doc-row"}>
                  <dt>{r.label}</dt>
                  <dd>
                    {r.approved ? (
                      <>
                        <span className="lp-was">{r.draft}</span>
                        <span className="lp-now">{r.approved}</span>
                        <span className="lp-edit">
                          <Icon name="clinician" />
                          {A.edited}
                        </span>
                      </>
                    ) : (
                      r.draft
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="lp-doc-end">
              {/* The draft keeps a dashed place for the stamp; the stamp and its note show once the plan is approved
                  (hidden with visibility, so screen readers only meet what is shown). */}
              <p className="lp-doc-pending">{A.pending}</p>
              <p className="lp-doc-foot">{A.stampNote}</p>
              <div className="lp-stamp">
                <Icon name="approved" />
                <span>
                  <b>{A.stamp}</b>
                  <small>{A.stampBy}</small>
                </span>
              </div>
            </div>
          </article>

          <aside className="lp-notes" aria-label={A.notesTitle}>
            <p className="lp-notes-title">
              <span className="lp-notes-draft">{A.notesTitle}</span>
              <span className="lp-notes-done">{A.notesChecked}</span>
            </p>
            <ul>
              {A.notes.map((n, i) => (
                <li key={i}>
                  <span className="lp-note-mark" aria-hidden="true">
                    <Icon name="check" />
                  </span>
                  {n}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}

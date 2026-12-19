// Shows a plan draft in a readable way for the clinician.
import type { PlanDraft } from "@/lib/planner/schema";
import type { Finding } from "@/lib/planner/checks";

const List = ({ items }: { items: string[] }) =>
  items.length ? <ul>{items.map((i, n) => <li key={n}>{i}</li>)}</ul> : <p className="muted">None.</p>;

export function PlanView({ plan: p, findings }: { plan: PlanDraft; findings: Finding[] }) {
  return (
    <div className="plan-body">
      <section className={findings.length ? "checks checks-warn" : "checks"}>
        <h4>Automatic safety checks</h4>
        {findings.length ? (
          <ul>{findings.map((f, i) => <li key={i}><strong>{f.level === "block" ? "BLOCK" : "Check"}:</strong> {f.message}</li>)}</ul>
        ) : <p>All checks passed. A clinician still needs to read the whole plan.</p>}
      </section>

      <section>
        <h4>For the clinician</h4>
        <h5>Risks spotted</h5><List items={p.for_clinician.risks_spotted} />
        <h5>Assumptions made</h5><List items={p.for_clinician.assumptions_made} />
        <h5>Questions to check</h5><List items={p.for_clinician.questions_to_check} />
        <h5>Suggested tests</h5><List items={p.for_clinician.suggested_tests} />
        <h5>Guidance used</h5><List items={p.for_clinician.guidance_used} />
      </section>

      <section>
        <h4>Message to the client (sent only after approval)</h4>
        <p className="client-msg" lang={p.client_summary.language}>{p.client_summary.text}</p>
      </section>

      <section>
        <h4>Goals</h4>
        <p><strong>Weight:</strong> {p.goals.weight}</p>
        <List items={p.goals.other} />
      </section>

      <section>
        <h4>Medicine reminders (as prescribed, never changed)</h4>
        <ul>{p.medication_reminders.map((m, i) => <li key={i}><strong>{m.medicine}:</strong> {m.reminder}</li>)}</ul>
      </section>

      <section>
        <h4>Diet</h4>
        <List items={p.diet_plan.principles} />
        {p.diet_plan.days.map((d) => (
          <details key={d.day}>
            <summary>Day {d.day}: {d.theme}</summary>
            <table className="staff-table meal-table">
              <tbody>
                {d.meals.map((m, i) => (
                  <tr key={i}>
                    <th scope="row">{m.time} {m.slot}</th>
                    <td>{m.items.map((it) => `${it.food} (${it.portion})`).join("; ")}{m.note && <em> {m.note}</em>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        ))}
        <h5>Swaps</h5>
        <ul>{p.diet_plan.swaps.map((s, i) => <li key={i}>{s.from} → {s.to}: {s.why}</li>)}</ul>
        <p><strong>Family kitchen:</strong> {p.diet_plan.family_tip}</p>
      </section>

      <section>
        <h4>Activity</h4>
        <ul>{p.activity_plan.weeks.map((w, i) => <li key={i}><strong>{w.week} ({w.daily_minutes} min a day):</strong> {w.what}. {w.how}</li>)}</ul>
        <h5>Safety notes</h5><List items={p.activity_plan.safety_notes} />
      </section>

      <section>
        <h4>Daily habits</h4>
        <ul>{p.daily_habits.map((h, i) => <li key={i}><strong>{h.habit}</strong> ({h.when}): {h.how}</li>)}</ul>
        <p><strong>Saathi tracks this week:</strong> {p.weekly_target_for_saathi.target}. {p.weekly_target_for_saathi.how_saathi_checks}</p>
      </section>
    </div>
  );
}

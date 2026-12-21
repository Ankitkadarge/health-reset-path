"use client";
// Progress: the last 7 days from the client's own check-ins (same arithmetic the care team sees),
// what got in the way, and the plan reviews so far.
import { adherence, type CheckinLite } from "@/lib/planner/adherence";
import { fill } from "@/lib/client-i18n";
import type { AppDict, Reason, ReviewStatus } from "@/lib/app-i18n";
import type { Lang } from "@/lib/i18n";
import { Icon } from "../Icon";
import { CardTitle, plain } from "./ui";

export type ReviewRow = { id: string; created_at: string; trigger: keyof AppDict["reviewTrigger"]; status: ReviewStatus };

export function ProgressCard({ lang, app, checkins, reviews, onNotWorking, canAsk }: {
  lang: Lang; app: AppDict; checkins: CheckinLite[]; reviews: ReviewRow[]; onNotWorking: () => void; canAsk: boolean;
}) {
  const a = adherence(checkins, 7);
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === "en" ? "en-IN" : `${lang}-IN`, { day: "numeric", month: "short" });
  const areas = (["meals", "movement", "medication", "sleep"] as const).filter((k) => a.by_area[k].pct !== null);

  return (
    <>
      <section className="card">
        <CardTitle icon="chart">{app.progressTitle}</CardTitle>
        {a.rated === 0 && a.days_with_checkin === 0 ? <p>{app.noData}</p> : (<>
          <p className="progress-days"><Icon name="calendar" /><strong>{fill(app.daysChecked, { n: String(Math.min(7, a.days_with_checkin)) })}</strong></p>
          <ul className="progress-bars">
            {areas.map((k) => (
              <li key={k}>
                <span className="progress-label">{app.areas[k]}</span>
                <span className="progress-pct">{a.by_area[k].pct}% {app.onPlan}</span>
                <span className="progress-track" aria-hidden="true"><span className="progress-fill" style={{ width: `${a.by_area[k].pct}%` }} /></span>
              </li>
            ))}
          </ul>
        </>)}
        {a.barriers.length > 0 && (<>
          <h3>{app.barriersTitle}</h3>
          <ul className="barrier-list">
            {a.barriers.map((b) => (
              <li key={b.category}>
                <strong>{app.reasons[b.category as Reason] ?? b.category}</strong> <span className="count-tag">{fill(app.timesLabel, { n: String(b.count) })}</span>
                {b.examples[0] && <span className="barrier-example">“{b.examples[0]}”</span>}
              </li>
            ))}
          </ul>
        </>)}
        {canAsk && <p className="progress-ask"><button type="button" className="button" onClick={onNotWorking}><Icon name="help" />{plain(app.chips.notWorking)}</button></p>}
      </section>

      <section className="card">
        <CardTitle icon="calendar">{app.reviewsTitle}</CardTitle>
        {reviews.length === 0 ? <p>{app.noReviews}</p> : (
          <ul className="review-list">
            {reviews.map((r) => (
              <li key={r.id}>
                <strong>{app.reviewTrigger[r.trigger] ?? r.trigger}</strong> <span className="review-date">{date(r.created_at)}</span>
                <span className="review-status">{app.reviewStatus[r.status] ?? r.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

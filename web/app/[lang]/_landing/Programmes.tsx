// "Choose your programme": one switch for 3, 6 or 12 months and one panel for the chosen length.
// Works without JavaScript: the switch is radio buttons; CSS (landing.css, "Programmes") shows the chosen panel and
// fills the 12 month blocks. All panels share one grid cell, so the page does not jump when the choice changes.
import Link from "next/link";
import { PROGRAMME_MONTHS, type Dict, type Lang } from "@/lib/i18n";

// The programme we suggest for most people (shown as "Recommended", never as "most popular").
const RECOMMENDED_MONTHS = 6;

export function Programmes({ lang, P, pick }: { lang: Lang; P: Dict["programmes"]; pick: string }) {
  return (
    <div className="lp-prog">
      <fieldset className="lp-seg">
        <legend className="lp-vh">{pick}</legend>
        {P.plans.map((p, i) => {
          const months = PROGRAMME_MONTHS[i];
          return (
            <label key={months}>
              <input type="radio" name="lp-months" className={`lp-m${months}`} value={months} defaultChecked={months === RECOMMENDED_MONTHS} />
              <span className="lp-seg-label">{p.label}</span>
              {months === RECOMMENDED_MONTHS && <span className="lp-seg-rec">{P.recommended}</span>}
            </label>
          );
        })}
      </fieldset>

      <div className="lp-prog-card">
        {/* 12 blocks, one per month, filled for the chosen length. The panel says it in words. */}
        <div className="lp-meter" aria-hidden="true">
          {Array.from({ length: 12 }, (_, m) => (
            <i key={m} style={{ "--k": m } as React.CSSProperties} />
          ))}
        </div>
        <div className="lp-prog-panels">
          {P.plans.map((p, i) => {
            const months = PROGRAMME_MONTHS[i];
            return (
              <div key={months} className="lp-prog-panel" data-m={months}>
                <p className="lp-prog-len">{p.label}</p>
                <h3 className="lp-h3">{p.title}</h3>
                <p>{p.body}</p>
                <Link className={months === RECOMMENDED_MONTHS ? "lp-btn" : "lp-btn lp-btn-quiet"} href={`/${lang}/start?months=${months}`}>
                  {p.button}
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

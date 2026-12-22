// India in 100 adults: about 11 have diabetes and about 15 have prediabetes (ICMR-INDIAB, 11.4% and 15.3%).
// The dots are decoration for sighted readers; the legend says the same in full sentences.
// Colours checked with the dataviz palette validator on white (cobalt #2F5FA8, orange #E2741A): all checks pass.
// Hovering a legend line lights up its dots (landing.css, "India").
const DIABETES = 11;
const PREDIABETES = 15;

export function IndiaDots({ diabetes, pre, note }: { diabetes: string; pre: string; note: string }) {
  return (
    <div className="lp-india-chart">
      <div className="lp-dots" aria-hidden="true">
        {Array.from({ length: 100 }, (_, i) => (
          <i
            key={i}
            className={i < DIABETES ? "lp-dot-d" : i < DIABETES + PREDIABETES ? "lp-dot-p" : undefined}
            style={{ "--i": i } as React.CSSProperties}
          />
        ))}
      </div>
      <ul className="lp-legend">
        <li className="lp-leg-d">
          <span className="lp-swatch" aria-hidden="true" />
          {diabetes}
        </li>
        <li className="lp-leg-p">
          <span className="lp-swatch" aria-hidden="true" />
          {pre}
        </li>
      </ul>
      <p className="lp-dots-note">{note}</p>
    </div>
  );
}

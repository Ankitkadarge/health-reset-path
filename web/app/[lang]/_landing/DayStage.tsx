// "A day with Saathi": an example day on the phone, from the morning check-in to the evening report.
// Built to work without JavaScript: the times are radio buttons, and CSS (landing.css, "Day stage") shows the
// messages up to the chosen time, fills today's ring, and changes the sky. DayPlayer only adds the autoplay.
import Image from "next/image";
import { DAY_TOTAL, type Landing, type Msg } from "@/lib/landing-i18n";
import { Icon } from "../Icon";
import { DayPlayer } from "./DayPlayer";
import { MealPhoto } from "./MealPhoto";
import { PhoneTilt } from "./PhoneTilt";

// Timing of the messages within one moment (ms): Saathi "types" for DOTS before each of her messages.
const DOTS = 750;
const LAND = 420; // a bubble landing
const GAP = 520; // a pause before the next message
// The phone's clock for each moment (the same in every language).
const CLOCK = ["7:00", "8:30", "1:30", "7:00", "9:00"];

type Timed = { msg: Msg; dots: number; at: number };

/** When each message of one moment appears, and how long the moment stays before the day moves on. */
function schedule(msgs: Msg[]): { timed: Timed[]; ms: number } {
  let t = 120;
  const timed = msgs.map((msg) => {
    const dots = t;
    if (msg.from === "saathi") t += DOTS;
    const at = t;
    t += LAND + GAP;
    return { msg, dots, at };
  });
  // Time to read, on top of the messages arriving: about 20 ms a letter (people skim; they can pause or pick a
  // time), at least 2.2 s, at most 9 s for the whole moment.
  const letters = msgs.reduce((n, m) => n + (m.from === "photo" ? 30 : m.text.length), 0);
  return { timed, ms: Math.min(9000, t + Math.max(2200, letters * 20)) };
}

export function DayStage({ id, L, saathi, meal }: { id: string; L: Landing["day"]; saathi: string; meal: Landing["meal"] }) {
  const stops = L.stops.map((s) => ({ ...s, ...schedule(s.msgs) }));
  const [countBefore, countAfter] = L.ringCount.replace("{total}", String(DAY_TOTAL)).split("{done}");

  return (
    <section id={id} className="lp-day" aria-label={L.label} data-play="off">
      {/* The sky behind the phone: the sun's glow crosses it and a few soft clouds drift by during the day; at night,
          the moon and the stars. Decoration only. */}
      <div className="lp-sky" aria-hidden="true">
        <span className="lp-glow" />
        <span className="lp-cloud lp-cloud-1" />
        <span className="lp-cloud lp-cloud-2" />
        <span className="lp-cloud lp-cloud-3" />
        <span className="lp-moon" />
        <span className="lp-stars">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      </div>

      <div className="lp-day-head">
        <p className="lp-day-cap">{L.caption}</p>
        {/* The chosen moment's name, large. Screen readers hear it from the chosen time below. */}
        <p className="lp-day-now" aria-hidden="true">
          {stops.map((s, i) => (
            <span key={i} data-s={i}>
              {s.title}
            </span>
          ))}
        </p>
        <DayPlayer stage={id} play={L.play} pause={L.pause} replay={L.replay} />
        <PhoneTilt stage={id} />
      </div>

      <div className="lp-day-main">
        <div className="lp-phone">
          <div className="lp-screen">
            <div className="lp-status" aria-hidden="true">
              <span className="lp-clock">
                {CLOCK.map((c, i) => (
                  <span key={i} data-s={i}>
                    {c}
                  </span>
                ))}
              </span>
              <span className="lp-island" />
              <span className="lp-status-icons">
                <i />
                <i />
                <i />
              </span>
            </div>
            <div className="lp-phone-head">
              <span className="lp-avatar-wrap">
                <Image className="lp-avatar" src="/saathi.jpg" alt="" width={36} height={36} />
              </span>
              <span>
                <b>{saathi}</b>
                <small>{L.role}</small>
              </span>
              {/* On phones, where the cards beside the phone don't fit: today's ring, small, in the chat's top bar. */}
              <span className="lp-mini-ring" aria-hidden="true">
                <svg viewBox="0 0 48 48">
                  <circle className="lp-ring-track" cx="24" cy="24" r="18" pathLength={DAY_TOTAL} />
                  <circle className="lp-ring-fill" cx="24" cy="24" r="18" pathLength={DAY_TOTAL} />
                </svg>
                <span className="lp-mini-count">
                  <span className="lp-count" />/{DAY_TOTAL}
                </span>
              </span>
            </div>
            {/* Newest at the bottom, like a chat: column-reverse keeps the view at the end as messages arrive. */}
            <div className="lp-chat">
              <ol className="lp-chat-in">
                {stops.flatMap((s, i) =>
                  s.timed.map(({ msg, dots, at }, j) => {
                    const style = { "--dots": `${dots}ms`, "--at": `${at}ms` } as React.CSSProperties;
                    if (msg.from === "photo") {
                      return (
                        <li key={`${i}-${j}`} className="lp-msg lp-from-me" data-s={i} style={style}>
                          <span className="lp-vh">{L.client}: </span>
                          <span className="lp-bubble lp-photo">
                            <MealPhoto kind={meal} alt={L.photoAlt} />
                          </span>
                        </li>
                      );
                    }
                    return (
                      <li key={`${i}-${j}`} className={`lp-msg lp-from-${msg.from}`} data-s={i} style={style}>
                        {msg.from === "saathi" && (
                          <span className="lp-typing" aria-hidden="true">
                            <i />
                            <i />
                            <i />
                          </span>
                        )}
                        <span className="lp-vh">{msg.from === "saathi" ? saathi : L.client}: </span>
                        <span className="lp-bubble">{msg.text}</span>
                      </li>
                    );
                  }),
                )}
              </ol>
            </div>
            <div className="lp-phone-input" aria-hidden="true">
              <span />
              <Icon name="camera" />
              <Icon name="send" />
            </div>
          </div>
          {/* Light on the glass; it moves a little when the phone tilts toward the mouse (PhoneTilt). */}
          <span className="lp-glass" aria-hidden="true" />
        </div>

        <div className="lp-side">
          {/* Today's list: the ring fills as steps are ticked. The number is drawn by CSS from --n. */}
          <div className="lp-card lp-ring-card" aria-hidden="true">
            <svg className="lp-ring" viewBox="0 0 48 48">
              <circle className="lp-ring-track" cx="24" cy="24" r="19" pathLength={DAY_TOTAL} />
              <circle className="lp-ring-fill" cx="24" cy="24" r="19" pathLength={DAY_TOTAL} />
            </svg>
            <span className="lp-ring-text">
              <span className="lp-card-title">{L.ringTitle}</span>
              <span className="lp-ring-count">
                {countBefore}
                <span className="lp-count" />
                {countAfter}
              </span>
            </span>
          </div>
          <div className="lp-card lp-care-card">
            <p className="lp-card-title">
              <Icon name="team" />
              {L.careTitle}
            </p>
            <p className="lp-care">
              {stops.map((s, i) => (
                <span key={i} data-s={i} className={i === 3 ? "lp-care-flag" : undefined}>
                  {s.care}
                </span>
              ))}
            </p>
          </div>
        </div>
      </div>

      <fieldset className="lp-times">
        <legend className="lp-vh">{L.times}</legend>
        {stops.map((s, i) => (
          <label key={i} className="lp-time" style={{ "--ms": `${s.ms}ms` } as React.CSSProperties}>
            <input type="radio" name={`${id}-time`} className={`lp-t${i}`} value={i} defaultChecked={i === 0} data-ms={s.ms} />
            <span className="lp-time-dot" aria-hidden="true" />
            <span className="lp-time-t">{s.time}</span>
            <span className="lp-time-n">{s.title}</span>
            <span className="lp-time-bar" aria-hidden="true" />
          </label>
        ))}
      </fieldset>
    </section>
  );
}

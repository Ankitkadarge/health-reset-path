# Health Reset Path · web app

One Next.js app for clients and the care team. Live address: https://health-reset-path.vercel.app

A person with metabolic conditions enrols on the website, the **planner** drafts a personalised diet and activity plan, a **clinician approves it**, and **Saathi** follows up every day in the client's language, finds out what gets in the way, and asks for a review when the plan isn't working. Every plan change goes back to a clinician before the client sees it.

## Pages

| Address | Who | What |
|---|---|---|
| `/hi`, `/en`, `/kn` | Everyone | Landing page: metabolic syndrome explained, how it works, the 3, 6 and 12 month programmes. Icons: `app/[lang]/Icon.tsx` (licences in `THIRD_PARTY_NOTICES.md`) |
| `/{lang}/start` | New clients | Enrolment in 6 steps: consent, about you, health, blood tests, your day, account. Answers stay on the device until sent. When they are sent, the planner drafts a plan in the background |
| `/{lang}/app` | Clients | One page, chat first: **Chat** with Saathi, **Today** (today's meals, one-tap check-ins), **My plan**, **Progress** (last 7 days, what got in the way, reviews, "My plan isn't working") |
| `/{lang}/login`, `/{lang}/privacy` | Clients | Sign in; privacy notice |
| `/staff` | Care team | Needs a human (alerts, urgent first), waiting for a clinician (draft plans), today board, all sign-ups |
| `/staff/client?id=…` | Care team | One client: details, chat and check-ins, progress reviews with root causes, plan versions (edit, approve, reject), intake |
| `/api/cron/daily` | Vercel Cron | The daily round at 07:00 India time (see below) |
| `/api/whatsapp`, `/api/twilio` | Meta / Twilio | WhatsApp channel. Switched off for now; the code is ready |

## On the home screen

The site can be added to a phone's home screen and opens like an app, with no app store. Chrome on Android offers "Install"; iPhone and iPad use Share, then "Add to Home Screen". It opens without the browser bar.

- Manifests:
  - `app/[lang]/manifest.webmanifest/route.ts` is for clients. It opens `/{lang}/app`, with the label "Health Reset".
  - `app/staff/manifest.webmanifest/route.ts` is for the care team. It opens `/staff`, with the label "HRP Staff".
- Icons are in `public/icons/`, made from the logo on white, and listed in `lib/app-icons.ts`. The "maskable" one keeps the whole logo inside the circle that Android may crop to.
- `app/[lang]/app/InstallCard.tsx` is the "Add to home screen" card in the client app, shown on phones and tablets only:
  - Android: one button, when the browser offers to install.
  - iPhone and iPad: 3 steps.
  - It hides when the app is opened from the home screen, once it is added, and for 14 days after "Not now".
- On iPhone the home-screen app keeps its own sign-in, so clients log in once more after adding it.
- There is no service worker, so the app needs the internet, as the website does. Offline use and push reminders would need one.

## The AI agents

1. **Planner** (`lib/planner/draft.ts`): drafts the first plan from the intake: a 7-day Indian meal plan in household measures, a gentle activity plan, 3 to 5 daily habits, medicine reminders *as prescribed*, a weekly target, and a "for the clinician" section (risks, assumptions, guidance used, questions). Automatic safety checks run on every draft (`checks.ts`).
2. **Review agent** (`lib/planner/review.ts`): on day 7, 15 and 30, then every 30 days, when check-ins show the plan isn't working, or when the client or staff ask. It works out adherence, what is working, and the **root cause** of each blocker (time, family meals, taste, cost…), then drafts an adjusted plan as a new version for the clinician.
3. **Saathi** (`lib/saathi/`): the daily companion. It knows the client's approved plan, profile, programme day, last 7 days of check-ins and the latest review. It opens each day with one message, logs every check-in against the plan (on plan: yes / partly / no) together with what got in the way, asks one open question, suggests one small step *within* the plan, and asks for a review when a barrier keeps coming back. It never changes the plan itself.

All three only ever write **drafts** or **check-ins**. A clinician approves every plan (their name and registration number are stored).

## Safety

- Red flags (low or very high sugar, chest pain, breathlessness, fainting, one-sided weakness, foot wounds, self-harm) are checked **before** any AI, in Hindi, Hinglish, English and Kannada. Saathi replies at once with 112 / "contact your doctor", pauses coaching and puts an urgent alert at the top of `/staff`.
- Saathi never starts, stops or changes medicines, and never diagnoses. Medicine questions go to the team.
- No cure claims: drafts with banned wording are blocked.
- Consent at enrolment; STOP and DELETE work from the chat or the buttons in the app.
- The database (Supabase, Mumbai) has row-level security on every table. Clients see only their own records and only *approved* plans. The AI agents reach the database only through narrow functions that need `SAATHI_BOT_KEY` (only its hash is stored).

## The daily round (`/api/cron/daily`)

Vercel calls it once a day (`vercel.json`, 01:30 UTC = 07:00 IST) with `Authorization: Bearer $CRON_SECRET`. For every client with an approved plan it:

- starts the milestone review that is due (day 7, 15, 30, then monthly; it catches up for 2 days if a run was missed),
- starts a review when the last 5 days have 3 or more "no" check-ins,
- raises a "No check-in for 2 days" alert for the care team (one at a time). A web page cannot message the client first, so a person follows up.

Without `CRON_SECRET` the address refuses every call.

## Settings (Vercel environment variables, never in code)

| Name | What |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The database (safe to be public; row-level security protects the data) |
| `OPENAI_API_KEY` | The AI. Without it, plans are written by hand and Saathi uses fixed messages |
| `OPENAI_MODEL` | Optional. Default `gpt-6.2-sol` |
| `SAATHI_BOT_KEY` | The agents' key for the database functions |
| `CRON_SECRET` | Any long random text. Vercel sends it to the daily round |
| `WHATSAPP_*`, `TWILIO_*`, `NEXT_PUBLIC_WHATSAPP_ENABLED` | Only when the WhatsApp channel is switched on |

## Run it on a computer

```bash
cd web
npm install
npm run dev
```

Put the settings in `web/.env.local` (never commit it), then open http://localhost:3000.

## Code notes

- `web/lib/planner` and `web/lib/saathi` are **copies** of the root `lib/`. Edit the root, then run `npm run sync:planner` (it also runs before every build).
- Tests and checks:

```bash
cd .. && npm test
```

```bash
npx next typegen && npx tsc --noEmit -p . && npx eslint app lib
```

```bash
npx next build
```

- This is Next.js 16 with Cache Components. Read `node_modules/next/dist/docs/` before changing framework code (see `AGENTS.md`).

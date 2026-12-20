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
| `/api/cron/remind/morning`, `/api/cron/remind/evening` | Vercel Cron | Saathi's phone reminders, around 08:00 and 19:00 India time (see below) |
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
- The service worker (`public/sw.js`) only shows Saathi's phone reminders. It caches nothing, so the app needs the internet, as the website does.

## Phone reminders from Saathi

Clients can turn on **daily reminders on their phone** (web push: no app store, no SMS). The app offers it in a card at the top once their plan is approved (after the "Add to home screen" card, never both at once), and there is an on/off line under "Your details and choices".

Who gets what (`lib/saathi/reminders.ts`, counted in whole days, India time, since the client last opened the app, chatted or checked in):

| Days quiet | Morning (about 08:00) | Evening (about 19:00) |
|---|---|---|
| 0 (already in the app today) | nothing | nothing |
| 1 (the normal daily rhythm) | "Good morning! Your plan for today is ready" | "How did today go? Tell me in one tap" |
| 2 | one gentle note ("No pressure") | nothing |
| 3 or more | nothing: the care team already has an alert to call them | nothing |

- The words show on the lock screen, so they never mention conditions, readings or medicines. Tapping opens the app in the client's language. A new reminder replaces an unread one.
- Never sent after STOP or a deletion request, or while an urgent alert is open (coaching is paused then).
- iPhone and iPad: reminders work only in the app opened from the home screen (Apple's rule, iOS 16.4 or newer). The app explains this.
- One phone, one person: logging out stops that phone's reminders, and so does someone else signing in on it. A client can have up to 5 phones or browsers.
- After turning on, a test note arrives straight away ("Reminders are on"), so the client sees it work. If the push service refuses it, the app says so and nothing is saved.
- Files: `app/[lang]/app/Reminders.tsx` (card, setting, sign-out), `app/[lang]/app/reminders-actions.ts` (test note), `lib/push.ts` (sending), `app/api/cron/remind/[slot]/route.ts` (the twice-daily job), `public/sw.js` (shows the note), `public/icons/badge-96.png` (the small white logo Android shows in the status bar).
- Database (`supabase/migrations/20261220210000_push_reminders.sql`): phones' push addresses in `private.push_subscriptions`, what was sent in `private.push_sent` (each person gets each slot at most once a day, even if the job runs twice). Clients reach them only through `push_subscribe`, `push_unsubscribe` and `push_mine` (their own rows); the job through `push_reminders_due`, `push_claim` and `push_drop` (needs `SAATHI_BOT_KEY`). Only the browsers' own push services are accepted as addresses (Google, Apple, Mozilla, Microsoft).
- Vercel calls the job with `Authorization: Bearer $CRON_SECRET`. On the Hobby plan a daily job runs some time within its hour: the morning one between 07:30 and 08:30, the evening one between 18:30 and 19:30 India time.
- Without the VAPID keys (below) the app does not offer reminders at all, and the job refuses to run.

Making the keys, once (keep the private key secret, never in code):

```bash
npx web-push generate-vapid-keys
```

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
| `CRON_SECRET` | Any long random text. Vercel sends it to the daily round and the reminder jobs |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Phone reminders: the public key (safe to be public; browsers need it). Built into the app, so set it **before** the build |
| `VAPID_PRIVATE_KEY` | Phone reminders: the private key. Secret, server only |
| `VAPID_SUBJECT` | Optional. How push services can reach us. Default `https://health-reset-path.vercel.app` |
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

# Progress

## Day 1 · Sat 19 Dec: Planner ✅

### Done
- `CLAUDE.md`: the full build brief, so every Claude Code session here follows it.
- Planner code in `lib/planner/`: plan shape (`schema.ts`), the AI's instructions with every safety rule (`prompt.ts`), automatic safety checks (`checks.ts`), the OpenAI call (`draft.ts`), a readable page (`render.ts`).
- `npm run draft` drafts a plan for the synthetic Rajendra profile into `samples/`.
- 3 sample drafts in `samples/` (gpt-6.2-sol). All passed every safety check. About 2.5K tokens in, 7-9K out per draft.
- **Founder approved draft 1** (19 Dec), saved as `data/approved/rajendra-test.json` with the approval record. Recorded as a founder test approval; a registered clinician must approve every real client's plan.

## Day 2: Saathi on WhatsApp (started Sat 19 Dec)

### Done
- `lib/saathi/redflags.ts`: emergency check in Hindi, Hinglish and English, plus sugar readings below 70 or above 300. Runs first, with no AI. Fixed emergency reply with 112.
- `lib/saathi/language.ts`: replies in the language the client writes (Hindi, Hinglish, English).
- `lib/saathi/saathi.ts`: Saathi's logic, in this order: STOP / DELETE / START (consent), red-flag check, then AI coaching against the approved plan. The AI can also raise a red flag. While an urgent alert is open, coaching pauses. Medicine and medical questions go to the team for review. Off-topic chat is declined.
- `lib/store.ts`: local log of messages, check-ins and alerts (Supabase replaces it on Day 3).
- `npm run chat`: talk to Saathi as Rajendra in the terminal. `/photo <path>` sends a meal photo.
- `server/whatsapp.ts` (`npm run whatsapp`): Meta WhatsApp Cloud API webhook. Checks Meta's signature, replies only to numbers in `data/clients.json`, handles text and photos.
- `templates/whatsapp-templates.md`: 5 templates (morning check-in, meal prompt, evening walk, missed-day nudge, welcome) in Hindi and English, ready to submit.
- Tests: 31 passing (`npm test`), including 16 emergency messages and 8 ordinary ones.
- Test chat with the real AI: meals, tea, walking logged correctly; glimepiride question sent for review without advice; cricket declined; "shaky and sweaty" escalated at once.

### Not yet tested
- A real meal photo (no food photo on this laptop yet).
- Real WhatsApp delivery (needs the Meta setup below).

### Next
- Founder: Meta developer app + WhatsApp test number, 4 values into `.env.local`, own WhatsApp number added as a test recipient.
- Then: run `npm run whatsapp`, open a tunnel, register the webhook, message Saathi from the founder's own phone.
- Founder submits the 5 templates in WhatsApp Manager.

### Open questions for the founder
- Delete the OpenAI key that was pasted in chat, make a new one, and put it in `.env.local`.
- Which clinician will approve real plans? Name and registration number.
- The diet (~30%) and exercise (~20%) adherence figures still need their BMJ links before public use.

### If time runs short, cut
- Photo handling on WhatsApp (keep text check-ins).
- AI-based red-flag backup (the word check stays).

## Later days
- Day 3 · Mon 21 Dec: intake form + Supabase + approval page.
- Day 4 · Tue 22 Dec: deploy to Vercel, Today board, daily check-ins, one real person.

## Website (started Sun 20 Dec)
Decisions: new site (not `buildweek`), short intake form, Hindi / English / Kannada switch, Saathi sends a WhatsApp welcome after sign-up, Kannada to be added to Saathi too.

### Done
- Supabase project `reset-path` in Mumbai (ap-south-1; Supabase has no Bangalore region). Table `signups` + private bucket `reports` (PDF/photo, 10 MB). Row-level security on, no public access; only the server's secret key can read/write. Tested: 1 good row saved, 6 bad rows rejected.
- `web/`: Next.js 16 site. Pages `/hi`, `/en`, `/kn` (`/` opens English). Hero chat with Saathi, how it works, who it's for, safety promises, sign-up form with consent (who sees data, STOP, DELETE). Builds, type-checks and lints clean. Checked by screenshot on desktop and phone width.
- Reports upload straight from the browser to the private bucket with a one-time link (avoids Vercel's 4.5 MB request limit).

### Not yet tested
- A real sign-up end to end (needs `SUPABASE_SECRET_KEY` in `web/.env.local`).
- Hindi and Kannada text: written by AI, needs a native speaker check before real clients see it.

### Next
- Step 3: Saathi's WhatsApp welcome (waits as `welcome_status = 'waiting'` until Meta setup is done).
- Step 4: Kannada for Saathi (detection, red-flag words, replies, tests).
- Later: rate limiting on the form; a privacy policy page checked by a lawyer.

### Renames (Sun 20 Dec)
- Companion renamed **Diya → Saathi** (speaks as a woman: साथी / ಸಾಥಿ). Code moved to `lib/saathi/`. Old samples and the test chat log keep the old name as records.
- Product renamed **The Reset Path → Reset Your Health** (19 Dec), then **Reset Your Health → Health Reset Path** (20 Dec; consent text now v3-2026-12-20) in everything people see (site, consent, templates, Saathi's and the planner's instructions, CLAUDE.md, the mission skill). Consent version bumped to `v2-2026-12-20`. Kept as-is on purpose: the folder name, package names and the Supabase project name `reset-path` (nobody sees them, renaming breaks paths).
- Saathi mascot: original drawing of a woman in a green saree holding a phone (`web/app/[lang]/Mascot.tsx`). No nurse uniform, per safety rule 3.
- If the WhatsApp templates were already submitted to Meta, the welcome template must be resubmitted with the new names.

## Night of Sun 20 Dec: live, staff pages, Kannada Saathi

### Done
- **Live and public:** https://health-reset-path.vercel.app (old address reset-your-health.vercel.app still works) (production is public; preview links still need a Vercel login). Server code runs in Mumbai (`bom1`).
- **Sign-up works without the Supabase secret key.** The form calls two database functions (`submit_signup`, `attach_report`) with the public key. Reports upload straight into the sign-up's own folder, allowed for 15 minutes only. The public cannot read anything. Limit: 40 sign-ups per 10 minutes.
  Tested: database checks (14), live upload checks, and the real form in a browser (English, Kannada locally; Hindi on the live site).
- **Staff pages at /staff** (hidden from search engines): one-time email-link sign-in, sign-up list with status filter, client page (details, open blood report, change status, delete client for DELETE requests), full intake form, "Draft a plan with AI", clinician approve/reject with notes.
  The database enforces safety rule 1: only a staff member with role `clinician` and a registration number can approve or reject; the approver's name, registration number and time are stamped by the database; approved plans cannot be edited. The founder is `admin` (can do everything except approve).
- **Privacy page** in Hindi, English and Kannada (`/en/privacy` etc.), linked from the footer.
- **Saathi speaks Kannada:** detection, red-flag words, Kannada digits in sugar readings, fixed replies (STOP, DELETE, restart, emergency). 46 tests pass.
- **Fixed:** the Diya→Saathi rename had broken two Hinglish emergency lines ("bata saathi gaya hai" → "bata diya gaya hai"). Also "30 मिनट" / "30 ನಿಮಿಷ" no longer counts as a sugar reading of 30.
- Test data: 4 sign-ups named "Rajendra (TEST)" with phone numbers +91 90000 0000x and tiny fake PDF reports. One (+919000000002) has the full Rajendra intake filled in, ready for "Draft a plan with AI". Delete them from /staff when done.

### Founder: to do in the morning (about 10 minutes)
1. DONE (21 Dec). **Supabase sign-in links:** Supabase dashboard → Authentication → URL Configuration. Site URL: `https://reset-your-health.vercel.app`. Redirect URLs: add `https://reset-your-health.vercel.app/staff` and `http://localhost:3210/staff`. Then sign in at /staff with ajkadarge@gmail.com.
2. **AI key on Vercel:** make a NEW OpenAI key (the old one was pasted in chat), put it in `.env.local` and `web/.env.local`, and in Vercel → Project → Settings → Environment Variables add `OPENAI_API_KEY` (Sensitive, Production). Redeploy.
3. **Clinician:** send their email, name and registration number; they are added to the `staff` table as `clinician`.
4. Meta WhatsApp setup (unchanged from Day 2). Until then, contact new sign-ups yourself: the thank-you page says Saathi will message them.

### Not yet tested
- ~~Staff sign-in by email link~~: tested by the founder on 21 Dec, works on the live site.
- "Draft a plan with AI" from the staff page (needs step 2; the planner itself was tested on Day 1, and the plan view was checked with a real Day 1 draft).
- Hindi and Kannada text (site, privacy page, Saathi's Kannada replies and red-flag words): AI-written, needs a native speaker.

### Next
- Saathi's WhatsApp welcome after sign-up, and moving Saathi's log from the local file into Supabase (Today board).
- Kannada versions of the 5 WhatsApp templates: written, need a native speaker check before submitting.

## Client accounts (Sun 20 Dec)
- `/[lang]/login`: sign up or log in with email and password (Hindi, English, Kannada). `/app` and `/login` open the English pages; the language switch keeps the page.
- `/[lang]/app`: the client's approved plan (message from the care team, weekly goal, medicine reminders as prescribed, 7-day meals, walking, habits), their details, and Stop messages / Delete my data.
- Database: `profiles` (one row per account, created automatically on sign-up; each person sees only their own row). Only staff can link an account to a sign-up (trigger), from the staff client page ("Client account" box). A linked client can read only their own sign-up and APPROVED plans, never drafts or the intake. Stop/Delete set the sign-up to `opted_out` and record `deletion_requested_at`; staff see a red notice.
- Tested: every database rule by simulating clients A and B, staff and a clinician (all held). Pages build and show on a phone; signed-out /app sends people to sign-up.
- Not tested: a real client sign-up (Supabase refuses made-up addresses; needs a real email) and a client viewing an approved plan.
- Founder: Supabase's built-in email only reaches members of your Supabase team, so client sign-ups need either "Confirm email" turned off or your own email sender (SMTP). Also add `https://reset-your-health.vercel.app/**` to Redirect URLs.

## Saathi on WhatsApp, on the live site (Sun 20 Dec)
- Webhook: `https://health-reset-path.vercel.app/api/whatsapp`. Checks Meta's signature, answers only numbers that signed up, handles each message once, saves to Supabase, then replies.
- Database: `messages`, `checkins`, `alerts` (staff read; staff close alerts, stamped with their name; closing the last urgent alert lifts Saathi's pause). The webhook writes only through `saathi_context`, `saathi_claim`, `saathi_record`, which need `SAATHI_BOT_KEY` (only its hash is stored, in `private.bot_keys`).
- Staff: "Needs a human" alerts at the top of /staff; each client page shows alerts, check-ins, the chat and the WhatsApp welcome. Approving a plan sends the `plan_ready_welcome` template.
- Without WhatsApp keys nothing is sent (dry run); the welcome is marked "not sent".
- Tested locally with signed pretend messages: forged signature refused, stranger ignored, duplicate handled once, "plan being prepared" reply, emergency reply + urgent alert + pause, STOP/START. AI coaching tested in the terminal chat. 54 automatic tests pass. Live: address check and signature refusal work.
- Not tested: a real WhatsApp message (needs Meta keys), AI coaching on the live site (needs OPENAI_API_KEY on Vercel), welcome template (needs Meta approval).
- Test data left on Rajendra (TEST) +919000000002: 10 messages, 1 open urgent alert (sugar 52), 1 review alert (STOP). Close or delete when done.
- Next: Meta keys → Vercel; templates submitted; daily check-in schedule; Today board.
- 20 Dec: GitHub repo renamed to `Ankitkadarge/health-reset-path` (old address forwards). Vercel project renamed to `health-reset-path`; new address https://health-reset-path.vercel.app, old one kept as a second address. Supabase Site URL / Redirect URLs need the new address added.

## Web app: Today card + chat with Saathi (20 Dec)
- Founder chose the web app over WhatsApp for now (Meta business portfolio blocked for new accounts; Twilio sandbox too limited). WhatsApp code (Meta + Twilio) stays, ready to switch on.
- `/[lang]/app`: Today card (today's meals from the approved plan, one-tap sleep / medicines / minutes walked) and chat with Saathi (text + meal photo). Same brain, safety checks and staff alerts as WhatsApp (`saathiTurn` in `web/lib/saathi-inbox.ts`). Missed medicine: "ask your doctor" + review alert, never dose advice. Limit 30 messages an hour.
- Database: clients read only their own messages and check-ins; `saathi_context_for` (bot key) finds a client by sign-up.
- Tested: database rules (simulated clients), layout on phone and computer (preview with the sample plan), build, 54 tests.
- Not tested end to end: a real signed-in client chatting. Needs OPENAI_API_KEY on Vercel, "Confirm email" off (or a confirmed client account), the account linked by staff, and a clinician-approved plan for the Today card.
- Limitation: a web page cannot nudge the client first. Phone notifications later.

## Complete web programme (Sun 20 Dec, evening)
Founder's brief: a person with metabolic conditions reads the site, enrols in a 3, 6 or 12 month programme with a full profile, an AI agent drafts a plan that fits their life, and Saathi follows up every day: did you follow the plan, what got in the way. When the plan isn't working, find the root cause, adjust the plan (clinician approves), keep following up. Web app instead of WhatsApp. Research input: the TRIMS trial protocol (Dunkley et al., *Trials* 2011): IDF South Asian criteria, activity and weight goals, open questions and personal action plans.

### Done (merged into `main` and deployed to https://health-reset-path.vercel.app on 20 Dec, with the founder's OK)
- **Landing page** (`/hi`, `/en`, `/kn`): what metabolic syndrome is (IDF criteria with South Asian waist sizes), how it works in 4 steps, the evidence for two-way human-backed support, who it is for, safety promises, programme cards (3 / 6 / 12 months, 6 recommended, no prices).
- **Self-enrolment** (`/{lang}/start`): consent → about you → health → blood tests (or a report upload; suggested test list for discussion with their doctor if none in 3 months) → your day (meals per slot, activity, sleep, time free) → account. Answers stay on the device until sent. The planner drafts the plan straight away (first name only goes to the AI).
- **Client app** (`/{lang}/app`), one page, chat first: Saathi greets them each day, quick check-ins (slept, medicines, minutes walked, meal photo), Today, My plan (with "What changed" for new versions), Progress (7 days by area, what got in the way, reviews), and "My plan isn't working".
- **Saathi** now knows the whole client: profile (no lab values), programme day, today's plan, last 7 days, the latest review. It logs on-plan and *what got in the way* (13 barrier types), asks one open question, suggests one small step within the plan, and asks the care team for a review when the client asks or a barrier keeps coming back. It never changes the plan or medicines.
- **Review agent**: day 7, 15, 30, then monthly; low adherence (3+ "no" in 5 days); the client's request; or staff ("Run review now"). Adherence, what's working, blockers with root causes, medical points for the clinician, and an adjusted plan as a new **draft** version. A clinician approves it; the client then sees the change in their language.
- **Staff**: home page with Needs a human, **Waiting for a clinician** (drafts with safety check results), **Today** board (green / amber / red, meals, sleep, medicines, walking, last message, alerts), sign-ups. Client page: reviews with root causes, plan versions with what changed.
- **Daily round** `/api/cron/daily` (Vercel Cron 07:00 IST; `CRON_SECRET` set in Vercel on 20 Dec): milestone reviews (catches up 2 days), low-adherence reviews, "no check-in for 2 days" alerts for staff.
- Privacy page rewritten for the web app (EN / HI / KN). The old WhatsApp sign-up form is removed; the WhatsApp code stays, switched off.
- Database (already applied to Supabase): `client_enroll`, reviews table and functions, planner functions, `saathi_due_list`; approval of a plan writes the welcome / "plan updated" message into the chat.

### Tested
- 75 automatic tests pass (adherence, milestones, review agent with a pretend AI, Saathi's brief, barriers, review requests, red flags, daily opener). Type checks, lint and a production build are clean.
- Screens checked on a phone and a computer with made-up data: enrolment, client chat / today / plan / progress (Hindi and English), staff home.
- Database rules for the new tables and functions tested with simulated clients and staff.

### Not tested yet
- The whole flow on the live site with the real AI (this container cannot reach Supabase or OpenAI directly). Do it with `DEMO.md`.
- The daily round's first real run (tomorrow 07:00 IST). Check the Vercel logs for "Daily round:".
- Hindi and Kannada text: AI-written, needs a native speaker.

### Founder to-dos
1. Supabase: ~~turn off "Confirm email"~~ done on 20 Dec, after sign-ups hit Supabase's built-in email limit. Before real launch, set up your own email sender (SMTP) and turn "Confirm email" back on. Add `https://health-reset-path.vercel.app/**` to Redirect URLs.
2. ~~Vercel: add `CRON_SECRET`~~ Done (random value, production only).
3. ~~`/staff`: close the old test urgent alert on Rajendra (TEST)~~ Done on 20 Dec, together with its two old STOP review alerts. That test account gets normal coaching again and can get phone reminders.
4. Supabase security advisor: `private.bot_keys` and `private.seen_messages` have row-level security off. Nobody outside the server can reach them, but turning it on is tidy: `ALTER TABLE "private"."bot_keys" ENABLE ROW LEVEL SECURITY; ALTER TABLE "private"."seen_messages" ENABLE ROW LEVEL SECURITY;`
5. ~~The hero image looks like medical scrubs~~ Done: the new landing page (live since the night of 22 Dec) has no photo of Saathi in scrubs; the hero is an example day on the phone.
6. ~~The landing page mentions reminders to repeat blood tests~~ Done: the new landing page (live since the night of 22 Dec) drops that line until the feature exists.
7. Try phone reminders on your own phones, with a test client whose plan is approved: an Android phone in Chrome, and an iPhone using the app opened from the home screen. Tap "Turn on reminders" and allow notifications. The note "Reminders are on. I'll remind you around 8 in the morning." should arrive within seconds.
8. Try the iPhone wake-up check (live since 22 Dec, about 11 pm IST): open the home-screen app and leave it 10 seconds; lock the phone for 2 minutes; unlock and leave the app on screen 10 seconds. Then Claude checks the Vercel logs within the hour. See "Auto reload on iPhones" below. The first try (22 Dec) gave no answer: the app started afresh instead of waking. Skipped for now (22 Dec); it can be done any time, with no deploy. Later that night (11:14 pm) the check was seen running on the founder's iPhone; a reload on an iPhone is still to be seen.
9. Saathi in Hinglish (live since 22 Dec, about 11:19 pm IST): "Aam kha sakta hoon?", sent on 23 Dec at 12:17 am IST, reached the server, and Saathi answered with the fruit answer card. Done: the founder confirmed the reply was in Hinglish (Hindi in English letters). See "Saathi: Hindi typed in English letters" below. Two earlier tries, on 22 Dec, got stuck on the phone (see "A send that never gets an answer", fixed and live since 23 Dec, about 12:15 am IST).

### Logo (20 Dec)
- The founder's new logo (person, circular arrow, heart with a heartbeat line) replaces the lamp icon in every page header, and is the browser-tab icon (`app/favicon.ico`, `app/icon.png`) and the phone home-screen icon (`app/apple-icon.png`). Header file: `web/public/logo.png`.

### Landing page: icons and pictures (20 Dec, live)
- The landing page was mostly text. Simple line icons now replace the plain ticks and squares, so each point can be read at a glance:
  - Hero: who it is for, then two points with icons (a clinician approves your plan; Saathi checks in every day).
  - "How it works" is a path of 4 numbered circles. Steps 3 and 4 sit inside a teal loop labelled "These two steps repeat for your whole programme", the same idea as the logo's circular arrow.
  - Pictures for the 7 goals (footprints, scale, wheat, a kadhai with oil, salt shaker, fish, no smoking), the safety promises (approved plan, medicines, call 112, lock), the doctor's check (waist, blood tests, blood pressure, sugar) and what every programme includes.
  - Each programme card shows 12 small blocks, one per month, filled for 3, 6 or 12 months.
- Icons are drawn line art, not emoji, because emoji look different on every phone. Most come from Lucide (free ISC licence, notice in `web/THIRD_PARTY_NOTICES.md`); the scale, kadhai and salt shaker are our own. File: `web/app/[lang]/Icon.tsx`.
- New text: the loop label in Hindi and Kannada (AI-written, add it to the native speaker check). The hero sentence is split into three parts; the words did not change.
- Checked on a phone, a tablet and a computer in all three languages.
- Second round (20 Dec, evening, live): icons on the 7 condition tags (new thyroid and "borderline sugar" drawings), a 4-box picture of the risks that make up metabolic syndrome, and icons on the India numbers, the 2 "why daily support" facts, the doctor note and the programme-length line. The 4 short risk labels reuse words already in each language.

### Care team (20 Dec)
- A registered clinician is now on the staff list, so plans can be approved at `/staff`. The founder's own account became a coordinator, because only a clinician with a registration number can approve.

### Home-screen app (20 Dec, live)
- A client who closed the tab had to find the link again. Now the site can be **added to the phone's home screen** and opens like an app, without the browser bar, straight at their own page (`/{lang}/app`). The label under the icon is "Health Reset". No app store, nothing to download.
- The care team can add `/staff` the same way. It gets its own icon labelled "HRP Staff" that opens the staff home.
- The client app shows an **"Add to home screen" card** at the top on phones and tablets. On Android, one button opens the browser's own install box. On iPhone and iPad, 3 short steps show where Safari keeps "Add to Home Screen", with small drawings of the buttons. The card hides when the app is opened from the home screen, once it is added, and for 14 days after "Not now".
- On iPhone the home-screen app keeps its own sign-in: clients log in once more after adding it. The card says so.
- Checked: Chromium finds no installability problems on `/hi/app`, `/en/app`, `/kn/app` and `/staff`. The card was checked on an iPhone and an Android phone (emulated) in all three languages, including the button, "Not now" and "Added". It stays hidden on computers.
- Fixed on 20 Dec, after the founder tried it on an iPhone: newer iPhones (iOS 27) moved Safari's Share into the menu at the left of the web address (≡), so the card's steps did not match. Step 1 now names that button, with a small drawing of it, and also the three-dot button from iOS 26. Step 2 says to scroll down if “Add to Home Screen” is not in view. Checked on an emulated iPhone in all three languages; the Android and computer cases are unchanged.
- New text in Hindi and Kannada (the card, including the new step 1 and 2): AI-written, add it to the native-speaker check.
- Not built: offline use. (Push reminders came next: see below.)

### Phone reminders from Saathi (20 Dec, live)
- Clients can turn on **daily reminders on their phone**. No app store and no SMS: the browser's own notifications (web push). A card at the top of the app offers it once the plan is approved (after the "Add to home screen" card, never both at once). There is also an on/off line under "Your details and choices".
- When (counted in days since the client last opened the app, chatted or checked in):
  - Active yesterday: a morning note (about 08:00) and, if they haven't been in by then, an evening note (about 19:00).
  - 2 quiet days: one gentle morning note ("No pressure").
  - Already in the app today, or 3 or more quiet days: nothing. Saathi never nags. After 2 days the care team already gets an alert to follow up in person.
- Safe by design:
  - The words show on the lock screen, so they never mention conditions, readings or medicines.
  - Nothing is sent after STOP or a deletion request, or while an urgent alert is open.
  - Logging out stops that phone's reminders.
  - Each note is encrypted so only the phone can read it.
- iPhone: works only in the app opened from the home screen (Apple's rule). The app explains this.
- Right after turning on, a test note arrives ("Reminders are on"), so the client knows it works.
- Privacy page: new paragraph "Phone reminders" (EN / HI / KN).
- Tested:
  - 84 automatic tests pass, 9 of them new for the reminder rules and wording (no banned words, no health words, short enough for a lock screen).
  - The database part was tried on the live database inside a test that undoes itself: 35 checks passed and nothing was left behind. It covers who can call what, at most 5 phones per person, only real push services, wrong keys refused, the day counting, each reminder at most once a day, and STOP, urgent and deletion left out.
  - Whole flow against a fake database and a fake push service: 51 checks passed. Who gets which note and in which language; each note encrypted and signed correctly; turning on and off; logout; a phone used by someone else before; notifications blocked; the iPhone message; the phone showing the note with the right words, icon and link.
  - Type checks, lint and a production build are clean.
- Not tested yet: a real phone getting a real notification. Try it on an Android phone (Chrome) and on an iPhone (the app opened from the home screen): founder to-do 7.
- New text in Hindi and Kannada (reminders, the card, the privacy paragraph): AI-written, add it to the native-speaker check.
- Went live on 20 Dec, with the founder's OK:
  - The database change `supabase/migrations/20261220210000_push_reminders.sql` is applied.
  - The push keys are in Vercel, for production only: `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (sensitive). They work as a pair: if one is ever replaced, replace both, and every client has to turn reminders on again.
  - The deploy added two daily jobs to Vercel Cron (3 in total). The first reminders go out on 21 Dec, between about 07:30 and 08:30 India time, to clients who have turned them on.

### A more premium client app (21 Dec, live)
- The founder found the client app plain. It now looks like a finished phone app. Nothing a client can do has changed: same tabs, same buttons, same words.
  - **Welcome panel**: a deep navy card (the logo's navy) with "Hello, {name}", the programme day and a ring that fills over the programme, with today's day number in the middle. Log out is a small button inside it.
  - **Tabs** have icons (chat, sun, clipboard, chart). The chosen one is lit in soft orange. They stay at the top while scrolling.
  - **Chat** looks like a messaging app: rounded bubbles, the client's own in navy, Saathi's in white with its name in teal, a small date pill. Under it: one-tap check-ins with icons, then a rounded message box with a camera button and a round orange send button.
  - **Today**: the meals as a timeline (time, dot, what to eat), then one row each for sleep, medicines and walking, with a green "Done today" once logged.
  - **My plan**: a teal badge "Approved by {clinician} on {date}", an icon on each section, the 7 days of meals as rows that open, and the walking weeks with the minutes in a box.
  - **Progress**: rounded bars with the label and percent above each one; reasons and reviews as calm lists.
  - **Your details and choices** is a quiet settings row with an arrow. The emergency line has a phone icon.
- Line icons replace the emoji inside the app (they look the same on every phone). The emoji stay in the text files, so the words did not change and need no new translation check.
- Pages: `/app` and `/login` get a light grey-blue background with white cards. On phones the top bar is one row (logo, then the languages) so the chat's message box shows on the first screen. The brand name is still read out by screen readers.
- Fixed on the way: the "Start" button on the join screen was underlined.
- Files: `web/app/[lang]/app/app.css` (new styles), `ui.tsx` (new: card titles, meal timeline, habits list, ring), `ClientHome.tsx`, `SaathiChat.tsx`, `TodayCard.tsx`, `ProgressCard.tsx`, 12 new icons in `Icon.tsx`, new colours in `tokens.css`, the page background and top bar in `globals.css`.
- Checked with made-up data (Rajendra TEST) on an Android phone, an iPhone and a computer, in English, Hindi and Kannada: chat, today, plan, progress, details, waiting for a plan, not joined yet, log in, the "Add to home screen" card. Also: typing, the walk box, the "Plan isn't working" form, keyboard focus, and reduced motion (the ring and fades stay still). No page errors. The landing page, `/start` and `/privacy` are unchanged.
- 84 automatic tests pass. Type checks, lint and a production build are clean.
- Went live on 21 Dec, with the founder's OK, after the founder saw the before/after pictures. Not tried yet on a real phone: open the app on yours and say if anything looks off.

### Saathi's face in the client app (21 Dec, live)
- The founder asked for Saathi's face in the app. The top bar of the chat now shows the same small round photo as the home page (`web/public/saathi.jpg`), with a thin teal ring, in place of the chat icon.
- The heading next to it now uses the home page's words, "Saathi, your AI companion" ("साथी, आपकी AI सहायक", "ಸಾಥಿ, ನಿಮ್ಮ AI ಜೊತೆಗಾರ್ತಿ"), in place of "Talk to Saathi". Next to a real-looking face, "AI companion" makes clear that no person is typing the replies. The photo shows only a face, no uniform, so Saathi does not look like a nurse (safety rule 3).
- The Hindi and Kannada words are the home page's own, so there is nothing new to translate; they are already on the native-speaker list.
- Files: `web/app/[lang]/app/SaathiChat.tsx`, `web/app/[lang]/app/app.css`, `web/lib/client-i18n.ts`.
- Checked with made-up data (Rajendra TEST) on an Android phone, an iPhone, a small Android phone and a computer, in English, Hindi and Kannada: the photo loads (a 2 KB copy), is round, and the heading stays on one line. The chat's top bar is the same height as before. No page errors. 84 tests, type checks and lint pass.
- Noticed while checking, not changed: on smaller screens (an iPhone 13 in Safari, a 360 × 740 Android phone) and in Kannada, the message box sits a little below the first screen, so the client scrolls a bit to reach it. It was already like this before the face was added.
- Went live on 21 Dec, with the founder's OK, after the founder saw the before/after picture. Not tried yet on a real phone.

### Saathi's welcome, today's list and the day's report (21 Dec, live)
The founder asked for 4 things: a welcome the first time someone joins; each morning, the day's goal; a checklist through the day with reminders to finish it; and a short report at night (what went well, what to improve, how to look after themselves). The founder chose: an evening reminder only if steps are left, and a report with a kind word for each step done plus one self-care idea.
- **Welcome, once.** Right after someone sends the join form, Saathi's first chat message is the founder's welcome, in their language (English, Hindi or Kannada), with their first name, their conditions ("your diabetes, thyroid and weight") and their programme length, then the 3 phases in bold. It is fixed text, not AI. Sending the form again does not repeat it.
- **Morning.** Saathi's morning message now has a short greeting (AI), then "🎯 Today's goal" (one step, picked by the AI from the list), then "Today's list" with every step and its time, then "Tick off each step in the Today tab, or just tell me how it went." The list itself always comes from the approved plan, never from the AI.
- **Today tab = Today's list.** A bar and "3 of 9 done" at the top, then one row per step in the order of the day:
  - how they slept, and medicines "as your doctor prescribed" (no names or doses on the list): the same one-tap buttons as before;
  - breakfast, lunch and dinner at their times, with the food from today's plan: a "Mark done" button (tap again to undo);
  - the walk with this week's minutes. Walks add up, so "10 of 20 minutes so far" shows a half-done step;
  - up to 3 daily habits from the plan. Habits about medicines are left out, because the medicine step already covers them.
  - The meals timeline and habits list that were on this tab are now inside the list. "My plan" is unchanged.
- **Chat ticks steps too.** If the client writes "had my lunch" or "walked 10 minutes", Saathi ticks that step (done or started). It never guesses. Saathi knows what is done and what is left, gently mentions at most one open step, and celebrates when all are done.
- **Phone notes, at most 3 a day** (only for clients who turned reminders on):
  - About 8:00: "Good morning, Rajendra! Today's list is ready. Tap to see it."
  - About 19:00, only if steps are left: "Rajendra, 4 of 7 steps done today. Well done! Tap to see what's left." Nothing if everything is done.
  - Between 20:30 and 21:30: "Rajendra, your report for today is ready. Tap to see how your day went."
  - Quiet clients get fewer, as before (one gentle note after 2 quiet days, then nothing). The words never mention conditions, readings or medicines.
- **The day's report** (between 20:30 and 21:30, in the chat): how many steps are done, each step done with a kind word (✓ done, 🌱 started), the steps still open, then 💪 what went well, 🎯 one step to try tomorrow and 🌙 one way to look after themselves tonight. The AI writes only these short lines, and each is checked (length, banned words). Never food or sweets as a reward, never medical advice. If the AI fails, fixed kind words are used. Only for clients who ticked at least one step that day; none after STOP or a deletion request, or while an urgent alert is open. Once a day at most.
- Database change: `supabase/migrations/20261221120000_daily_list.sql`. A new table of ticks (one row per step per day). A client can read only their own; the care team can read all; only Saathi's server can write. Plus what the evening note and the report need.
- New daily job in `web/vercel.json`: `/api/cron/report` (4 jobs in total).
- Tested:
  - 107 automatic tests pass (23 new): the list from a plan, the walk minutes by week, ticks from the chat, the welcome in 3 languages, the morning message, the evening and report notes, the report's words and checks.
  - The database change on a throwaway test database in this computer (not the live one): ticks saved, odd ones ignored, corrections, undo only for today, who gets a report, once a day only, STOP, urgent and deletion left out, and a client can read only their own ticks.
  - Screens with made-up data (Rajendra TEST) on an Android phone, a small Android phone, an iPhone and a computer, in English, Hindi and Kannada: the list part done, all done, nothing done, a missed medicine, a tick that fails (it goes back, with a message), the welcome, the morning message and the report in the chat. No page errors.
  - Type checks, lint and a production build are clean.
- Not tested yet: a whole day with a real client account and the real AI, and the 19:00 and 21:00 notes on a real phone.
- Known limits:
  - Habits keep the plan's own words, which are in English even for Hindi and Kannada clients (the planner writes plans in English).
  - Only people who join from now on get the welcome. People who joined before do not.
  - New Hindi and Kannada text (welcome, list, notes, report): AI-written, add it to the native-speaker check.
- Went live on 21 Dec, with the founder's OK, after the founder saw the pictures:
  - The database change is applied. Checked on the live database: the ticks table and its access rules, each function exactly the tested version, and a wrong key refused.
  - The deploy added a 4th daily job to Vercel Cron. The first reports go out tonight between 20:30 and 21:30 India time, only to clients who ticked off a step today. The first morning list comes tomorrow at about 07:00.
- Noticed after going live, fixed and live on 21 Dec with the founder's OK: the card where clients turn on reminders still said "around 8 in the morning, and around 7 in the evening if you haven't checked in yet". It now says: around 8 in the morning, around 7 in the evening if steps are left, and around 9 at night when the report is ready; at most 3 a day, never with health details (EN / HI / KN, in `web/lib/app-i18n.ts`). Add the new Hindi and Kannada lines to the native-speaker check.
- Files: new `lib/saathi/checklist.ts`, `welcome.ts`, `report.ts` and their tests; changed `opener.ts`, `prompt.ts`, `saathi.ts`, `reminders.ts` (copied into `web/lib/saathi` by `npm run sync:planner`); in `web/`: `TodayCard.tsx`, `ClientHome.tsx`, `SaathiChat.tsx` (bold text in Saathi's messages), `app/[lang]/app/actions.ts`, `app.css`, `client-i18n.ts`, `start/actions.ts`, `lib/agents.ts`, `lib/saathi-inbox.ts`, the new `api/cron/report` and the evening part of `api/cron/remind`.

### Today's list on the care team's Today board (21 Dec, live)
The founder asked to see the ticks on the care team's Today board.
- **New "Today's list" column**, for each client with an approved plan:
  - a short bar and "2 of 9";
  - then "Missed: Medicines" in red, "Started: Walk 20 min", and "Still open: Lunch, Dinner, …" in grey;
  - "9 of 9, all done" when everything is ticked, and "Nothing ticked yet" before the first tick.
- It counts with the same code as the client's own Today tab, from their newest approved plan (day 1 is the first approval), so the care team and the client always see the same number. It reads with the staff sign-in. The care team could already read the ticks, so there is no database change.
- **Medicines column fix.** It showed ✓ for any medicine check-in today, even "I missed it". It now says "Missed" in red when the latest one today was missed.
- If the list cannot be read, the cell says "Could not load" and the rest of the board still works.
- Tested:
  - 108 automatic tests pass (1 new: the board's counts and step names).
  - Type checks, lint and a production build are clean.
  - Screens with made-up clients (Rajendra, Meena and Arjun, all TEST) on a computer and a phone: part done with a missed medicine, all done, nothing ticked yet, loading, and could not load. No page errors.
- Known limits:
  - Step names on the board are in English, like the rest of the care team's pages. Habits use the plan's own words.
  - On a phone the board scrolls sideways, like the other staff tables.
- Went live on 21 Dec, with the founder's OK, after the founder saw the picture. It was a deploy only, with no database change.
- Files: `lib/saathi/checklist.ts` (new `boardSummary`, copied into `web/lib/saathi` by `npm run sync:planner`), `tests/checklist.test.ts`, new `web/app/staff/board-lists.ts`, `web/app/staff/SignupList.tsx`, `web/app/staff/staff.css`.

### A clearer, friendlier client app (21 Dec, live)
The founder asked to make the web app's look and feel better. The client app, log in and the first step of joining changed; the home page did not. Nothing a client can do has gone away, and the "not a doctor, call 112" words stay on every screen.
- **Welcome panel**: smaller, so more of the chat shows. The ring now shows today's list: one piece for each step, orange when done, light orange when started. When every step is done it turns green with a tick, and glows once at that moment. Tapping it opens the Today tab. The programme day is still in words under the name.
- **Tabs at the bottom on phones**, under the thumb, like phone apps, with a soft orange pill on the chosen one. They hide while typing, so the keyboard has room. On computers they stay under the welcome panel. A new tab opens at its top.
- **Chat fills the screen** down to the tabs, like a messaging app, so the message box is always on the first screen (before, it was a little below it on smaller phones and in Kannada). Under Saathi's name: "Not a doctor. In an emergency, call 112." with a phone icon, always in sight while chatting. Each message shows its time (India time). An empty chat shows Saathi's face. The "what to say" tip shows only while the chat is new.
- **Today's list**: compact rows, each with a round tick on the right. Tap a meal or habit row to tick it, tap again to undo; sleep, medicines and the walk keep their buttons. The bar at the top has one piece per step. A tick shows at once, in the list and in the ring. When the last step is ticked, a green "Every step done today. Well done!" appears just under the list, so nothing above it moves. A missed medicine shows a grey "Missed today". The walk box has "min" after it.
- **My plan**: today's day of meals opens by itself, with a "Today" tag.
- **Log out** moved from the welcome panel into "Your details and choices", with an icon, so it is not tapped by mistake. That section now also shows before someone has joined, so log out is always there.
- **While loading**: a calm outline of the page instead of "Please wait…".
- **Log in**: opens on "Log in" (the home page's "Log in" link and the app send people here; new people join through /start), with a "Log in / Create account" switch at the top. The password box has an eye button to show what was typed, also in the last step of joining.
- **Joining, consent step**: each point has an icon (the home page's icons) and its first phrase in bold, so it is easy to scan. The words did not change.
- **New words**, 4 per language: "Show password", "Hide password", "Not a doctor. In an emergency, call 112." and "min". The Hindi and Kannada ones are AI-written: add them to the native-speaker check. Two link texts the log in page no longer uses ("Already have an account? Log in", "New here? Create an account") were removed; the joining form keeps its own.
- Tested:
  - 108 automatic tests pass. Type checks, lint and a production build are clean.
  - Screens with made-up data (Rajendra TEST) on an Android phone, a small Android phone (360 × 740), an iPhone 13 and a computer, in English, Hindi and Kannada: chat (new, long, typing), today (nothing done, part done, a missed medicine, all done, the moment the last step is ticked at the top and at the bottom of the list), my plan, progress, details, waiting for a plan, not joined yet, loading, log in (both ways, password shown) and the consent step. No page errors. With motion turned off on the phone, nothing moves.
  - Found and fixed while checking: the tick inside the ring was drawn crooked and orange; the "well done" note was at the top of the list and pushed the rows down.
  - The founder got before/after pictures from the same made-up data.
- Not tested yet: on a real phone, including the bottom tabs with the keyboard open on a real iPhone.
- Went live on 21 Dec, with the founder's OK, after the founder saw the before/after pictures. It was a deploy only, with no database change. Open the app on your phone and say if anything looks off.
- Files: `web/app/[lang]/app/app.css`, `ClientHome.tsx`, `SaathiChat.tsx`, `TodayCard.tsx`, `ui.tsx` (the new ring), new `web/app/[lang]/PasswordInput.tsx`, `login/AuthForm.tsx`, `start/StartWizard.tsx`, `start/start.css`, 3 new icons in `Icon.tsx`, new values in `tokens.css`, the log in switch and password button in `globals.css`, words in `web/lib/client-i18n.ts`. Commit 44f6a8f.

### Saathi's answer map (21 Dec, live)
The founder asked to wire the answer map (the PDF, draft 1) into Saathi, after saying the AI was not giving proper answers.
- **Plan first, then the map.** Saathi answers from the client's approved plan first. When the plan is silent, it gives the map's approved answer in the client's language, filled in from their plan. "Can I eat mango?" now gets an answer, not "ask your doctor". Before, every health question went to the doctor.
- **Five routes.** Every message takes one:
  - answer: Saathi answers.
  - tell: Saathi gives the general part, says the doctor is the right person for the rest, and tells the care team. This covers their own medicines, symptoms, readings and results.
  - review: Saathi offers a plan review, and starts one only when the client says yes.
  - urgent: the emergency reply, as before.
  - decline: one friendly line, then back to their day.
- **The code backs up the routes.**
  - The AI now says which card and route it used. The app takes the stricter of the two.
  - A tell question always reaches the care team, even if the AI forgot to flag it.
  - An urgent card always gets the emergency reply.
  - Off-topic messages and questions about someone else's health log nothing.
  - On the care team's page, the alert reason names the card, e.g. "Wanting to stop or reduce a medicine (answer card C2)".
- **All 59 cards** are in `lib/saathi/answers.ts`, as in the PDF, except for these small fixes:
  - B1, B7 and I2 use the client's own reading or words instead of the example's.
  - B5's example HbA1c is now 7.9, not the test client's own 8.6.
  - H4 and H5 name the app's buttons as they are now: tap a row to tick it, and use the camera button for photos.
  - E4 (fever, vomiting) now says the team was told, like every tell answer.
  - G2 says the team was told only when low mood or poor sleep has lasted 2 weeks.
- **Emergency word check**: it now also catches the map's two self-harm examples it missed ("Jeene ka mann nahi karta", "Sab khatam kar doon"), plus Hindi spellings. Kannada words still need a native speaker.
- **Decisions in the PDF**:
  - Decision 1 (approved general answers) is taken, because the founder asked to wire in the map.
  - The other nine are still open. Until the founder answers, Saathi does this:
    - 2. The word check stays as strict as it is. "Karela juice se sugar kam hoti hai?" and the five soft-word examples in the PDF still get the emergency reply.
    - 3. Red flags keep the one fixed emergency reply. The self-harm reply has no Tele-MANAS number yet. This is the most important one to decide.
    - 4. There is no BP rule. A BP reading takes the tell route.
    - 5. There is no fixed sick-day rule. When the AI uses card E4, the team is told.
    - 6. Readings are only noted. Saathi never says whether one is inside a target.
    - 7. Saathi suggests no extra food for hunger beyond the plan.
    - 8. Saathi gives no thyroid timing advice.
    - 9. The four food details (sweeteners, festival sweets, fruit portions from the plan, cabbage) are used as written in the map.
    - 10. Saathi does not name the approving clinician.
- **Cost**: Saathi now reads the whole map with every message, about 8,000 more tokens (word pieces). The map comes first and is the same for every client, so the AI service can reuse it and charge less when messages come close together.
- Tested:
  - 138 automatic tests pass, 30 of them new:
    - each route with a stand-in AI;
    - every card;
    - what Saathi is told;
    - every red-flag example in the map gets the emergency reply;
    - the map's other examples reach Saathi, apart from the soft words Decision 2 is about.
  - Type checks, lint and a production build are clean.
- Not tested yet: **with the real AI**, because this workspace has no AI key. The tests check the code and the instructions, not the AI's own judgement.
  - To try it from a terminal that has the key, run `npm run try:answers`. It asks the first example question of each card as Rajendra (TEST), and shows the route, the card, any alert and the reply. Each question is one AI call (about 55).
  - Or, once it is live, ask a few of the map's questions as a test client.
- Hindi and Kannada replies are written by the AI from the English cards. Add a sample of them to the native-speaker check.
- Files:
  - new `lib/saathi/answers.ts`;
  - `lib/saathi/prompt.ts`, `saathi.ts` and `redflags.ts`, copied into `web/lib/saathi` by `npm run sync:planner`;
  - new `tests/answers.test.ts`, plus `tests/redflags.test.ts` and `tests/saathi.test.ts`;
  - new `scripts/try-answers.ts`;
  - log lines in `web/lib/saathi-inbox.ts` and `scripts/chat.ts`.
- Commit 22054f1. No database change.
- Went live on 21 Dec, with the founder's OK. It was a deploy only, with no database change. It has not been tried with the real AI yet: ask Saathi a few of the map's questions as a test client and say if any reply looks wrong.

### New OpenAI key for the live app (night of 21 Dec, live)
- While sorting out the key for the reply tests, all the OpenAI keys were deleted at platform.openai.com, including the one the live app used.
- From then until the redeploy, Saathi could not reply with the AI. At 00:28 IST three chat messages got Saathi's "having trouble" reply, and each put a review alert on the care team's board. Red-flag replies (call 112) kept working, because they are checked before the AI.
- The founder saved a new key in Vercel (`OPENAI_API_KEY`). Production was then redeployed with the same code (main d442b7a), with the founder's OK; it was ready at 00:40 IST on 22 Dec. The home page loads.
- Checked: Saathi replied with the AI at 00:45 IST on 22 Dec, with the new key (seen in the founder's screenshot).
- **Founder to-do:** close the three alerts on the Today board once you have looked at them.
- Lesson: before deleting an OpenAI key, check whether the live app uses it. The safe order is: make a new key, put it in Vercel, redeploy, check that Saathi answers, and only then delete the old key.
- Known issue after every update: a chat page that was open before the update shows "Something went wrong. Please try again." when you send. Close the app and open it again, and it works. Fixed, live on 22 Dec: see "Pages reload themselves after an update" below.

### Saathi's reply shows after the message (22 Dec, live)
- The problem: in the chat, Saathi's reply sometimes showed above the client's message it answered (founder's screenshot, 22 Dec, 00:45 IST).
- The cause: a client's message and Saathi's reply are saved at the same instant, so both get the same time. The chat sorted by time only, so either could come first. The chat reloads after each reply, and that is when the order flipped.
- The fix: when two messages have the same time, sort them by their id. The id grows with each saved message, and the client's message is always saved first, so the reply now always comes after it.
- Changed in three places:
  - the client's chat (`web/app/[lang]/app/SaathiChat.tsx`);
  - the care team's chat panel (`web/app/staff/client/WhatsAppPanel.tsx`);
  - the last 12 messages Saathi's AI reads before it replies (database function `saathi_context`, new migration `supabase/migrations/20261221193000_message_order.sql`). Before the fix, the AI could also read a reply before the message it answered.
- Checked on the live database:
  - all 33 message-and-reply pairs so far share the same instant;
  - in all 33, the client's message has the smaller id;
  - with the new order, no reply comes before its message.
- Type checks and lint are clean.
- Went live on 22 Dec, with the founder's OK: the database change (migration "message_order") and a deploy (main 8500f6f; the same change is fb08683 on the branch).
- Not checked yet: a new message on a phone after the update.

### Pages reload themselves after an update (22 Dec, live)
- **The problem.** A page that was open before an update (for example the chat, left open on a phone) keeps the old version until it reloads. It misses fixes, and sending can fail with "Something went wrong. Please try again." Closing and opening the app fixed it.
- **Why it happened on 22 Dec.** The redeploy for the new key was made without the build cache, which changed the codes the pages use to reach the server, so the open page's codes were no longer known. Normal deploys keep those codes, but an open page still misses fixes until it reloads.
- **What happens now:**
  - When the app comes back on screen (opened again from the home screen, or its tab picked again), it asks which version is live, at most once a minute. An older page reloads at once, before the person starts.
  - It does not reload if that would lose something: a message being sent, a picked file, or words typed in a box that is not kept. The chat box and the forms below are kept, so they don't stop it.
  - If a send still fails because the page is older, the page reloads once and says "The app was just updated. Please try again." for 10 seconds, in English, Hindi or Kannada. What was typed is put back: the chat message and photo, and the choices and note in "My plan isn't working".
  - The sign-up form keeps its answers. A picked report can't be kept, so after the reload the form opens at the blood-test step, scrolls to the report box and asks for the report again.
  - Saathi's first message of the day is fetched by the app itself, so if that hits an older page, it reloads without the note.
  - It can't loop: at most one reload a minute, and none if a reload came back on the same version. Other errors show the same messages as before.
  - The care team's pages too: drafting a plan, running a review and sending the welcome.
- **How it knows the version.** Each deploy gets a 12-character code, made from Vercel's id for the deploy (only the code is shown, never the id). `/api/version` shows the live one. A build on a laptop has no code, and the check is then off.
- **Only from the next update on.** The first deploy with this can't reach pages opened before it: those still need closing and opening once. After that, pages left open reload themselves at each later update.
- Tested:
  - 168 automatic tests pass, 12 of them new: reloading once and never in a loop, the note shown once, what was typed kept and then dropped, and a browser that refuses to store anything;
  - in a phone-sized browser, with two builds made from this code switched like a real deploy: 20 checks on the client app and the care team's pages, and 8 on the sign-up form, all pass. For example, a message and photo typed on the old version are back in the box after the reload, with the note, and there is no second reload;
  - the quiet reload for Saathi's first message was added after the browser checks; an automatic test covers it;
  - type checks and lint are clean.
- Went live on 22 Dec, with the founder's OK: a deploy only, with no database change (main fc6f482; the same change is 66cdb4f on the branch). It was a normal deploy from GitHub, which keeps Vercel's build cache (it built in about 23 seconds), so pages already open should keep working.
- Checked on the live site after the deploy:
  - `/api/version` shows the code 532b104fcebc, and is never cached;
  - the client app page opens with the update check in it, and the check's code carries the same 532b104fcebc, so pages opened now will notice the next update;
  - no server errors.
- Not tested yet: on a real phone. The real test is the next deploy: leave the app open, deploy, then come back to it. It should reload by itself, with nothing lost.
- That next deploy was the programmes link fix (22 Dec): the version went from 532b104fcebc to c749fdcf54e6, and the log shows no "action not found" errors. Not yet seen on a phone: an app opened after the first deploy should reload by itself when it comes back on screen.
- Native speakers should check the new Hindi and Kannada lines ("The app was just updated…" and "Please upload your report again…").
- Code: commit 66cdb4f on the branch, fc6f482 on main. New `web/lib/app-update.ts`, `web/app/UpdateCheck.tsx`, `web/app/api/version/route.ts` and `tests/app-update.test.ts`. Also changed: `web/next.config.ts`, both layouts, the chat, the "My plan isn't working" form, the Today card, the reminders, the client home page, the sign-up form, the care team's client page and chat panel, the words (`web/lib/client-i18n.ts`, `web/lib/start-i18n.ts`) and `web/app/globals.css`.

### "Compare the programmes" link on the home page (22 Dec, live)
- The founder reported that the link does nothing: it went to `#join`, a name left from when the sign-up form was on the home page.
- Found: the programme choices section had kept the name `join`, so in a test browser (Chrome, phone and desktop sizes, English, Hindi and Kannada) the old link did scroll to "Choose your programme". Not checked: iPhone Safari, which this workspace can't run.
- Changed anyway, as asked: the section is now `programmes` and the link points there. `join` stays on the section's inner box, so older links ending in `#join` still land on the programme choices.
- Tested in that browser:
  - the link lands on "Choose your programme" in all three languages, at phone and desktop sizes;
  - old `#join` links land on it too;
  - no two parts of the page share a name;
  - type checks and lint are clean.
- Code: commit a210ba7 on the branch, c862657 on main; `web/app/[lang]/page.tsx` only.
- Went live on 22 Dec, with the founder's OK: a deploy only, with no database change.
- Checked after the deploy:
  - the deploy built from this change serves both addresses;
  - `/api/version` now shows c749fdcf54e6;
  - no server errors.
- Not checked yet: tapping the link on the founder's phone.
- If it still does nothing on the founder's phone, the next step is to find out which page and which browser.

### Review of the 22 Dec changes (auto reload and the programmes link)
The founder asked for everything to be reviewed again. A second reviewer read the code without the first one's notes, the live pages were checked, and each finding below was checked against the code.
- **Sound:**
  - the programmes link, on both addresses and in all three languages;
  - the version check on the live site;
  - both deploys reused Vercel's build cache, so pages already open kept working;
  - no endless reloads;
  - what the chat, the "My plan isn't working" form and the sign-up answers keep;
  - no server-rendering problems;
  - the note's wording in all three languages.
- **What the review found** (the founder asked for these to be fixed):
  1. Care team pages: a page reloading itself after an update can drop unsaved changes made only with drop-downs or tick boxes, for example the intake's programme length or diet. Only typed text stops the reload. It can also cut off a running AI draft (1 to 3 minutes) or review, after which the button works again and a second, paid draft can start with the same version number. This can happen at any update, if the page is left and then come back to.
  2. Care team pages: if a send fails because the page is out of date, the page reloads even when other changes there are not saved yet. This needs Next.js to change its action codes, which happens about every 14 days (its key expires; the next time is around 5 Jan) or after a deploy without the build cache.
  3. Sign-up: in a rare timing case (an update during the report upload), the report is never attached, and the care team gets a false "answers updated" alert.
  4. Chat: a photo still being prepared can be lost if the page reloads at that moment.
  5. Privacy: kept drafts (chat text, a meal photo, the plan-change note) are not tied to the person and are not cleared at log-out, so on a shared phone the next person to log in within 10 minutes could see them. They stay only in that browser tab.
  6. Small: the reminders note after a reload says "Please try again" though the reminders are on; the reloaded app always opens on the Chat tab; the note shows for 10 seconds, which may be short.
- Option for later: a fixed key for the action codes, set in Vercel (`NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`), would stop the codes changing every 14 days. It is a secret, so it has to be set in Vercel without passing through chat.

### Fixes for that review (22 Dec, live)
All six are fixed.
- **What changed,** by finding:
  1. A page waits to reload after an update whenever it would lose something. That covers:
     - changed drop-downs, tick boxes and choices, and a box the person emptied;
     - while an AI draft, a review, a welcome, a check-in, a tick or a send is running;
     - while reminders are being turned on or off.

     It stops waiting once the intake is saved. Things that are saved at once or kept anyway don't hold it back: the client's status, the sign-up list filter, the chat box, the plan-change form and the sign-up answers.
  2. On a care team page, a send that fails because the page is out of date never reloads over unsaved changes. The page says instead: "The app was updated while this page was open, so this did not run. Save any changes on this page, then reload it and try again."
  3. Sign-up: if the report's confirmation fails after the answers are in, the page no longer reloads. It shows the usual "Your answers are saved, but the report did not upload. You can show it to your care team later."
  4. Chat: a photo being prepared, or picked and not sent, holds the reload back until it is sent or removed.
  5. Privacy: a kept draft comes back only for the person it belongs to; anyone else's is deleted unseen. Log-out deletes every kept draft, and old ones are deleted whenever a page opens.
  6. Small:
     - reminders reload without "Please try again";
     - the reloaded app opens on the tab the person was on, with the plan-change form open again if it was;
     - the note stays 15 seconds;
     - after a reload that came back with the same version, another is tried after 10 minutes, not never.
- **Checks:**
  - 174 tests pass, including 6 new ones. Type checks and lint are clean.
  - A new browser test on a real build covers each fix: 33 of 33 pass, on a phone-sized screen for the client app and a desktop screen for the care team, with made-up data only. The same test against the version that is live now fails 18 checks, one or more per finding, which shows it tests the fixes themselves.
  - The earlier two-build tests (two real builds, like two deploys) still pass: the client app 20 of 20, sign-up 8 of 8.
  - A real phone: tried that evening, and the iPhone app did not reload. See "Phone test of the auto reload" below.
- Went live on 22 Dec at about 4 pm IST, with the founder's OK: a deploy only, with no database change (main 8341ad3; the same change is 9e8562e on the branch).
  - Before the push, the change was put on top of the live code and checked there: 156 tests pass (the live code has fewer tests than the branch), and type checks and lint are clean.
  - It was a normal deploy from GitHub, which reused Vercel's build cache (it built in about 21 seconds), so pages already open keep working.
- Checked on the live site after the deploy:
  - the new deploy serves both addresses;
  - `/api/version` went from c749fdcf54e6 to a3090fe0c048, and is never cached, so pages left open notice the update;
  - the live sign-up page comes from the new deploy, with the new mark on the consent answer;
  - no server errors.
- One thing to know: a page opened before this deploy still follows the old rules for this one update, so a care team page with unsaved changes can lose them when it reloads. Once it has reloaded, the new rules apply. Until then, save care team changes before leaving the page.
- Files: `web/lib/app-update.ts` (the rules), `web/app/UpdateCheck.tsx`, and the pages that use them (chat, plan-change form, Today card, reminders, client home, sign-up, care team client page, welcome panel, sign-up list). Tests: `tests/app-update.test.ts`.

### Phone test of the auto reload (22 Dec, evening)
- **What we did.** The founder's iPhone had the client app open from the home screen (iOS 18.7), opened at 3:22 pm IST. Two updates followed: the review fixes at about 4 pm, then a redeploy of the same code at about 4:51 pm (version 4302063ca2b5), made only to give the app an update to notice.
- **Result: the app did not update.** It came back on the Today tab as it was left. The database's logs (Supabase) show nothing from the iPhone between 3:22 pm and 10:15 pm, though the app was opened at least twice in that time. Even the sign-in refresh did not happen, and it was overdue: the app makes one when it comes back on screen more than an hour later. So the page was most likely never told it was back on screen, and the update check never ran.
- **Why.** On an iPhone, an app opened from the home screen often gets none of the "back on screen" signals the check waited for (the browser's visibility and focus events). Safari's engine has long-standing bug reports about this, for example [WebKit bug 180523](https://bugs.webkit.org/show_bug.cgi?id=180523) and [207256](https://bugs.webkit.org/show_bug.cgi?id=207256).
- At 10:15 pm the app started afresh: the iPhone had closed it in the background after some hours, and a fresh start loads the newest version. So that phone is up to date now, but this was not the update check working.
- Nothing was lost. An old page's sends still work after a normal deploy, which keeps the codes pages use to reach the server.

### Auto reload on iPhones: the app notices it woke up (22 Dec, live)
- **What changes:**
  - A small clock in the page ticks every 5 seconds. A phone freezes an app it leaves; when the app comes back, the clock runs again, late by as long as the app was away. More than 20 seconds late means the app has just come back, so the page asks which version is live, the same as after a "back on screen" event. The events still work too.
  - It doesn't reload if the person has just started typing (tapped into a box or typed in the last 10 seconds), because the keyboard would close under their fingers. It waits until the next time the app comes back. A cursor left in a box from before doesn't count, so it can't hold updates back for good. Nothing typed is lost either way.
  - Each time a page asks, the server log (Vercel's runtime logs) gets one line, for example "Update check (iPhone, home-screen app, after: woke): older page 4302063ca2b5, live is …". It has only the kind of device, what made it ask and the version codes, nothing that says who the person is. That's how the check can be seen working on real phones.
  - `/api/version` is now answered on each request (a tiny server function) instead of once at build time, so that each ask reaches the log.
- **Checks:**
  - New browser test with two real builds, like two deploys. No events are sent: the page's clock is moved on, as when a phone froze the app. 21 of 21 pass:
    - a page left on screen for a minute doesn't ask by itself;
    - woken after being frozen, it asks once and reloads;
    - woken just as the person starts typing, it waits; the next time it reloads, even with the cursor still in the box, and the words are back in the box;
    - a page in the background never asks; the usual event still works;
    - the log lines are right, including for an iPhone home-screen app, and odd values a page sends are left out of the log.
  - The earlier browser tests still pass on the new builds: the client app 20 of 20, sign-up 8 of 8 and the review fixes 33 of 33.
  - 174 tests pass; type checks and lint are clean.
  - Not tested yet: a real iPhone (the phone test below).
- Went live on 22 Dec at about 11 pm IST, with the founder's OK: a deploy only, with no database change (main 4a618cc; the same change is 4d49691 on the branch).
  - Before the push, the change was put on top of the live code and checked there: 156 tests pass (the live code has fewer tests than the branch), and type checks and lint are clean.
  - It was a normal deploy from GitHub, which reused Vercel's build cache (it built in about 20 seconds), so pages already open keep working.
- Checked on the live site after the deploy:
  - the new deploy serves both addresses;
  - `/api/version` went from 4302063ca2b5 to 88d754541f0d; it is answered on each request and never cached;
  - the code phones download has the clock and the 10-second typing rule;
  - the log line works: a test call shows "Update check (computer or other, browser, after: woke): up to date";
  - no server errors.
- **Phone test (skipped by the founder on 22 Dec; it can be done any time, with no deploy):**
  1. Open the app from the home screen, without swiping it away first, and leave it on screen for 10 seconds.
  2. Lock the phone with the side button for 2 minutes. Locking keeps the app paused. Switching to other apps can make the iPhone close it, and a fresh start says nothing about the check.
  3. Unlock and leave the app on screen for 10 seconds. The log should then show a line like "Update check (iPhone, home-screen app, after: woke): up to date" ("after: shown" is fine too). That proves the check now runs on the iPhone; at the next real update it will reload. Vercel keeps these logs for only an hour on this plan, so look soon after.
- **First try (22 Dec, about 11 pm IST): no answer yet.**
  - The app was opened five times between 10:59 and 11:02 pm. The first three were before the deploy finished, so they loaded the old version; the fourth (11:00 pm) loaded the new one.
  - The fifth (11:02 pm) came after about 2.5 minutes away, and the app started afresh instead of waking: it was swiped away, or the iPhone closed it in the background.
  - A fresh start loads the newest version, so the app was up to date each time. But the case the fix is for (an app paused and woken) did not come up, and the log has no "Update check" line from the iPhone.
  - Also checked: the reminders' service worker doesn't handle page requests, and the app loads its data only when the page starts. So all five were fresh starts.
  - The steps above were changed after this try: lock the phone, rather than swipe the app away or switch apps.
- **Seen on a real iPhone (22 Dec, 11:14 pm IST).** The founder's home-screen app came back on screen from a pause. The log shows "Update check (iPhone, home-screen app, after: shown): up to date", and the database's log shows the iPhone's sign-in refresh at the same moment. So the check runs on that iPhone. This time the usual "back on screen" event arrived. Not seen on a real phone yet: the clock (after: woke), and a reload after an update.
- One thing to know: pages opened before this went live keep the old check, so on iPhones they won't reload by themselves this one time. They catch up when the app is closed and opened again, or when the iPhone closes it in the background.
- Code: main 4a618cc (4d49691 on the branch). Files: `web/app/UpdateCheck.tsx` (the clock), `web/lib/app-update.ts` (the typing rule, `typingNow`) and `web/app/api/version/route.ts` (the log line).

### Saathi: Hindi typed in English letters, and no care team notes (22 Dec, live)
The founder asked to fix the two gaps the reply tests found (see "Saathi's reply tests" below).
- **The care team's notes.** Saathi was sent the whole approved plan, including the "for the clinician" part: risks spotted, assumptions, questions to check and suggested tests. In the sample plans, that part is where the lab values are (HbA1c 8.6%, fasting glucose 168, TSH 7.2, cholesterol), along with the clinician's questions about medicines. The client never sees it.
  - Saathi now gets every part written for the client, without those notes.
  - The stored plan is unchanged. The care team and the review agent still see all of it.
- **The reply language.** Saathi replies in the language of the message. It told Hindi in English letters from English with a short word list, so "Aam kha sakta hoon?" and "Aaj match kaun jeeta?" got English replies.
  - The list now has about 290 Hindi words: grammar words, question words, verbs, time words and everyday health words (hai, nahi, kya, sakta, hoon, kaun, kha, aaj, chakkar).
  - Food, greeting and family words that people also use in Indian English (roti, dal, chai, namaste, ji) count only next to a Hindi word, in a short message (up to 3 words), or for someone who signed up in Hindi. So "I had roti and dal for lunch" now stays English for someone who signed up in English; before, it got a Hinglish reply.
  - Words that are also English words (main, par, use, pet, the, to, hum) are left out on purpose.
  - Kannada typed in English letters still gets English replies. That is not in v1.
- **Checks:**
  - 8 new tests:
    - the plan Saathi is sent has no care team notes and keeps every other part;
    - 30 real-looking messages in Hinglish and in English, the sign-up language, short messages and the script;
    - one that fails if a new part is ever added to the plan, so someone decides whether Saathi gets it.
  - With the old code, the new tests about each change fail, so they test the changes themselves.
  - The reply tests' free check (no AI): example 6 (mango) now passes its language check, and the cricket question (example 8) now gets Hinglish too.
  - 182 tests pass; type checks, lint and a production build are clean.
  - Not tested yet: with the real AI. The reply tests need the OpenAI key (see below).
- Went live on 22 Dec at about 11:19 pm IST, with the founder's OK: a deploy only, with no database change (main f53e452; the same change is be27a90 on the branch).
  - Before the push, the change was put on top of the live code and checked there: 164 tests pass (the live code has fewer tests than the branch), and type checks and lint are clean.
  - It was a normal deploy from GitHub, which reused Vercel's build cache (it built in about 22 seconds), so pages already open keep working.
- Checked on the live site after the deploy: the new deploy serves both addresses, `/api/version` went from 88d754541f0d to 8161119be69e, and there are no server errors.
  - About two minutes later (about 11:20 pm), the join form fixes went live on top of these, then a follow-up at about 11:40 pm (next section). Both keep these fixes, as do the deploys after them.
- Checked live on 23 Dec at 12:17 am IST, after the founder reopened the app: "Aam kha sakta hoon?" reached the server, and Saathi answered in about 6 seconds with the fruit answer card ("Saathi: coaching (plan_question, answer card A4)" in the Vercel log). The founder confirmed the reply was in Hinglish (the logs don't record the language, and the chat itself isn't read).
  - A first try (22 Dec, about 11:21 pm IST) could not be confirmed: the server logs show no chat message after the deploy (none since 10:41 pm IST, from any device). Each chat message Saathi answers leaves a line like "Saathi: coaching (plan_question, answer card A4)", so look for that line after the next try.
  - A second try (about 11:25 pm IST) didn't reach the server either. From 11:15 to 11:28 pm nothing came from any device, not even the update check the app makes each time it comes on screen (at most once a minute). The last thing the app saved, for any account, was at 11:07 pm.
  - The founder then saw the message shown as sent, with Saathi's typing dots and no reply: a bug, now fixed (live since 23 Dec, about 12:15 am IST). See "A send that never gets an answer" below.
- Code: main f53e452 (be27a90 on the branch). Files: `lib/saathi/language.ts` (the words), `lib/saathi/brief.ts` (`planForSaathi`), `lib/saathi/saathi.ts` and `lib/saathi/prompt.ts`, copied into `web/lib/saathi`. Tests: `tests/language.test.ts` and `tests/saathi.test.ts`.

### Join form: the programme tapped and Saathi's language (22 Dec, live)
Done in a separate Claude Code session, which reported the founder's OK. It went live at about 11:20 pm IST, two minutes after Saathi's fixes above.
- **The programme.** A programme tapped on the landing page (its link carries `?months=3`, 6 or 12) now wins over one the browser kept from an earlier visit to the form. Before, the kept one won. Then `?months` leaves the address, so a reload keeps a change made later on step 2.
- **Language for Saathi.** It now follows the page's language, when the form opens and when the page language is switched while the form is open, unless the person picked a language themselves. Before, a language kept from an earlier visit stayed, whatever the page's language.
- All other kept answers stay.
- **Checks:**
  - 5 new tests in `tests/start-draft.test.ts`. That session reported 169 tests passing on the live code, and both fixes working on the live site at iPhone 13 size.
  - Checked here afterwards: the commit is on main, on top of Saathi's fixes; the new deploy serves both addresses; `/api/version` is now 2a6e372aa241; and there are no server errors. With main merged into the branch, 187 tests pass, and type checks and lint are clean.
- A deploy only, with no database change. Code: main 5be7cda. Files: `web/app/[lang]/start/StartWizard.tsx` and a new `web/lib/start-draft.ts`.
- **Follow-up, live at about 11:40 pm IST** (main 9eee232, from the same session, which reported the founder's OK). A language picked by hand on the form now survives going back to a page in another language. Before, Next.js showed the form again with its old state, and the follow-the-page rule saved the page's language over the one picked.
  - 1 new test in `tests/start-draft.test.ts`, and a phone-size browser check of all three join form fixes: `npm run check:join-form -- <address>` (not part of `npm test`). That session reported 170 tests passing on the live code, and all 7 browser checks passing on the live site.
  - Checked here afterwards: the new deploy serves both addresses, `/api/version` went to 022cc39f2046, and there are no server errors. With main merged into the branch, 194 tests pass, and type checks and lint are clean.

### A send that never gets an answer (22 Dec, live)
- **Went live** on 23 Dec at about 12:15 am IST, with the founder's OK: main 2d6fd54 (21c2eb6 on the branch).
  - Before the push, the fix was put on top of the live code and checked there: 176 tests pass, and type checks and lint are clean.
  - Checked on the live site after the deploy (ready about a minute after the push): both addresses serve it, `/api/version` went from 022cc39f2046 to 17bfface97a7, and there are no server errors.
- **What happened.** On the founder's iPhone (the home-screen app), at about 11:21 and 11:25 pm IST, a chat message showed as sent, with Saathi's typing dots, and no reply ever came. Nothing reached the server.
- **Why: one of two waits never finished.** Nothing from the phone reached the server, so the send got stuck before or while it was sent. Either way it waited for good, and while a send waits, the page doesn't reload itself for an update.
  - The sign-in: at 11:14 pm the app came back on screen and renewed the client's sign-in, which lasts an hour. Supabase answered (its log shows it). If the answer never got back into the app (an iPhone can pause an app while a request is going), the sign-in library makes everything that needs the sign-in wait for that same renewal, with no time limit.
  - Or the send's own request got stuck on the phone. From 11:15 to 11:28 pm not even the update check reached the server, which fits this.
  - The logs can't tell the two apart. When the founder reopened the app (23 Dec, 12:17 am), the sign-in renewed by itself, with no new log-in. That happens either way: when an app missed a renewal's answer and tries the old renewal code again, Supabase hands back the current sign-in (Supabase's Auth sessions guide).
  - The fix covers both waits. A restart gives a fresh page; whether that also clears a connection stuck on an iPhone can't be tested here. Closing the app fully does, as on 23 Dec.
- **The fix.**
  - Time limits: 20 seconds for the sign-in, 60 seconds for Saathi's reply, and 30 seconds for a tick, a check-in chip or "My plan isn't working". Saathi's real replies over the last day took 3 to 5 seconds each (15 replies, seen in the database's log).
  - When one runs out, the app restarts the page: a fresh page gets a fresh sign-in and connection. What was typed, and a photo, is put back, and a note says "The app restarted to reconnect. Please try again." (in Hindi and Kannada too).
  - At most one restart every 2 minutes, so it can never loop. After that, or when the phone knows it has no internet, the chat says "Could not connect. Please check your internet and try again." and keeps the words. With no internet a restarted page couldn't open: an iPhone home-screen app would be left on an error screen.
  - If the message got through after all (the chat history shows it after the restart), its words are not put back, so it isn't sent twice.
  - Each restart is noted in the server log, for example "Restarted after waiting too long for the sign-in (iPhone, home-screen app): up to date".
- **Checks:**
  - 6 new tests in `tests/time-limit.test.ts`. 194 tests pass (with main merged in), and type checks and lint are clean.
  - A browser test at iPhone 13 size, with a production build and fake data (Rajendra TEST), holding back the answers: all 28 checks pass. The cases: the sign-in renewal never answers (restart after about 20 seconds, the note, the words back, the log line); stuck again within 2 minutes (the error, no restart, the words kept); the restarted page can't renew the sign-in (the login page, with the note, and the words kept for after logging in); the server's answer never comes (restart after about 60 seconds); the message got through after all (the words not put back); a send that gets its answer (no restart); and no internet (no restart, the error, the words kept).
  - Not tested on a real iPhone: the lost answer can't be made to happen on purpose. If it happens now, the restart shows up in the Vercel logs as "Restarted after waiting too long for …".
- **New words** for a native speaker to check: the two messages in Hindi and Kannada (`restarted` and `offline` in `web/lib/client-i18n.ts`).
- Code: main 2d6fd54 (21c2eb6 on the branch). Files: the new `web/lib/time-limit.ts`; `web/lib/app-update.ts` (`restartIfStuck`); `web/lib/supabase-browser.ts` (`clientToken`); `web/app/UpdateCheck.tsx` and `web/app/[lang]/layout.tsx` (the note); `web/app/api/version/route.ts` (the log line); `SaathiChat.tsx`, `TodayCard.tsx` and `PlanChangeForm.tsx` in `web/app/[lang]/app/`; and `web/lib/client-i18n.ts`.

### Launch video: script and recording checklist (Day 5, 23 Dec)

- **Written** as a Claude Doc: [Health Reset Path launch video: script and recording checklist](https://claude.ai/artifact/BKw3v8WwX2AzKbEChirJcD). It holds a 9-scene script of about 2 minutes 45 seconds (about 385 spoken words), a recording checklist for the iPhone and the computer, a 10-shot list in filming order, and the words to use and to avoid.
- **The story** follows a new test client, Rajendra (TEST), from joining to daily follow-up. No real client appears.
- **The home page shots use the new landing page** (live since about 12:31 am IST on 23 Dec): the example day, the plan switch, the "1 in 4" chart with its source, the programme switch and the closing sunrise. Its example client is Ramesh ji, so the voice names Rajendra only over the sunrise and the app.
- **Checked against the live code:** the warning signs and the 112 reply; katori and roti portions; the board's labels ("On plan", "Partly", "Off plan", "No check-in yet", "URGENT: call now"); the "Plan isn't working" review; the approver's name and registration number on the client page; the join form's "About 10 minutes".
- The shot list's warning message ("Meri sugar 62 aayi hai, haath kaanp rahe hain") was run through Saathi's red-flag check and is caught (sugar below 70). "Aam kha sakta hoon?" is not.
- **The two published numbers were checked on PubMed** (23 Dec): ICMR-INDIAB-17, 11.4% with diabetes and 15.3% with prediabetes among 113,043 adults (doi 10.1016/S2213-8587(23)00119-5); Nanditha 2020, no significant benefit from text messages over 2 years (doi 10.1007/s00125-019-05061-y). The WHO 2003 adherence figure is from the project brief, as on the home page.
- **Recording order matters:** the warning message goes last on the phone. While an urgent alert is open, Saathi pauses its normal replies and the daily message for that client.
- **Founder, after recording:** close the test urgent alert, and approve or reject the test plan change. Not needed for the video made on 23 Dec: it was filmed on stand-ins and left nothing in the live app.
- **Settled (23 Dec):** the submission has no length limit, so the script is not cut. The closing screen shows health-reset-path.vercel.app. The screens are in English, with the Hinglish chat (the join form's "Language for Saathi" stays on English). A real client has agreed to be mentioned (the founder confirmed), so the close says "Our first client has already joined.", with no name, photo, health details or results. That line adds about 3 seconds. Voice-over only: no on-camera shots, and scenes 1 and 9 show the home page's sunrise.
- **The video is made** (night of 22 to 23 Dec) and sent to the founder in the chat: `health-reset-path-launch.mp4` (2 min 43 s, 1920 × 1080, the script's words as captions, a silent sound track for the founder's voice), the same video without captions, and the captions as a subtitle file (.srt). The video files are not in the repo (about 17 MB each).
  - **How:** a browser on the session's computer filmed the real pages, on made-up test data (Rajendra and five other test clients), with stand-ins for the database and the AI. Nothing touched the live app or its database. The home page scenes come from the live code (main 005096e, the second pass); the join form, client app and care team scenes from the branch (066d2c8), whose pages are the same as main's while demo mode is off. The app scenes carry a small "Demo with test data" tag.
  - **Scenes:** 0:00 opening and sunrise; 0:15 the problem (the "1 in 4" chart, about half stick to treatment, why daily support matters); 0:38 the programmes and how it works; 0:58 joining on a phone; 1:14 a clinician approves the plan; 1:32 Rajendra's day (the morning list, ticks, "Aam kha sakta hoon?", the evening reminder and the 9 pm report); 1:53 a warning sign, 112 and the care team's alert; 2:11 the care team's board and a plan change; 2:27 the close and the web address.
  - **Not live behaviour, told to the founder:** Saathi's mango reply was written from answer card A4, not by the AI; the plan is the AI's draft for the test profile, with its message to the client in English and "Saathi" in place of old channel names; the second plan version on the care team's page stands in for the review agent's draft; the join form is filled faster than a person would; the confirm and "Plan approved" boxes are drawn in, because the filming browser shows none.
  - **Demo mode:** the video shows the usual flow, where a clinician approves the first plan. While demo mode is on, the live app sends the first plan at once, labelled as a demo plan, and the home page shows its demo note.
  - **Next, for the founder:** record the voice-over (iMovie on the iPhone: the + button, then Voiceover), reading the captions as they appear, or use the computer voice version below.
- **A computer voice version** (23 Dec, with the founder's OK for the download; the founder chose to keep this voice), sent in the chat: `health-reset-path-launch-voice.mp4`, the same video with a computer voice and captions timed to it, plus a copy without captions and its subtitle file. The silent version stays for the founder's own voice.
  - The voice is Kokoro (the American voice "af_heart"), a free model that ran on the session's computer: no text went to an online voice service. Rajendra's "Aam kha sakta hoon?" is in its Hindi voice ("hm_omega").
  - Pronunciation set by hand: Saathi (SAH-tee), katoris, rotis, PCOS, 112 ("one one two") and vercel.
  - Checked by reading it back with a speech-to-text model (Whisper tiny, English): 15 of 399 words differ, all spellings ("program", "10") or the name Saathi. It writes "Hinglish" as "English", but it does the same with "He speaks Hinglish, a mix of Hindi and English", while it hears "hinge" and "Hindi" right, so the H is spoken. The Hindi line was not checked by ear: a native speaker should listen to it.
  - The list of conditions (0:42) needs 8 seconds for a 5.7-second slot, so it starts 0.7 s early and the next line 1.7 s late. Every other line is within about half a second of the script's timing.

### Saathi's reply tests (21 Dec, on the branch, not live)
The founder asked for a script to test Saathi's replies on real messages, each with a note on what a good reply does (tip 1).
- **What it does.** `npm run try:replies` sends each test message to Saathi with the real AI, as Rajendra (TEST) on day 9 of 6 months. Every run uses the same day (Monday 21 Dec 2026) at the test's own time, so runs can be compared. For each test it shows Saathi's reply next to the good-reply note, then:
  - checks what code can check: the route, the care-team alert, on plan, the reason for a miss, a plan review, today's ticks and the reply language;
  - checks every reply for promise words and for the client's script;
  - shows the time and tokens each reply used;
  - saves the run in `evals/saathi/runs/` and shows the last run's reply under each new one.
- **The tests file.** `evals/saathi/examples.md` holds 10 made-up tests and how to write more. Real messages go in `evals/saathi/my-tests.md`, which the script uses when it exists.
  - Everything in `evals/saathi/` except the examples is git-ignored, so real messages, photos and results never reach GitHub.
  - Real messages do reach the AI service when the tests run. Only use someone's messages after they say yes, with names and numbers taken out.
- **Comparing settings (tip 3).** `npm run try:replies -- --effort medium` sends the same tests with more AI thinking, without changing Saathi. Change one thing at a time, and run each setting twice, because replies vary a little.
- `npm run try:replies -- --check` checks the file without the AI, for free.
- **Found already, without the AI:**
  - Saathi picks its reply language from a word list that does not know words like kha, sakta, hoon or kaun. So "Aam kha sakta hoon?" and "Aaj match kaun jeeta?" get English replies. Example 6 checks this and fails until the word list is fixed.
  - Saathi is sent the whole approved plan, including the "for the clinician" notes with lab values (HbA1c, TSH, lipids). It is told never to comment on medical details, but it would be safer not to send them.
  - Both were fixed on 22 Dec (live): see "Saathi: Hindi typed in English letters, and no care team notes" above.
- **Saathi itself is unchanged.** `respond()` can now be given a fixed time, for these tests only. The live app never passes one.
- Tested:
  - 156 automatic tests pass, 18 of them new, with a stand-in AI;
  - a full run of the command against a stand-in AI service on this machine: printing, saving, the last-run comparison, the effort setting, a photo and a refused key;
  - type checks and lint are clean.
- Not tested yet: **with the real AI**. This workspace had no OpenAI key and could not reach the AI service.
  - A separate cloud environment, "health-reset-path", now exists for this project (21 Dec, with the founder's OK), so the key stays off the Default environment that every project uses. It keeps the same network and installs the project's packages when a session starts. That install step works: a fresh session (21 Dec) found the packages already installed.
  - On 21 Dec, the key saved there (network secret "OpenAI API key") was refused. First OpenAI rejected the value saved as invalid; later it was saved as the wrong type, without the Bearer token. Since then all the old OpenAI keys were deleted (see above).
  - **Founder to-do:** in that environment's settings, under Network secrets, delete "OpenAI API key" and add it again. Use host api.openai.com and type token (Bearer), and paste only the new `sk-proj-` key. Or run the tests on your own computer, with OPENAI_API_KEY in `.env.local`.
- Next: run the 10 examples with the real AI and read the replies. Then the founder's 10 real messages, with consent. Then effort medium against low.
- Also on the branch and not live: Saathi writes its reply last, after judging the message (tip 2, commit 64c2d06).
- Files:
  - new `scripts/reply-tests.ts`, `scripts/try-replies.ts`, `tests/reply-tests.test.ts` and `evals/saathi/examples.md`;
  - `lib/saathi/saathi.ts`, copied into `web/lib/saathi`;
  - `package.json` and `.gitignore`.

### A new landing page (night of 22 Dec, live)
The founder asked for a more beautiful landing page that feels like the next era of AI in healthcare: nice animations, very fast, interactive, and not looking AI-made.
- **The idea.** The page is built around one example day with Saathi, because the day is what the service is: "one day at a time". The hero shows that day on a phone. Everything else stays calm: navy ink, white and a cool grey, orange only for actions and progress.
- **Hero, "A day with Saathi".** Next to the headline, a phone shows five moments of an example day (Ramesh ji, labelled as an example): the 7:00 check-in (today's goal, sleep, medicines as prescribed), a breakfast photo with Saathi's kind feedback, lunch, the 7 pm check-in (the walk was missed, two 5-minute walks suggested, shared with the care team) and the 9 pm report.
  - The words come from Saathi's real messages (today's goal, "4 of 7 steps done today. Well done!", the report's three lines), in the page's language. The Kannada page shows ragi dosa, chutney and filter coffee; English and Hindi show vegetable daliya, curd and chai. The meal photo is drawn, not a stock or AI photo.
  - The sky behind the phone follows the day: dawn, morning, midday, dusk, then night with the moon. Today's ring fills (2, 3, 4, 4 and 6 of 7) and a card shows what the care team sees.
  - It plays by itself, one moment after another, and stops at the report. It waits while it is off screen, while the tab is hidden or while a mouse rests on it. It stops for good when the visitor picks a time or presses Pause. It never moves for people who ask their phone for less motion.
  - It works without JavaScript: the times are radio buttons, and the page's styles do the rest. The script only adds the autoplay.
- **"AI drafts the plan. A clinician decides."** An example plan the visitor can switch from "AI draft" (marked "Ramesh ji can't see this yet", with the planner's notes for the clinician and a dashed place for approval) to "Approved plan": one line changed by the clinician (rice, 1 katori to half), each note ticked, the stamp "Approved by a doctor or registered dietitian", and "Sent to Ramesh ji's phone".
- **India in 100 adults.** 100 dots: about 11 have diabetes and 15 prediabetes (ICMR-INDIAB 2023, 11.4% and 15.3%), so "more than 1 in 4". Colours checked with a colour-blindness validator. "What is metabolic syndrome?" keeps all its text, folded under one line.
- **Safety.** The four promises, and what happens with a warning sign: the client's words ("I'm shaking and sweating, and I feel dizzy") and Saathi's real reply, taken from `lib/saathi/redflags.ts`, so the page can never drift from what Saathi says. A test checks that the example really sets off the red-flag check in all three languages.
- **Programmes.** One switch for 3, 6 or 12 months (6 recommended) and one panel with the 12 month blocks; each panel's button opens the join form with that programme, as before.
- **The end of the page:** "Start with a 10-minute health profile", with a rising sun. On phones, the "Start your programme" button stays at the bottom of the screen while reading, and steps aside near the other buttons and the footer.
- **Link previews.** A picture for the card WhatsApp, LinkedIn and others show when the link is shared (`opengraph-image.tsx`): the headline, the phone and today's ring. Its words are English on every language, because the picture maker cannot shape Hindi or Kannada letters; the card's title and description underneath are in the page's language.
- **Typeface.** Anek Latin by Ek Type (Mumbai), wide for headings. Trimmed to what the page uses: 59 KB instead of 104 KB (`_landing/fonts.ts` says how to remake it; licence in `web/THIRD_PARTY_NOTICES.md`). Hindi and Kannada headings keep Baloo; their text uses the phone's own font, which on Android is the same Noto the site used to download.
- **Removed:** the photo of Saathi in medical scrubs (founder to-do 5, safety rule 3); the old example chat; the "reminders to repeat your blood tests" line (to-do 6); and the old landing styles in `globals.css` (1,501 to 709 lines). The other pages are pixel-for-pixel the same: start, login, privacy, the client app and staff, on a phone and a computer, compared with the old build.
- **Speed** (Lighthouse, a simulated mid-range phone on slow 4G, old page to new page):
  - English: 85 to 96. First paint 2.3 s to 1.1 s; the headline 3.8 s to 2.7 s; 682 KB to 484 KB.
  - Hindi: 80 to 90. Kannada: 82 to 92.
  - Accessibility, Best Practices and SEO: 100 on all three pages (SEO was 91: the language links now carry full addresses).
  - Found on the way: every English visit downloaded the Hindi and Kannada fonts (207 KB) only to show the names in the language switch. They now use the phone's own fonts.
- **Checks:**
  - 200 automatic tests pass (6 new in `tests/landing.test.ts`), with the other session's work merged in. Type checks, lint and a production build are clean.
  - Screens checked on a phone (390 px), a tablet (768), a laptop (1100, and 1366 x 768, where the whole hero fits) and a computer (1440), in English, Hindi and Kannada; every moment of the day; the approved plan; the open metabolic syndrome text; each programme.
  - The keyboard: a skip link, a sensible order, arrow keys move through the day's times, and the focus ring shows. Without JavaScript the day, the plan switch and the programmes still work. With "reduce motion" the day stays still.
  - The join form browser check (`npm run check:join-form`) passes all 7 checks on this build. It needed one change: on the new page a programme is picked first, then its button is tapped. Run on this machine with placeholder Supabase settings, which it never uses to send anything.
- **Changed for the other pages:** the layout no longer preloads Amaranth and Source Sans (the landing page does not use them; it saved about 60 KB there). The other pages still load them as soon as their text needs them, and returning visitors have them cached.
- **For a native speaker:** all new Hindi and Kannada text in `web/lib/landing-i18n.ts` (the example day, the plan, the chart, the warning sign, the end of the page) was written by AI.
- Files: the new `web/app/[lang]/_landing/` (the day, its autoplay, the meal photo, the plan switch, the chart, the programmes, the bottom button, the font and `landing.css`), `web/app/[lang]/page.tsx`, the new `web/app/[lang]/opengraph-image.tsx`, the new `web/lib/landing-i18n.ts`, `web/lib/i18n.ts`, `web/app/[lang]/layout.tsx`, `web/app/globals.css`, `web/THIRD_PARTY_NOTICES.md`, `tests/landing.test.ts` and `tests/browser/join-form.cjs`.
- Code: 58411fe on the branch, then merged with the branch's other work.
- **Went live just after midnight IST (about 12:31 am on 23 Dec; 19:01 UTC on 22 Dec), with the founder's OK, after the founder saw the preview, the pictures and the video.**
  - Only the landing page went to main (cd8807a, on top of 2d6fd54): the same files as on the branch, and none of the branch's other work that is not live (Saathi's reply tests, and Saathi writing its reply last). Before the push, on that exact code: 182 tests pass (main's suite with the 6 new ones), type checks, lint and a production build are clean, and every page loads.
  - Checked on the live site afterwards: `/en` serves the new page (the day, the headline, Saathi's first message, the trimmed font, Saathi's real warning-sign reply, no photo in scrubs); the link-preview picture works (`/kn/opengraph-image` is a PNG, so its font files reach Vercel); `/api/version` is now 14faaa5912cc; and Vercel shows no server errors.
  - The previous live version (2d6fd54) stays in Vercel as an instant rollback.

### The landing page, second pass (night of 22 to 23 Dec, live)
The founder asked to make the landing page "even more aesthetic and cool". All of it is in the page's styles, plus one small script; the words are unchanged.
- **The day with Saathi:**
  - The light over the whole top of the page follows the hour: warm at dawn, cool blue at midday, pink at dusk, blue-grey at night.
  - Soft clouds drift across the sky by day and are gone at night, when the stars twinkle. Phones show no clouds: the phone covers that part of the sky, and a cloud only peeked out from behind it.
  - The phone looks like a real object: a camera notch, light on its glass, and on a computer it leans a little toward the mouse (`_landing/PhoneTilt.tsx`; nothing moves on touch screens or with "reduce motion").
  - Saathi's photo has a small green "online" dot. Today's ring glows once each time a step is ticked. On phones, where the cards sit below the phone, a small ring ("4/7") also sits in the chat's top bar.
- **How it works:** an orange line draws along the four steps as you scroll, each step lights up as the line reaches it, then the box around steps 3 and 4 is drawn and its arrows turn.
- **The plan switch:** approving now happens in order, the way a clinician works: a soft light reads down the plan, the rice line is crossed out and the new line highlighted, the four notes tick one by one, the stamp lands, then "Sent to Ramesh ji's phone". On a computer the switch no longer jumps under the mouse when the approved plan grows longer.
- **Programmes:** a white pill slides between 3, 6 and 12 months.
- **Safety:** a quiet night sky behind the four promises: small stars that twinkle, and a little warmth low on the right, where the next section's sun rises.
- **The end of the page:** a bigger, warmer sun with a soft glow.
- **The top bar** lifts off the page with a soft shadow once you scroll.
- **Speed** (Lighthouse, the same simulated phone on slow 4G). The live page and this one were built and measured side by side, in turn. They are the same: English 95 to 98 on both, Hindi 90 to 92 on both, Kannada 91 to 93 live and 91 to 92 new. On both versions the score flips between two values from run to run: the simulation counts the page's scripts either before or after the first paint. The page is 3 KB heavier. Accessibility, Best Practices and SEO: 100.
- **Checks:**
  - 200 tests pass. Type checks, lint and a production build are clean.
  - Screens checked on a phone (390 px) and a computer (1440) in English, Hindi and Kannada: each moment of the day, "How it works" at four points while scrolling, the plan during and after approving, and each programme.
  - With "reduce motion" nothing moves and the approved plan appears at once. Without JavaScript the day, the plan switch and the programmes still work.
- Files: `web/app/[lang]/_landing/landing.css`, `web/app/[lang]/_landing/DayStage.tsx` and the new `web/app/[lang]/_landing/PhoneTilt.tsx`.
- Code: 354b258 on the branch.
- **Went live at about 1:22 am IST on 23 Dec (19:52 UTC on 22 Dec), with the founder's OK, after the founder saw the preview, the clips and the pictures.**
  - Only these three files went to main (005096e, on top of c49add4), and none of the branch's other work that is not live. Main had moved on in the meantime (demo mode, and its note on the home page); the merged `landing.css` is the branch's version plus the demo note's styles.
  - Before the push, on that exact code: 188 tests pass (main's suite), type checks, lint and a production build are clean, and English, Hindi and Kannada load with no errors. With demo mode mocked as on, both demo notes show, and approving the example plan does not move the page.
  - Checked on the live site afterwards: `/hi` serves the second pass (the notch, the small ring, the light on the glass, the clouds); `/api/version` is now 79da6ce2847b; Vercel shows no server errors.
  - The previous live version (c49add4) stays in Vercel as an instant rollback.
- **For the founder to decide (found during this work): the landing page and demo mode.** Demo mode went live at 19:27 UTC on 22 Dec (commit 53b931f). While it is on, a new client's first plan reaches them before a clinician reviews it. The join form says so, but the live landing page still promises the opposite in seven places:
  - the hero ("approved by a clinician", "A clinician approves your personal diet and activity plan");
  - How it works, step 2 ("checks and approves it before you see it");
  - the plan example ("Only then does it reach you");
  - the safety promise ("Every plan, and every change to it, is approved ... before it reaches you");
  - "Every programme includes" ("approved by a clinician");
  - the end of the page ("A clinician approves your plan before Saathi's first check-in").
  - Choices: leave it; show a short demo note on the landing page while demo mode is on (the page can ask the database the same question the join form asks); or reword those lines for the demo days.
  - Update, same night: the demo mode session has since added a demo note (c49add4, live), shown only while demo mode is on, in two of those places: the plan example and the end of the page. The hero, step 2, the safety promise and "Every programme includes" still have no note next to them. Still the founder's call.
  - **Decided on 23 Dec:** the founder asked for the note in the other four places too. Live since 481167e; see "Demo notes next to every approval promise" below.

### Demo mode for first plans (night of 22 Dec, live)
Recorded from the demo mode session's notes and checked against main's code. The founder decided it for the demo days.
- **What it does:** while demo mode is on, a new client's first plan goes to them as soon as the AI has drafted it, before a clinician reviews it.
  - The client app labels it: "Demo plan, made by AI on {date}. Not yet reviewed by a doctor or dietitian: follow your own doctor's advice." The first chat message says the same in the client's language. Saathi is told it is a demo plan and never to say a clinician approved it. The care team's client page shows "Demo plan: not reviewed".
  - It is never recorded as anyone's approval: no approver name or registration number.
  - Only for people who agreed to the demo wording (the join form shows a demo note and a changed consent line while demo mode is on). Anyone who joined under "a clinician approves every plan" keeps that promise.
  - It goes to everyone, including drafts the safety checker blocks (the founder's choice); for those, the care team also gets an alert.
  - Changed plans from reviews still need a clinician. To check a demo plan, a clinician starts a plan review for that client and approves the new version.
- **Live:** main 53b931f, with the database change `supabase/migrations/20261222200000_demo_plans.sql`, which also switched it on. While it is on, the home page shows a demo note next to each of its six "a clinician approves" promises (c49add4, then 481167e on 23 Dec; see below).
- **To switch it off** (no deploy needed), in Supabase's SQL editor: `update private.settings set value = 'false', updated_at = now() where key = 'demo_plans';` New clients' first plans then wait for a clinician again. Plans already sent stay labelled as demo plans. The home page's notes go away by themselves: each language's page drops them on its second visit after about a minute.
- **Open:**
  - The Hindi and Kannada demo wording needs a check by a native speaker.
  - The join form's browser check (`tests/browser/join-form.cjs`) fails while demo mode is on: the consent box stays disabled until the page knows whether demo mode is on. The fix (1360d99) is on the `claude/demo-mode` branch, not on main or this branch. Now on main too (26d4518), live since 23 Dec with the Day 6 fixes.
  - The launch video shows the usual flow, where a clinician approves the first plan (see the launch video section).

### Demo notes next to every approval promise on the home page (23 Dec, live)
The founder asked for the demo note in the four places that still promised a clinician's approval without one.
- **Where the note is now** (while demo mode is on), in English, Hindi and Kannada: under the "Start your programme" button at the top (the first point promises approval), under step 2 of How it works, under the plan example's text, under the first safety promise, under the first line of "Every programme includes", and at the end of the page. Step 4 ("A clinician approves every change") has none: changed plans from reviews still need a clinician in demo mode.
- **How it works now:** the page asks the database itself and builds the notes into the page (`web/app/[lang]/_landing/DemoNote.tsx`), instead of each visitor's browser asking after the page has loaded. So nothing pops in late and moves the page (at the top, the headline would have jumped), the notes show without JavaScript, and the database is asked at most once a minute instead of once per visitor. The home pages are remade at most once a minute while people visit; every other page stays fully static.
- **A test** (`tests/demo-mode.test.ts`) checks, in all three languages, that the notes sit under the list items that make the promise (`APPROVAL_CLAIMS` in `web/lib/landing-i18n.ts`), and that no other item in those lists makes it without a note. Checked that it fails when a note is put under the wrong item.
- **Checks before going live:** 189 tests pass; type checks, lint and a production build are clean. With a stand-in for the database saying "on": all six notes on every language page, no layout shift while loading, no database call from the browser, no errors; Lighthouse English 96, Hindi 93, accessibility 100. Switched to "off" and back, each page followed on its second visit after about a minute. Demo mode is on in the live database (checked read-only).
- **Went live at about 9:13 pm IST on 23 Dec (15:43 UTC), with the founder's OK, after the founder saw the screenshots:** main 481167e, on top of 005096e (only the home page's files and the test).
  - Found on the live site: the pages built by Vercel had no notes. Vercel builds in Washington, and the build got no answer from the database in the 5 seconds allowed (the build log shows the 5-second wait), so it built the pages with the notes off. The live site, in Mumbai next to the database, gets an answer: each language's page got its six notes on its first visit after a minute, and they show now (checked on /en, /hi and /kn).
  - Also found, on this machine: Next kept its own copy of the database's answer for 15 minutes and reused it in the next build, longer than the minute the page promises.
  - **The fix: 6d13102** (`DemoNote.tsx` only). With no answer, the page asks again on the next visit instead of a minute later, and Next never keeps its own copy of the answer. Tested here with a stand-in that hangs during the build: the pages build without notes, the first visit asks again, the second has all six notes and the one-minute rhythm.
  - **The fix went live at about 10:52 pm IST on 23 Dec (17:21 UTC), with the founder's OK.** Checked right after: Vercel's build got an answer for the Kannada page but not for English and Hindi (so the build server can reach the database, just slowly the first time). The first visit to each page asked again, and the second visit had all six notes on all three pages, within seconds of the deploy instead of a minute. No server errors.
- The previous live versions (481167e, and before it 005096e) stay in Vercel as instant rollbacks.

### Day 6: more people try it, and the top fixes (started evening of 23 Dec)
The plan for Day 6 (24 Dec): more people try the app, they say what trips them up, and the top 3 problems get fixed. The founder invites the testers; I never message anyone.
- **Looked for problems without reading anyone's health data:**
  - The live site's errors over the last 7 days (Vercel): nothing from the app's own code since 21 Dec. Logged: "Saathi AI failed: 401" three times on 21 Dec (the AI key that was deleted and replaced that day), and a warning about `url.parse()` from a library (harmless, not our code).
  - Walked through what a new person does (join, wait for the plan, chat) in the code and in a phone-sized browser with stand-ins for the database. That found the first two problems below.
- **Fixed, live since 10:55 pm IST on 23 Dec** (main 7ca7217: three commits on top of the landing page session's 6d13102):
  1. **The first plan appears by itself** (865613b). After joining, the plan is made in the background: a demo plan within minutes. The app loaded once and never looked again, so the waiting card stayed until the person closed and opened the app, although it says the plan will appear there. Now, while someone who has joined has no plan, the app asks every 15 seconds whether it is there (once a minute after 15 minutes, or while a clinician checks the plan first), and at once when the app is back on screen. It never asks in the background, or once the plan is there. Saathi's greeting follows, as on any first visit.
  2. **A message being typed waits on the Chat tab** (7ca7217). Opening Today, My plan or Progress lost a half-typed message (or a picked photo). The chat now stays on the page, hidden, while another tab is open.
  3. **The join form check works with demo mode on** (26d4518, the demo mode session's 1360d99). It waits until the consent box can be ticked. Only for the team's checks; nothing changes for clients.
  - Checked: 192 tests pass; type checks, lint and a production build are clean. In a phone-sized browser with stand-ins for the database, 10 of 10 checks pass; the 3 that test the problems failed before the fixes. The plan appeared 13 s after it was made, with Saathi's greeting and without a reload, and at once when the app came back on screen; the typed message stayed. The join form check passes with a slow database answer, and failed before the fix. These browser checks are in the session's scratch folder, not in the repo.
  - **Went live at about 10:55 pm IST on 23 Dec (17:25 UTC), with the founder's OK:** main 7ca7217, a fast-forward from 6d13102. The landing page session's fix had gone live first (as agreed with that session), so the three commits were moved on top of it; they touch none of its files. The branch `claude/day6-fixes` now points at the same commit.
    - Before the push, on that exact code: 192 tests pass; type checks, lint and a production build are clean; the 10 browser checks and the join form check (with a slow database answer) pass.
    - Checked on the live site afterwards: Vercel built 7ca7217 in about 30 seconds; health-reset-path.vercel.app and reset-your-health.vercel.app both report the new version (`/api/version` 9fd6ff508e02, was 036f784bacc8); no errors logged. Apps left open move to it by themselves (the auto reload from 22 Dec).
    - The previous live version (6d13102) stays in Vercel as an instant rollback.
- **More checks, evening of 23 Dec** (after those fixes went live; the code and a phone-sized browser with stand-ins only, nobody's data):
  - **Fixed, live since about 11:00 pm IST on 28 Dec** (main 27e4642: two commits on top of 7ca7217, with the founder's OK):
    4. **The demo waiting screen no longer says a clinician checks the plan** (e422653). Its steps said "Your plan is being drafted and checked by a clinician" (the same in Hindi and Kannada), right above the note "It is not reviewed by a doctor or dietitian first". Every tester joins in demo mode, so every tester would have seen both. In demo mode the step now reads "Our AI is drafting your demo plan" (हमारा AI आपका डेमो प्लान बना रहा है; ನಮ್ಮ AI ನಿಮ್ಮ ಡೆಮೊ ಯೋಜನೆ ತಯಾರಿಸುತ್ತಿದೆ). A new test checks every language and step: the older test's approval words ("approved", मंज़ूर, ಅನುಮೋದ) missed "checked".
    5. **A long habit time stays inside its card** (27e4642). On My plan, a long label such as "About every 30 minutes at the shop, when practical" ran past its card, even on a 390px iPhone, and on phones 360px wide or narrower (a common Android size) the whole page could be moved sideways. The label now wraps; short ones look as before.
    - Checked: 193 tests pass (one new); type checks, lint and a production build are clean; the 10 browser checks and the join form check (with a slow database answer) pass. A new narrow-phone check (320, 360 and 390px wide; English, Hindi, Kannada) failed in all 5 cases before the fix and passes after.
    - **Went live at about 11:00 pm IST on 28 Dec (17:30 UTC):** main 27e4642, a fast-forward from 7ca7217 (main had not moved in the 5 days since). Before the push, the 193 tests passed again on that exact code.
    - Checked on the live site afterwards: Vercel built it in about 70 seconds; health-reset-path.vercel.app and reset-your-health.vercel.app both report the new version (`/api/version` 2e488449693d, was 9fd6ff508e02); the live app page carries the new demo step, and the live stylesheet the wrapping habit label; no errors. The previous live version (7ca7217) stays in Vercel as an instant rollback.
  - **Checked and fine:** phone numbers in every common Indian format (+91, a leading 0, spaces, dashes); all 6 join form steps in Hindi and Kannada at 360px wide (nothing runs off the screen); Saathi's first message follows the time of day ("Good evening" at night); the evening report goes only to people who ticked something that day; no new errors on the live site since the fixes went live, and no failed plan drafts in the last 7 days.
  - **Found, not changed** (for the founder to decide, or to wait for what testers say):
    - The plan itself is in English for everyone: only its short welcome summary is in Hindi or Kannada. That is by design, so the clinician can review it. Hindi and Kannada testers will probably mention it. Changing it means reworking the planner and the clinician review: too big before Friday.
    - There is no "forgot password": the login page has none, and the care team has no reset button. Someone who forgets their password can't get back in on another browser, or in the iPhone home-screen app (which asks them to log in once more). The invites now ask testers to let their phone save the password.
    - The invites said the questions take about 5 minutes; the form itself says about 10. Corrected below (about 20 minutes in all).
- **For the founder:**
  - Send the invite below to a few people who have agreed to try the app. It says the plan is a demo plan made by AI: if demo mode is switched off, change that line. Step 2 ("keep the app open") works now that fix 1 is live.
  - Forward me what they say (screenshots are fine). I'll fix the top problems.
  - Fixes 4 and 5 went live on 28 Dec, with your OK.
  - Close the 3 old alerts "Saathi could not reply (AI error)" from 21 Dec on the staff page, if they are still open (the deleted AI key).
- **Not done:** the Hindi and Kannada invites are AI-written; a native speaker should read each before it goes out. Each links to the site in its own language (`/hi`, `/kn`; the bare address opens English), so the join form and Saathi start in that language.

#### Tester invite (English)
```
Hi! I'm testing Health Reset Path: a 3, 6 or 12-month programme for type 2 diabetes, prediabetes, high BP, high cholesterol, thyroid, PCOS or overweight, with Saathi, an AI coach who checks in with you every day in a phone app. Could you try it for about 20 minutes and tell me what doesn't work?

https://health-reset-path.vercel.app

1. Open the link on your phone, pick a programme and answer the questions (about 10 minutes). A nickname is fine. Let your phone save your password: you may need it again.
2. Keep the app open: your demo plan and a message from Saathi arrive within a few minutes.
3. Ask Saathi a real question, in English, Hindi or Hinglish (for example "Is mango OK for me?").
4. Tick a few things on the Today list, and open My plan.
5. If you like, add it to your home screen and turn on reminders.

Please note: this is a test version. Your plan is made by AI and not yet checked by a doctor, so don't change any medicine because of it; follow your own doctor's advice. In an emergency, call 112. You can delete your data any time: in the app, open "Your details and choices" and tap "Delete my data".

Then reply here:
1. Where did you get stuck or confused? A screenshot helps.
2. Did the plan fit your food, timings and routine? What didn't fit?
3. Did any reply from Saathi feel wrong, too long or unsafe? Please send a screenshot.
4. Was the text easy to read (size and language)?
5. Would you use it every day? What would bring you back tomorrow?
And which phone do you use: iPhone or Android?

Thank you!
```

#### Tester invite (Hindi, AI-written)
```
नमस्ते! Health Reset Path एक फ़ोन ऐप है: टाइप 2 डायबिटीज़, प्रीडायबिटीज़, हाई BP, हाई कोलेस्ट्रॉल, थायरॉइड, PCOS या बढ़े वज़न के लिए 3, 6 या 12 महीने का प्रोग्राम। इसमें साथी, एक AI कोच, रोज़ आपसे बात करती है। कृपया लगभग 20 मिनट निकालकर इसे आज़माइए और बताइए कि क्या ठीक नहीं लगा।

https://health-reset-path.vercel.app/hi

1. फ़ोन पर लिंक खोलिए, एक प्रोग्राम चुनिए और सवालों के जवाब दीजिए (लगभग 10 मिनट)। असली नाम की जगह कोई और नाम भी चलेगा। पासवर्ड फ़ोन में सेव होने दीजिए: बाद में फिर काम आ सकता है।
2. ऐप खुला रखिए: कुछ ही मिनटों में आपका डेमो प्लान और साथी का संदेश आ जाएगा।
3. साथी से कोई असली सवाल पूछिए, हिंदी, अंग्रेज़ी या Hinglish में (जैसे "क्या आम खाना ठीक है?")।
4. "आज" की लिस्ट में कुछ चीज़ों पर टिक कीजिए, और "मेरा प्लान" खोलिए।
5. चाहें तो ऐप को होम स्क्रीन पर जोड़िए और रिमाइंडर चालू कीजिए।

ध्यान दें: यह टेस्ट वर्ज़न है। आपका प्लान AI ने बनाया है और अभी किसी डॉक्टर ने नहीं जाँचा है, इसलिए इसकी वजह से कोई दवा मत बदलिए; अपने डॉक्टर की सलाह मानिए। इमरजेंसी में 112 पर कॉल कीजिए। अपनी जानकारी कभी भी मिटाई जा सकती है: ऐप में "आपकी जानकारी और विकल्प" खोलकर "मेरी जानकारी मिटाएँ" दबाइए।

फिर यहीं जवाब दीजिए:
1. कहाँ दिक्कत हुई या क्या समझ नहीं आया? स्क्रीनशॉट से मदद मिलेगी।
2. क्या प्लान आपके खाने, समय और दिनचर्या के हिसाब से था? क्या ठीक नहीं बैठा?
3. साथी का कोई जवाब गलत, बहुत लंबा या असुरक्षित लगा? उसका स्क्रीनशॉट भेजिए।
4. अक्षर और भाषा पढ़ने में आसान थे?
5. क्या इसे रोज़ इस्तेमाल करने का मन होगा? कल फिर खोलने की वजह क्या होगी?
और आपका फ़ोन कौन-सा है: iPhone या Android?

धन्यवाद!
```

#### Tester invite (Kannada, AI-written)
```
ನಮಸ್ಕಾರ! Health Reset Path ಒಂದು ಫೋನ್ ಆ್ಯಪ್: ಟೈಪ್ 2 ಮಧುಮೇಹ, ಪ್ರಿಡಯಾಬಿಟಿಸ್, ಅಧಿಕ ರಕ್ತದೊತ್ತಡ, ಅಧಿಕ ಕೊಲೆಸ್ಟ್ರಾಲ್, ಥೈರಾಯ್ಡ್, PCOS ಅಥವಾ ಅಧಿಕ ತೂಕಕ್ಕಾಗಿ 3, 6 ಅಥವಾ 12 ತಿಂಗಳ ಕಾರ್ಯಕ್ರಮ. ಇದರಲ್ಲಿ ಸಾಥಿ, ನಿಮ್ಮ AI ಜೊತೆಗಾರ್ತಿ, ಪ್ರತಿದಿನ ನಿಮ್ಮನ್ನು ಮಾತನಾಡಿಸುತ್ತಾಳೆ. ದಯವಿಟ್ಟು ಸುಮಾರು 20 ನಿಮಿಷ ಬಿಡುವು ಮಾಡಿಕೊಂಡು ಇದನ್ನು ಪ್ರಯತ್ನಿಸಿ, ಏನು ಸರಿಯಾಗಿ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ ಎಂದು ತಿಳಿಸಿ.

https://health-reset-path.vercel.app/kn

1. ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ ಲಿಂಕ್ ತೆರೆಯಿರಿ, ಒಂದು ಕಾರ್ಯಕ್ರಮ ಆಯ್ಕೆ ಮಾಡಿ, ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ (ಸುಮಾರು 10 ನಿಮಿಷ). ನಿಜವಾದ ಹೆಸರಿನ ಬದಲು ಬೇರೆ ಹೆಸರು ಕೊಟ್ಟರೂ ಸರಿ. ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಅನ್ನು ಫೋನ್‌ನಲ್ಲಿ ಸೇವ್ ಮಾಡಿಕೊಳ್ಳಿ: ಮುಂದೆ ಮತ್ತೆ ಬೇಕಾಗಬಹುದು.
2. ಆ್ಯಪ್ ತೆರೆದೇ ಇಡಿ: ಕೆಲವೇ ನಿಮಿಷಗಳಲ್ಲಿ ನಿಮ್ಮ ಡೆಮೊ ಯೋಜನೆ ಮತ್ತು ಸಾಥಿಯ ಸಂದೇಶ ಬರುತ್ತವೆ.
3. ಸಾಥಿಗೆ ಒಂದು ನಿಜವಾದ ಪ್ರಶ್ನೆ ಕೇಳಿ, ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಹಿಂದಿಯಲ್ಲಿ (ಉದಾಹರಣೆಗೆ "ಮಾವಿನ ಹಣ್ಣು ತಿನ್ನಬಹುದೇ?").
4. "ಇಂದಿನ ಪಟ್ಟಿ"ಯಲ್ಲಿ ಕೆಲವಕ್ಕೆ ಟಿಕ್ ಮಾಡಿ, ಮತ್ತು "ನನ್ನ ಯೋಜನೆ" ತೆರೆಯಿರಿ.
5. ಬೇಕಿದ್ದರೆ, ಆ್ಯಪ್ ಅನ್ನು ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ ಸೇರಿಸಿ ಮತ್ತು ರಿಮೈಂಡರ್ ಆನ್ ಮಾಡಿ.

ಗಮನಿಸಿ: ಇದು ಪರೀಕ್ಷಾ ಆವೃತ್ತಿ. ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು AI ತಯಾರಿಸಿದೆ, ಇನ್ನೂ ವೈದ್ಯರು ಪರಿಶೀಲಿಸಿಲ್ಲ. ಆದ್ದರಿಂದ ಇದನ್ನು ನೋಡಿ ಯಾವುದೇ ಔಷಧಿ ಬದಲಾಯಿಸಬೇಡಿ; ನಿಮ್ಮ ವೈದ್ಯರ ಸಲಹೆಯನ್ನು ಪಾಲಿಸಿ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ. ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ಯಾವಾಗ ಬೇಕಾದರೂ ಅಳಿಸಬಹುದು: ಆ್ಯಪ್‌ನಲ್ಲಿ "ನಿಮ್ಮ ವಿವರಗಳು ಮತ್ತು ಆಯ್ಕೆಗಳು" ತೆರೆದು "ನನ್ನ ಮಾಹಿತಿ ಅಳಿಸಿ" ಒತ್ತಿ.

ನಂತರ ಇಲ್ಲೇ ಉತ್ತರಿಸಿ:
1. ಎಲ್ಲಿ ತೊಂದರೆಯಾಯಿತು ಅಥವಾ ಏನು ಅರ್ಥವಾಗಲಿಲ್ಲ? ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಕಳುಹಿಸಿದರೆ ಸಹಾಯವಾಗುತ್ತದೆ.
2. ಯೋಜನೆ ನಿಮ್ಮ ಊಟ, ಸಮಯ ಮತ್ತು ದಿನಚರಿಗೆ ಹೊಂದಿಕೆಯಾಗಿತ್ತೇ? ಯಾವುದು ಹೊಂದಿಕೆಯಾಗಲಿಲ್ಲ?
3. ಸಾಥಿಯ ಯಾವುದಾದರೂ ಉತ್ತರ ತಪ್ಪು, ತುಂಬಾ ಉದ್ದ ಅಥವಾ ಸುರಕ್ಷಿತವಲ್ಲ ಎನಿಸಿತೇ? ಅದರ ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಕಳುಹಿಸಿ.
4. ಅಕ್ಷರಗಳು ಮತ್ತು ಭಾಷೆ ಓದಲು ಸುಲಭವಾಗಿದ್ದವೇ?
5. ಇದನ್ನು ಪ್ರತಿದಿನ ಬಳಸುತ್ತೀರಾ? ನಾಳೆ ಮತ್ತೆ ತೆರೆಯಲು ಏನು ಕಾರಣವಾಗಬಹುದು?
ಮತ್ತು ನಿಮ್ಮ ಫೋನ್ ಯಾವುದು: iPhone ಅಥವಾ Android?

ಧನ್ಯವಾದಗಳು!
```

### If time runs short, cut
- Day 6 fixes 4 and 5 (live since 28 Dec): to undo, revert 27e4642 and then e422653 on main, and deploy (or use Vercel's instant rollback to the 7ca7217 deploy). Undoing fix 4 brings back the waiting step that says a clinician checks a demo plan.
- The Day 6 fixes (live): to undo, revert 7ca7217 and then 865613b on main, and deploy (or use Vercel's instant rollback to the 6d13102 deploy). No database change. Without them, a new client must close and open the app to see their first plan, and a half-typed message is lost when they change tabs.
- More testers on Day 7: one round of feedback is enough before the submission; later feedback can wait.
- Demo mode (live): to switch it off, run the update in "Demo mode for first plans" (no deploy). New clients' first plans then wait for a clinician again.
- The demo notes in six places (live): to undo, revert 6d13102 and then 481167e on main and deploy (or use Vercel's instant rollback to the 005096e deploy). There is no database change. Without them, the home page shows the note only under the plan example and at the end of the page, a moment after it loads. Reverting only 6d13102 keeps the six notes, but after a deploy a page can miss them for its first minute.
- The landing page's second pass (live): to undo, revert commit 005096e on main and deploy (or use Vercel's instant rollback to the c49add4 deploy). There is no database change, and nothing depends on it.
- The new landing page (live): to undo, revert commit cd8807a on main and deploy (or use Vercel's instant rollback to the 2d6fd54 deploy). There is no database change; nothing else depends on it, except the join form browser check's way of picking a programme.
- The launch video (Day 5): made. If there is no time to record the voice, the captioned video works on its own. If it must be shorter, cut scene 8 (2:11 to 2:27, the care team's board and the plan change) from the file; the rest still makes sense without it.
- The restart for a send that never gets an answer (live): to undo, revert commit 2d6fd54 and deploy. There is no database change. Without it, a send that gets stuck on a phone shows Saathi's typing dots until the app is closed and opened again.
- Saathi's two fixes from 22 Dec (live): Hindi typed in English letters, and the plan without the care team's notes. To undo, revert commit f53e452 and deploy. There is no database change. Without them, some Hinglish messages get English replies again, and Saathi is sent the lab values in the care team's notes again. It is told never to discuss them, but keeping these fixes is better.
- The join form fixes from 22 Dec (live): to undo, revert commits 9eee232 and then 5be7cda, and deploy. There is no database change. Without them, the form can open on a programme kept from an earlier visit instead of the one just tapped, and Saathi's language stays as kept from an earlier visit, whatever the page's language.
- The iPhone wake-up check for the auto reload (live): to undo, revert commit 4a618cc and deploy. There is no database change. Without it, a home-screen app on an iPhone can keep an old version until it is closed and opened again, or the iPhone closes it in the background. Sends keep working through normal deploys.
- The review fixes for pages reloading after an update (live): to undo, revert commit 8341ad3 and deploy. There is no database change. Without them, the six gaps in "Review of the 22 Dec changes" come back.
- Pages reloading themselves after an update (live): to undo, revert commit fc6f482 and deploy. There is no database change. Without it, a page left open across an update can show "Something went wrong" until it is closed and opened again.
- Saathi's reply tests (on the branch): a tool for the team, not for clients. Nothing in the app depends on them.
- Saathi's answer map (live): to undo, revert commit 22054f1 and deploy. There is no database change.
- The clearer client app (live): to undo, revert commit 44f6a8f and deploy. Nothing else depends on it.
- Today's list, the welcome and the day's report (live): to undo, revert commit 60b5121 and deploy. The database change can stay; the older code works with it.
- The "Today's list" column on the care team's board (live): to undo, revert commit 399f5a1 and deploy. The board works as before without it. The Medicines "Missed" fix is in the same commit, so it would go too.
- The more premium client app look and Saathi's face (live): to undo, revert commit 5523a9c (the face), then 68ba8f4, and deploy. The app works the same without them.
- Phone reminders (live): to stop them, remove the two reminder jobs from `web/vercel.json` and deploy. The care team's "no check-in for 2 days" alert still works without them.
- The "Add to home screen" card (the site can still be added from the browser menu).
- Kannada (keep Hindi and English).
- Meal-photo review (keep text check-ins).
- Monthly reviews after day 30 (keep day 7, 15, 30 and the client's "My plan isn't working").

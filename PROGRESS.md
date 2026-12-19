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
- Product renamed **The Reset Path → Reset Your Health** in everything people see (site, consent, templates, Saathi's and the planner's instructions, CLAUDE.md, the mission skill). Consent version bumped to `v2-2026-12-20`. Kept as-is on purpose: the folder name, package names and the Supabase project name `reset-path` (nobody sees them, renaming breaks paths).
- Saathi mascot: original drawing of a woman in a green saree holding a phone (`web/app/[lang]/Mascot.tsx`). No nurse uniform, per safety rule 3.
- If the WhatsApp templates were already submitted to Meta, the welcome template must be resubmitted with the new names.

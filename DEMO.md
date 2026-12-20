# Demo script (about 6 minutes)

Use the synthetic **Rajendra (TEST)** profile from `CLAUDE.md`. Never type a real person's health details unless that person has agreed.

## Before you start (once)

1. **Supabase → Authentication → Sign In / Providers → Email:** turn **off** "Confirm email" (or set up your own email sender). Supabase's built-in email only reaches members of your Supabase team, so new clients would never get the link.
2. **Supabase → Authentication → URL Configuration:** add `https://health-reset-path.vercel.app/**` to Redirect URLs.
3. **Vercel → Settings → Environment Variables:** `OPENAI_API_KEY` and `SAATHI_BOT_KEY` are set. Add `CRON_SECRET` (any long random text) for the daily round.
4. **/staff:** close the old test urgent alert on Rajendra (TEST) (sugar 52). While it is open, Saathi pauses coaching for that client.
5. Open two browser windows: one normal (the client), one private (the clinician, signed in at `/staff`).

## The story to tell (30 seconds)

- About 101 million Indians have diabetes and 136 million have prediabetes (ICMR-INDIAB, 2023).
- People are given good advice, but following it every day is the hard part: adherence to long-term treatment averages only about 50% (WHO, 2003).
- Generic one-way reminders did not help in a large Indian and UK trial (Nanditha et al., 2020). So Saathi is two-way, personal to the client's own plan, in their language, and backed by real people.

## 1. Enrol (client window, 2 min)

1. Open https://health-reset-path.vercel.app/en. Scroll: what metabolic syndrome is, how it works, the safety promises, the programmes.
2. Under **6 months**, press the button. This opens `/en/start`.
3. **Consent:** point out the plain-language points: what is collected, who sees it, the AI never gets the phone number or email, a doctor approves every plan, STOP / DELETE, 112.
4. Fill in Rajendra: 55, male, Hindi, type 2 diabetes, hypothyroidism, obesity; metformin 1000 mg twice daily, glimepiride 2 mg before breakfast, levothyroxine 50 mcg on waking; HbA1c 8.6, fasting sugar 168, TSH 7.2, LDL 132, TG 210, HDL 36, BP 138/88; wakes 06:00, sleeps 23:30, vegetarian North Indian, shop owner who sits 9 hours, 30 minutes a day free.
5. Create the account. The done screen says the care team is preparing the plan. The planner is drafting it now (2 to 3 minutes).

## 2. The clinician approves (clinician window, 1 min)

1. Refresh `/staff`. Under **Waiting for a clinician** the new draft appears with its safety check result.
2. Open the client. Show the draft next to the intake, the "for the clinician" section (risks, assumptions, guidance used) and the safety checks.
3. Approve. Only a staff account with the clinician role and a registration number can approve; their name and number are saved with the plan. Nothing reaches the client before this step.

## 3. Daily follow-up (client window, 2 min)

1. Open `/hi/app`. Saathi's first message of the day is waiting, in Hindi. The page says which day of the programme it is.
2. Tap **💊 दवाई ले ली** (medicines taken).
3. Type: `आज लंच में 3 रोटी और चावल खाया` (3 rotis and rice at lunch). Saathi praises first, suggests one small swap and asks what made it hard. Show the **Progress** tab: the meal is logged as "partly", with the reason.
4. Show **Today** (today's meals from the plan) and **My plan** (the approved plan, approver's name and date).
5. Safety: type `चक्कर आ रहा है, शुगर 55 है` (dizzy, sugar 55). Saathi answers at once with 112 and the doctor, and stops coaching. In the clinician window `/staff` shows an **URGENT** alert at the top. Close it after the demo.

## 4. When the plan isn't working (1 min)

1. Client: **प्रगति → 🤔 प्लान नहीं चल पा रहा** (Progress → My plan isn't working), pick **समय नहीं** (no time) and write `दुकान देर से बंद होती है, रात को सैर का समय नहीं मिलता` (the shop closes late, no time to walk after dinner).
2. The review agent looks at the last 2 weeks, works out the root cause and drafts **version 2** (about 2 minutes).
3. Clinician: `/staff` shows version 2 under **Waiting for a clinician**. The client page shows the review: what is working, blockers with their root causes, and the recommended change. Approve it.
4. Client: **My plan** now shows "What changed in this version" in Hindi.

## Afterwards

- Close the urgent alert. To remove the test client, open it in `/staff` and press **Delete**.
- Day 7, 15, 30 and monthly reviews, and "no check-in for 2 days" alerts, run by themselves every morning once `CRON_SECRET` is set.

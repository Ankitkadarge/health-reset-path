# Reset Your Health v1: Build Prompt for Claude Code

> How to use: create a new project folder, save this file in it as `CLAUDE.md`, open Claude Code in that folder and type:
> **"Read CLAUDE.md and start with Day 1. Ask me anything you need first."**

---

## 1. Who you are and what we are building

You are the lead engineer for **Reset Your Health**, an AI-supported programme for adults with metabolic conditions (type 2 diabetes, obesity, thyroid disease, high blood pressure, high cholesterol, PCOS). Programmes run for **3, 6 or 12 months**.

The product has two AI parts:

1. **Reset Your Health planner:** reads a client's medical history, blood work and lifestyle, and **drafts** a personalised diet and activity plan. A clinician must **approve** every plan before the client sees it.
2. **Saathi:** the client's companion on WhatsApp. Saathi follows up every day in the client's own language, logs meal photos and check-ins against the approved plan, and alerts the coordinator when something needs a human.

### Version 1 goal (deadline: Fri 25 Dec, 11:00 IST)

A person with metabolic conditions fills in an intake (history, blood work, lifestyle). The planner drafts a personalised diet and activity plan, a clinician approves it, and Saathi then follows up daily on WhatsApp in the client's language, logs their replies against the plan and shows the coordinator a live page. **At least one real person goes through it.**

Build only what v1 needs. Parent reminders, wearables, payments and mobile apps come later.

---

## 2. Why this product exists (research you can rely on)

Use these facts when writing copy, comments or the README. Do not invent other statistics.

**The size of the problem in India**
- The ICMR-INDIAB study (Lancet Diabetes & Endocrinology, 2023; 113,043 people across 31 states and UTs) estimated **101 million Indians have diabetes (11.4%)** and **136 million have prediabetes (15.3%)**. It also found hypertension in 35.5% and general obesity in 39.5%.
- Globally, 12.5% to 31.4% of adults have metabolic syndrome, depending on the definition used (Noubiap et al., Diabetes Res Clin Pract, 2022). Say "more than a billion adults", never "1.5 billion".

**The adherence problem (why Saathi exists)**
- WHO's report *Adherence to Long-Term Therapies* (2003) found adherence to long-term treatment for chronic disease averages only **about 50%** in developed countries, and is lower in developing countries.
- The founder's figures for diet adherence (~30%) and exercise adherence (~20%) still need their BMJ source links confirmed. Do not use them in public copy until the founder adds the links.

**What the evidence says about messaging (shapes how Saathi must work)**
- A meta-analysis of 11 trials found that **tailored** text messaging can improve blood sugar control in type 2 diabetes (Sahin et al., 2019).
- In India, a trial of 537 men with impaired glucose tolerance found that 18% of those who got lifestyle text messages developed diabetes, compared with 27% of controls (Ramachandran et al., Lancet Diabetes & Endocrinology, 2013).
- A later, larger trial of 2,062 people with prediabetes in India and the UK found **no significant benefit** from one-way SMS messages over 2 years (Nanditha et al., Diabetologia, 2020).
- A recent mHealth meta-analysis found only a **modest** effect on HbA1c (PMC12006561).
- **Design lesson:** generic, one-way reminders are not enough. Saathi must be **two-way, personalised to the client's own plan, in their language, and backed by real humans** who step in when a client struggles. Build it that way.

**Market and competitors**
- Market size estimates for digital diabetes management in India vary a lot: about US$400 million in 2025 (Grand View Research) and about US$650 million (IMARC). Both expect steady growth. Quote a source if you use a number.
- Main competitors: **Twin Health** (around ₹6,250 to ₹8,999 a month, app-based, wearables, offers 10 Indian languages), **Fitterfly** (₹6,499 for 3 months up to about ₹19,999 for 12 months, app-based, CGM), **Sugar.fit** (₹66.5 crore revenue in FY25), plus Wellthy, BeatO and Breathe Well-being.
- **Where Reset Your Health is different:** no app to download (it is WhatsApp-first), native-language daily follow-up, every plan approved by a human clinician, and a focus on 45+ adults with **several** conditions at once (like Rajendra). Do not claim to be the only one with language support. Twin already offers it.

---

## 3. The ideal customer: design every screen and message for him

**Rajendra, 55.** He has had type 2 diabetes for 10 years, has a high BMI and was recently diagnosed with hypothyroidism. He takes several medicines. He has been given diet advice before, but following it every day is the hard part. He is more comfortable in Hindi than English, uses WhatsApp every day, and doesn't want another app. His family is involved in his health.

Use this **synthetic test profile** (not a real person) for development and tests:

```json
{
  "name": "Rajendra (TEST)",
  "age": 55, "sex": "male", "language": "hi",
  "height_cm": 168, "weight_kg": 88, "waist_cm": 104,
  "conditions": ["type 2 diabetes (10 yrs)", "hypothyroidism (new)", "obesity"],
  "medications": ["metformin 1000 mg twice daily", "glimepiride 2 mg before breakfast", "levothyroxine 50 mcg on waking"],
  "labs": {"hba1c_pct": 8.6, "fasting_glucose_mgdl": 168, "tsh_miu_l": 7.2,
           "ldl_mgdl": 132, "triglycerides_mgdl": 210, "hdl_mgdl": 36, "date": "2026-12-01"},
  "bp": "138/88",
  "lifestyle": {"wake": "06:00", "sleep": "23:30", "diet": "vegetarian, North Indian, 2 rotis + rice at lunch, tea with sugar x3",
                "activity": "sedentary, 2,000 steps", "work": "shop owner, sits 9 hrs",
                "time_available_min_per_day": 30},
  "programme_months": 6
}
```

---

## 4. Safety rules (non-negotiable; check every feature against these)

1. **The AI drafts, a human approves.** No diet plan, activity plan or plan change reaches a client until a clinician (doctor or registered dietitian) has approved it in the coordinator page. Store who approved it and when.
2. **Saathi never changes, starts or stops medicines.** It can remind clients to take medicines **exactly as their doctor prescribed**, and it tells them to ask their doctor about any medicine question.
3. **Saathi never diagnoses.** It is a companion that helps clients follow an approved plan. It never calls itself a doctor or nurse.
4. **Red flags escalate immediately.** If a client mentions symptoms of low blood sugar (shaking, sweating, confusion), a glucose reading below 70 or above 300 mg/dL, chest pain, breathlessness, fainting, one-sided weakness, foot wounds, or thoughts of self-harm, Saathi must:
   - reply at once in the client's language telling them to seek urgent care (call **112** in an emergency) or contact their doctor,
   - stop normal coaching for that conversation,
   - create an urgent alert on the coordinator page.
5. **Plans must be safe for the conditions and medicines.** The planner must account for the hypoglycaemia risk with sulfonylureas or insulin (no skipped meals or extreme fasting), thyroid medicine timing (follow the doctor's instructions), kidney function if known, and the client's real diet, culture and budget. No crash diets: weight loss goals should be gradual. Follow recognised guidance (ADA Standards of Care, RSSDI, ICMR-NIN Dietary Guidelines for Indians) and list the guidance used in each draft for the clinician.
6. **No cure claims anywhere.** Never write "cure", "guaranteed", "reverse diabetes" or "get off medication". Use "improve", "manage", "reduce risk", "support".
7. **Kind, not judging.** Meal-photo feedback praises what went well first and suggests one small swap. No shaming, no calorie policing.

---

## 5. Legal and platform rules (India). Flag these for the founder; this is not legal advice

- **DPDP Act 2023 and DPDP Rules 2025** (notified November 2025) apply to all digital personal data, including health data. Build in:
  - explicit consent at intake, in plain language and in the client's language, stating what data is collected, why and who sees it,
  - a way to withdraw consent and request deletion (for example, replying "STOP" or "DELETE"),
  - data minimisation (collect only what the plan needs),
  - secrets in environment variables, never in code, and row-level security in the database.
- **WhatsApp Business Platform:** from 15 January 2026 Meta bans **general-purpose** AI chatbots. AI used as part of a real business service is allowed. So Saathi must stay **scoped to Reset Your Health** (the client's plan, meals, habits and check-ins) and politely decline unrelated chat.
- **WhatsApp 24-hour window:** outside 24 hours since the client's last message, the business can only send **pre-approved message templates**. Saathi's daily morning check-in must therefore be an approved template (for example "Good morning {{name}}! How did you sleep? Reply with a photo of your breakfast when you have it."). Create the templates on Day 2, because approval can take time.
- **Clinician approval:** plans are approved by a registered medical practitioner or qualified dietitian working within their scope. Record their name and registration number.

---

## 6. Suggested tech stack (confirm with the founder before installing)

Keep it simple. One week, one developer.

| Part | Choice | Why |
|---|---|---|
| Database + auth | **Supabase** (Postgres, row-level security, storage for meal photos) | Founder already has it connected |
| Web app (intake form + coordinator page) | **Next.js** on **Vercel** | Founder already has it connected; one codebase |
| AI | **OpenAI API** (founder's choice, 19 Dec; model set by `OPENAI_MODEL`, default `gpt-6.2-sol`) for plan drafts and meal-photo review. Requests send `store: false` | Handles images, Hindi and long medical context |
| WhatsApp | **Meta WhatsApp Cloud API** (test number for dev). **Twilio WhatsApp sandbox** as fallback if Meta setup blocks Day 2 | Official API; templates supported |
| Scheduling | Vercel Cron (or Supabase scheduled functions) | Daily check-ins and milestone reviews |

Ask the founder for each key before you need it. Put keys in `.env.local` and add it to `.gitignore`.

---

## 7. Data model (v1)

- `clients`: id, name, phone (E.164), language, programme_months, start_date, status, consent_at, consent_version
- `profiles`: client_id, history, conditions[], medications[], allergies, height, weight, waist, bp, lifestyle (json), time_available_min
- `labs`: client_id, test, value, unit, date, source (uploaded / self-reported); plus `suggested_tests` if none are provided
- `plans`: id, client_id, version, status (`draft` → `approved` / `rejected`), diet_plan (json), activity_plan (json), daily_habits (json), guidance_used, ai_model, drafted_at, approved_by, approver_reg_no, approved_at, clinician_notes
- `checkins`: client_id, date, type (meal_photo / sleep / movement / medication / mood / free_text), raw_message, photo_url, ai_assessment (json: on_plan yes/partly/no, notes), created_at
- `alerts`: client_id, severity (urgent / review), reason, message_excerpt, created_at, resolved_by, resolved_at
- `milestones`: client_id, day (7 / 15 / 30 / monthly), adherence_pct, summary, blockers, recommended_change, status
- `staff`: id, name, role (coordinator / clinician), registration_no

---

## 8. Feature specs

### 8.1 Intake form (web, mobile-friendly, English and Hindi)
- Steps: consent → basics → conditions and medicines → blood work (upload a PDF or photo, or type values) → lifestyle (wake/sleep times, typical meals per meal slot, activity, work type, minutes a day available) → programme length.
- If there is no recent blood work (within 3 months), show a **suggested reference test list** to discuss with their doctor: HbA1c, fasting glucose, lipid profile, TSH (plus free T4 if thyroid), kidney function (creatinine/eGFR, urine albumin), liver function, vitamin B12 if on metformin, vitamin D. Label it "for discussion with your doctor".
- On submit: save the profile, then call the planner to create a `draft` plan.

### 8.2 Planner (AI plan drafting)
- Input: the full profile and labs. Output: **structured JSON** (validated with a schema) containing:
  - a 7-day Indian meal plan matched to the client's region, diet (veg/non-veg) and timings, with portion guidance using household measures (katori, roti count),
  - an activity plan that fits the time available and starts gently (for example 10-minute walks after meals, building up),
  - 3 to 5 daily habits (sleep, tea sugar, water, medicine reminders as prescribed),
  - a weekly target for Saathi to track,
  - a **"for the clinician" section**: risks spotted, assumptions made, guidance used, and questions to check.
- Status stays `draft` until approved.

### 8.3 Coordinator page (web, staff login only)
- **Approval queue:** read the draft side by side with the profile; edit, approve or reject with notes. Approval sends the plan summary to the client on WhatsApp.
- **Today board:** one row per client showing today's check-ins (meals logged, sleep, movement, medication), on-plan status (green / amber / red), last message time and any open alerts. Urgent alerts at the top.
- **Client view:** plan versions, check-in timeline with meal photos, milestone summaries.

### 8.4 Saathi on WhatsApp
- **Onboarding:** after approval, send a welcome message and the plan summary in the client's language.
- **Daily rhythm** (times based on the client's wake-up time): morning template check-in (sleep + medicine), meal-photo prompts at their meal times, evening movement check-in.
- **Meal photo:** identify the food, compare it to the plan, reply in 2 to 3 short lines (one positive point, one small suggestion), and log it as `on_plan: yes / partly / no`.
- **Free text:** answer questions **only about their plan and habits**. For medicine or medical questions, say kindly that their doctor is the right person and flag it for review. Decline unrelated topics politely.
- **Language:** reply in the language the client writes in (Hindi, English or Hinglish for v1). Keep messages short and warm, and avoid jargon.
- **Red flags:** follow Section 4, rule 4. This check runs **before** any other reply logic.
- **Missed days:** after 2 days of silence, send one gentle template nudge and flag the client for the coordinator. Never nag.

### 8.5 Milestone reviews (day 7, 15, 30, then monthly)
- Calculate adherence from check-ins, summarise what is working, list the blockers (time, taste, cost, family meals, travel) and draft a **recommended plan change**.
- Any change goes back into the clinician approval queue as a new plan version. It never goes straight to the client.

---

## 9. Build order (matches the Speedrun schedule)

Every day must end with something working that the founder can show someone.

- **Day 1 · Sat 19 Dec (about 3 h): Planner first (the riskiest part).** Script or simple page: give it the synthetic Rajendra profile and get a structured plan draft. Iterate on the prompt until the founder says "I would approve this". Save 3 sample drafts in `/samples`.
- **Day 2 · Sun 20 Dec (about 3 h): Saathi on WhatsApp.** Connect a WhatsApp test number. Saathi receives a message or meal photo, checks it against a stored approved plan, replies in Hindi and logs it. Red-flag check working. Submit message templates for approval.
- **Day 3 · Mon 21 Dec (about 2 h): Intake + database + approval.** Intake form saves to Supabase, triggers a draft, and the clinician approves it in a basic coordinator page.
- **Day 4 · Tue 22 Dec (about 2 h): Ship it live.** Deploy to Vercel, add the Today board and daily scheduled check-ins, and get **one real person** through intake → approval → first WhatsApp day (with their consent).
- **Day 5 · Wed 23 Dec:** launch video (Claude Code can help with the script and screen-recording checklist).
- **Day 6 · Thu 24 Dec:** more users and their feedback; fix the top 3 issues.
- **Day 7 · Fri 25 Dec:** submit by 11:00 IST.

**Checkpoint:** if by Sunday night the AI drafts still aren't plans the founder would approve, use a hand-written plan for the first users. Saathi's daily follow-up still ships on time, and AI drafting is added afterwards.

---

## 10. How to work with the founder

- The founder is learning to build with AI. Explain each step in **plain language**, in one or two lines, before doing it.
- Ask before: installing anything big, creating paid accounts, sending any WhatsApp message to a real number, or deploying.
- Never message a real person or use real health data until the founder confirms that person has given consent.
- Use the synthetic Rajendra profile for all tests.
- After each working step, say what now works and how to see it.
- Keep a `PROGRESS.md` file updated with what's done, what's next and any open questions.
- At the end of each day, list what you would cut if time runs short.

## 11. Sources

- ICMR-INDIAB-17, Anjana et al., *Lancet Diabetes & Endocrinology* 2023 (doi: 10.1016/S2213-8587(23)00119-5)
- WHO, *Adherence to Long-Term Therapies: Evidence for Action*, 2003
- Noubiap et al., *Diabetes Res Clin Pract* 2022;188:109924
- Sahin et al., tailored text messaging meta-analysis, 2019 (PMC6481002)
- Ramachandran et al., *Lancet Diabetes & Endocrinology* 2013 (doi: 10.1016/S2213-8587(13)70067-6)
- Nanditha et al., *Diabetologia* 2020 (doi: 10.1007/s00125-019-05061-y)
- mHealth diabetes self-management education meta-analysis (PMC12006561)
- DPDP Rules 2025, PIB release, 17 Nov 2025
- WhatsApp Business Messaging Policy and the AI-provider terms effective 15 Jan 2026
- Competitor pricing from the Twin Health and Fitterfly websites (checked Dec 2026)

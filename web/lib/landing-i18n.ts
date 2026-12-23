// Text only the landing page uses (the day with Saathi, the plan approval, India's numbers, the warning-sign example),
// in Hindi, English and Kannada. The rest of the landing page's text is in lib/i18n.ts.
// NOTE: Hindi and Kannada were written by AI. A native speaker must check them before real clients see the site.
// Safety rules (CLAUDE.md section 4) apply here too: Saathi praises first and suggests one small swap, never changes
// medicines, never diagnoses, and the plan reaches the client only after a clinician approves it.
import type { Lang } from "./i18n";

/** One message in the example chat: from Saathi, from the client, or the client's meal photo. */
export type Msg = { from: "saathi" | "me"; text: string } | { from: "photo" };
/** One moment of the example day: the time, a short name, the messages, and one line from the care team's page. */
export type DayStop = { time: string; title: string; msgs: Msg[]; care: string };

// Where lib/i18n.ts's lists promise that a clinician approves the plan before the client sees it. In demo mode the
// page puts its demo note under each of these items (app/[lang]/_landing/DemoNote.tsx); tests/demo-mode.test.ts
// checks they still point at those promises, in every language, if the lists change.
export const APPROVAL_CLAIMS = { step: 1, promise: 0, include: 0 } as const;

export type Landing = {
  skip: string;
  day: {
    label: string; // names the whole example for screen readers
    caption: string;
    times: string; // names the row of times (a group of radio buttons)
    play: string;
    pause: string;
    replay: string;
    role: string; // under Saathi's name at the top of the phone
    client: string; // the example client's name: screen readers hear who sent each message
    photoAlt: string;
    ringTitle: string;
    ringCount: string; // {done} and {total} are replaced
    careTitle: string;
    stops: [DayStop, DayStop, DayStop, DayStop, DayStop];
  };
  approve: {
    title: string;
    lead: string;
    view: string; // names the Draft / Approved switch
    draft: string;
    approved: string;
    docTitle: string;
    example: string;
    draftBadge: string;
    // approved: only when the clinician changed the line
    rows: { label: string; draft: string; approved?: string }[];
    edited: string;
    notesTitle: string;
    notes: string[];
    notesChecked: string; // the notes' title once the plan is approved
    stamp: string;
    stampBy: string;
    stampNote: string;
    pending: string; // where the stamp will go, while the plan is still a draft
    sent: string;
  };
  india: { title: string; diabetes: string; pre: string; dotNote: string };
  // The client's words must set off the real red-flag check (tests/landing.test.ts makes sure).
  alarm: { title: string; me: string; alert: string };
  programmes: { pick: string };
  closing: { title: string; body: string };
  // The meal in the example photo: North Indian (daliya, curd, tea) or South Indian (ragi dosa, chutney, coffee).
  demoNote: string; // demo mode only (DemoNote.tsx): plans shown before a clinician reviews them
  meal: "north" | "south";
};

/** Steps done after each moment of the example day, out of DAY_TOTAL. The same in every language.
 *  landing.css draws today's ring from the same numbers (--done and --n for each time): change both together. */
export const DAY_DONE = [2, 3, 4, 4, 6] as const;
export const DAY_TOTAL = 7;

const en: Landing = {
  skip: "Skip to the main content",
  day: {
    label: "A day with Saathi (example)",
    caption: "Example: one day for Ramesh ji",
    times: "Choose a time of day",
    play: "Play the day",
    pause: "Pause",
    replay: "Play again",
    role: "AI companion",
    client: "Ramesh ji",
    photoAlt: "Photo: a bowl of vegetable daliya, a katori of curd and a cup of tea",
    ringTitle: "Today's list",
    ringCount: "{done} of {total} done",
    careTitle: "What the care team sees",
    stops: [
      {
        time: "7:00 am",
        title: "Morning check-in",
        msgs: [
          { from: "saathi", text: "Good morning, Ramesh ji! 🎯 Today's goal: a 15-minute walk after lunch." },
          { from: "saathi", text: "How did you sleep? And did you take your morning medicines as your doctor prescribed?" },
          { from: "me", text: "Slept well. Medicines taken ✓" },
        ],
        care: "Slept well. Morning medicines taken.",
      },
      {
        time: "8:30 am",
        title: "Breakfast photo",
        msgs: [
          { from: "photo" },
          { from: "saathi", text: "Vegetable daliya with curd: a great start! 👏 One small idea: half a spoon less sugar in your tea." },
        ],
        care: "Breakfast: on plan.",
      },
      {
        time: "1:30 pm",
        title: "Lunch",
        msgs: [
          { from: "me", text: "2 rotis, dal, sabzi and a little rice" },
          { from: "saathi", text: "That matches today's plan ✓ Your 15-minute walk is next. Even 5 minutes counts." },
        ],
        care: "Lunch: on plan.",
      },
      {
        time: "7:00 pm",
        title: "Evening check-in",
        msgs: [
          { from: "saathi", text: "4 of 7 steps done today. Well done! The walk is still open." },
          { from: "me", text: "No, the shop was too busy." },
          { from: "saathi", text: "That happens. Would two 5-minute walks inside the market work better? I'll share this with your care team." },
        ],
        care: "Walk missed: busy shop. Saathi suggested two 5-minute walks.",
      },
      {
        time: "9:00 pm",
        title: "Your day's report",
        msgs: [
          {
            from: "saathi",
            text: "Your day: 6 of 7 steps done.\n💪 You kept going all day. That is how habits grow.\n🎯 Tomorrow: two 5-minute walks.\n🌙 Rest well tonight and try to go to bed on time.",
          },
        ],
        care: "6 of 7 steps done today.",
      },
    ],
  },
  approve: {
    title: "AI drafts the plan. A clinician decides.",
    lead: "Our AI planner reads your health details and drafts a diet and activity plan around your routine, food and culture. A doctor or registered dietitian checks it, changes what is needed and approves it. Only then does it reach you.",
    view: "Show the plan as",
    draft: "AI draft",
    approved: "Approved plan",
    docTitle: "Ramesh ji's plan, week 1",
    example: "Example",
    draftBadge: "Draft: Ramesh ji can't see this yet",
    rows: [
      { label: "Breakfast, 8:30 am", draft: "Vegetable daliya, 1 katori, with curd" },
      { label: "Lunch, 1:30 pm", draft: "2 rotis, dal, sabzi, 1 katori rice", approved: "2 rotis, dal, sabzi, ½ katori rice" },
      { label: "Walk", draft: "10 minutes after lunch, building up to 15" },
      { label: "Tea", draft: "Half the sugar, 3 cups a day" },
    ],
    edited: "Changed by the clinician",
    notesTitle: "For the clinician",
    notes: [
      "Takes a medicine that can cause low sugar: no skipped meals, no fasting.",
      "Thyroid medicine: keep the timing the doctor prescribed.",
      "Kidney function not reported: check before approving.",
      "Guidance used: ADA Standards of Care, RSSDI, ICMR-NIN Dietary Guidelines for Indians.",
    ],
    notesChecked: "Checked by the clinician",
    stamp: "Approved",
    stampBy: "by a doctor or registered dietitian",
    stampNote: "Their name, registration number and the time are saved with every plan.",
    pending: "Waiting for a clinician's approval",
    sent: "Sent to Ramesh ji's phone",
  },
  india: {
    title: "In India, more than 1 in 4 adults has diabetes or prediabetes.",
    diabetes: "Diabetes: about 11 in every 100 adults (101 million people)",
    pre: "Prediabetes: about 15 in every 100 adults (136 million people)",
    dotNote: "Each dot is one adult.",
  },
  alarm: {
    title: "If you mention a warning sign",
    me: "I'm shaking and sweating, and I feel dizzy",
    alert: "Urgent alert sent to the care team",
  },
  programmes: { pick: "Programme length" },
  closing: {
    title: "Start with a 10‑minute health profile.", // \u2011: a hyphen that never breaks the line
    body: "A clinician approves your plan before Saathi's first check-in. Nothing to install: it opens in your phone's browser.",
  },
  demoNote: "Demo right now: plans are made by AI and shown to you straight away, before a doctor or dietitian reviews them. Each one is clearly labelled as a demo plan.",
  meal: "north",
};

const hi: Landing = {
  skip: "मुख्य हिस्से पर जाएँ",
  day: {
    label: "साथी के साथ एक दिन (उदाहरण)",
    caption: "उदाहरण: रमेश जी का एक दिन",
    times: "दिन का समय चुनें",
    play: "दिन चलाएँ",
    pause: "रोकें",
    replay: "फिर से चलाएँ",
    role: "AI सहायक",
    client: "रमेश जी",
    photoAlt: "फ़ोटो: सब्ज़ी वाले दलिए की कटोरी, दही की कटोरी और चाय का कप",
    ringTitle: "आज की सूची",
    ringCount: "{total} में से {done} पूरे",
    careTitle: "केयर टीम को क्या दिखता है",
    stops: [
      {
        time: "सुबह 7:00",
        title: "सुबह का हाल",
        msgs: [
          { from: "saathi", text: "सुप्रभात, रमेश जी! 🎯 आज का लक्ष्य: दोपहर के खाने के बाद 15 मिनट टहलना।" },
          { from: "saathi", text: "नींद कैसी रही? और सुबह की दवाई डॉक्टर के बताए अनुसार ले ली?" },
          { from: "me", text: "नींद अच्छी रही। दवाई ले ली ✓" },
        ],
        care: "नींद अच्छी रही। सुबह की दवाई ली।",
      },
      {
        time: "सुबह 8:30",
        title: "नाश्ते की फ़ोटो",
        msgs: [
          { from: "photo" },
          { from: "saathi", text: "सब्ज़ी वाला दलिया और दही: बढ़िया शुरुआत! 👏 एक छोटा सुझाव: चाय में आधा चम्मच चीनी कम।" },
        ],
        care: "नाश्ता: योजना के अनुसार।",
      },
      {
        time: "दोपहर 1:30",
        title: "दोपहर का खाना",
        msgs: [
          { from: "me", text: "2 रोटी, दाल, सब्ज़ी और थोड़े चावल" },
          { from: "saathi", text: "यह आज की योजना के अनुसार है ✓ अब 15 मिनट टहलने की बारी। 5 मिनट भी गिने जाते हैं।" },
        ],
        care: "दोपहर का खाना: योजना के अनुसार।",
      },
      {
        time: "शाम 7:00",
        title: "शाम का हाल",
        msgs: [
          { from: "saathi", text: "आज 7 में से 4 कदम पूरे, शाबाश! टहलना अभी बाकी है।" },
          { from: "me", text: "नहीं, दुकान पर बहुत भीड़ थी।" },
          { from: "saathi", text: "कोई बात नहीं, ऐसा हो जाता है। क्या बाज़ार में ही दो बार 5-5 मिनट टहलना ठीक रहेगा? मैं यह बात आपकी केयर टीम को भी बता दूँगी।" },
        ],
        care: "टहलना छूटा: दुकान पर भीड़। साथी ने दो बार 5-5 मिनट टहलने का सुझाव दिया।",
      },
      {
        time: "रात 9:00",
        title: "दिन की रिपोर्ट",
        msgs: [
          {
            from: "saathi",
            text: "आपका दिन: 7 में से 6 कदम पूरे।\n💪 आपने पूरे दिन साथ निभाया। आदतें ऐसे ही बनती हैं।\n🎯 कल: दो बार 5-5 मिनट टहलना।\n🌙 आज रात अच्छे से आराम करें और समय पर सोने की कोशिश करें।",
          },
        ],
        care: "आज 7 में से 6 कदम पूरे।",
      },
    ],
  },
  approve: {
    title: "AI योजना का ड्राफ़्ट बनाता है। फ़ैसला डॉक्टर करते हैं।",
    lead: "हमारा AI प्लानर आपकी सेहत की जानकारी पढ़कर, आपकी दिनचर्या, खान-पान और रहन-सहन के हिसाब से डाइट और व्यायाम की योजना का ड्राफ़्ट बनाता है। डॉक्टर या रजिस्टर्ड डाइटीशियन उसे जाँचते हैं, ज़रूरी बदलाव करते हैं और मंज़ूरी देते हैं। उसके बाद ही योजना आप तक पहुँचती है।",
    view: "योजना ऐसे देखें",
    draft: "AI ड्राफ़्ट",
    approved: "मंज़ूर योजना",
    docTitle: "रमेश जी की योजना, पहला हफ़्ता",
    example: "उदाहरण",
    draftBadge: "ड्राफ़्ट: रमेश जी को अभी यह नहीं दिखता",
    rows: [
      { label: "नाश्ता, सुबह 8:30", draft: "सब्ज़ी वाला दलिया, 1 कटोरी, दही के साथ" },
      { label: "दोपहर का खाना, 1:30", draft: "2 रोटी, दाल, सब्ज़ी, 1 कटोरी चावल", approved: "2 रोटी, दाल, सब्ज़ी, आधी कटोरी चावल" },
      { label: "टहलना", draft: "खाने के बाद 10 मिनट, धीरे-धीरे 15 मिनट तक" },
      { label: "चाय", draft: "आधी चीनी, दिन में 3 कप" },
    ],
    edited: "डॉक्टर ने बदला",
    notesTitle: "डॉक्टर के लिए",
    notes: [
      "ऐसी दवाई लेते हैं जिससे शुगर कम हो सकती है: कोई खाना न छूटे, कोई उपवास नहीं।",
      "थायरॉइड की दवाई: डॉक्टर के बताए समय पर ही।",
      "किडनी की जाँच की रिपोर्ट नहीं मिली: मंज़ूरी से पहले देख लें।",
      "किस गाइडेंस से बनी: ADA Standards of Care, RSSDI, ICMR-NIN Dietary Guidelines for Indians।",
    ],
    notesChecked: "डॉक्टर ने जाँच लिया",
    stamp: "मंज़ूर",
    stampBy: "डॉक्टर या रजिस्टर्ड डाइटीशियन द्वारा",
    stampNote: "हर योजना के साथ उनका नाम, रजिस्ट्रेशन नंबर और समय दर्ज होता है।",
    pending: "डॉक्टर की मंज़ूरी का इंतज़ार",
    sent: "रमेश जी के फ़ोन पर भेजी गई",
  },
  india: {
    title: "भारत में हर 4 में से 1 से ज़्यादा वयस्क को डायबिटीज़ या प्री-डायबिटीज़ है।",
    diabetes: "डायबिटीज़: हर 100 में से लगभग 11 वयस्क (10.1 करोड़ लोग)",
    pre: "प्री-डायबिटीज़: हर 100 में से लगभग 15 वयस्क (13.6 करोड़ लोग)",
    dotNote: "हर बिंदु एक वयस्क है।",
  },
  alarm: {
    title: "अगर आप ख़तरे का कोई लक्षण बताएँ",
    me: "मुझे कंपकंपी और पसीना आ रहा है, चक्कर भी आ रहे हैं",
    alert: "केयर टीम को तुरंत अलर्ट भेजा गया",
  },
  programmes: { pick: "प्रोग्राम की अवधि" },
  closing: {
    title: "10 मिनट की सेहत प्रोफ़ाइल से शुरुआत करें।",
    body: "साथी की पहली बातचीत से पहले डॉक्टर आपकी योजना मंज़ूर करते हैं। कुछ भी इंस्टॉल नहीं करना: यह आपके फ़ोन के ब्राउज़र में खुलता है।",
  },
  demoNote: "अभी डेमो चल रहा है: प्लान AI बनाता है और डॉक्टर या डायटीशियन की जाँच से पहले ही आपको दिखा दिया जाता है। हर प्लान पर साफ़ लिखा होता है कि यह डेमो प्लान है।",
  meal: "north",
};

const kn: Landing = {
  skip: "ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ಹೋಗಿ",
  day: {
    label: "ಸಾಥಿ ಜೊತೆ ಒಂದು ದಿನ (ಉದಾಹರಣೆ)",
    caption: "ಉದಾಹರಣೆ: ರಮೇಶ್ ಅವರ ಒಂದು ದಿನ",
    times: "ದಿನದ ಸಮಯ ಆಯ್ಕೆಮಾಡಿ",
    play: "ದಿನ ಪ್ಲೇ ಮಾಡಿ",
    pause: "ನಿಲ್ಲಿಸಿ",
    replay: "ಮತ್ತೆ ಪ್ಲೇ ಮಾಡಿ",
    role: "AI ಜೊತೆಗಾರ್ತಿ",
    client: "ರಮೇಶ್",
    photoAlt: "ಫೋಟೋ: ಎರಡು ರಾಗಿ ದೋಸೆ, ಚಟ್ನಿ ಮತ್ತು ಒಂದು ಕಪ್ ಕಾಫಿ",
    ringTitle: "ಇಂದಿನ ಪಟ್ಟಿ",
    ringCount: "{total}ರಲ್ಲಿ {done} ಪೂರ್ಣ",
    careTitle: "ಆರೈಕೆ ತಂಡಕ್ಕೆ ಕಾಣುವುದು",
    stops: [
      {
        time: "ಬೆಳಿಗ್ಗೆ 7:00",
        title: "ಬೆಳಗಿನ ವಿಚಾರಣೆ",
        msgs: [
          { from: "saathi", text: "ಶುಭೋದಯ, ರಮೇಶ್ ಅವರೇ! 🎯 ಇಂದಿನ ಗುರಿ: ಮಧ್ಯಾಹ್ನದ ಊಟದ ನಂತರ 15 ನಿಮಿಷ ನಡಿಗೆ." },
          { from: "saathi", text: "ನಿದ್ದೆ ಹೇಗಿತ್ತು? ಬೆಳಗಿನ ಔಷಧಿಗಳನ್ನು ವೈದ್ಯರು ಹೇಳಿದಂತೆ ತೆಗೆದುಕೊಂಡಿರಾ?" },
          { from: "me", text: "ಚೆನ್ನಾಗಿ ನಿದ್ದೆ ಬಂತು. ಔಷಧಿ ತೆಗೆದುಕೊಂಡೆ ✓" },
        ],
        care: "ಚೆನ್ನಾಗಿ ನಿದ್ದೆ. ಬೆಳಗಿನ ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿದ್ದಾರೆ.",
      },
      {
        time: "ಬೆಳಿಗ್ಗೆ 8:30",
        title: "ತಿಂಡಿಯ ಫೋಟೋ",
        msgs: [
          { from: "photo" },
          { from: "saathi", text: "ರಾಗಿ ದೋಸೆ ಮತ್ತು ಚಟ್ನಿ: ಒಳ್ಳೆಯ ಆರಂಭ! 👏 ಒಂದು ಸಣ್ಣ ಸಲಹೆ: ಕಾಫಿಯಲ್ಲಿ ಅರ್ಧ ಚಮಚ ಸಕ್ಕರೆ ಕಡಿಮೆ." },
        ],
        care: "ತಿಂಡಿ: ಯೋಜನೆಯಂತೆ.",
      },
      {
        time: "ಮಧ್ಯಾಹ್ನ 1:30",
        title: "ಮಧ್ಯಾಹ್ನದ ಊಟ",
        msgs: [
          { from: "me", text: "ರಾಗಿ ಮುದ್ದೆ, ಸಾಂಬಾರ್, ಪಲ್ಯ ಮತ್ತು ಸ್ವಲ್ಪ ಅನ್ನ" },
          { from: "saathi", text: "ಇದು ಇಂದಿನ ಯೋಜನೆಯಂತೆ ಇದೆ ✓ ಮುಂದೆ 15 ನಿಮಿಷದ ನಡಿಗೆ. 5 ನಿಮಿಷವೂ ಲೆಕ್ಕಕ್ಕೆ ಬರುತ್ತದೆ." },
        ],
        care: "ಮಧ್ಯಾಹ್ನದ ಊಟ: ಯೋಜನೆಯಂತೆ.",
      },
      {
        time: "ಸಂಜೆ 7:00",
        title: "ಸಂಜೆಯ ವಿಚಾರಣೆ",
        msgs: [
          { from: "saathi", text: "ಇಂದು 7 ಹೆಜ್ಜೆಗಳಲ್ಲಿ 4 ಪೂರ್ಣ. ಶಭಾಷ್! ನಡಿಗೆ ಇನ್ನೂ ಬಾಕಿ ಇದೆ." },
          { from: "me", text: "ಇಲ್ಲ, ಅಂಗಡಿಯಲ್ಲಿ ತುಂಬಾ ಕೆಲಸ ಇತ್ತು." },
          { from: "saathi", text: "ಪರವಾಗಿಲ್ಲ, ಹಾಗೆ ಆಗುತ್ತದೆ. ಮಾರುಕಟ್ಟೆಯ ಒಳಗೇ 5 ನಿಮಿಷದ ಎರಡು ಸಣ್ಣ ನಡಿಗೆ ಆಗಬಹುದೇ? ಇದನ್ನು ನಿಮ್ಮ ಆರೈಕೆ ತಂಡಕ್ಕೂ ತಿಳಿಸುತ್ತೇನೆ." },
        ],
        care: "ನಡಿಗೆ ತಪ್ಪಿತು: ಅಂಗಡಿಯಲ್ಲಿ ಕೆಲಸ. ಸಾಥಿ 5 ನಿಮಿಷದ ಎರಡು ನಡಿಗೆ ಸೂಚಿಸಿದಳು.",
      },
      {
        time: "ರಾತ್ರಿ 9:00",
        title: "ದಿನದ ವರದಿ",
        msgs: [
          {
            from: "saathi",
            text: "ನಿಮ್ಮ ದಿನ: 7 ಹೆಜ್ಜೆಗಳಲ್ಲಿ 6 ಪೂರ್ಣ.\n💪 ಇಡೀ ದಿನ ನೀವು ಮುಂದುವರಿದಿರಿ. ಅಭ್ಯಾಸಗಳು ಹೀಗೆಯೇ ಬೆಳೆಯುತ್ತವೆ.\n🎯 ನಾಳೆ: 5 ನಿಮಿಷದ ಎರಡು ನಡಿಗೆ.\n🌙 ಇಂದು ರಾತ್ರಿ ಚೆನ್ನಾಗಿ ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ, ಸಮಯಕ್ಕೆ ಮಲಗಲು ಪ್ರಯತ್ನಿಸಿ.",
          },
        ],
        care: "ಇಂದು 7 ಹೆಜ್ಜೆಗಳಲ್ಲಿ 6 ಪೂರ್ಣ.",
      },
    ],
  },
  approve: {
    title: "AI ಯೋಜನೆಯ ಕರಡು ತಯಾರಿಸುತ್ತದೆ. ನಿರ್ಧಾರ ವೈದ್ಯರದು.",
    lead: "ನಮ್ಮ AI ಪ್ಲಾನರ್ ನಿಮ್ಮ ಆರೋಗ್ಯದ ಮಾಹಿತಿಯನ್ನು ಓದಿ, ನಿಮ್ಮ ದಿನಚರಿ, ಆಹಾರ ಮತ್ತು ಸಂಸ್ಕೃತಿಗೆ ತಕ್ಕಂತೆ ಆಹಾರ ಮತ್ತು ವ್ಯಾಯಾಮ ಯೋಜನೆಯ ಕರಡು ತಯಾರಿಸುತ್ತದೆ. ವೈದ್ಯರು ಅಥವಾ ನೋಂದಾಯಿತ ಆಹಾರ ತಜ್ಞರು ಅದನ್ನು ಪರಿಶೀಲಿಸಿ, ಅಗತ್ಯ ಬದಲಾವಣೆ ಮಾಡಿ ಅನುಮೋದಿಸುತ್ತಾರೆ. ಆ ನಂತರವೇ ಅದು ನಿಮಗೆ ತಲುಪುತ್ತದೆ.",
    view: "ಯೋಜನೆಯನ್ನು ಹೀಗೆ ನೋಡಿ",
    draft: "AI ಕರಡು",
    approved: "ಅನುಮೋದಿತ ಯೋಜನೆ",
    docTitle: "ರಮೇಶ್ ಅವರ ಯೋಜನೆ, ಮೊದಲ ವಾರ",
    example: "ಉದಾಹರಣೆ",
    draftBadge: "ಕರಡು: ರಮೇಶ್ ಅವರಿಗೆ ಇದು ಇನ್ನೂ ಕಾಣುವುದಿಲ್ಲ",
    rows: [
      { label: "ಬೆಳಗಿನ ತಿಂಡಿ, 8:30", draft: "ರಾಗಿ ದೋಸೆ 2, ಚಟ್ನಿ ಜೊತೆ" },
      { label: "ಮಧ್ಯಾಹ್ನದ ಊಟ, 1:30", draft: "ರಾಗಿ ಮುದ್ದೆ 1, ಸಾಂಬಾರ್, ಪಲ್ಯ, 1 ಬಟ್ಟಲು ಅನ್ನ", approved: "ರಾಗಿ ಮುದ್ದೆ 1, ಸಾಂಬಾರ್, ಪಲ್ಯ, ಅರ್ಧ ಬಟ್ಟಲು ಅನ್ನ" },
      { label: "ನಡಿಗೆ", draft: "ಊಟದ ನಂತರ 10 ನಿಮಿಷ, ನಿಧಾನವಾಗಿ 15 ನಿಮಿಷದವರೆಗೆ" },
      { label: "ಕಾಫಿ", draft: "ಅರ್ಧ ಸಕ್ಕರೆ, ದಿನಕ್ಕೆ 2 ಕಪ್" },
    ],
    edited: "ವೈದ್ಯರು ಬದಲಿಸಿದ್ದು",
    notesTitle: "ವೈದ್ಯರಿಗಾಗಿ",
    notes: [
      "ಸಕ್ಕರೆ ಕಡಿಮೆ ಮಾಡಬಹುದಾದ ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುತ್ತಾರೆ: ಊಟ ಬಿಡಬಾರದು, ಉಪವಾಸ ಬೇಡ.",
      "ಥೈರಾಯ್ಡ್ ಔಷಧಿ: ವೈದ್ಯರು ಹೇಳಿದ ಸಮಯಕ್ಕೇ.",
      "ಕಿಡ್ನಿ ಪರೀಕ್ಷೆಯ ವರದಿ ಇಲ್ಲ: ಅನುಮೋದಿಸುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ.",
      "ಬಳಸಿದ ಮಾರ್ಗದರ್ಶನ: ADA Standards of Care, RSSDI, ICMR-NIN Dietary Guidelines for Indians.",
    ],
    notesChecked: "ವೈದ್ಯರು ಪರಿಶೀಲಿಸಿದ್ದಾರೆ",
    stamp: "ಅನುಮೋದಿತ",
    stampBy: "ವೈದ್ಯರು ಅಥವಾ ನೋಂದಾಯಿತ ಆಹಾರ ತಜ್ಞರಿಂದ",
    stampNote: "ಪ್ರತಿ ಯೋಜನೆಯೊಂದಿಗೆ ಅವರ ಹೆಸರು, ನೋಂದಣಿ ಸಂಖ್ಯೆ ಮತ್ತು ಸಮಯ ದಾಖಲಾಗುತ್ತದೆ.",
    pending: "ವೈದ್ಯರ ಅನುಮೋದನೆಗಾಗಿ ಕಾಯುತ್ತಿದೆ",
    sent: "ರಮೇಶ್ ಅವರ ಫೋನ್‌ಗೆ ಕಳುಹಿಸಲಾಗಿದೆ",
  },
  india: {
    title: "ಭಾರತದಲ್ಲಿ ಪ್ರತಿ 4 ವಯಸ್ಕರಲ್ಲಿ 1ಕ್ಕಿಂತ ಹೆಚ್ಚು ಜನರಿಗೆ ಮಧುಮೇಹ ಅಥವಾ ಪ್ರಿ-ಡಯಾಬಿಟಿಸ್ ಇದೆ.",
    diabetes: "ಮಧುಮೇಹ: ಪ್ರತಿ 100 ವಯಸ್ಕರಲ್ಲಿ ಸುಮಾರು 11 (10.1 ಕೋಟಿ ಜನ)",
    pre: "ಪ್ರಿ-ಡಯಾಬಿಟಿಸ್: ಪ್ರತಿ 100 ವಯಸ್ಕರಲ್ಲಿ ಸುಮಾರು 15 (13.6 ಕೋಟಿ ಜನ)",
    dotNote: "ಪ್ರತಿ ಚುಕ್ಕೆ ಒಬ್ಬ ವಯಸ್ಕ.",
  },
  alarm: {
    title: "ನೀವು ಅಪಾಯದ ಲಕ್ಷಣ ಹೇಳಿದರೆ",
    me: "ನನಗೆ ನಡುಕ, ಬೆವರು ಬರುತ್ತಿದೆ, ತಲೆ ಸುತ್ತುತ್ತಿದೆ",
    alert: "ಆರೈಕೆ ತಂಡಕ್ಕೆ ತುರ್ತು ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಲಾಗಿದೆ",
  },
  programmes: { pick: "ಕಾರ್ಯಕ್ರಮದ ಅವಧಿ" },
  closing: {
    title: "10 ನಿಮಿಷದ ಆರೋಗ್ಯ ಪ್ರೊಫೈಲ್‌ನಿಂದ ಆರಂಭಿಸಿ.",
    body: "ಸಾಥಿಯ ಮೊದಲ ವಿಚಾರಣೆಗೆ ಮುನ್ನ ವೈದ್ಯರು ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ಅನುಮೋದಿಸುತ್ತಾರೆ. ಏನನ್ನೂ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಬೇಕಿಲ್ಲ: ಇದು ನಿಮ್ಮ ಫೋನ್‌ನ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ತೆರೆಯುತ್ತದೆ.",
  },
  demoNote: "ಸದ್ಯ ಡೆಮೊ ನಡೆಯುತ್ತಿದೆ: ಯೋಜನೆಗಳನ್ನು AI ತಯಾರಿಸುತ್ತದೆ ಮತ್ತು ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ಪರಿಶೀಲಿಸುವ ಮೊದಲೇ ನಿಮಗೆ ತೋರಿಸಲಾಗುತ್ತದೆ. ಪ್ರತಿಯೊಂದನ್ನೂ ಡೆಮೊ ಯೋಜನೆ ಎಂದು ಸ್ಪಷ್ಟವಾಗಿ ಗುರುತಿಸಲಾಗಿರುತ್ತದೆ.",
  meal: "south",
};

export const LANDING: Record<Lang, Landing> = { hi, en, kn };

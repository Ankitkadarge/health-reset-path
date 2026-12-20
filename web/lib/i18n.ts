// All website text, in Hindi, English and Kannada.
// NOTE: Hindi and Kannada were written by AI. A native speaker must check them
// before real clients see the site, because this is health information.

export const LANGS = ["hi", "en", "kn"] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (v: string): v is Lang => (LANGS as readonly string[]).includes(v);

export const CONDITIONS = [
  "type2_diabetes",
  "prediabetes",
  "obesity",
  "thyroid",
  "high_bp",
  "high_cholesterol",
  "pcos",
  "other",
] as const;
export type Condition = (typeof CONDITIONS)[number];

export const LANG_NAMES: Record<Lang, string> = { hi: "हिन्दी", en: "English", kn: "ಕನ್ನಡ" };

// Bump this whenever the consent wording changes; it is stored with each sign-up.
export const CONSENT_VERSION = "v3-2026-12-20";

// Programme lengths, in the order the landing page shows them (see Dict.programmes.plans).
export const PROGRAMME_MONTHS = [3, 6, 12] as const;
export type ProgrammeMonths = (typeof PROGRAMME_MONTHS)[number];

// Studies quoted on the landing page. Citations stay in English in every language.
// Only these facts may be used in public copy (see CLAUDE.md, section 2).
export type SourceKey = "trims" | "indiab" | "who" | "nanditha";
export const SOURCES: Record<SourceKey, { cite: string; href?: string }> = {
  trims: {
    cite: "Dunkley et al., “The Reversal Intervention for Metabolic Syndrome (TRIMS) study”, Trials 2011;12:107",
    href: "https://doi.org/10.1186/1745-6215-12-107",
  },
  indiab: {
    cite: "Anjana et al., ICMR-INDIAB study, Lancet Diabetes & Endocrinology 2023",
    href: "https://doi.org/10.1016/S2213-8587(23)00119-5",
  },
  who: { cite: "WHO, Adherence to Long-Term Therapies: Evidence for Action, 2003" },
  nanditha: {
    cite: "Nanditha et al., Diabetologia 2020",
    href: "https://doi.org/10.1007/s00125-019-05061-y",
  },
};

type Bubble = { from: "saathi" | "me"; text: string };
type Titled = { title: string; body: string };
// `value` is the big number sighted readers see; `text` says the same in a full sentence
// (screen readers read only the sentence).
type Figure = { value: string; text: string };
type Programme = { label: string; title: string; body: string; button: string };

export type Dict = {
  meta: { title: string; description: string };
  saathi: string;
  saathiCaption: string;
  cta: string; // main call to action: start the sign-up and health profile
  login: string;
  sourceLabel: string;
  // lead: who it is for. points: what happens, one sentence each (each gets an icon).
  hero: { title: string; lead: string; points: [string, string]; login: string; noApp: string; chatLabel: string; chat: Bubble[] };
  mets: {
    title: string;
    intro: string[];
    // The 4 risks named in intro[0], as short labels under their pictures (same order: waist, sugar, BP, blood fats)
    parts: [string, string, string, string];
    riskTitle: string;
    risk: Figure[];
    checkTitle: string;
    checkLead: string;
    essentialLabel: string;
    essential: string;
    plusLabel: string;
    plus: string[];
    note: string;
    indiaTitle: string;
    india: Figure[];
  };
  steps: { title: string; items: Titled[]; loop: string }; // loop: label on the box around steps 3 and 4
  why: {
    title: string;
    lead: string;
    facts: (Titled & { source: SourceKey })[];
    answerTitle: string;
    answer: string[];
    trims: string;
  };
  goals: { title: string; lead: string; items: Titled[]; own: string };
  who: { title: string; note: string; programme: string; programmeLink: string };
  conditions: Record<Condition, string>;
  programmes: {
    title: string;
    lead: string;
    recommended: string;
    plans: [Programme, Programme, Programme]; // same order as PROGRAMME_MONTHS
    includesTitle: string;
    includes: string[];
  };
  safety: { title: string; items: string[] };
  // Text from the old one-step WhatsApp sign-up form. Nothing shows it now; kept only until the WhatsApp channel returns.
  form: {
    title: string;
    lead: string;
    name: string;
    phone: string;
    phoneHint: string;
    language: string;
    age: string;
    conditions: string;
    other: string;
    report: string;
    reportHint: string;
    consent: string;
    submit: string;
    sending: string;
    uploading: string;
    success: string; // {name} is replaced
    uploadFailed: string;
    errors: {
      name: string;
      phone: string;
      age: string;
      conditions: string;
      other: string;
      consent: string;
      file: string;
      server: string;
      summary: string;
    };
  };
  footer: string;
};

const en: Dict = {
  meta: {
    title: "Health Reset Path · Daily support for diabetes, thyroid, BP and weight",
    description:
      "A personal diet and activity plan, approved by a clinician, and Saathi, your AI companion, checking in every day in Hindi, English or Kannada in the Health Reset Path app on your phone. Programmes of 3, 6 or 12 months.",
  },
  saathi: "Saathi",
  saathiCaption: "Saathi, your AI companion",
  cta: "Start your programme",
  login: "Log in",
  sourceLabel: "Source",
  hero: {
    title: "Follow your health plan, one day at a time.",
    lead: "For adults living with diabetes, prediabetes, thyroid problems, high blood pressure, high cholesterol, PCOS or extra weight.",
    points: [
      "A clinician approves your personal diet and activity plan.",
      "Then Saathi checks in with you every day, in your language, in the Health Reset Path app on your phone.",
    ],
    login: "Already a member? Log in",
    noApp: "Nothing to install. It opens in your phone's browser.",
    chatLabel: "An example conversation with Saathi",
    chat: [
      { from: "saathi", text: "Good morning, Ramesh ji! Yesterday's plan had a 15-minute walk after lunch. Did you manage it?" },
      { from: "me", text: "No, the shop was too busy." },
      { from: "saathi", text: "That happens. Would two 5-minute walks inside the market work better? I'll share this with your care team." },
      { from: "me", text: "Yes, I can do that 👍" },
    ],
  },
  mets: {
    title: "What is metabolic syndrome?",
    intro: [
      "Metabolic syndrome is not one illness. It is a group of health risks that tend to come together: extra fat around the waist, high blood sugar, high blood pressure and unhealthy levels of fat in the blood.",
      "These risks are linked to insulin resistance, when the body does not respond well to its own insulin. Fat around the waist plays a big part.",
    ],
    parts: ["Extra fat around the waist", "High blood sugar", "High blood pressure", "Unhealthy blood fats"],
    riskTitle: "Why it matters",
    risk: [
      { value: "About 2×", text: "People with metabolic syndrome are about twice as likely to develop heart disease." },
      { value: "3.5 to 5×", text: "They are 3.5 to 5 times as likely to develop type 2 diabetes." },
    ],
    checkTitle: "How doctors check for it",
    checkLead:
      "This is the International Diabetes Federation (IDF, 2005) definition used in the TRIMS study, with the waist sizes for South Asians.",
    essentialLabel: "Must have",
    essential: "Waist 90 cm or more for men, or 80 cm or more for women",
    plusLabel: "Plus any 2 of these",
    plus: [
      "Triglycerides 150 mg/dL or more, or on treatment for them",
      "HDL (“good”) cholesterol below 40 mg/dL in men or below 50 mg/dL in women, or on treatment for it",
      "Blood pressure 130/85 or more, or on treatment for high blood pressure",
      "Fasting blood sugar (glucose) 100 mg/dL or more",
    ],
    note: "This is for discussion with your doctor. It is not a diagnosis.",
    indiaTitle: "In India",
    india: [
      { value: "101 million", text: "An estimated 101 million Indians have diabetes." },
      { value: "136 million", text: "An estimated 136 million Indians have prediabetes." },
    ],
  },
  steps: {
    title: "How it works",
    items: [
      {
        title: "Tell us about your health",
        body: "In about 10 minutes, tell us about your health, your medicines, your blood reports (upload them or type the values) and your daily routine.",
      },
      {
        title: "A clinician approves your plan",
        body: "Our AI planner drafts a diet and activity plan that fits your routine, food and culture. A doctor or registered dietitian checks and approves it before you see it.",
      },
      {
        title: "Saathi checks in every day",
        body: "In the Health Reset Path app on your phone, in Hindi, English or Kannada. Did you follow today's plan? Any challenges? Reply with a meal photo or a one-tap check-in.",
      },
      {
        title: "We find out why, and adjust",
        body: "If something isn't working (time, taste, cost, family meals, travel), Saathi asks why and the care team adjusts your plan. A clinician approves every change. Reviews on day 7, 15 and 30, then every month.",
      },
    ],
    loop: "These two steps repeat for your whole programme.",
  },
  why: {
    title: "Why daily support matters",
    lead: "Knowing what to do is the easy part. Doing it every day is hard, for everyone.",
    facts: [
      {
        title: "Sticking to treatment is hard",
        body: "In developed countries, only about 50% of people with a long-term illness stick to their treatment. In developing countries it is even lower.",
        source: "who",
      },
      {
        title: "One-way reminders are not enough",
        body: "A large trial of 2,062 people with prediabetes in India and the UK found no significant benefit from one-way SMS messages over 2 years.",
        source: "nanditha",
      },
    ],
    answerTitle: "So Saathi is built differently",
    answer: [
      "Two-way: she asks, listens and replies.",
      "Personal: about your own plan, not general tips.",
      "In your language: Hindi, English or Kannada.",
      "Backed by real people: the care team steps in when you need them.",
    ],
    trims:
      "In the TRIMS study, people valued understanding their own risk, and each person made their own plan with realistic goals. Saathi works the same way: open questions, your own goals, no lectures.",
  },
  goals: {
    title: "What the programme helps you work on",
    lead: "These goals come from TRIMS, a research programme for people with metabolic syndrome. You build up to them slowly. You don't have to do everything at once.",
    items: [
      {
        title: "Move more",
        body: "Build up gradually. TRIMS aimed for 45 minutes of moderate activity a day, like brisk walking, or about 4,500 extra steps.",
      },
      {
        title: "Lose weight slowly",
        body: "If you carry extra weight, aim to lose 5 to 10% of your weight over time, by eating a little less and moving more. No crash diets.",
      },
      { title: "More fibre", body: "Whole grains, dals and other legumes, vegetables and fruit." },
      { title: "Less saturated fat", body: "Go easy on ghee, butter, vanaspati and fried snacks." },
      { title: "Less salt", body: "Go easy on pickles, papad, namkeen and extra salt at the table." },
      { title: "Some omega-3", body: "Fish, if you eat it. Flaxseed (alsi) or walnuts if you are vegetarian." },
      { title: "Stop smoking", body: "If you smoke, make a plan to stop, with your doctor's help." },
    ],
    own: "You set your own realistic goals. Saathi helps you keep them.",
  },
  who: {
    title: "Made for adults living with",
    note: "Especially if you have more than one of these, and following diet advice every day has been hard.",
    programme: "Programmes run for 3, 6 or 12 months.",
    programmeLink: "Compare the programmes",
  },
  conditions: {
    type2_diabetes: "Type 2 diabetes",
    prediabetes: "Prediabetes",
    obesity: "Obesity or extra weight",
    thyroid: "Thyroid problems",
    high_bp: "High blood pressure",
    high_cholesterol: "High cholesterol",
    pcos: "PCOS",
    other: "Something else",
  },
  programmes: {
    title: "Choose your programme",
    lead: "Every programme gives you the same care. A longer programme gives new habits more time to settle.",
    recommended: "Recommended for most people",
    plans: [
      {
        label: "3 months",
        title: "Build the habits",
        body: "A good start: build a few daily habits and see how the programme fits your life.",
        button: "Choose 3 months",
      },
      {
        label: "6 months",
        title: "Make them stick",
        body: "Time for habits to become routine, and for at least one repeat HbA1c test, which reflects about 3 months of sugar levels.",
        button: "Choose 6 months",
      },
      {
        label: "12 months",
        title: "Long-term support",
        body: "Support through a full year of festivals, travel and changing seasons. Good if you live with more than one condition.",
        button: "Choose 12 months",
      },
    ],
    includesTitle: "Every programme includes",
    includes: [
      "A personal plan, drafted by AI and approved by a clinician",
      "Daily check-ins with Saathi in Hindi, English or Kannada",
      "Progress reviews on day 7, 15 and 30, then every month, with plan changes when something isn't working",
      "A care team that steps in when you need a person",
      "Reminders to repeat your blood tests with your doctor",
    ],
  },
  safety: {
    title: "Our promises to keep you safe",
    items: [
      "Every plan, and every change to it, is approved by a doctor or registered dietitian before it reaches you.",
      "Saathi never changes, starts or stops your medicines. Medicine questions go to your doctor.",
      "Saathi is an AI companion, not a doctor or nurse. If you mention warning signs, she tells you at once to call 112 or your doctor, and alerts our care team.",
      "Your details are stored in India and used only for your programme.",
    ],
  },
  form: {
    title: "Join the programme",
    lead: "It takes about 2 minutes. Then Saathi will message you on WhatsApp.",
    name: "Your name",
    phone: "WhatsApp number",
    phoneHint: "10 digits, for example 98765 43210",
    language: "Which language should Saathi use?",
    age: "Your age (years)",
    conditions: "What have you been diagnosed with? Tick all that apply.",
    other: "Something else (please write it)",
    report: "Latest blood report (optional)",
    reportHint: "A photo or PDF, up to 10 MB. HbA1c, sugar, thyroid or cholesterol tests help most.",
    consent:
      "I agree that Health Reset Path can keep these details and my report safely to prepare my plan, and that Saathi can message me on WhatsApp about the programme. Only the care team and the clinician who approves my plan will see them. I can stop messages at any time by sending STOP, or ask for my data to be deleted by sending DELETE.",
    submit: "Join the programme",
    sending: "Sending…",
    uploading: "Uploading your report…",
    success: "Thank you, {name}. Saathi will message you on WhatsApp soon.",
    uploadFailed:
      "You're signed up, but your report didn't upload. You can send it to Saathi on WhatsApp later.",
    errors: {
      name: "Write your name.",
      phone: "Write a 10-digit WhatsApp number, for example 98765 43210.",
      age: "Write an age between 18 and 100.",
      conditions: "Tick at least one.",
      other: "Write what else you have been diagnosed with.",
      consent: "Tick the consent box to continue.",
      file: "The report must be a PDF or photo, up to 10 MB.",
      server: "This could not be sent just now. Please try again.",
      summary: "Some answers need fixing. They are marked below.",
    },
  },
  footer:
    "Health Reset Path supports your doctor's care. It does not replace it. In an emergency, call 112.",
};

const hi: Dict = {
  meta: {
    title: "Health Reset Path · डायबिटीज़, थायरॉइड, BP और वज़न के लिए रोज़ का साथ",
    description:
      "डॉक्टर या डाइटीशियन से मंज़ूर आपकी अपनी डाइट और व्यायाम योजना, और आपकी AI सहायक साथी, जो हर दिन आपके फ़ोन पर Health Reset Path ऐप में हिन्दी, अंग्रेज़ी या कन्नड़ में आपका हाल पूछती है। 3, 6 या 12 महीने के प्रोग्राम।",
  },
  saathi: "साथी",
  saathiCaption: "साथी, आपकी AI सहायक",
  cta: "अपना प्रोग्राम शुरू करें",
  login: "लॉग इन",
  sourceLabel: "स्रोत",
  hero: {
    title: "अपनी सेहत की योजना, रोज़ एक-एक कदम।",
    lead: "डायबिटीज़, प्री-डायबिटीज़, थायरॉइड, हाई ब्लड प्रेशर, हाई कोलेस्ट्रॉल, PCOS या बढ़े वज़न के साथ जी रहे वयस्कों के लिए।",
    points: [
      "आपकी अपनी डाइट और व्यायाम योजना को डॉक्टर या डाइटीशियन मंज़ूरी देते हैं।",
      "फिर साथी हर दिन आपके फ़ोन पर Health Reset Path ऐप में, आपकी भाषा में आपका हाल पूछती है।",
    ],
    login: "पहले से जुड़े हैं? लॉग इन करें",
    noApp: "कुछ भी इंस्टॉल करने की ज़रूरत नहीं। यह आपके फ़ोन के ब्राउज़र में ही खुलता है।",
    chatLabel: "साथी के साथ बातचीत का एक उदाहरण",
    chat: [
      { from: "saathi", text: "नमस्ते रमेश जी! कल की योजना में दोपहर के खाने के बाद 15 मिनट टहलना था। क्या हो पाया?" },
      { from: "me", text: "नहीं, दुकान पर बहुत भीड़ थी।" },
      { from: "saathi", text: "कोई बात नहीं, ऐसा हो जाता है। क्या बाज़ार में ही दो बार 5-5 मिनट टहलना ठीक रहेगा? मैं यह बात आपकी केयर टीम को भी बता दूँगी।" },
      { from: "me", text: "हाँ, यह हो जाएगा 👍" },
    ],
  },
  mets: {
    title: "मेटाबॉलिक सिंड्रोम क्या है?",
    intro: [
      "मेटाबॉलिक सिंड्रोम कोई एक बीमारी नहीं है। यह सेहत के कुछ ख़तरों का समूह है, जो अक्सर एक साथ होते हैं: कमर के आसपास ज़्यादा चर्बी, बढ़ी हुई शुगर, हाई ब्लड प्रेशर और ख़ून में चर्बी (कोलेस्ट्रॉल) की गड़बड़ी।",
      "ये ख़तरे इंसुलिन रेज़िस्टेंस से जुड़े हैं, यानी जब शरीर पर अपने ही इंसुलिन का ठीक से असर नहीं होता। कमर के आसपास की चर्बी इसमें बड़ी भूमिका निभाती है।",
    ],
    parts: ["कमर के आसपास ज़्यादा चर्बी", "बढ़ी हुई शुगर", "हाई ब्लड प्रेशर", "ख़ून में चर्बी की गड़बड़ी"],
    riskTitle: "यह क्यों ज़रूरी है",
    risk: [
      { value: "लगभग 2 गुना", text: "मेटाबॉलिक सिंड्रोम वाले लोगों को दिल की बीमारी होने का ख़तरा लगभग दोगुना होता है।" },
      { value: "3.5 से 5 गुना", text: "उन्हें टाइप 2 डायबिटीज़ होने का ख़तरा 3.5 से 5 गुना होता है।" },
    ],
    checkTitle: "डॉक्टर इसकी जाँच कैसे करते हैं",
    checkLead:
      "यह इंटरनेशनल डायबिटीज़ फ़ेडरेशन (IDF, 2005) की परिभाषा है, जो TRIMS अध्ययन में इस्तेमाल हुई। कमर का नाप दक्षिण एशियाई लोगों के हिसाब से है।",
    essentialLabel: "यह ज़रूरी है",
    essential: "कमर का नाप: पुरुषों में 90 सेमी या ज़्यादा, महिलाओं में 80 सेमी या ज़्यादा",
    plusLabel: "साथ में, इनमें से कोई 2",
    plus: [
      "ट्राइग्लिसराइड्स 150 mg/dL या ज़्यादा, या इसकी दवा चल रही हो",
      "HDL (“अच्छा”) कोलेस्ट्रॉल पुरुषों में 40 mg/dL से कम या महिलाओं में 50 mg/dL से कम, या इसकी दवा चल रही हो",
      "ब्लड प्रेशर 130/85 या ज़्यादा, या हाई BP की दवा चल रही हो",
      "खाली पेट शुगर (फ़ास्टिंग ग्लूकोज़) 100 mg/dL या ज़्यादा",
    ],
    note: "यह जानकारी अपने डॉक्टर से बात करने के लिए है। यह कोई डायग्नोसिस (बीमारी की पक्की पहचान) नहीं है।",
    indiaTitle: "भारत में",
    india: [
      { value: "10.1 करोड़", text: "अनुमान है कि भारत में 10.1 करोड़ (101 मिलियन) लोगों को डायबिटीज़ है।" },
      { value: "13.6 करोड़", text: "और 13.6 करोड़ (136 मिलियन) लोगों को प्री-डायबिटीज़ है।" },
    ],
  },
  steps: {
    title: "यह कैसे काम करता है",
    items: [
      {
        title: "अपनी सेहत के बारे में बताइए",
        body: "लगभग 10 मिनट में अपनी सेहत, दवाइयों, ब्लड रिपोर्ट (अपलोड करें या नंबर लिख दें) और रोज़ की दिनचर्या के बारे में बताइए।",
      },
      {
        title: "डॉक्टर आपकी योजना मंज़ूर करते हैं",
        body: "हमारा AI प्लानर आपकी दिनचर्या, खान-पान और रहन-सहन के हिसाब से डाइट और व्यायाम की योजना का ड्राफ़्ट बनाता है। आपको दिखाने से पहले डॉक्टर या रजिस्टर्ड डाइटीशियन उसे जाँचकर मंज़ूर करते हैं।",
      },
      {
        title: "साथी हर दिन हाल पूछती है",
        body: "आपके फ़ोन पर Health Reset Path ऐप में, हिन्दी, अंग्रेज़ी या कन्नड़ में। क्या आज की योजना निभा पाए? कोई परेशानी आई? खाने की फ़ोटो भेजिए या एक टैप में जवाब दीजिए।",
      },
      {
        title: "वजह समझकर योजना बदलते हैं",
        body: "अगर कुछ नहीं हो पा रहा (समय, स्वाद, ख़र्च, परिवार का खाना, सफ़र), तो साथी वजह पूछती है और केयर टीम आपकी योजना बदलती है। हर बदलाव डॉक्टर या डाइटीशियन मंज़ूर करते हैं। 7वें, 15वें और 30वें दिन, फिर हर महीने प्रगति की जाँच होती है।",
      },
    ],
    loop: "ये दोनों कदम आपके पूरे प्रोग्राम में चलते रहते हैं।",
  },
  why: {
    title: "रोज़ का साथ क्यों ज़रूरी है",
    lead: "क्या करना है, यह जानना आसान है। उसे हर दिन करना मुश्किल है, सबके लिए।",
    facts: [
      {
        title: "इलाज निभाना मुश्किल होता है",
        body: "विकसित देशों में लंबी बीमारी वाले लगभग 50% लोग ही अपना इलाज ठीक से निभा पाते हैं। विकासशील देशों में यह और भी कम है।",
        source: "who",
      },
      {
        title: "एकतरफ़ा रिमाइंडर काफ़ी नहीं",
        body: "भारत और ब्रिटेन में प्री-डायबिटीज़ वाले 2,062 लोगों पर हुए एक बड़े ट्रायल में, 2 साल तक भेजे गए एकतरफ़ा SMS मैसेज से कोई ख़ास फ़ायदा नहीं मिला।",
        source: "nanditha",
      },
    ],
    answerTitle: "इसलिए साथी अलग तरह से बनी है",
    answer: [
      "दोतरफ़ा: वह पूछती है, सुनती है और जवाब देती है।",
      "आपके लिए: आपकी अपनी योजना की बात, आम सलाह नहीं।",
      "आपकी भाषा में: हिन्दी, अंग्रेज़ी या कन्नड़।",
      "असली लोगों का साथ: ज़रूरत पड़ने पर केयर टीम ख़ुद आगे आती है।",
    ],
    trims:
      "TRIMS अध्ययन में लोगों को अपना ख़तरा समझना अच्छा लगा, और हर व्यक्ति ने अपने लिए मुमकिन लक्ष्यों वाली अपनी योजना बनाई। साथी भी ऐसे ही काम करती है: खुले सवाल, आपके अपने लक्ष्य, कोई भाषण नहीं।",
  },
  goals: {
    title: "प्रोग्राम में आप किन बातों पर काम करेंगे",
    lead: "ये लक्ष्य TRIMS से लिए गए हैं, जो मेटाबॉलिक सिंड्रोम वाले लोगों के लिए बना एक रिसर्च प्रोग्राम था। इन्हें धीरे-धीरे अपनाइए। सब कुछ एक साथ करने की ज़रूरत नहीं।",
    items: [
      {
        title: "ज़्यादा चलना-फिरना",
        body: "धीरे-धीरे बढ़ाइए। TRIMS का लक्ष्य था रोज़ 45 मिनट तेज़ चलने जैसी मध्यम गतिविधि, या लगभग 4,500 क़दम ज़्यादा।",
      },
      {
        title: "वज़न धीरे-धीरे घटाना",
        body: "अगर वज़न ज़्यादा है, तो थोड़ा कम खाकर और ज़्यादा चलकर, समय के साथ अपने वज़न का 5 से 10% कम करने का लक्ष्य। कोई क्रैश डाइट नहीं।",
      },
      { title: "ज़्यादा फ़ाइबर", body: "साबुत अनाज, दालें और दूसरी फलियाँ, सब्ज़ियाँ और फल।" },
      { title: "सैचुरेटेड फ़ैट कम", body: "घी, मक्खन, वनस्पति और तली हुई चीज़ें कम।" },
      { title: "नमक कम", body: "अचार, पापड़, नमकीन और ऊपर से डाला नमक कम।" },
      { title: "थोड़ा ओमेगा-3", body: "मछली, अगर आप खाते हैं। शाकाहारी हैं तो अलसी या अखरोट।" },
      { title: "धूम्रपान छोड़ना", body: "अगर आप सिगरेट या बीड़ी पीते हैं, तो डॉक्टर की मदद से छोड़ने की योजना बनाइए।" },
    ],
    own: "अपने लक्ष्य आप ख़ुद तय करते हैं, जितने आपके लिए मुमकिन हों। साथी उन्हें निभाने में आपकी मदद करती है।",
  },
  who: {
    title: "इनके साथ जी रहे वयस्कों के लिए",
    note: "ख़ासकर अगर आपको इनमें से एक से ज़्यादा परेशानियाँ हैं, और डाइट की सलाह रोज़ निभाना मुश्किल रहा है।",
    programme: "प्रोग्राम 3, 6 या 12 महीने का होता है।",
    programmeLink: "तीनों प्रोग्राम देखें",
  },
  conditions: {
    type2_diabetes: "टाइप 2 डायबिटीज़",
    prediabetes: "प्री-डायबिटीज़",
    obesity: "मोटापा या बढ़ा वज़न",
    thyroid: "थायरॉइड",
    high_bp: "हाई ब्लड प्रेशर",
    high_cholesterol: "हाई कोलेस्ट्रॉल",
    pcos: "PCOS",
    other: "कुछ और",
  },
  programmes: {
    title: "अपना प्रोग्राम चुनें",
    lead: "हर प्रोग्राम में एक जैसी देखभाल मिलती है। लंबे प्रोग्राम में नई आदतों को पक्का होने का ज़्यादा समय मिलता है।",
    recommended: "ज़्यादातर लोगों के लिए हमारी सलाह",
    plans: [
      {
        label: "3 महीने",
        title: "आदतें बनाइए",
        body: "अच्छी शुरुआत: रोज़ की कुछ आदतें बनाइए और देखिए कि प्रोग्राम आपकी ज़िंदगी में कैसे फ़िट होता है।",
        button: "3 महीने चुनें",
      },
      {
        label: "6 महीने",
        title: "आदतें पक्की कीजिए",
        body: "आदतों को दिनचर्या बनने का समय, और कम से कम एक बार दोबारा HbA1c जाँच का समय। यह जाँच पिछले लगभग 3 महीने की शुगर बताती है।",
        button: "6 महीने चुनें",
      },
      {
        label: "12 महीने",
        title: "लंबे समय का साथ",
        body: "पूरे साल का साथ, त्योहारों, सफ़र और बदलते मौसम में भी। एक से ज़्यादा बीमारियाँ हों तो अच्छा विकल्प।",
        button: "12 महीने चुनें",
      },
    ],
    includesTitle: "हर प्रोग्राम में शामिल है",
    includes: [
      "आपकी अपनी योजना: AI ड्राफ़्ट बनाता है, डॉक्टर या डाइटीशियन मंज़ूर करते हैं",
      "हिन्दी, अंग्रेज़ी या कन्नड़ में साथी के साथ रोज़ बातचीत",
      "7वें, 15वें और 30वें दिन, फिर हर महीने प्रगति की जाँच, और कुछ काम न करे तो योजना में बदलाव",
      "केयर टीम, जो ज़रूरत पड़ने पर ख़ुद बात करती है",
      "अपने डॉक्टर से ब्लड टेस्ट दोबारा कराने की याद",
    ],
  },
  safety: {
    title: "आपकी सुरक्षा के लिए हमारे वादे",
    items: [
      "हर योजना, और उसमें हर बदलाव, आप तक पहुँचने से पहले डॉक्टर या रजिस्टर्ड डाइटीशियन से मंज़ूर होता है।",
      "साथी कभी आपकी दवाई नहीं बदलती, न शुरू करती है, न बंद। दवाई के सवाल आपके डॉक्टर के पास जाते हैं।",
      "साथी एक AI सहायक है, डॉक्टर या नर्स नहीं। ख़तरे के लक्षण बताने पर वह तुरंत 112 या आपके डॉक्टर को फ़ोन करने को कहती है, और हमारी केयर टीम को ख़बर करती है।",
      "आपकी जानकारी भारत में रखी जाती है और सिर्फ़ आपके प्रोग्राम के लिए इस्तेमाल होती है।",
    ],
  },
  form: {
    title: "प्रोग्राम से जुड़ें",
    lead: "लगभग 2 मिनट लगेंगे। इसके बाद साथी आपको WhatsApp पर मैसेज करेगी।",
    name: "आपका नाम",
    phone: "WhatsApp नंबर",
    phoneHint: "10 अंक, जैसे 98765 43210",
    language: "साथी किस भाषा में बात करे?",
    age: "आपकी उम्र (साल)",
    conditions: "डॉक्टर ने आपको कौन-सी बीमारी बताई है? जितनी लागू हों, सब पर टिक करें।",
    other: "कुछ और (लिखें)",
    report: "ताज़ा ब्लड रिपोर्ट (ज़रूरी नहीं)",
    reportHint: "फ़ोटो या PDF, 10 MB तक। HbA1c, शुगर, थायरॉइड या कोलेस्ट्रॉल की जाँच सबसे काम की है।",
    consent:
      "मैं सहमत हूँ कि Health Reset Path मेरी योजना बनाने के लिए मेरी यह जानकारी और रिपोर्ट सुरक्षित रखे, और साथी प्रोग्राम के बारे में मुझे WhatsApp पर मैसेज करे। इसे सिर्फ़ केयर टीम और मेरी योजना मंज़ूर करने वाले डॉक्टर देखेंगे। मैं कभी भी STOP भेजकर मैसेज बंद कर सकता/सकती हूँ, या DELETE भेजकर अपनी जानकारी मिटवा सकता/सकती हूँ।",
    submit: "प्रोग्राम से जुड़ें",
    sending: "भेजा जा रहा है…",
    uploading: "आपकी रिपोर्ट अपलोड हो रही है…",
    success: "धन्यवाद, {name} जी। साथी जल्द ही आपको WhatsApp पर मैसेज करेगी।",
    uploadFailed:
      "आपका नाम दर्ज हो गया, लेकिन रिपोर्ट अपलोड नहीं हुई। आप उसे बाद में WhatsApp पर साथी को भेज सकते हैं।",
    errors: {
      name: "अपना नाम लिखें।",
      phone: "10 अंकों का WhatsApp नंबर लिखें, जैसे 98765 43210।",
      age: "उम्र 18 से 100 के बीच लिखें।",
      conditions: "कम से कम एक पर टिक करें।",
      other: "लिखें कि डॉक्टर ने और कौन-सी बीमारी बताई है।",
      consent: "आगे बढ़ने के लिए सहमति वाले बॉक्स पर टिक करें।",
      file: "रिपोर्ट PDF या फ़ोटो होनी चाहिए, 10 MB तक।",
      server: "अभी भेजा नहीं जा सका। कृपया दोबारा कोशिश करें।",
      summary: "कुछ जवाब ठीक करने हैं। उन्हें नीचे दिखाया गया है।",
    },
  },
  footer:
    "Health Reset Path आपके डॉक्टर के इलाज में साथ देता है, उसकी जगह नहीं लेता। इमरजेंसी में 112 पर कॉल करें।",
};

const kn: Dict = {
  meta: {
    title: "Health Reset Path · ಮಧುಮೇಹ, ಥೈರಾಯ್ಡ್, BP ಮತ್ತು ತೂಕಕ್ಕೆ ಪ್ರತಿದಿನದ ಬೆಂಬಲ",
    description:
      "ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ಅನುಮೋದಿಸಿದ ನಿಮ್ಮದೇ ಆಹಾರ ಮತ್ತು ವ್ಯಾಯಾಮ ಯೋಜನೆ, ಮತ್ತು ಪ್ರತಿದಿನ ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ Health Reset Path ಆ್ಯಪ್‌ನಲ್ಲಿ ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ನಿಮ್ಮನ್ನು ವಿಚಾರಿಸುವ ನಿಮ್ಮ AI ಜೊತೆಗಾರ್ತಿ ಸಾಥಿ. 3, 6 ಅಥವಾ 12 ತಿಂಗಳ ಕಾರ್ಯಕ್ರಮಗಳು.",
  },
  saathi: "ಸಾಥಿ",
  saathiCaption: "ಸಾಥಿ, ನಿಮ್ಮ AI ಜೊತೆಗಾರ್ತಿ",
  cta: "ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮ ಆರಂಭಿಸಿ",
  login: "ಲಾಗ್ ಇನ್",
  sourceLabel: "ಮೂಲ",
  hero: {
    title: "ನಿಮ್ಮ ಆರೋಗ್ಯ ಯೋಜನೆ, ದಿನಕ್ಕೊಂದು ಹೆಜ್ಜೆ.",
    lead: "ಮಧುಮೇಹ, ಪ್ರಿ-ಡಯಾಬಿಟಿಸ್, ಥೈರಾಯ್ಡ್, ಅಧಿಕ ರಕ್ತದೊತ್ತಡ, ಹೆಚ್ಚಿನ ಕೊಲೆಸ್ಟ್ರಾಲ್, PCOS ಅಥವಾ ಹೆಚ್ಚಿನ ತೂಕದೊಂದಿಗೆ ಬದುಕುತ್ತಿರುವ ವಯಸ್ಕರಿಗಾಗಿ.",
    points: [
      "ನಿಮ್ಮದೇ ಆಹಾರ ಮತ್ತು ವ್ಯಾಯಾಮ ಯೋಜನೆಯನ್ನು ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ಅನುಮೋದಿಸುತ್ತಾರೆ.",
      "ನಂತರ ಸಾಥಿ ಪ್ರತಿದಿನ ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ Health Reset Path ಆ್ಯಪ್‌ನಲ್ಲಿ, ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ನಿಮ್ಮನ್ನು ವಿಚಾರಿಸುತ್ತಾಳೆ.",
    ],
    login: "ಈಗಾಗಲೇ ಸೇರಿದ್ದೀರಾ? ಲಾಗ್ ಇನ್ ಮಾಡಿ",
    noApp: "ಏನನ್ನೂ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಬೇಕಿಲ್ಲ. ಇದು ನಿಮ್ಮ ಫೋನ್‌ನ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ತೆರೆಯುತ್ತದೆ.",
    chatLabel: "ಸಾಥಿ ಜೊತೆಗಿನ ಒಂದು ಸಂಭಾಷಣೆಯ ಉದಾಹರಣೆ",
    chat: [
      { from: "saathi", text: "ನಮಸ್ಕಾರ ರಮೇಶ್ ಅವರೇ! ನಿನ್ನೆಯ ಯೋಜನೆಯಲ್ಲಿ ಮಧ್ಯಾಹ್ನದ ಊಟದ ನಂತರ 15 ನಿಮಿಷ ನಡಿಗೆ ಇತ್ತು. ಮಾಡಲು ಸಾಧ್ಯವಾಯಿತೇ?" },
      { from: "me", text: "ಇಲ್ಲ, ಅಂಗಡಿಯಲ್ಲಿ ತುಂಬಾ ಕೆಲಸ ಇತ್ತು." },
      { from: "saathi", text: "ಪರವಾಗಿಲ್ಲ, ಹಾಗೆ ಆಗುತ್ತದೆ. ಮಾರುಕಟ್ಟೆಯ ಒಳಗೇ 5 ನಿಮಿಷದ ಎರಡು ಸಣ್ಣ ನಡಿಗೆ ಆಗಬಹುದೇ? ಇದನ್ನು ನಿಮ್ಮ ಆರೈಕೆ ತಂಡಕ್ಕೂ ತಿಳಿಸುತ್ತೇನೆ." },
      { from: "me", text: "ಹೌದು, ಅದನ್ನು ಮಾಡಬಹುದು 👍" },
    ],
  },
  mets: {
    title: "ಮೆಟಬಾಲಿಕ್ ಸಿಂಡ್ರೋಮ್ ಎಂದರೇನು?",
    intro: [
      "ಮೆಟಬಾಲಿಕ್ ಸಿಂಡ್ರೋಮ್ ಒಂದೇ ಕಾಯಿಲೆ ಅಲ್ಲ. ಇದು ಸಾಮಾನ್ಯವಾಗಿ ಒಟ್ಟಿಗೆ ಬರುವ ಕೆಲವು ಆರೋಗ್ಯ ಅಪಾಯಗಳ ಗುಂಪು: ಸೊಂಟದ ಸುತ್ತ ಹೆಚ್ಚಿನ ಕೊಬ್ಬು, ಹೆಚ್ಚಿನ ರಕ್ತದ ಸಕ್ಕರೆ, ಅಧಿಕ ರಕ್ತದೊತ್ತಡ ಮತ್ತು ರಕ್ತದಲ್ಲಿನ ಕೊಬ್ಬಿನ (ಕೊಲೆಸ್ಟ್ರಾಲ್) ಏರುಪೇರು.",
      "ಈ ಅಪಾಯಗಳು ಇನ್ಸುಲಿನ್ ರೆಸಿಸ್ಟೆನ್ಸ್‌ಗೆ ಸಂಬಂಧಿಸಿವೆ, ಅಂದರೆ ದೇಹವು ತನ್ನದೇ ಇನ್ಸುಲಿನ್‌ಗೆ ಸರಿಯಾಗಿ ಸ್ಪಂದಿಸದಿರುವುದು. ಸೊಂಟದ ಸುತ್ತಲಿನ ಕೊಬ್ಬು ಇದರಲ್ಲಿ ದೊಡ್ಡ ಪಾತ್ರ ವಹಿಸುತ್ತದೆ.",
    ],
    parts: ["ಸೊಂಟದ ಸುತ್ತ ಹೆಚ್ಚಿನ ಕೊಬ್ಬು", "ಹೆಚ್ಚಿನ ರಕ್ತದ ಸಕ್ಕರೆ", "ಅಧಿಕ ರಕ್ತದೊತ್ತಡ", "ರಕ್ತದಲ್ಲಿನ ಕೊಬ್ಬಿನ ಏರುಪೇರು"],
    riskTitle: "ಇದು ಏಕೆ ಮುಖ್ಯ",
    risk: [
      { value: "ಸುಮಾರು 2 ಪಟ್ಟು", text: "ಮೆಟಬಾಲಿಕ್ ಸಿಂಡ್ರೋಮ್ ಇರುವವರಿಗೆ ಹೃದಯ ಕಾಯಿಲೆ ಬರುವ ಸಾಧ್ಯತೆ ಸುಮಾರು ಎರಡು ಪಟ್ಟು ಹೆಚ್ಚು." },
      { value: "3.5 ರಿಂದ 5 ಪಟ್ಟು", text: "ಅವರಿಗೆ ಟೈಪ್ 2 ಮಧುಮೇಹ ಬರುವ ಸಾಧ್ಯತೆ 3.5 ರಿಂದ 5 ಪಟ್ಟು ಹೆಚ್ಚು." },
    ],
    checkTitle: "ವೈದ್ಯರು ಇದನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸುತ್ತಾರೆ",
    checkLead:
      "ಇದು ಇಂಟರ್‌ನ್ಯಾಷನಲ್ ಡಯಾಬಿಟಿಸ್ ಫೆಡರೇಶನ್ (IDF, 2005) ವ್ಯಾಖ್ಯಾನ. TRIMS ಅಧ್ಯಯನದಲ್ಲಿ ಇದನ್ನೇ ಬಳಸಲಾಗಿದೆ. ಸೊಂಟದ ಅಳತೆಗಳು ದಕ್ಷಿಣ ಏಷ್ಯಾದವರಿಗೆ ಅನ್ವಯಿಸುವಂಥವು.",
    essentialLabel: "ಇದು ಕಡ್ಡಾಯ",
    essential: "ಸೊಂಟದ ಸುತ್ತಳತೆ: ಪುರುಷರಿಗೆ 90 ಸೆಂ.ಮೀ. ಅಥವಾ ಹೆಚ್ಚು, ಮಹಿಳೆಯರಿಗೆ 80 ಸೆಂ.ಮೀ. ಅಥವಾ ಹೆಚ್ಚು",
    plusLabel: "ಜೊತೆಗೆ ಇವುಗಳಲ್ಲಿ ಯಾವುದಾದರೂ 2",
    plus: [
      "ಟ್ರೈಗ್ಲಿಸರೈಡ್ 150 mg/dL ಅಥವಾ ಹೆಚ್ಚು, ಅಥವಾ ಅದಕ್ಕೆ ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದರೆ",
      "HDL (“ಒಳ್ಳೆಯ”) ಕೊಲೆಸ್ಟ್ರಾಲ್ ಪುರುಷರಲ್ಲಿ 40 mg/dL ಗಿಂತ ಕಡಿಮೆ ಅಥವಾ ಮಹಿಳೆಯರಲ್ಲಿ 50 mg/dL ಗಿಂತ ಕಡಿಮೆ, ಅಥವಾ ಅದಕ್ಕೆ ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದರೆ",
      "ರಕ್ತದೊತ್ತಡ 130/85 ಅಥವಾ ಹೆಚ್ಚು, ಅಥವಾ ಅಧಿಕ ರಕ್ತದೊತ್ತಡಕ್ಕೆ ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದರೆ",
      "ಖಾಲಿ ಹೊಟ್ಟೆಯ ಸಕ್ಕರೆ (ಫಾಸ್ಟಿಂಗ್ ಗ್ಲೂಕೋಸ್) 100 mg/dL ಅಥವಾ ಹೆಚ್ಚು",
    ],
    note: "ಇದು ನಿಮ್ಮ ವೈದ್ಯರೊಂದಿಗೆ ಚರ್ಚಿಸಲು ಮಾತ್ರ. ಇದು ರೋಗನಿರ್ಣಯ ಅಲ್ಲ.",
    indiaTitle: "ಭಾರತದಲ್ಲಿ",
    india: [
      { value: "10.1 ಕೋಟಿ", text: "ಭಾರತದಲ್ಲಿ 10.1 ಕೋಟಿ (101 ಮಿಲಿಯನ್) ಜನರಿಗೆ ಮಧುಮೇಹ ಇದೆ ಎಂದು ಅಂದಾಜಿಸಲಾಗಿದೆ." },
      { value: "13.6 ಕೋಟಿ", text: "13.6 ಕೋಟಿ (136 ಮಿಲಿಯನ್) ಜನರಿಗೆ ಪ್ರಿ-ಡಯಾಬಿಟಿಸ್ ಇದೆ ಎಂದು ಅಂದಾಜಿಸಲಾಗಿದೆ." },
    ],
  },
  steps: {
    title: "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
    items: [
      {
        title: "ನಿಮ್ಮ ಆರೋಗ್ಯದ ಬಗ್ಗೆ ತಿಳಿಸಿ",
        body: "ಸುಮಾರು 10 ನಿಮಿಷದಲ್ಲಿ ನಿಮ್ಮ ಆರೋಗ್ಯ, ಔಷಧಿಗಳು, ರಕ್ತ ಪರೀಕ್ಷೆಯ ವರದಿಗಳು (ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಅಂಕಿಗಳನ್ನು ಬರೆಯಿರಿ) ಮತ್ತು ನಿಮ್ಮ ದಿನಚರಿಯ ಬಗ್ಗೆ ತಿಳಿಸಿ.",
      },
      {
        title: "ವೈದ್ಯರು ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ಅನುಮೋದಿಸುತ್ತಾರೆ",
        body: "ನಮ್ಮ AI ಪ್ಲಾನರ್ ನಿಮ್ಮ ದಿನಚರಿ, ಆಹಾರ ಮತ್ತು ಸಂಸ್ಕೃತಿಗೆ ತಕ್ಕಂತೆ ಆಹಾರ ಮತ್ತು ವ್ಯಾಯಾಮ ಯೋಜನೆಯ ಕರಡು ತಯಾರಿಸುತ್ತದೆ. ನೀವು ನೋಡುವ ಮೊದಲು ವೈದ್ಯರು ಅಥವಾ ನೋಂದಾಯಿತ ಆಹಾರ ತಜ್ಞರು ಅದನ್ನು ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸುತ್ತಾರೆ.",
      },
      {
        title: "ಸಾಥಿ ಪ್ರತಿದಿನ ವಿಚಾರಿಸುತ್ತಾಳೆ",
        body: "ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ Health Reset Path ಆ್ಯಪ್‌ನಲ್ಲಿ, ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ. ಇಂದಿನ ಯೋಜನೆ ಪಾಲಿಸಿದಿರಾ? ಏನಾದರೂ ತೊಂದರೆ ಆಯಿತೇ? ಊಟದ ಫೋಟೋ ಕಳುಹಿಸಿ ಅಥವಾ ಒಂದೇ ಟ್ಯಾಪ್‌ನಲ್ಲಿ ಉತ್ತರಿಸಿ.",
      },
      {
        title: "ಕಾರಣ ತಿಳಿದು ಯೋಜನೆ ಬದಲಿಸುತ್ತೇವೆ",
        body: "ಏನಾದರೂ ಸರಿಹೋಗದಿದ್ದರೆ (ಸಮಯ, ರುಚಿ, ಖರ್ಚು, ಮನೆಯವರ ಊಟ, ಪ್ರಯಾಣ), ಸಾಥಿ ಕಾರಣ ಕೇಳುತ್ತಾಳೆ ಮತ್ತು ಆರೈಕೆ ತಂಡ ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ಬದಲಿಸುತ್ತದೆ. ಪ್ರತಿ ಬದಲಾವಣೆಯನ್ನು ವೈದ್ಯರು ಅನುಮೋದಿಸುತ್ತಾರೆ. 7, 15 ಮತ್ತು 30ನೇ ದಿನ, ನಂತರ ಪ್ರತಿ ತಿಂಗಳು ಪ್ರಗತಿ ಪರಿಶೀಲನೆ.",
      },
    ],
    loop: "ಈ ಎರಡು ಹಂತಗಳು ನಿಮ್ಮ ಇಡೀ ಕಾರ್ಯಕ್ರಮದುದ್ದಕ್ಕೂ ಮುಂದುವರಿಯುತ್ತವೆ.",
  },
  why: {
    title: "ಪ್ರತಿದಿನದ ಬೆಂಬಲ ಏಕೆ ಮುಖ್ಯ",
    lead: "ಏನು ಮಾಡಬೇಕು ಎಂದು ತಿಳಿಯುವುದು ಸುಲಭ. ಅದನ್ನು ಪ್ರತಿದಿನ ಮಾಡುವುದು ಎಲ್ಲರಿಗೂ ಕಷ್ಟ.",
    facts: [
      {
        title: "ಚಿಕಿತ್ಸೆ ಪಾಲಿಸುವುದು ಕಷ್ಟ",
        body: "ಅಭಿವೃದ್ಧಿ ಹೊಂದಿದ ದೇಶಗಳಲ್ಲಿ ದೀರ್ಘಕಾಲದ ಕಾಯಿಲೆ ಇರುವವರಲ್ಲಿ ಸುಮಾರು 50% ಜನ ಮಾತ್ರ ತಮ್ಮ ಚಿಕಿತ್ಸೆಯನ್ನು ಸರಿಯಾಗಿ ಪಾಲಿಸುತ್ತಾರೆ. ಅಭಿವೃದ್ಧಿಶೀಲ ದೇಶಗಳಲ್ಲಿ ಇದು ಇನ್ನೂ ಕಡಿಮೆ.",
        source: "who",
      },
      {
        title: "ಏಕಮುಖ ಜ್ಞಾಪನೆಗಳು ಸಾಕಾಗುವುದಿಲ್ಲ",
        body: "ಭಾರತ ಮತ್ತು ಬ್ರಿಟನ್‌ನಲ್ಲಿ ಪ್ರಿ-ಡಯಾಬಿಟಿಸ್ ಇರುವ 2,062 ಜನರ ಮೇಲೆ ನಡೆದ ಒಂದು ದೊಡ್ಡ ಅಧ್ಯಯನದಲ್ಲಿ, 2 ವರ್ಷ ಕಳುಹಿಸಿದ ಏಕಮುಖ SMS ಸಂದೇಶಗಳಿಂದ ಗಮನಾರ್ಹ ಪ್ರಯೋಜನ ಕಂಡುಬರಲಿಲ್ಲ.",
        source: "nanditha",
      },
    ],
    answerTitle: "ಅದಕ್ಕೇ ಸಾಥಿಯನ್ನು ಬೇರೆ ರೀತಿಯಲ್ಲಿ ರೂಪಿಸಲಾಗಿದೆ",
    answer: [
      "ಎರಡೂ ಕಡೆಯ ಮಾತುಕತೆ: ಅವಳು ಕೇಳುತ್ತಾಳೆ, ಆಲಿಸುತ್ತಾಳೆ, ಉತ್ತರಿಸುತ್ತಾಳೆ.",
      "ನಿಮಗಾಗಿಯೇ: ನಿಮ್ಮದೇ ಯೋಜನೆಯ ಬಗ್ಗೆ, ಸಾಮಾನ್ಯ ಸಲಹೆಗಳಲ್ಲ.",
      "ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ: ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್.",
      "ನಿಜವಾದ ಜನರ ಬೆಂಬಲ: ಅಗತ್ಯವಿದ್ದಾಗ ಆರೈಕೆ ತಂಡ ಮುಂದೆ ಬರುತ್ತದೆ.",
    ],
    trims:
      "TRIMS ಅಧ್ಯಯನದಲ್ಲಿ ಜನರು ತಮ್ಮದೇ ಅಪಾಯವನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುವುದನ್ನು ಮೆಚ್ಚಿದರು, ಮತ್ತು ಪ್ರತಿಯೊಬ್ಬರೂ ಸಾಧ್ಯವಾದ ಗುರಿಗಳೊಂದಿಗೆ ತಮ್ಮದೇ ಯೋಜನೆ ಮಾಡಿಕೊಂಡರು. ಸಾಥಿಯೂ ಹಾಗೆಯೇ ಕೆಲಸ ಮಾಡುತ್ತಾಳೆ: ಮುಕ್ತ ಪ್ರಶ್ನೆಗಳು, ನಿಮ್ಮದೇ ಗುರಿಗಳು, ಉಪದೇಶ ಇಲ್ಲ.",
  },
  goals: {
    title: "ಕಾರ್ಯಕ್ರಮದಲ್ಲಿ ನೀವು ಯಾವುದರ ಮೇಲೆ ಕೆಲಸ ಮಾಡುತ್ತೀರಿ",
    lead: "ಈ ಗುರಿಗಳು TRIMS ನಿಂದ ಬಂದಿವೆ. ಅದು ಮೆಟಬಾಲಿಕ್ ಸಿಂಡ್ರೋಮ್ ಇರುವವರಿಗಾಗಿ ರೂಪಿಸಿದ ಒಂದು ಸಂಶೋಧನಾ ಕಾರ್ಯಕ್ರಮ. ಇವುಗಳನ್ನು ನಿಧಾನವಾಗಿ ರೂಢಿಸಿಕೊಳ್ಳಿ. ಎಲ್ಲವನ್ನೂ ಒಮ್ಮೆಲೇ ಮಾಡಬೇಕಿಲ್ಲ.",
    items: [
      {
        title: "ಹೆಚ್ಚು ಚಟುವಟಿಕೆ",
        body: "ನಿಧಾನವಾಗಿ ಹೆಚ್ಚಿಸಿ. TRIMS ನ ಗುರಿ: ದಿನಕ್ಕೆ 45 ನಿಮಿಷ ಬಿರುಸಿನ ನಡಿಗೆಯಂತಹ ಮಧ್ಯಮ ಚಟುವಟಿಕೆ, ಅಥವಾ ಸುಮಾರು 4,500 ಹೆಚ್ಚುವರಿ ಹೆಜ್ಜೆಗಳು.",
      },
      {
        title: "ನಿಧಾನವಾಗಿ ತೂಕ ಇಳಿಕೆ",
        body: "ತೂಕ ಹೆಚ್ಚಿದ್ದರೆ, ಸ್ವಲ್ಪ ಕಡಿಮೆ ತಿಂದು ಮತ್ತು ಹೆಚ್ಚು ಚಲಿಸಿ, ಕಾಲಕ್ರಮೇಣ ನಿಮ್ಮ ತೂಕದ 5 ರಿಂದ 10% ಇಳಿಸುವ ಗುರಿ. ಕ್ರ್ಯಾಶ್ ಡಯಟ್ ಇಲ್ಲ.",
      },
      { title: "ಹೆಚ್ಚು ನಾರಿನಂಶ", body: "ಇಡೀ ಧಾನ್ಯಗಳು, ಬೇಳೆ-ಕಾಳುಗಳು, ತರಕಾರಿ ಮತ್ತು ಹಣ್ಣುಗಳು." },
      { title: "ಕಡಿಮೆ ಸ್ಯಾಚುರೇಟೆಡ್ ಕೊಬ್ಬು", body: "ತುಪ್ಪ, ಬೆಣ್ಣೆ, ವನಸ್ಪತಿ ಮತ್ತು ಕರಿದ ತಿಂಡಿಗಳು ಕಡಿಮೆ." },
      { title: "ಕಡಿಮೆ ಉಪ್ಪು", body: "ಉಪ್ಪಿನಕಾಯಿ, ಹಪ್ಪಳ, ಖಾರದ ತಿಂಡಿಗಳು ಮತ್ತು ಮೇಲಿನಿಂದ ಹಾಕುವ ಉಪ್ಪು ಕಡಿಮೆ." },
      { title: "ಸ್ವಲ್ಪ ಒಮೆಗಾ-3", body: "ಮೀನು ತಿನ್ನುವವರಿಗೆ ಮೀನು. ಸಸ್ಯಾಹಾರಿಗಳಿಗೆ ಅಗಸೆ ಬೀಜ ಅಥವಾ ಅಕ್ರೋಟ್ (ವಾಲ್‌ನಟ್)." },
      { title: "ಧೂಮಪಾನ ಬಿಡಿ", body: "ನೀವು ಸಿಗರೇಟ್ ಅಥವಾ ಬೀಡಿ ಸೇದುತ್ತಿದ್ದರೆ, ವೈದ್ಯರ ಸಹಾಯದಿಂದ ಬಿಡಲು ಯೋಜನೆ ಮಾಡಿ." },
    ],
    own: "ನಿಮಗೆ ಸಾಧ್ಯವಾಗುವ ಗುರಿಗಳನ್ನು ನೀವೇ ನಿರ್ಧರಿಸುತ್ತೀರಿ. ಅವುಗಳನ್ನು ಪಾಲಿಸಲು ಸಾಥಿ ಸಹಾಯ ಮಾಡುತ್ತಾಳೆ.",
  },
  who: {
    title: "ಇವುಗಳೊಂದಿಗೆ ಬದುಕುತ್ತಿರುವ ವಯಸ್ಕರಿಗಾಗಿ",
    note: "ವಿಶೇಷವಾಗಿ ನಿಮಗೆ ಇವುಗಳಲ್ಲಿ ಒಂದಕ್ಕಿಂತ ಹೆಚ್ಚು ಸಮಸ್ಯೆಗಳಿದ್ದರೆ, ಮತ್ತು ಆಹಾರದ ಸಲಹೆಯನ್ನು ಪ್ರತಿದಿನ ಪಾಲಿಸುವುದು ಕಷ್ಟವಾಗಿದ್ದರೆ.",
    programme: "ಕಾರ್ಯಕ್ರಮ 3, 6 ಅಥವಾ 12 ತಿಂಗಳು ನಡೆಯುತ್ತದೆ.",
    programmeLink: "ಮೂರೂ ಕಾರ್ಯಕ್ರಮಗಳನ್ನು ನೋಡಿ",
  },
  conditions: {
    type2_diabetes: "ಟೈಪ್ 2 ಮಧುಮೇಹ",
    prediabetes: "ಪ್ರಿ-ಡಯಾಬಿಟಿಸ್",
    obesity: "ಸ್ಥೂಲಕಾಯ ಅಥವಾ ಹೆಚ್ಚಿನ ತೂಕ",
    thyroid: "ಥೈರಾಯ್ಡ್",
    high_bp: "ಅಧಿಕ ರಕ್ತದೊತ್ತಡ",
    high_cholesterol: "ಹೆಚ್ಚಿನ ಕೊಲೆಸ್ಟ್ರಾಲ್",
    pcos: "PCOS",
    other: "ಬೇರೆ ಏನಾದರೂ",
  },
  programmes: {
    title: "ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮ ಆಯ್ಕೆಮಾಡಿ",
    lead: "ಪ್ರತಿ ಕಾರ್ಯಕ್ರಮದಲ್ಲೂ ಒಂದೇ ರೀತಿಯ ಆರೈಕೆ ಸಿಗುತ್ತದೆ. ದೀರ್ಘ ಕಾರ್ಯಕ್ರಮದಲ್ಲಿ ಹೊಸ ಅಭ್ಯಾಸಗಳು ಗಟ್ಟಿಯಾಗಲು ಹೆಚ್ಚು ಸಮಯ ಸಿಗುತ್ತದೆ.",
    recommended: "ಹೆಚ್ಚಿನವರಿಗೆ ನಮ್ಮ ಶಿಫಾರಸು",
    plans: [
      {
        label: "3 ತಿಂಗಳು",
        title: "ಅಭ್ಯಾಸಗಳನ್ನು ರೂಪಿಸಿ",
        body: "ಉತ್ತಮ ಆರಂಭ: ಕೆಲವು ದಿನನಿತ್ಯದ ಅಭ್ಯಾಸಗಳನ್ನು ರೂಢಿಸಿಕೊಳ್ಳಿ ಮತ್ತು ಕಾರ್ಯಕ್ರಮ ನಿಮ್ಮ ಜೀವನಕ್ಕೆ ಹೇಗೆ ಹೊಂದುತ್ತದೆ ಎಂದು ನೋಡಿ.",
        button: "3 ತಿಂಗಳು ಆಯ್ಕೆಮಾಡಿ",
      },
      {
        label: "6 ತಿಂಗಳು",
        title: "ಅಭ್ಯಾಸಗಳನ್ನು ಗಟ್ಟಿಗೊಳಿಸಿ",
        body: "ಅಭ್ಯಾಸಗಳು ದಿನಚರಿಯಾಗಲು ಸಮಯ, ಮತ್ತು ಕನಿಷ್ಠ ಒಮ್ಮೆ HbA1c ಪರೀಕ್ಷೆ ಮತ್ತೆ ಮಾಡಿಸಲು ಸಮಯ. ಈ ಪರೀಕ್ಷೆ ಸುಮಾರು 3 ತಿಂಗಳ ಸಕ್ಕರೆ ಮಟ್ಟವನ್ನು ತೋರಿಸುತ್ತದೆ.",
        button: "6 ತಿಂಗಳು ಆಯ್ಕೆಮಾಡಿ",
      },
      {
        label: "12 ತಿಂಗಳು",
        title: "ದೀರ್ಘಕಾಲದ ಬೆಂಬಲ",
        body: "ಹಬ್ಬಗಳು, ಪ್ರಯಾಣ ಮತ್ತು ಬದಲಾಗುವ ಋತುಗಳ ನಡುವೆಯೂ ಇಡೀ ವರ್ಷದ ಬೆಂಬಲ. ಒಂದಕ್ಕಿಂತ ಹೆಚ್ಚು ಸಮಸ್ಯೆಗಳಿದ್ದರೆ ಉತ್ತಮ ಆಯ್ಕೆ.",
        button: "12 ತಿಂಗಳು ಆಯ್ಕೆಮಾಡಿ",
      },
    ],
    includesTitle: "ಪ್ರತಿ ಕಾರ್ಯಕ್ರಮದಲ್ಲೂ ಇರುವುದು",
    includes: [
      "ನಿಮ್ಮದೇ ಯೋಜನೆ: AI ಕರಡು ತಯಾರಿಸುತ್ತದೆ, ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ಅನುಮೋದಿಸುತ್ತಾರೆ",
      "ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸಾಥಿಯೊಂದಿಗೆ ಪ್ರತಿದಿನದ ಮಾತುಕತೆ",
      "7, 15 ಮತ್ತು 30ನೇ ದಿನ, ನಂತರ ಪ್ರತಿ ತಿಂಗಳು ಪ್ರಗತಿ ಪರಿಶೀಲನೆ, ಮತ್ತು ಏನಾದರೂ ಸರಿಹೋಗದಿದ್ದರೆ ಯೋಜನೆಯಲ್ಲಿ ಬದಲಾವಣೆ",
      "ನಿಮಗೆ ಒಬ್ಬ ವ್ಯಕ್ತಿಯ ಅಗತ್ಯವಿದ್ದಾಗ ಮುಂದೆ ಬರುವ ಆರೈಕೆ ತಂಡ",
      "ನಿಮ್ಮ ವೈದ್ಯರೊಂದಿಗೆ ರಕ್ತ ಪರೀಕ್ಷೆಗಳನ್ನು ಮತ್ತೆ ಮಾಡಿಸಲು ನೆನಪು",
    ],
  },
  safety: {
    title: "ನಿಮ್ಮ ಸುರಕ್ಷತೆಗಾಗಿ ನಮ್ಮ ಭರವಸೆಗಳು",
    items: [
      "ಪ್ರತಿ ಯೋಜನೆಯೂ, ಅದರ ಪ್ರತಿ ಬದಲಾವಣೆಯೂ, ನಿಮಗೆ ತಲುಪುವ ಮೊದಲು ವೈದ್ಯರು ಅಥವಾ ನೋಂದಾಯಿತ ಆಹಾರ ತಜ್ಞರಿಂದ ಅನುಮೋದನೆ ಪಡೆಯುತ್ತದೆ.",
      "ಸಾಥಿ ನಿಮ್ಮ ಔಷಧಿಗಳನ್ನು ಎಂದಿಗೂ ಬದಲಿಸುವುದಿಲ್ಲ, ಆರಂಭಿಸುವುದಿಲ್ಲ ಅಥವಾ ನಿಲ್ಲಿಸುವುದಿಲ್ಲ. ಔಷಧಿಯ ಪ್ರಶ್ನೆಗಳು ನಿಮ್ಮ ವೈದ್ಯರಿಗೆ ಹೋಗುತ್ತವೆ.",
      "ಸಾಥಿ ಒಬ್ಬ AI ಜೊತೆಗಾರ್ತಿ, ವೈದ್ಯರು ಅಥವಾ ನರ್ಸ್ ಅಲ್ಲ. ಅಪಾಯದ ಲಕ್ಷಣಗಳನ್ನು ನೀವು ಹೇಳಿದರೆ, ತಕ್ಷಣ 112 ಅಥವಾ ನಿಮ್ಮ ವೈದ್ಯರಿಗೆ ಕರೆ ಮಾಡಲು ಹೇಳುತ್ತಾಳೆ ಮತ್ತು ನಮ್ಮ ಆರೈಕೆ ತಂಡಕ್ಕೆ ತಿಳಿಸುತ್ತಾಳೆ.",
      "ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ಭಾರತದಲ್ಲೇ ಇಡಲಾಗುತ್ತದೆ ಮತ್ತು ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮಕ್ಕೆ ಮಾತ್ರ ಬಳಸಲಾಗುತ್ತದೆ.",
    ],
  },
  form: {
    title: "ಕಾರ್ಯಕ್ರಮಕ್ಕೆ ಸೇರಿ",
    lead: "ಸುಮಾರು 2 ನಿಮಿಷ ಸಾಕು. ನಂತರ ಸಾಥಿ ನಿಮಗೆ WhatsApp ನಲ್ಲಿ ಸಂದೇಶ ಕಳುಹಿಸುತ್ತಾಳೆ.",
    name: "ನಿಮ್ಮ ಹೆಸರು",
    phone: "WhatsApp ಸಂಖ್ಯೆ",
    phoneHint: "10 ಅಂಕಿಗಳು, ಉದಾ. 98765 43210",
    language: "ಸಾಥಿ ಯಾವ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಲಿ?",
    age: "ನಿಮ್ಮ ವಯಸ್ಸು (ವರ್ಷ)",
    conditions: "ವೈದ್ಯರು ನಿಮಗೆ ಯಾವ ಸಮಸ್ಯೆ ಇದೆ ಎಂದು ಹೇಳಿದ್ದಾರೆ? ಅನ್ವಯಿಸುವ ಎಲ್ಲವನ್ನೂ ಟಿಕ್ ಮಾಡಿ.",
    other: "ಬೇರೆ ಏನಾದರೂ (ಬರೆಯಿರಿ)",
    report: "ಇತ್ತೀಚಿನ ರಕ್ತ ಪರೀಕ್ಷೆಯ ವರದಿ (ಐಚ್ಛಿಕ)",
    reportHint: "ಫೋಟೋ ಅಥವಾ PDF, 10 MB ವರೆಗೆ. HbA1c, ಸಕ್ಕರೆ, ಥೈರಾಯ್ಡ್ ಅಥವಾ ಕೊಲೆಸ್ಟ್ರಾಲ್ ಪರೀಕ್ಷೆಗಳು ಹೆಚ್ಚು ಉಪಯುಕ್ತ.",
    consent:
      "ನನ್ನ ಯೋಜನೆಯನ್ನು ತಯಾರಿಸಲು Health Reset Path ನನ್ನ ಈ ಮಾಹಿತಿ ಮತ್ತು ವರದಿಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇಟ್ಟುಕೊಳ್ಳಲು, ಮತ್ತು ಸಾಥಿ ಕಾರ್ಯಕ್ರಮದ ಬಗ್ಗೆ ನನಗೆ WhatsApp ನಲ್ಲಿ ಸಂದೇಶ ಕಳುಹಿಸಲು ನಾನು ಒಪ್ಪುತ್ತೇನೆ. ಇದನ್ನು ಆರೈಕೆ ತಂಡ ಮತ್ತು ನನ್ನ ಯೋಜನೆಯನ್ನು ಅನುಮೋದಿಸುವ ವೈದ್ಯರು ಮಾತ್ರ ನೋಡುತ್ತಾರೆ. STOP ಎಂದು ಕಳುಹಿಸಿ ಯಾವಾಗ ಬೇಕಾದರೂ ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಬಹುದು, ಅಥವಾ DELETE ಎಂದು ಕಳುಹಿಸಿ ನನ್ನ ಮಾಹಿತಿಯನ್ನು ಅಳಿಸಲು ಕೇಳಬಹುದು.",
    submit: "ಕಾರ್ಯಕ್ರಮಕ್ಕೆ ಸೇರಿ",
    sending: "ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…",
    uploading: "ನಿಮ್ಮ ವರದಿ ಅಪ್‌ಲೋಡ್ ಆಗುತ್ತಿದೆ…",
    success: "ಧನ್ಯವಾದಗಳು, {name}. ಸಾಥಿ ಶೀಘ್ರದಲ್ಲೇ ನಿಮಗೆ WhatsApp ನಲ್ಲಿ ಸಂದೇಶ ಕಳುಹಿಸುತ್ತಾಳೆ.",
    uploadFailed:
      "ನೀವು ಸೇರಿದ್ದೀರಿ, ಆದರೆ ವರದಿ ಅಪ್‌ಲೋಡ್ ಆಗಲಿಲ್ಲ. ಅದನ್ನು ನಂತರ WhatsApp ನಲ್ಲಿ ಸಾಥಿಗೆ ಕಳುಹಿಸಬಹುದು.",
    errors: {
      name: "ನಿಮ್ಮ ಹೆಸರು ಬರೆಯಿರಿ.",
      phone: "10 ಅಂಕಿಗಳ WhatsApp ಸಂಖ್ಯೆ ಬರೆಯಿರಿ, ಉದಾ. 98765 43210.",
      age: "18 ರಿಂದ 100 ರ ನಡುವಿನ ವಯಸ್ಸು ಬರೆಯಿರಿ.",
      conditions: "ಕನಿಷ್ಠ ಒಂದನ್ನು ಟಿಕ್ ಮಾಡಿ.",
      other: "ವೈದ್ಯರು ಬೇರೆ ಯಾವ ಸಮಸ್ಯೆ ಹೇಳಿದ್ದಾರೆ ಎಂದು ಬರೆಯಿರಿ.",
      consent: "ಮುಂದುವರಿಯಲು ಒಪ್ಪಿಗೆಯ ಬಾಕ್ಸ್ ಟಿಕ್ ಮಾಡಿ.",
      file: "ವರದಿ PDF ಅಥವಾ ಫೋಟೋ ಆಗಿರಬೇಕು, 10 MB ವರೆಗೆ.",
      server: "ಈಗ ಕಳುಹಿಸಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      summary: "ಕೆಲವು ಉತ್ತರಗಳನ್ನು ಸರಿಪಡಿಸಬೇಕು. ಅವುಗಳನ್ನು ಕೆಳಗೆ ಗುರುತಿಸಲಾಗಿದೆ.",
    },
  },
  footer:
    "Health Reset Path ನಿಮ್ಮ ವೈದ್ಯರ ಚಿಕಿತ್ಸೆಗೆ ಬೆಂಬಲ ನೀಡುತ್ತದೆ, ಅದರ ಬದಲಿಯಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.",
};

export const DICTS: Record<Lang, Dict> = { hi, en, kn };

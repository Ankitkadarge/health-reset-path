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
export const CONSENT_VERSION = "v2-2026-12-20";

type Bubble = { from: "saathi" | "me"; text: string };

export type Dict = {
  meta: { title: string; description: string };
  saathi: string;
  saathiCaption: string;
  cta: string;
  hero: { title: string; lead: string; noApp: string; chatLabel: string; chat: Bubble[] };
  steps: { title: string; items: { title: string; body: string }[] };
  who: { title: string; note: string; programme: string };
  conditions: Record<Condition, string>;
  safety: { title: string; items: string[] };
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
    title: "Reset Your Health · Daily support for diabetes, thyroid and weight",
    description:
      "A clinician-approved diet and activity plan, and Saathi checking in with you on WhatsApp every day in Hindi, Kannada or English.",
  },
  saathi: "Saathi",
  saathiCaption: "Saathi, your AI companion",
  cta: "Join the programme",
  hero: {
    title: "Follow your health plan, one day at a time.",
    lead:
      "For adults living with diabetes, thyroid problems, high blood pressure, high cholesterol, PCOS or extra weight. A clinician approves your diet and activity plan. Saathi checks in with you on WhatsApp every day, in your language.",
    noApp: "No app to download.",
    chatLabel: "An example conversation with Saathi",
    chat: [
      { from: "saathi", text: "Good morning, Ramesh ji. Did you take your morning medicine as your doctor prescribed?" },
      { from: "me", text: "Yes, I took it. Had 2 rotis and sabzi for breakfast." },
      { from: "saathi", text: "Well done. Today's plan has a 15-minute walk after lunch. Shall I remind you at 2 pm?" },
      { from: "me", text: "Yes 👍" },
    ],
  },
  steps: {
    title: "How it works",
    items: [
      {
        title: "Tell us about yourself",
        body: "Fill in the short form below. You can add a photo or PDF of your latest blood report.",
      },
      {
        title: "A clinician approves your plan",
        body: "We draft a diet and activity plan from your history and reports. A doctor or registered dietitian checks and approves it before you see it.",
      },
      {
        title: "Saathi is with you every day",
        body: "Saathi messages you on WhatsApp in Hindi, Kannada or English. Send a meal photo or a quick reply. When you need a person, someone from our team steps in.",
      },
    ],
  },
  who: {
    title: "Made for adults living with",
    note: "Especially if you have more than one of these, and following diet advice every day has been hard.",
    programme: "Programmes run for 3, 6 or 12 months. We will help you choose on WhatsApp.",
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
  safety: {
    title: "What Saathi will and won't do",
    items: [
      "Every plan is approved by a doctor or dietitian before it reaches you.",
      "Saathi never changes, starts or stops your medicines. Medicine questions go to your doctor.",
      "Saathi is a companion, not a doctor. In an emergency, call 112.",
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
      "I agree that Reset Your Health can keep these details and my report safely to prepare my plan, and that Saathi can message me on WhatsApp about the programme. Only the care team and the clinician who approves my plan will see them. I can stop messages at any time by sending STOP, or ask for my data to be deleted by sending DELETE.",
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
    "Reset Your Health supports your doctor's care. It does not replace it. In an emergency, call 112.",
};

const hi: Dict = {
  meta: {
    title: "Reset Your Health · डायबिटीज़, थायरॉइड और वज़न के लिए रोज़ का साथ",
    description:
      "डॉक्टर से मंज़ूर डाइट और व्यायाम योजना, और साथी जो हर दिन WhatsApp पर हिन्दी, कन्नड़ या अंग्रेज़ी में आपका हाल पूछती है।",
  },
  saathi: "साथी",
  saathiCaption: "साथी, आपकी AI सहायक",
  cta: "प्रोग्राम से जुड़ें",
  hero: {
    title: "अपनी सेहत की योजना, रोज़ एक-एक कदम।",
    lead:
      "डायबिटीज़, थायरॉइड, हाई ब्लड प्रेशर, हाई कोलेस्ट्रॉल, PCOS या बढ़े वज़न के साथ जी रहे वयस्कों के लिए। आपकी डाइट और व्यायाम योजना को डॉक्टर मंज़ूरी देते हैं। साथी हर दिन WhatsApp पर आपकी भाषा में आपका हाल पूछती है।",
    noApp: "कोई ऐप डाउनलोड नहीं करना।",
    chatLabel: "साथी के साथ बातचीत का एक उदाहरण",
    chat: [
      { from: "saathi", text: "सुप्रभात रमेश जी! क्या आपने सुबह की दवाई डॉक्टर के बताए अनुसार ले ली?" },
      { from: "me", text: "हाँ, ले ली। नाश्ते में 2 रोटी और सब्ज़ी खाई।" },
      { from: "saathi", text: "बहुत बढ़िया! आज की योजना में दोपहर के खाने के बाद 15 मिनट टहलना है। 2 बजे याद दिला दूँ?" },
      { from: "me", text: "हाँ 👍" },
    ],
  },
  steps: {
    title: "यह कैसे काम करता है",
    items: [
      {
        title: "अपने बारे में बताइए",
        body: "नीचे वाला छोटा फ़ॉर्म भरें। चाहें तो अपनी ताज़ा ब्लड रिपोर्ट की फ़ोटो या PDF भी जोड़ें।",
      },
      {
        title: "डॉक्टर आपकी योजना मंज़ूर करते हैं",
        body: "आपकी बीमारी की हिस्ट्री और रिपोर्ट के आधार पर हम डाइट और व्यायाम की योजना बनाते हैं। आप तक पहुँचने से पहले डॉक्टर या रजिस्टर्ड डाइटीशियन उसे जाँचकर मंज़ूर करते हैं।",
      },
      {
        title: "साथी हर दिन आपके साथ",
        body: "साथी आपको WhatsApp पर हिन्दी, कन्नड़ या अंग्रेज़ी में मैसेज करती है। खाने की फ़ोटो या छोटा-सा जवाब भेजिए। जब आपको किसी इंसान की ज़रूरत हो, हमारी टीम का कोई सदस्य खुद बात करता है।",
      },
    ],
  },
  who: {
    title: "इनके साथ जी रहे वयस्कों के लिए",
    note: "ख़ासकर अगर आपको इनमें से एक से ज़्यादा परेशानियाँ हैं, और डाइट की सलाह रोज़ निभाना मुश्किल रहा है।",
    programme: "प्रोग्राम 3, 6 या 12 महीने का होता है। सही अवधि चुनने में हम WhatsApp पर आपकी मदद करेंगे।",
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
  safety: {
    title: "साथी क्या करेगी, और क्या नहीं",
    items: [
      "हर योजना आप तक पहुँचने से पहले डॉक्टर या डाइटीशियन से मंज़ूर होती है।",
      "साथी कभी आपकी दवाई नहीं बदलती, न शुरू करती है, न बंद। दवाई के सवाल आपके डॉक्टर के पास जाते हैं।",
      "साथी आपका साथ देती है, पर वह डॉक्टर नहीं है। इमरजेंसी में 112 पर कॉल करें।",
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
      "मैं सहमत हूँ कि Reset Your Health मेरी योजना बनाने के लिए मेरी यह जानकारी और रिपोर्ट सुरक्षित रखे, और साथी प्रोग्राम के बारे में मुझे WhatsApp पर मैसेज करे। इसे सिर्फ़ केयर टीम और मेरी योजना मंज़ूर करने वाले डॉक्टर देखेंगे। मैं कभी भी STOP भेजकर मैसेज बंद कर सकता/सकती हूँ, या DELETE भेजकर अपनी जानकारी मिटवा सकता/सकती हूँ।",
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
    "Reset Your Health आपके डॉक्टर के इलाज में साथ देता है, उसकी जगह नहीं लेता। इमरजेंसी में 112 पर कॉल करें।",
};

const kn: Dict = {
  meta: {
    title: "Reset Your Health · ಮಧುಮೇಹ, ಥೈರಾಯ್ಡ್ ಮತ್ತು ತೂಕಕ್ಕೆ ಪ್ರತಿದಿನದ ಬೆಂಬಲ",
    description:
      "ವೈದ್ಯರು ಅನುಮೋದಿಸಿದ ಆಹಾರ ಮತ್ತು ವ್ಯಾಯಾಮ ಯೋಜನೆ, ಮತ್ತು ಪ್ರತಿದಿನ WhatsApp ನಲ್ಲಿ ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ನಿಮ್ಮನ್ನು ವಿಚಾರಿಸುವ ಸಾಥಿ.",
  },
  saathi: "ಸಾಥಿ",
  saathiCaption: "ಸಾಥಿ, ನಿಮ್ಮ AI ಜೊತೆಗಾರ್ತಿ",
  cta: "ಕಾರ್ಯಕ್ರಮಕ್ಕೆ ಸೇರಿ",
  hero: {
    title: "ನಿಮ್ಮ ಆರೋಗ್ಯ ಯೋಜನೆ, ದಿನಕ್ಕೊಂದು ಹೆಜ್ಜೆ.",
    lead:
      "ಮಧುಮೇಹ, ಥೈರಾಯ್ಡ್, ಅಧಿಕ ರಕ್ತದೊತ್ತಡ, ಹೆಚ್ಚಿನ ಕೊಲೆಸ್ಟ್ರಾಲ್, PCOS ಅಥವಾ ಹೆಚ್ಚಿನ ತೂಕದೊಂದಿಗೆ ಬದುಕುತ್ತಿರುವ ವಯಸ್ಕರಿಗಾಗಿ. ನಿಮ್ಮ ಆಹಾರ ಮತ್ತು ವ್ಯಾಯಾಮ ಯೋಜನೆಯನ್ನು ವೈದ್ಯರು ಅನುಮೋದಿಸುತ್ತಾರೆ. ಸಾಥಿ ಪ್ರತಿದಿನ WhatsApp ನಲ್ಲಿ ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ನಿಮ್ಮನ್ನು ವಿಚಾರಿಸುತ್ತಾಳೆ.",
    noApp: "ಯಾವುದೇ ಆ್ಯಪ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಬೇಕಿಲ್ಲ.",
    chatLabel: "ಸಾಥಿ ಜೊತೆಗಿನ ಒಂದು ಸಂಭಾಷಣೆಯ ಉದಾಹರಣೆ",
    chat: [
      { from: "saathi", text: "ಶುಭೋದಯ ರಮೇಶ್ ಅವರೇ! ಬೆಳಗಿನ ಔಷಧಿಯನ್ನು ವೈದ್ಯರು ಹೇಳಿದಂತೆ ತೆಗೆದುಕೊಂಡಿರಾ?" },
      { from: "me", text: "ಹೌದು, ತೆಗೆದುಕೊಂಡೆ. ತಿಂಡಿಗೆ 2 ಇಡ್ಲಿ ಮತ್ತು ಚಟ್ನಿ ತಿಂದೆ." },
      { from: "saathi", text: "ತುಂಬಾ ಒಳ್ಳೆಯದು! ಇಂದಿನ ಯೋಜನೆಯಲ್ಲಿ ಮಧ್ಯಾಹ್ನದ ಊಟದ ನಂತರ 15 ನಿಮಿಷ ನಡಿಗೆ ಇದೆ. 2 ಗಂಟೆಗೆ ನೆನಪಿಸಲೇ?" },
      { from: "me", text: "ಹೌದು 👍" },
    ],
  },
  steps: {
    title: "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
    items: [
      {
        title: "ನಿಮ್ಮ ಬಗ್ಗೆ ತಿಳಿಸಿ",
        body: "ಕೆಳಗಿನ ಚಿಕ್ಕ ಫಾರ್ಮ್ ಭರ್ತಿ ಮಾಡಿ. ಬೇಕಿದ್ದರೆ ನಿಮ್ಮ ಇತ್ತೀಚಿನ ರಕ್ತ ಪರೀಕ್ಷೆಯ ವರದಿಯ ಫೋಟೋ ಅಥವಾ PDF ಸೇರಿಸಿ.",
      },
      {
        title: "ವೈದ್ಯರು ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ಅನುಮೋದಿಸುತ್ತಾರೆ",
        body: "ನಿಮ್ಮ ಆರೋಗ್ಯ ಇತಿಹಾಸ ಮತ್ತು ವರದಿಗಳ ಆಧಾರದ ಮೇಲೆ ನಾವು ಆಹಾರ ಮತ್ತು ವ್ಯಾಯಾಮ ಯೋಜನೆಯನ್ನು ತಯಾರಿಸುತ್ತೇವೆ. ಅದು ನಿಮಗೆ ತಲುಪುವ ಮೊದಲು ವೈದ್ಯರು ಅಥವಾ ನೋಂದಾಯಿತ ಆಹಾರ ತಜ್ಞರು ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸುತ್ತಾರೆ.",
      },
      {
        title: "ಸಾಥಿ ಪ್ರತಿದಿನ ನಿಮ್ಮ ಜೊತೆ",
        body: "ಸಾಥಿ ನಿಮಗೆ WhatsApp ನಲ್ಲಿ ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸಂದೇಶ ಕಳುಹಿಸುತ್ತಾಳೆ. ಊಟದ ಫೋಟೋ ಅಥವಾ ಚಿಕ್ಕ ಉತ್ತರ ಕಳುಹಿಸಿ. ನಿಮಗೆ ಒಬ್ಬ ವ್ಯಕ್ತಿಯ ಸಹಾಯ ಬೇಕಾದಾಗ, ನಮ್ಮ ತಂಡದ ಸದಸ್ಯರು ನೇರವಾಗಿ ಮಾತನಾಡುತ್ತಾರೆ.",
      },
    ],
  },
  who: {
    title: "ಇವುಗಳೊಂದಿಗೆ ಬದುಕುತ್ತಿರುವ ವಯಸ್ಕರಿಗಾಗಿ",
    note: "ವಿಶೇಷವಾಗಿ ನಿಮಗೆ ಇವುಗಳಲ್ಲಿ ಒಂದಕ್ಕಿಂತ ಹೆಚ್ಚು ಸಮಸ್ಯೆಗಳಿದ್ದರೆ, ಮತ್ತು ಆಹಾರದ ಸಲಹೆಯನ್ನು ಪ್ರತಿದಿನ ಪಾಲಿಸುವುದು ಕಷ್ಟವಾಗಿದ್ದರೆ.",
    programme: "ಕಾರ್ಯಕ್ರಮ 3, 6 ಅಥವಾ 12 ತಿಂಗಳು ನಡೆಯುತ್ತದೆ. ಸರಿಯಾದ ಅವಧಿಯನ್ನು ಆಯ್ಕೆ ಮಾಡಲು WhatsApp ನಲ್ಲಿ ನಾವು ಸಹಾಯ ಮಾಡುತ್ತೇವೆ.",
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
  safety: {
    title: "ಸಾಥಿ ಏನು ಮಾಡುತ್ತಾಳೆ, ಏನು ಮಾಡುವುದಿಲ್ಲ",
    items: [
      "ಪ್ರತಿ ಯೋಜನೆಯೂ ನಿಮಗೆ ತಲುಪುವ ಮೊದಲು ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರಿಂದ ಅನುಮೋದನೆ ಪಡೆಯುತ್ತದೆ.",
      "ಸಾಥಿ ನಿಮ್ಮ ಔಷಧಿಗಳನ್ನು ಎಂದಿಗೂ ಬದಲಿಸುವುದಿಲ್ಲ, ಆರಂಭಿಸುವುದಿಲ್ಲ ಅಥವಾ ನಿಲ್ಲಿಸುವುದಿಲ್ಲ. ಔಷಧಿಯ ಪ್ರಶ್ನೆಗಳು ನಿಮ್ಮ ವೈದ್ಯರಿಗೆ ಹೋಗುತ್ತವೆ.",
      "ಸಾಥಿ ಒಬ್ಬ ಜೊತೆಗಾರ್ತಿ, ವೈದ್ಯರಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.",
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
      "ನನ್ನ ಯೋಜನೆಯನ್ನು ತಯಾರಿಸಲು Reset Your Health ನನ್ನ ಈ ಮಾಹಿತಿ ಮತ್ತು ವರದಿಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇಟ್ಟುಕೊಳ್ಳಲು, ಮತ್ತು ಸಾಥಿ ಕಾರ್ಯಕ್ರಮದ ಬಗ್ಗೆ ನನಗೆ WhatsApp ನಲ್ಲಿ ಸಂದೇಶ ಕಳುಹಿಸಲು ನಾನು ಒಪ್ಪುತ್ತೇನೆ. ಇದನ್ನು ಆರೈಕೆ ತಂಡ ಮತ್ತು ನನ್ನ ಯೋಜನೆಯನ್ನು ಅನುಮೋದಿಸುವ ವೈದ್ಯರು ಮಾತ್ರ ನೋಡುತ್ತಾರೆ. STOP ಎಂದು ಕಳುಹಿಸಿ ಯಾವಾಗ ಬೇಕಾದರೂ ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಬಹುದು, ಅಥವಾ DELETE ಎಂದು ಕಳುಹಿಸಿ ನನ್ನ ಮಾಹಿತಿಯನ್ನು ಅಳಿಸಲು ಕೇಳಬಹುದು.",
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
    "Reset Your Health ನಿಮ್ಮ ವೈದ್ಯರ ಚಿಕಿತ್ಸೆಗೆ ಬೆಂಬಲ ನೀಡುತ್ತದೆ, ಅದರ ಬದಲಿಯಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.",
};

export const DICTS: Record<Lang, Dict> = { hi, en, kn };

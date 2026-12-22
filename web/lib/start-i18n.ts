// Words for the enrolment wizard (/start) in each language.
// Hindi and Kannada were written by AI: a native speaker must check them before real clients use them.
import type { Lang } from "./i18n";

/** consentPoints[APPROVAL_POINT] is the "a clinician approves every plan" line; demo mode shows demo.consentApproval instead. */
export const APPROVAL_POINT = 3;

export type StartDict = {
  title: string; intro: string; stepOf: string; next: string; back: string; optional: string; saved: string;
  steps: { consent: string; about: string; health: string; labs: string; life: string; account: string };
  consentIntro: string; consentPoints: string[]; consentCheck: string;
  name: string; phone: string; phoneHint: string; age: string; sex: string; sexes: { male: string; female: string; other: string };
  language: string; programme: string; months: Record<"3" | "6" | "12", { title: string; text: string }>;
  conditions: string; conditionNames: Record<"type2_diabetes" | "prediabetes" | "obesity" | "thyroid" | "high_bp" | "high_cholesterol" | "pcos" | "other", string>;
  otherCondition: string; history: string; historyHint: string; medications: string; medicationsHint: string; allergies: string;
  height: string; weight: string; waist: string; waistHint: string; bp: string; bpHint: string;
  labsIntro: string; labsDate: string;
  labNames: { hba1c_pct: string; fasting_glucose_mgdl: string; tsh_miu_l: string; ldl_mgdl: string; hdl_mgdl: string; triglycerides_mgdl: string; creatinine_mgdl: string; egfr: string };
  upload: string; uploadHint: string; suggestedTitle: string; suggestedIntro: string; suggestedTests: string[];
  wake: string; sleep: string; region: string; regionHint: string; dietType: string;
  dietTypes: { vegetarian: string; eggetarian: string; non_vegetarian: string; vegan: string; jain: string };
  mealsTitle: string; mealHint: string; mealBreakfast: string; mealLunch: string; mealSnack: string; mealDinner: string; teaCoffee: string;
  activity: string; activityLevels: { sedentary: string; light: string; moderate: string; active: string }; activityNote: string;
  work: string; workHint: string; minutes: string;
  smoking: string; smokingOptions: { no: string; yes: string; quit: string };
  alcohol: string; alcoholOptions: { no: string; sometimes: string; regularly: string };
  goal: string; goalHint: string; notes: string;
  accountIntro: string; signedInAs: string; notYou: string; createAccount: string; haveAccount: string;
  email: string; password: string; passwordHint: string; toLogin: string; toSignup: string;
  submit: string; submitting: string; checkEmail: string;
  // Demo mode (plans shown before a clinician reviews them): replaces consentPoints[APPROVAL_POINT] and doneText.
  demo: { note: string; consentApproval: string; doneText: string };
  doneTitle: string; doneText: string; doneUpdated: string; openApp: string; uploadFailed: string;
  errors: { fix: string; required: string; phone: string; age: string; number: string; time: string; bp: string; consent: string; generic: string;
    phoneTaken: string; alreadyActive: string; busy: string; signin: string; weakPassword: string; exists: string; badLogin: string; file: string; reportAgain: string };
};

const en: StartDict = {
  title: "Join the programme",
  intro: "About 10 minutes. Skip anything you don't know: your care team can fill it in with you later.",
  stepOf: "Step {n} of {total}",
  next: "Next", back: "Back", optional: "(if you know)", saved: "Your answers are saved on this device until you send them.",
  steps: { consent: "Your consent", about: "About you", health: "Your health", labs: "Blood tests", life: "Your day", account: "Your account" },
  consentIntro: "Before you start, here is what happens with your information.",
  consentPoints: [
    "We collect what you enter here: contact details, health conditions, medicines, test results, your daily routine and your goals. Later, also your check-ins and chats with Saathi.",
    "Why: to draft a diet and activity plan made for you, and to follow up with you every day of your programme.",
    "Who sees it: our care team (coordinators and the doctor or dietitian who approves your plan). An AI service (OpenAI) reads your answers, without your phone number or email, to draft your plan and Saathi's replies.",
    "A doctor or registered dietitian checks and approves every plan before you see it. Saathi never changes your medicines.",
    "You can stop at any time: type STOP in the chat or use the button in your app. Type DELETE to ask us to delete your data.",
    "Saathi is not an emergency service. In an emergency, call 112.",
  ],
  consentCheck: "I have read this and I agree to Health Reset Path using my information as described.",
  name: "Your name", phone: "Mobile number", phoneHint: "So the care team can call you if something needs a person.", age: "Age", sex: "Sex",
  sexes: { male: "Male", female: "Female", other: "Other / prefer not to say" },
  language: "Language for Saathi", programme: "Programme length",
  months: {
    "3": { title: "3 months", text: "Build the first habits and find what works for you." },
    "6": { title: "6 months", text: "Settle the habits, with plan changes as your life changes." },
    "12": { title: "12 months", text: "A full year of support, through seasons, festivals and travel." },
  },
  conditions: "Which of these do you have?",
  conditionNames: { type2_diabetes: "Type 2 diabetes", prediabetes: "Prediabetes", obesity: "Overweight or obesity", thyroid: "Thyroid condition", high_bp: "High blood pressure", high_cholesterol: "High cholesterol", pcos: "PCOS", other: "Something else" },
  otherCondition: "What else?", history: "Anything else about your health", historyHint: "For example: since when, past illnesses or operations, other problems.",
  medications: "Your medicines", medicationsHint: "One per line, exactly as on your prescription, with dose and time. Example: metformin 500 mg after dinner.",
  allergies: "Allergies or foods you cannot eat",
  height: "Height (cm)", weight: "Weight (kg)", waist: "Waist (cm)", waistHint: "Around your belly, at the level of your navel.",
  bp: "Blood pressure", bpHint: "Your last reading, for example 130/85.",
  labsIntro: "Type the numbers from your latest report, and/or upload the report. Leave out what you don't have.",
  labsDate: "Date of the test",
  labNames: { hba1c_pct: "HbA1c (%)", fasting_glucose_mgdl: "Fasting sugar (mg/dL)", tsh_miu_l: "TSH (mIU/L)", ldl_mgdl: "LDL cholesterol (mg/dL)", hdl_mgdl: "HDL cholesterol (mg/dL)", triglycerides_mgdl: "Triglycerides (mg/dL)", creatinine_mgdl: "Creatinine (mg/dL)", egfr: "eGFR" },
  upload: "Upload your report", uploadHint: "PDF or photo, up to 10 MB.",
  suggestedTitle: "No recent blood tests?",
  suggestedIntro: "That's fine. Here is a reference list of tests to discuss with your doctor:",
  suggestedTests: ["HbA1c", "Fasting blood sugar", "Lipid profile (cholesterol)", "TSH (and free T4 for a thyroid condition)", "Kidney function: creatinine / eGFR and urine albumin", "Liver function", "Vitamin B12 (if you take metformin)", "Vitamin D"],
  wake: "Usual wake-up time", sleep: "Usual bedtime", region: "Your food style", regionHint: "For example North Indian, South Indian, Gujarati, Bengali.",
  dietType: "You eat",
  dietTypes: { vegetarian: "Vegetarian", eggetarian: "Vegetarian + eggs", non_vegetarian: "Non-vegetarian", vegan: "Vegan", jain: "Jain" },
  mealsTitle: "What do you usually eat?", mealHint: "Simple words are fine, for example 2 rotis, dal, rice.",
  mealBreakfast: "Breakfast", mealLunch: "Lunch", mealSnack: "Evening snack", mealDinner: "Dinner", teaCoffee: "Tea or coffee (cups a day, with sugar?)",
  activity: "How active are you now?",
  activityLevels: { sedentary: "Mostly sitting", light: "Some walking", moderate: "Walk or exercise most days", active: "Very active" },
  activityNote: "What do you do? (walk, yoga, steps a day)",
  work: "Your work", workHint: "For example shop owner, sits 9 hours; office job; home maker.",
  minutes: "Minutes a day you could give to walking or exercise",
  smoking: "Do you smoke?", smokingOptions: { no: "No", yes: "Yes", quit: "I stopped" },
  alcohol: "Do you drink alcohol?", alcoholOptions: { no: "No", sometimes: "Sometimes", regularly: "Regularly" },
  goal: "What would you most like to change?", goalHint: "In your own words, for example: walk to the temple without getting tired.",
  notes: "Anything else we should know",
  accountIntro: "Last step: an account, so you can open your plan and chat with Saathi on any phone or computer.",
  signedInAs: "Signed in as {email}.", notYou: "Not you?", createAccount: "Create your account", haveAccount: "Log in",
  email: "Email", password: "Password", passwordHint: "At least 8 characters.",
  toLogin: "I already have an account", toSignup: "I'm new: create an account",
  submit: "Send my answers", submitting: "Sending…",
  checkEmail: "We sent a link to {email}. Open it on this device to confirm your email: your answers are saved here and you can send them right after.",
  doneTitle: "Thank you! You're in.",
  demo: {
    note: "Demo: right now, plans are made by AI and shown to you before a doctor or dietitian has reviewed them.",
    consentApproval: "During this demo, your plan is made by AI and shown to you straight away, before a doctor or registered dietitian has reviewed it. It is clearly labelled as a demo plan. Follow your own doctor's advice, and keep taking your medicines exactly as prescribed. Saathi never changes your medicines.",
    doneText: "Our AI is drafting your demo plan now. It usually appears in your app within a few minutes. It has not been reviewed by a doctor or dietitian yet, so follow your own doctor's advice.",
  },
  doneText: "Our AI is drafting your plan now. A doctor or dietitian checks it before you see it, usually within a day. Saathi will greet you in your app as soon as it is approved.",
  doneUpdated: "Your answers are updated. Your care team will see the changes.",
  openApp: "Open my app",
  uploadFailed: "Your answers are saved, but the report did not upload. You can show it to your care team later.",
  errors: {
    fix: "Please check the highlighted answers.", required: "Please fill this in.", phone: "Please enter a 10-digit Indian mobile number.",
    age: "Please enter an age between 18 and 100.", number: "Please check this number.", time: "Please use a time like 06:30.",
    bp: "Please write it like 130/85.", consent: "Please tick the box to continue.", generic: "Something went wrong. Please try again.",
    phoneTaken: "This mobile number is already registered. Log in with the account you used before, or contact us.",
    alreadyActive: "You are already in the programme. Open your app to continue.", busy: "Many people are joining right now. Please try again in a few minutes.",
    signin: "Please log in again.", weakPassword: "Please use at least 8 characters.", exists: "This email already has an account: log in instead.",
    badLogin: "Email or password is wrong.", file: "Please choose a PDF or photo under 10 MB.", reportAgain: "Please upload your report again, then send.",
  },
};

const hi: StartDict = {
  title: "प्रोग्राम से जुड़ें",
  intro: "लगभग 10 मिनट लगेंगे। जो पता न हो, उसे छोड़ दें: आपकी केयर टीम बाद में आपके साथ भर देगी।",
  stepOf: "चरण {n} / {total}",
  next: "आगे", back: "पीछे", optional: "(अगर पता हो)", saved: "भेजने तक आपके जवाब इसी फ़ोन/कंप्यूटर पर सेव रहते हैं।",
  steps: { consent: "आपकी सहमति", about: "आपके बारे में", health: "आपकी सेहत", labs: "ब्लड टेस्ट", life: "आपकी दिनचर्या", account: "आपका अकाउंट" },
  consentIntro: "शुरू करने से पहले, जानिए आपकी जानकारी के साथ क्या होता है।",
  consentPoints: [
    "आप यहाँ जो भरते हैं, वह हम रखते हैं: संपर्क, बीमारियाँ, दवाइयाँ, टेस्ट के नतीजे, दिनचर्या और आपके लक्ष्य। बाद में साथी के साथ आपकी बातचीत और रोज़ की जानकारी भी।",
    "क्यों: आपके लिए खास डाइट और एक्टिविटी प्लान बनाने और प्रोग्राम के हर दिन आपका साथ देने के लिए।",
    "कौन देखता है: हमारी केयर टीम (कोऑर्डिनेटर और आपका प्लान मंज़ूर करने वाले डॉक्टर या डायटीशियन)। एक AI सेवा (OpenAI) आपका फ़ोन नंबर और ईमेल छोड़कर आपके जवाब पढ़ती है, ताकि प्लान और साथी के जवाब तैयार हो सकें।",
    "हर प्लान आपको दिखने से पहले डॉक्टर या रजिस्टर्ड डायटीशियन जाँचते और मंज़ूर करते हैं। साथी कभी आपकी दवाइयाँ नहीं बदलती।",
    "आप कभी भी रोक सकते हैं: चैट में STOP लिखें या ऐप का बटन दबाएँ। अपना डेटा मिटवाने के लिए DELETE लिखें।",
    "साथी इमरजेंसी सेवा नहीं है। इमरजेंसी में 112 पर कॉल करें।",
  ],
  consentCheck: "मैंने यह पढ़ लिया है और मैं सहमत हूँ कि Health Reset Path मेरी जानकारी ऊपर बताए अनुसार इस्तेमाल करे।",
  name: "आपका नाम", phone: "मोबाइल नंबर", phoneHint: "ताकि ज़रूरत पड़ने पर केयर टीम आपको कॉल कर सके।", age: "उम्र", sex: "लिंग",
  sexes: { male: "पुरुष", female: "महिला", other: "अन्य / नहीं बताना" },
  language: "साथी की भाषा", programme: "प्रोग्राम कितने समय का",
  months: {
    "3": { title: "3 महीने", text: "पहली आदतें बनाइए और जानिए क्या आपके लिए काम करता है।" },
    "6": { title: "6 महीने", text: "आदतें पक्की कीजिए; ज़िंदगी बदले तो प्लान भी बदले।" },
    "12": { title: "12 महीने", text: "पूरे साल का साथ: मौसम, त्योहार और सफ़र में भी।" },
  },
  conditions: "इनमें से आपको क्या है?",
  conditionNames: { type2_diabetes: "टाइप 2 डायबिटीज़", prediabetes: "प्रीडायबिटीज़", obesity: "ज़्यादा वज़न / मोटापा", thyroid: "थायरॉइड", high_bp: "हाई ब्लड प्रेशर", high_cholesterol: "हाई कोलेस्ट्रॉल", pcos: "PCOS", other: "कुछ और" },
  otherCondition: "और क्या?", history: "सेहत के बारे में और कुछ", historyHint: "जैसे: कब से है, पुरानी बीमारी या ऑपरेशन, कोई और परेशानी।",
  medications: "आपकी दवाइयाँ", medicationsHint: "हर लाइन में एक, ठीक वैसे जैसे पर्चे पर लिखा है, खुराक और समय के साथ। जैसे: metformin 500 mg रात के खाने के बाद।",
  allergies: "एलर्जी या जो चीज़ें आप नहीं खा सकते",
  height: "लंबाई (सेमी)", weight: "वज़न (किलो)", waist: "कमर (सेमी)", waistHint: "नाभि की ऊँचाई पर पेट के चारों ओर।",
  bp: "ब्लड प्रेशर", bpHint: "आख़िरी रीडिंग, जैसे 130/85।",
  labsIntro: "अपनी आख़िरी रिपोर्ट के नंबर लिखें, और/या रिपोर्ट अपलोड करें। जो नहीं है, उसे छोड़ दें।",
  labsDate: "टेस्ट की तारीख",
  labNames: { hba1c_pct: "HbA1c (%)", fasting_glucose_mgdl: "खाली पेट शुगर (mg/dL)", tsh_miu_l: "TSH (mIU/L)", ldl_mgdl: "LDL कोलेस्ट्रॉल (mg/dL)", hdl_mgdl: "HDL कोलेस्ट्रॉल (mg/dL)", triglycerides_mgdl: "ट्राइग्लिसराइड (mg/dL)", creatinine_mgdl: "क्रिएटिनिन (mg/dL)", egfr: "eGFR" },
  upload: "अपनी रिपोर्ट अपलोड करें", uploadHint: "PDF या फ़ोटो, 10 MB तक।",
  suggestedTitle: "हाल का ब्लड टेस्ट नहीं है?",
  suggestedIntro: "कोई बात नहीं। अपने डॉक्टर से बात करने के लिए टेस्ट की यह सूची देखें:",
  suggestedTests: ["HbA1c", "खाली पेट ब्लड शुगर", "लिपिड प्रोफ़ाइल (कोलेस्ट्रॉल)", "TSH (थायरॉइड हो तो free T4 भी)", "किडनी की जाँच: क्रिएटिनिन / eGFR और पेशाब में एल्ब्यूमिन", "लिवर की जाँच", "विटामिन B12 (अगर metformin लेते हैं)", "विटामिन D"],
  wake: "आम तौर पर कब उठते हैं", sleep: "आम तौर पर कब सोते हैं", region: "आपका खाना किस तरह का", regionHint: "जैसे उत्तर भारतीय, दक्षिण भारतीय, गुजराती, बंगाली।",
  dietType: "आप खाते हैं",
  dietTypes: { vegetarian: "शाकाहारी", eggetarian: "शाकाहारी + अंडा", non_vegetarian: "मांसाहारी", vegan: "वीगन", jain: "जैन" },
  mealsTitle: "आम तौर पर क्या खाते हैं?", mealHint: "सीधे शब्दों में, जैसे 2 रोटी, दाल, चावल।",
  mealBreakfast: "नाश्ता", mealLunch: "दोपहर का खाना", mealSnack: "शाम का नाश्ता", mealDinner: "रात का खाना", teaCoffee: "चाय या कॉफ़ी (दिन में कितने कप, चीनी के साथ?)",
  activity: "अभी आप कितने एक्टिव हैं?",
  activityLevels: { sedentary: "ज़्यादातर बैठे रहते हैं", light: "थोड़ा चलना-फिरना", moderate: "ज़्यादातर दिन टहलना या कसरत", active: "बहुत एक्टिव" },
  activityNote: "क्या करते हैं? (टहलना, योग, दिन के कदम)",
  work: "आपका काम", workHint: "जैसे दुकान, 9 घंटे बैठना; ऑफ़िस; घर संभालना।",
  minutes: "रोज़ कितने मिनट टहलने या कसरत को दे सकते हैं",
  smoking: "क्या आप धूम्रपान करते हैं?", smokingOptions: { no: "नहीं", yes: "हाँ", quit: "छोड़ दिया" },
  alcohol: "क्या आप शराब पीते हैं?", alcoholOptions: { no: "नहीं", sometimes: "कभी-कभी", regularly: "नियमित रूप से" },
  goal: "आप सबसे ज़्यादा क्या बदलना चाहते हैं?", goalHint: "अपने शब्दों में, जैसे: बिना थके मंदिर तक पैदल जाना।",
  notes: "और कुछ जो हमें जानना चाहिए",
  accountIntro: "आख़िरी कदम: एक अकाउंट, ताकि आप किसी भी फ़ोन या कंप्यूटर पर अपना प्लान देख सकें और साथी से बात कर सकें।",
  signedInAs: "{email} से लॉग इन हैं।", notYou: "आप नहीं हैं?", createAccount: "अपना अकाउंट बनाएँ", haveAccount: "लॉग इन करें",
  email: "ईमेल", password: "पासवर्ड", passwordHint: "कम से कम 8 अक्षर।",
  toLogin: "मेरा अकाउंट पहले से है", toSignup: "मैं नया हूँ: अकाउंट बनाएँ",
  submit: "मेरे जवाब भेजें", submitting: "भेज रहे हैं…",
  checkEmail: "हमने {email} पर एक लिंक भेजा है। ईमेल पक्का करने के लिए उसे इसी फ़ोन/कंप्यूटर पर खोलें: आपके जवाब यहीं सेव हैं और उसके बाद आप उन्हें भेज सकेंगे।",
  doneTitle: "धन्यवाद! आप जुड़ गए हैं।",
  demo: {
    note: "डेमो: अभी प्लान AI बनाता है और डॉक्टर या डायटीशियन की जाँच से पहले ही आपको दिखाया जाता है।",
    consentApproval: "इस डेमो के दौरान आपका प्लान AI बनाता है और डॉक्टर या रजिस्टर्ड डायटीशियन की जाँच से पहले ही आपको दिखा दिया जाता है। उस पर साफ़ लिखा होगा कि यह डेमो प्लान है। अपने डॉक्टर की सलाह मानें और दवाइयाँ ठीक वैसे ही लेते रहें जैसे डॉक्टर ने लिखी हैं। साथी कभी आपकी दवाइयाँ नहीं बदलती।",
    doneText: "हमारा AI अभी आपका डेमो प्लान तैयार कर रहा है। आम तौर पर कुछ ही मिनटों में यह आपके ऐप में दिख जाएगा। इसे अभी किसी डॉक्टर या डायटीशियन ने नहीं जाँचा है, इसलिए अपने डॉक्टर की सलाह मानें।",
  },
  doneText: "हमारा AI अभी आपका प्लान तैयार कर रहा है। आपको दिखने से पहले डॉक्टर या डायटीशियन उसे जाँचते हैं, आम तौर पर एक दिन के अंदर। मंज़ूरी मिलते ही साथी ऐप में आपसे बात करेगी।",
  doneUpdated: "आपके जवाब अपडेट हो गए। आपकी केयर टीम बदलाव देख लेगी।",
  openApp: "मेरा ऐप खोलें",
  uploadFailed: "आपके जवाब सेव हो गए, पर रिपोर्ट अपलोड नहीं हुई। आप उसे बाद में केयर टीम को दिखा सकते हैं।",
  errors: {
    fix: "कृपया हाइलाइट किए गए जवाब देखें।", required: "कृपया इसे भरें।", phone: "कृपया 10 अंकों का भारतीय मोबाइल नंबर लिखें।",
    age: "कृपया 18 से 100 के बीच उम्र लिखें।", number: "कृपया यह नंबर जाँचें।", time: "कृपया समय ऐसे लिखें: 06:30।",
    bp: "कृपया ऐसे लिखें: 130/85।", consent: "आगे बढ़ने के लिए कृपया बॉक्स पर टिक करें।", generic: "कुछ गड़बड़ हो गई। कृपया फिर से कोशिश करें।",
    phoneTaken: "यह मोबाइल नंबर पहले से रजिस्टर है। पहले वाले अकाउंट से लॉग इन करें, या हमसे संपर्क करें।",
    alreadyActive: "आप पहले से प्रोग्राम में हैं। आगे बढ़ने के लिए अपना ऐप खोलें।", busy: "अभी बहुत लोग जुड़ रहे हैं। कृपया कुछ मिनट बाद कोशिश करें।",
    signin: "कृपया फिर से लॉग इन करें।", weakPassword: "कृपया कम से कम 8 अक्षर रखें।", exists: "इस ईमेल का अकाउंट पहले से है: लॉग इन करें।",
    badLogin: "ईमेल या पासवर्ड गलत है।", file: "कृपया 10 MB से छोटी PDF या फ़ोटो चुनें।", reportAgain: "कृपया अपनी रिपोर्ट फिर से अपलोड करें, फिर भेजें।",
  },
};

const kn: StartDict = {
  title: "ಕಾರ್ಯಕ್ರಮಕ್ಕೆ ಸೇರಿ",
  intro: "ಸುಮಾರು 10 ನಿಮಿಷ ಬೇಕು. ಗೊತ್ತಿಲ್ಲದ್ದನ್ನು ಬಿಟ್ಟುಬಿಡಿ: ನಿಮ್ಮ ಕೇರ್ ತಂಡ ನಂತರ ನಿಮ್ಮ ಜೊತೆ ತುಂಬುತ್ತದೆ.",
  stepOf: "ಹಂತ {n} / {total}",
  next: "ಮುಂದೆ", back: "ಹಿಂದೆ", optional: "(ಗೊತ್ತಿದ್ದರೆ)", saved: "ಕಳುಹಿಸುವವರೆಗೆ ನಿಮ್ಮ ಉತ್ತರಗಳು ಈ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತವೆ.",
  steps: { consent: "ನಿಮ್ಮ ಒಪ್ಪಿಗೆ", about: "ನಿಮ್ಮ ಬಗ್ಗೆ", health: "ನಿಮ್ಮ ಆರೋಗ್ಯ", labs: "ರಕ್ತ ಪರೀಕ್ಷೆ", life: "ನಿಮ್ಮ ದಿನಚರಿ", account: "ನಿಮ್ಮ ಖಾತೆ" },
  consentIntro: "ಶುರು ಮಾಡುವ ಮೊದಲು, ನಿಮ್ಮ ಮಾಹಿತಿಗೆ ಏನಾಗುತ್ತದೆ ಎಂದು ತಿಳಿಯಿರಿ.",
  consentPoints: [
    "ನೀವು ಇಲ್ಲಿ ತುಂಬುವುದನ್ನು ನಾವು ಸಂಗ್ರಹಿಸುತ್ತೇವೆ: ಸಂಪರ್ಕ ವಿವರ, ಕಾಯಿಲೆಗಳು, ಔಷಧಿಗಳು, ಪರೀಕ್ಷಾ ಫಲಿತಾಂಶಗಳು, ದಿನಚರಿ ಮತ್ತು ನಿಮ್ಮ ಗುರಿಗಳು. ನಂತರ ಸಾಥಿ ಜೊತೆಗಿನ ನಿಮ್ಮ ಮಾತುಕತೆ ಮತ್ತು ದಿನದ ಮಾಹಿತಿಯೂ.",
    "ಏಕೆ: ನಿಮಗಾಗಿಯೇ ಆಹಾರ ಮತ್ತು ಚಟುವಟಿಕೆ ಯೋಜನೆ ರೂಪಿಸಲು ಮತ್ತು ಕಾರ್ಯಕ್ರಮದ ಪ್ರತಿದಿನ ನಿಮ್ಮ ಜೊತೆ ಇರಲು.",
    "ಯಾರು ನೋಡುತ್ತಾರೆ: ನಮ್ಮ ಕೇರ್ ತಂಡ (ಸಂಯೋಜಕರು ಮತ್ತು ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ಅನುಮೋದಿಸುವ ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು). ಒಂದು AI ಸೇವೆ (OpenAI) ನಿಮ್ಮ ಫೋನ್ ನಂಬರ್ ಮತ್ತು ಇಮೇಲ್ ಇಲ್ಲದೆ ನಿಮ್ಮ ಉತ್ತರಗಳನ್ನು ಓದಿ, ಯೋಜನೆ ಮತ್ತು ಸಾಥಿಯ ಉತ್ತರಗಳನ್ನು ತಯಾರಿಸುತ್ತದೆ.",
    "ಪ್ರತಿ ಯೋಜನೆಯನ್ನು ನಿಮಗೆ ತೋರಿಸುವ ಮೊದಲು ವೈದ್ಯರು ಅಥವಾ ನೋಂದಾಯಿತ ಆಹಾರ ತಜ್ಞರು ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸುತ್ತಾರೆ. ಸಾಥಿ ಎಂದಿಗೂ ನಿಮ್ಮ ಔಷಧಿಗಳನ್ನು ಬದಲಾಯಿಸುವುದಿಲ್ಲ.",
    "ನೀವು ಯಾವಾಗ ಬೇಕಾದರೂ ನಿಲ್ಲಿಸಬಹುದು: ಚಾಟ್‌ನಲ್ಲಿ STOP ಎಂದು ಬರೆಯಿರಿ ಅಥವಾ ಆ್ಯಪ್‌ನ ಬಟನ್ ಒತ್ತಿ. ನಿಮ್ಮ ಮಾಹಿತಿ ಅಳಿಸಲು DELETE ಎಂದು ಬರೆಯಿರಿ.",
    "ಸಾಥಿ ತುರ್ತು ಸೇವೆ ಅಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.",
  ],
  consentCheck: "ನಾನು ಇದನ್ನು ಓದಿದ್ದೇನೆ ಮತ್ತು ಮೇಲೆ ಹೇಳಿದಂತೆ Health Reset Path ನನ್ನ ಮಾಹಿತಿಯನ್ನು ಬಳಸಲು ಒಪ್ಪುತ್ತೇನೆ.",
  name: "ನಿಮ್ಮ ಹೆಸರು", phone: "ಮೊಬೈಲ್ ನಂಬರ್", phoneHint: "ಅಗತ್ಯವಿದ್ದಾಗ ಕೇರ್ ತಂಡ ನಿಮಗೆ ಕರೆ ಮಾಡಲು.", age: "ವಯಸ್ಸು", sex: "ಲಿಂಗ",
  sexes: { male: "ಪುರುಷ", female: "ಮಹಿಳೆ", other: "ಇತರೆ / ಹೇಳಲು ಇಷ್ಟವಿಲ್ಲ" },
  language: "ಸಾಥಿಯ ಭಾಷೆ", programme: "ಕಾರ್ಯಕ್ರಮದ ಅವಧಿ",
  months: {
    "3": { title: "3 ತಿಂಗಳು", text: "ಮೊದಲ ಅಭ್ಯಾಸಗಳನ್ನು ರೂಢಿಸಿ, ನಿಮಗೆ ಯಾವುದು ಹೊಂದುತ್ತದೆ ಎಂದು ತಿಳಿಯಿರಿ." },
    "6": { title: "6 ತಿಂಗಳು", text: "ಅಭ್ಯಾಸಗಳನ್ನು ಗಟ್ಟಿಗೊಳಿಸಿ; ಜೀವನ ಬದಲಾದಂತೆ ಯೋಜನೆಯೂ ಬದಲಾಗುತ್ತದೆ." },
    "12": { title: "12 ತಿಂಗಳು", text: "ಇಡೀ ವರ್ಷದ ಬೆಂಬಲ: ಋತುಗಳು, ಹಬ್ಬಗಳು ಮತ್ತು ಪ್ರಯಾಣದಲ್ಲೂ." },
  },
  conditions: "ಇವುಗಳಲ್ಲಿ ನಿಮಗೆ ಯಾವುದು ಇದೆ?",
  conditionNames: { type2_diabetes: "ಟೈಪ್ 2 ಮಧುಮೇಹ", prediabetes: "ಪ್ರಿಡಯಾಬಿಟಿಸ್", obesity: "ಅಧಿಕ ತೂಕ / ಬೊಜ್ಜು", thyroid: "ಥೈರಾಯ್ಡ್", high_bp: "ಅಧಿಕ ರಕ್ತದೊತ್ತಡ", high_cholesterol: "ಅಧಿಕ ಕೊಲೆಸ್ಟ್ರಾಲ್", pcos: "PCOS", other: "ಬೇರೆ ಏನಾದರೂ" },
  otherCondition: "ಬೇರೆ ಏನು?", history: "ಆರೋಗ್ಯದ ಬಗ್ಗೆ ಇನ್ನೇನಾದರೂ", historyHint: "ಉದಾ: ಯಾವಾಗಿನಿಂದ, ಹಿಂದಿನ ಕಾಯಿಲೆ ಅಥವಾ ಶಸ್ತ್ರಚಿಕಿತ್ಸೆ, ಬೇರೆ ತೊಂದರೆಗಳು.",
  medications: "ನಿಮ್ಮ ಔಷಧಿಗಳು", medicationsHint: "ಪ್ರತಿ ಸಾಲಿನಲ್ಲಿ ಒಂದು, ಚೀಟಿಯಲ್ಲಿ ಇರುವಂತೆಯೇ, ಡೋಸ್ ಮತ್ತು ಸಮಯದ ಜೊತೆ. ಉದಾ: metformin 500 mg ರಾತ್ರಿ ಊಟದ ನಂತರ.",
  allergies: "ಅಲರ್ಜಿ ಅಥವಾ ನೀವು ತಿನ್ನಲಾಗದ ಆಹಾರ",
  height: "ಎತ್ತರ (ಸೆಂ.ಮೀ)", weight: "ತೂಕ (ಕೆಜಿ)", waist: "ಸೊಂಟ (ಸೆಂ.ಮೀ)", waistHint: "ಹೊಕ್ಕುಳಿನ ಮಟ್ಟದಲ್ಲಿ ಹೊಟ್ಟೆಯ ಸುತ್ತ.",
  bp: "ರಕ್ತದೊತ್ತಡ", bpHint: "ಕೊನೆಯ ರೀಡಿಂಗ್, ಉದಾ 130/85.",
  labsIntro: "ನಿಮ್ಮ ಇತ್ತೀಚಿನ ವರದಿಯ ಸಂಖ್ಯೆಗಳನ್ನು ಬರೆಯಿರಿ, ಮತ್ತು/ಅಥವಾ ವರದಿಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. ಇಲ್ಲದ್ದನ್ನು ಬಿಡಿ.",
  labsDate: "ಪರೀಕ್ಷೆಯ ದಿನಾಂಕ",
  labNames: { hba1c_pct: "HbA1c (%)", fasting_glucose_mgdl: "ಖಾಲಿ ಹೊಟ್ಟೆಯ ಶುಗರ್ (mg/dL)", tsh_miu_l: "TSH (mIU/L)", ldl_mgdl: "LDL ಕೊಲೆಸ್ಟ್ರಾಲ್ (mg/dL)", hdl_mgdl: "HDL ಕೊಲೆಸ್ಟ್ರಾಲ್ (mg/dL)", triglycerides_mgdl: "ಟ್ರೈಗ್ಲಿಸರೈಡ್ (mg/dL)", creatinine_mgdl: "ಕ್ರಿಯೇಟಿನಿನ್ (mg/dL)", egfr: "eGFR" },
  upload: "ನಿಮ್ಮ ವರದಿ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ", uploadHint: "PDF ಅಥವಾ ಫೋಟೋ, 10 MB ವರೆಗೆ.",
  suggestedTitle: "ಇತ್ತೀಚಿನ ರಕ್ತ ಪರೀಕ್ಷೆ ಇಲ್ಲವೇ?",
  suggestedIntro: "ಪರವಾಗಿಲ್ಲ. ನಿಮ್ಮ ವೈದ್ಯರ ಜೊತೆ ಚರ್ಚಿಸಲು ಪರೀಕ್ಷೆಗಳ ಈ ಪಟ್ಟಿ ನೋಡಿ:",
  suggestedTests: ["HbA1c", "ಖಾಲಿ ಹೊಟ್ಟೆಯ ರಕ್ತದ ಶುಗರ್", "ಲಿಪಿಡ್ ಪ್ರೊಫೈಲ್ (ಕೊಲೆಸ್ಟ್ರಾಲ್)", "TSH (ಥೈರಾಯ್ಡ್ ಇದ್ದರೆ free T4 ಕೂಡ)", "ಮೂತ್ರಪಿಂಡದ ಪರೀಕ್ಷೆ: ಕ್ರಿಯೇಟಿನಿನ್ / eGFR ಮತ್ತು ಮೂತ್ರದ ಆಲ್ಬುಮಿನ್", "ಯಕೃತ್ತಿನ ಪರೀಕ್ಷೆ", "ವಿಟಮಿನ್ B12 (metformin ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದರೆ)", "ವಿಟಮಿನ್ D"],
  wake: "ಸಾಮಾನ್ಯವಾಗಿ ಏಳುವ ಸಮಯ", sleep: "ಸಾಮಾನ್ಯವಾಗಿ ಮಲಗುವ ಸಮಯ", region: "ನಿಮ್ಮ ಆಹಾರ ಶೈಲಿ", regionHint: "ಉದಾ: ದಕ್ಷಿಣ ಭಾರತೀಯ, ಉತ್ತರ ಭಾರತೀಯ, ಕರ್ನಾಟಕದ ಊಟ.",
  dietType: "ನೀವು ತಿನ್ನುವುದು",
  dietTypes: { vegetarian: "ಸಸ್ಯಾಹಾರ", eggetarian: "ಸಸ್ಯಾಹಾರ + ಮೊಟ್ಟೆ", non_vegetarian: "ಮಾಂಸಾಹಾರ", vegan: "ವೀಗನ್", jain: "ಜೈನ" },
  mealsTitle: "ಸಾಮಾನ್ಯವಾಗಿ ಏನು ತಿನ್ನುತ್ತೀರಿ?", mealHint: "ಸರಳ ಪದಗಳಲ್ಲಿ, ಉದಾ: 2 ಚಪಾತಿ, ಸಾಂಬಾರ್, ಅನ್ನ.",
  mealBreakfast: "ಬೆಳಗಿನ ತಿಂಡಿ", mealLunch: "ಮಧ್ಯಾಹ್ನದ ಊಟ", mealSnack: "ಸಂಜೆ ತಿಂಡಿ", mealDinner: "ರಾತ್ರಿ ಊಟ", teaCoffee: "ಚಹಾ ಅಥವಾ ಕಾಫಿ (ದಿನಕ್ಕೆ ಎಷ್ಟು ಕಪ್, ಸಕ್ಕರೆ ಜೊತೆ?)",
  activity: "ಈಗ ನೀವು ಎಷ್ಟು ಚಟುವಟಿಕೆಯಿಂದ ಇದ್ದೀರಿ?",
  activityLevels: { sedentary: "ಹೆಚ್ಚಾಗಿ ಕುಳಿತಿರುತ್ತೇನೆ", light: "ಸ್ವಲ್ಪ ನಡಿಗೆ", moderate: "ಹೆಚ್ಚಿನ ದಿನ ನಡಿಗೆ ಅಥವಾ ವ್ಯಾಯಾಮ", active: "ತುಂಬಾ ಚಟುವಟಿಕೆ" },
  activityNote: "ಏನು ಮಾಡುತ್ತೀರಿ? (ನಡಿಗೆ, ಯೋಗ, ದಿನಕ್ಕೆ ಎಷ್ಟು ಹೆಜ್ಜೆ)",
  work: "ನಿಮ್ಮ ಕೆಲಸ", workHint: "ಉದಾ: ಅಂಗಡಿ, 9 ಗಂಟೆ ಕುಳಿತುಕೊಳ್ಳುವುದು; ಆಫೀಸ್; ಮನೆ ನಿರ್ವಹಣೆ.",
  minutes: "ನಡಿಗೆ ಅಥವಾ ವ್ಯಾಯಾಮಕ್ಕೆ ದಿನಕ್ಕೆ ಎಷ್ಟು ನಿಮಿಷ ಕೊಡಬಹುದು",
  smoking: "ನೀವು ಧೂಮಪಾನ ಮಾಡುತ್ತೀರಾ?", smokingOptions: { no: "ಇಲ್ಲ", yes: "ಹೌದು", quit: "ಬಿಟ್ಟಿದ್ದೇನೆ" },
  alcohol: "ನೀವು ಮದ್ಯಪಾನ ಮಾಡುತ್ತೀರಾ?", alcoholOptions: { no: "ಇಲ್ಲ", sometimes: "ಕೆಲವೊಮ್ಮೆ", regularly: "ನಿಯಮಿತವಾಗಿ" },
  goal: "ನೀವು ಹೆಚ್ಚಾಗಿ ಏನನ್ನು ಬದಲಾಯಿಸಲು ಬಯಸುತ್ತೀರಿ?", goalHint: "ನಿಮ್ಮದೇ ಮಾತುಗಳಲ್ಲಿ, ಉದಾ: ಸುಸ್ತಾಗದೆ ದೇವಸ್ಥಾನಕ್ಕೆ ನಡೆದು ಹೋಗುವುದು.",
  notes: "ನಾವು ತಿಳಿಯಬೇಕಾದ ಇನ್ನೇನಾದರೂ",
  accountIntro: "ಕೊನೆಯ ಹಂತ: ಒಂದು ಖಾತೆ, ಯಾವುದೇ ಫೋನ್ ಅಥವಾ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಯೋಜನೆ ನೋಡಲು ಮತ್ತು ಸಾಥಿ ಜೊತೆ ಮಾತನಾಡಲು.",
  signedInAs: "{email} ಮೂಲಕ ಲಾಗಿನ್ ಆಗಿದ್ದೀರಿ.", notYou: "ನೀವಲ್ಲವೇ?", createAccount: "ನಿಮ್ಮ ಖಾತೆ ತೆರೆಯಿರಿ", haveAccount: "ಲಾಗಿನ್",
  email: "ಇಮೇಲ್", password: "ಪಾಸ್‌ವರ್ಡ್", passwordHint: "ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು.",
  toLogin: "ನನಗೆ ಈಗಾಗಲೇ ಖಾತೆ ಇದೆ", toSignup: "ನಾನು ಹೊಸಬ: ಖಾತೆ ತೆರೆಯಿರಿ",
  submit: "ನನ್ನ ಉತ್ತರಗಳನ್ನು ಕಳುಹಿಸಿ", submitting: "ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…",
  checkEmail: "{email} ಗೆ ಒಂದು ಲಿಂಕ್ ಕಳುಹಿಸಿದ್ದೇವೆ. ಇಮೇಲ್ ಖಚಿತಪಡಿಸಲು ಅದನ್ನು ಇದೇ ಸಾಧನದಲ್ಲಿ ತೆರೆಯಿರಿ: ನಿಮ್ಮ ಉತ್ತರಗಳು ಇಲ್ಲೇ ಉಳಿದಿವೆ, ನಂತರ ತಕ್ಷಣ ಕಳುಹಿಸಬಹುದು.",
  doneTitle: "ಧನ್ಯವಾದಗಳು! ನೀವು ಸೇರಿದ್ದೀರಿ.",
  demo: {
    note: "ಡೆಮೊ: ಸದ್ಯ ಯೋಜನೆಗಳನ್ನು AI ತಯಾರಿಸುತ್ತದೆ ಮತ್ತು ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ಪರಿಶೀಲಿಸುವ ಮೊದಲೇ ನಿಮಗೆ ತೋರಿಸಲಾಗುತ್ತದೆ.",
    consentApproval: "ಈ ಡೆಮೊ ಅವಧಿಯಲ್ಲಿ ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು AI ತಯಾರಿಸುತ್ತದೆ ಮತ್ತು ವೈದ್ಯರು ಅಥವಾ ನೋಂದಾಯಿತ ಆಹಾರ ತಜ್ಞರು ಪರಿಶೀಲಿಸುವ ಮೊದಲೇ ನಿಮಗೆ ತೋರಿಸಲಾಗುತ್ತದೆ. ಅದನ್ನು ಡೆಮೊ ಯೋಜನೆ ಎಂದು ಸ್ಪಷ್ಟವಾಗಿ ಗುರುತಿಸಲಾಗಿರುತ್ತದೆ. ನಿಮ್ಮ ವೈದ್ಯರ ಸಲಹೆಯನ್ನು ಪಾಲಿಸಿ ಮತ್ತು ವೈದ್ಯರು ಬರೆದಂತೆಯೇ ಔಷಧಿಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳುತ್ತಿರಿ. ಸಾಥಿ ಎಂದಿಗೂ ನಿಮ್ಮ ಔಷಧಿಗಳನ್ನು ಬದಲಾಯಿಸುವುದಿಲ್ಲ.",
    doneText: "ನಮ್ಮ AI ಈಗ ನಿಮ್ಮ ಡೆಮೊ ಯೋಜನೆ ತಯಾರಿಸುತ್ತಿದೆ. ಸಾಮಾನ್ಯವಾಗಿ ಕೆಲವೇ ನಿಮಿಷಗಳಲ್ಲಿ ಅದು ನಿಮ್ಮ ಆ್ಯಪ್‌ನಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ. ಇದನ್ನು ಇನ್ನೂ ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ಪರಿಶೀಲಿಸಿಲ್ಲ, ಆದ್ದರಿಂದ ನಿಮ್ಮ ವೈದ್ಯರ ಸಲಹೆಯನ್ನು ಪಾಲಿಸಿ.",
  },
  doneText: "ನಮ್ಮ AI ಈಗ ನಿಮ್ಮ ಯೋಜನೆ ತಯಾರಿಸುತ್ತಿದೆ. ನಿಮಗೆ ತೋರಿಸುವ ಮೊದಲು ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ಅದನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ, ಸಾಮಾನ್ಯವಾಗಿ ಒಂದು ದಿನದೊಳಗೆ. ಅನುಮೋದನೆ ಸಿಕ್ಕ ತಕ್ಷಣ ಸಾಥಿ ಆ್ಯಪ್‌ನಲ್ಲಿ ನಿಮ್ಮನ್ನು ಮಾತನಾಡಿಸುತ್ತಾಳೆ.",
  doneUpdated: "ನಿಮ್ಮ ಉತ್ತರಗಳು ಅಪ್‌ಡೇಟ್ ಆಗಿವೆ. ನಿಮ್ಮ ಕೇರ್ ತಂಡ ಬದಲಾವಣೆಗಳನ್ನು ನೋಡುತ್ತದೆ.",
  openApp: "ನನ್ನ ಆ್ಯಪ್ ತೆರೆಯಿರಿ",
  uploadFailed: "ನಿಮ್ಮ ಉತ್ತರಗಳು ಉಳಿದಿವೆ, ಆದರೆ ವರದಿ ಅಪ್‌ಲೋಡ್ ಆಗಲಿಲ್ಲ. ನಂತರ ಕೇರ್ ತಂಡಕ್ಕೆ ತೋರಿಸಬಹುದು.",
  errors: {
    fix: "ದಯವಿಟ್ಟು ಗುರುತಿಸಿದ ಉತ್ತರಗಳನ್ನು ನೋಡಿ.", required: "ದಯವಿಟ್ಟು ಇದನ್ನು ತುಂಬಿ.", phone: "ದಯವಿಟ್ಟು 10 ಅಂಕಿಯ ಭಾರತೀಯ ಮೊಬೈಲ್ ನಂಬರ್ ಬರೆಯಿರಿ.",
    age: "ದಯವಿಟ್ಟು 18 ರಿಂದ 100 ರ ನಡುವಿನ ವಯಸ್ಸು ಬರೆಯಿರಿ.", number: "ದಯವಿಟ್ಟು ಈ ಸಂಖ್ಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.", time: "ದಯವಿಟ್ಟು ಸಮಯವನ್ನು 06:30 ರಂತೆ ಬರೆಯಿರಿ.",
    bp: "ದಯವಿಟ್ಟು 130/85 ರಂತೆ ಬರೆಯಿರಿ.", consent: "ಮುಂದುವರಿಯಲು ದಯವಿಟ್ಟು ಬಾಕ್ಸ್ ಟಿಕ್ ಮಾಡಿ.", generic: "ಏನೋ ತಪ್ಪಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    phoneTaken: "ಈ ಮೊಬೈಲ್ ನಂಬರ್ ಈಗಾಗಲೇ ನೋಂದಾಯಿತವಾಗಿದೆ. ಹಿಂದೆ ಬಳಸಿದ ಖಾತೆಯಿಂದ ಲಾಗಿನ್ ಮಾಡಿ, ಅಥವಾ ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    alreadyActive: "ನೀವು ಈಗಾಗಲೇ ಕಾರ್ಯಕ್ರಮದಲ್ಲಿದ್ದೀರಿ. ಮುಂದುವರಿಯಲು ನಿಮ್ಮ ಆ್ಯಪ್ ತೆರೆಯಿರಿ.", busy: "ಈಗ ತುಂಬಾ ಜನ ಸೇರುತ್ತಿದ್ದಾರೆ. ದಯವಿಟ್ಟು ಕೆಲವು ನಿಮಿಷಗಳ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.",
    signin: "ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ.", weakPassword: "ದಯವಿಟ್ಟು ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳನ್ನು ಬಳಸಿ.", exists: "ಈ ಇಮೇಲ್‌ಗೆ ಈಗಾಗಲೇ ಖಾತೆ ಇದೆ: ಲಾಗಿನ್ ಮಾಡಿ.",
    badLogin: "ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ.", file: "ದಯವಿಟ್ಟು 10 MB ಗಿಂತ ಚಿಕ್ಕ PDF ಅಥವಾ ಫೋಟೋ ಆರಿಸಿ.", reportAgain: "ದಯವಿಟ್ಟು ನಿಮ್ಮ ವರದಿಯನ್ನು ಮತ್ತೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ, ನಂತರ ಕಳುಹಿಸಿ.",
  },
};

export const START: Record<Lang, StartDict> = { en, hi, kn };

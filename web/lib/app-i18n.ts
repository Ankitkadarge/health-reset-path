// Words for the chat-first client app (/app): tabs, programme status, progress, and "plan not working".
// Hindi and Kannada were written by AI: a native speaker must check them before real clients use them.
import type { Lang } from "./i18n";

export type Reason = "time" | "work" | "family_meals" | "eating_out" | "travel" | "social" | "taste" | "hunger" | "cost" | "health" | "mood" | "knowledge" | "other";
export type ReviewStatus = "drafting" | "drafted" | "no_change" | "failed" | "approved" | "rejected";

export type AppDict = {
  tabs: { chat: string; today: string; plan: string; progress: string };
  programmeDay: string; // {day} {months}
  joinTitle: string; joinText: string; joinButton: string;
  statusTitle: string; statusSteps: [string, string, string];
  chips: { slept: string; meds: string; walked: string; meal: string; notWorking: string };
  walkedPrompt: string;
  changesTitle: string; versionNote: string; // {v}
  progressTitle: string; daysChecked: string; // {n}
  areas: { meals: string; movement: string; medication: string; sleep: string };
  onPlan: string; noData: string; barriersTitle: string; timesLabel: string; // {n}
  reviewsTitle: string; noReviews: string;
  reviewTrigger: Record<"day7" | "day15" | "day30" | "monthly" | "low_adherence" | "client" | "staff", string>;
  reviewStatus: Record<ReviewStatus, string>;
  notWorkingTitle: string; notWorkingText: string; notWorkingReasons: string; notWorkingNote: string; notWorkingSend: string;
  notWorkingDone: string; notWorkingBusy: string; notWorkingPick: string; cancel: string;
  reasons: Record<Reason, string>;
  detailsAndChoices: string;
  // "Add to home screen" card. The home-screen label is "Health Reset" (short_name in the manifest).
  // The quoted menu names are what phones set to English show; the icons help when the phone is in another language.
  install: {
    title: string; text: string; button: string;
    ios: [string, string, string]; // {share} {more} {add}: iPhone and iPad
    menu: [string, string, string]; // {menu}: Android browsers that don't offer the button
    notNow: string; done: string; ok: string;
  };
};

const en: AppDict = {
  tabs: { chat: "Chat", today: "Today", plan: "My plan", progress: "Progress" },
  programmeDay: "Day {day} of your {months}-month programme",
  joinTitle: "Finish joining the programme",
  joinText: "Answer a few questions about your health and your day (about 10 minutes). Then we draft your plan and a clinician checks it.",
  joinButton: "Start",
  statusTitle: "Where you are",
  statusSteps: ["Your answers are in", "Your plan is being drafted and checked by a clinician", "Plan ready: Saathi starts daily check-ins"],
  chips: { slept: "😴 Slept well", meds: "💊 Took my medicines", walked: "🚶 I walked", meal: "📷 Meal photo", notWorking: "🤔 Plan isn't working" },
  walkedPrompt: "How many minutes did you walk today?",
  changesTitle: "What changed in this version",
  versionNote: "Plan version {v}",
  progressTitle: "Your last 7 days",
  daysChecked: "{n} of 7 days with a check-in",
  areas: { meals: "Meals", movement: "Walking", medication: "Medicines", sleep: "Sleep" },
  onPlan: "on plan", noData: "No check-ins yet. Tell Saathi how your day went.",
  barriersTitle: "What got in the way", timesLabel: "{n}×",
  reviewsTitle: "Plan reviews", noReviews: "Your first review is on day 7.",
  reviewTrigger: { day7: "Day 7 review", day15: "Day 15 review", day30: "Day 30 review", monthly: "Monthly review", low_adherence: "Check-in review", client: "You asked for a change", staff: "Care team review" },
  reviewStatus: { drafting: "Being reviewed now", drafted: "A new version is with your clinician", no_change: "Reviewed: your plan stays the same", failed: "Your care team will review it by hand", approved: "New version approved", rejected: "Reviewed: keeping your current plan" },
  notWorkingTitle: "Is the plan not working for you?",
  notWorkingText: "Tell us what gets in the way. Your care team will look at adjusting your plan. A clinician approves every change, usually within a day or two. Until then, please continue with your current plan.",
  notWorkingReasons: "What makes it hard? Pick any.",
  notWorkingNote: "Anything else? (optional)",
  notWorkingSend: "Ask for a plan change",
  notWorkingDone: "Thank you. Your care team is looking at your plan. You will see any change here after a clinician approves it.",
  notWorkingBusy: "Your plan is already being reviewed. You will see any change here after a clinician approves it.",
  notWorkingPick: "Please pick a reason or write a few words.",
  cancel: "Cancel",
  reasons: { time: "No time", work: "Work", family_meals: "Family meals", eating_out: "Eating out", travel: "Travel", social: "Guests or functions", taste: "Don't like the food", hunger: "Still hungry", cost: "Cost", health: "Health problem", mood: "Stress or low mood", knowledge: "Not sure what to do", other: "Something else" },
  detailsAndChoices: "Your details and choices",
  install: {
    title: "Keep the app on your home screen",
    text: "Next time, open it with one tap, like any other app. No app store needed.",
    button: "Add to home screen",
    ios: [
      "Tap the Share button {share}. In Safari it may be under the three-dot button {more}.",
      "Choose {add} “Add to Home Screen”, then tap “Add”.",
      "Open Health Reset from your home screen and log in once.",
    ],
    menu: [
      "Open the browser menu {menu}.",
      "Choose “Add to Home screen” or “Install app”.",
      "Open Health Reset from your home screen.",
    ],
    notNow: "Not now",
    done: "Added. Look for Health Reset on your home screen.",
    ok: "OK",
  },
};

const hi: AppDict = {
  tabs: { chat: "चैट", today: "आज", plan: "मेरा प्लान", progress: "प्रगति" },
  programmeDay: "आपके {months} महीने के प्रोग्राम का दिन {day}",
  joinTitle: "प्रोग्राम से जुड़ना पूरा करें",
  joinText: "अपनी सेहत और दिनचर्या के बारे में कुछ सवालों के जवाब दें (लगभग 10 मिनट)। फिर हम आपका प्लान तैयार करेंगे और डॉक्टर उसे जाँचेंगे।",
  joinButton: "शुरू करें",
  statusTitle: "आप कहाँ हैं",
  statusSteps: ["आपके जवाब मिल गए", "आपका प्लान बन रहा है और डॉक्टर जाँच रहे हैं", "प्लान तैयार: साथी रोज़ आपसे बात करेगी"],
  chips: { slept: "😴 नींद अच्छी रही", meds: "💊 दवाई ले ली", walked: "🚶 मैं टहला", meal: "📷 खाने की फ़ोटो", notWorking: "🤔 प्लान नहीं चल पा रहा" },
  walkedPrompt: "आज आप कितने मिनट टहले?",
  changesTitle: "इस वर्ज़न में क्या बदला",
  versionNote: "प्लान वर्ज़न {v}",
  progressTitle: "आपके पिछले 7 दिन",
  daysChecked: "7 में से {n} दिन जानकारी दी",
  areas: { meals: "खाना", movement: "टहलना", medication: "दवाइयाँ", sleep: "नींद" },
  onPlan: "प्लान के अनुसार", noData: "अभी कोई जानकारी नहीं। साथी को बताइए आपका दिन कैसा रहा।",
  barriersTitle: "किस वजह से मुश्किल हुई", timesLabel: "{n} बार",
  reviewsTitle: "प्लान की समीक्षा", noReviews: "आपकी पहली समीक्षा दिन 7 पर होगी।",
  reviewTrigger: { day7: "दिन 7 की समीक्षा", day15: "दिन 15 की समीक्षा", day30: "दिन 30 की समीक्षा", monthly: "महीने की समीक्षा", low_adherence: "रोज़ की जानकारी से समीक्षा", client: "आपने बदलाव माँगा", staff: "केयर टीम की समीक्षा" },
  reviewStatus: { drafting: "अभी समीक्षा हो रही है", drafted: "नया वर्ज़न डॉक्टर के पास है", no_change: "समीक्षा हुई: प्लान वही रहेगा", failed: "आपकी केयर टीम खुद इसे देखेगी", approved: "नया वर्ज़न मंज़ूर हुआ", rejected: "समीक्षा हुई: अभी वाला प्लान ही रहेगा" },
  notWorkingTitle: "प्लान आपके लिए नहीं चल पा रहा?",
  notWorkingText: "बताइए क्या रुकावट आती है। आपकी केयर टीम प्लान में बदलाव देखेगी। हर बदलाव डॉक्टर मंज़ूर करते हैं, आम तौर पर एक-दो दिन में। तब तक अभी वाला प्लान ही जारी रखें।",
  notWorkingReasons: "किस वजह से मुश्किल होती है? जो भी लागू हो चुनें।",
  notWorkingNote: "और कुछ? (चाहें तो)",
  notWorkingSend: "प्लान बदलने को कहें",
  notWorkingDone: "धन्यवाद। आपकी केयर टीम आपका प्लान देख रही है। डॉक्टर की मंज़ूरी के बाद कोई भी बदलाव यहीं दिखेगा।",
  notWorkingBusy: "आपके प्लान की समीक्षा पहले से हो रही है। डॉक्टर की मंज़ूरी के बाद कोई भी बदलाव यहीं दिखेगा।",
  notWorkingPick: "कृपया कोई वजह चुनें या कुछ शब्द लिखें।",
  cancel: "रहने दें",
  reasons: { time: "समय नहीं", work: "काम", family_meals: "घर का खाना", eating_out: "बाहर खाना", travel: "सफ़र", social: "मेहमान या समारोह", taste: "स्वाद पसंद नहीं", hunger: "भूख रह जाती है", cost: "ख़र्च", health: "तबियत", mood: "तनाव या मन उदास", knowledge: "समझ नहीं आता क्या करें", other: "कुछ और" },
  detailsAndChoices: "आपकी जानकारी और विकल्प",
  install: {
    title: "ऐप को अपनी होम स्क्रीन पर रखें",
    text: "अगली बार किसी भी ऐप की तरह एक टैप में खोलें। ऐप स्टोर की ज़रूरत नहीं।",
    button: "होम स्क्रीन पर जोड़ें",
    ios: [
      "शेयर बटन {share} दबाएँ। Safari में यह तीन बिंदु वाले बटन {more} के अंदर हो सकता है।",
      "{add} “Add to Home Screen” चुनें, फिर “Add” दबाएँ।",
      "होम स्क्रीन से Health Reset खोलें और एक बार लॉग इन करें।",
    ],
    menu: [
      "ब्राउज़र का मेनू {menu} खोलें।",
      "“Add to Home screen” या “Install app” चुनें।",
      "होम स्क्रीन से Health Reset खोलें।",
    ],
    notNow: "अभी नहीं",
    done: "जुड़ गया। अपनी होम स्क्रीन पर Health Reset देखें।",
    ok: "ठीक है",
  },
};

const kn: AppDict = {
  tabs: { chat: "ಚಾಟ್", today: "ಇಂದು", plan: "ನನ್ನ ಯೋಜನೆ", progress: "ಪ್ರಗತಿ" },
  programmeDay: "ನಿಮ್ಮ {months} ತಿಂಗಳ ಕಾರ್ಯಕ್ರಮದ {day}ನೇ ದಿನ",
  joinTitle: "ಕಾರ್ಯಕ್ರಮಕ್ಕೆ ಸೇರುವುದನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ",
  joinText: "ನಿಮ್ಮ ಆರೋಗ್ಯ ಮತ್ತು ದಿನಚರಿಯ ಬಗ್ಗೆ ಕೆಲವು ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ (ಸುಮಾರು 10 ನಿಮಿಷ). ನಂತರ ನಾವು ನಿಮ್ಮ ಯೋಜನೆ ರೂಪಿಸುತ್ತೇವೆ, ವೈದ್ಯರು ಪರಿಶೀಲಿಸುತ್ತಾರೆ.",
  joinButton: "ಶುರು ಮಾಡಿ",
  statusTitle: "ನೀವು ಎಲ್ಲಿದ್ದೀರಿ",
  statusSteps: ["ನಿಮ್ಮ ಉತ್ತರಗಳು ಬಂದಿವೆ", "ನಿಮ್ಮ ಯೋಜನೆ ತಯಾರಾಗುತ್ತಿದೆ, ವೈದ್ಯರು ಪರಿಶೀಲಿಸುತ್ತಿದ್ದಾರೆ", "ಯೋಜನೆ ಸಿದ್ಧ: ಸಾಥಿ ಪ್ರತಿದಿನ ಮಾತನಾಡಿಸುತ್ತಾಳೆ"],
  chips: { slept: "😴 ನಿದ್ದೆ ಚೆನ್ನಾಗಿತ್ತು", meds: "💊 ಔಷಧಿ ತೆಗೆದುಕೊಂಡೆ", walked: "🚶 ನಾನು ನಡೆದೆ", meal: "📷 ಊಟದ ಫೋಟೋ", notWorking: "🤔 ಯೋಜನೆ ಹೊಂದುತ್ತಿಲ್ಲ" },
  walkedPrompt: "ಇಂದು ಎಷ್ಟು ನಿಮಿಷ ನಡೆದಿರಿ?",
  changesTitle: "ಈ ಆವೃತ್ತಿಯಲ್ಲಿ ಏನು ಬದಲಾಗಿದೆ",
  versionNote: "ಯೋಜನೆಯ ಆವೃತ್ತಿ {v}",
  progressTitle: "ನಿಮ್ಮ ಕಳೆದ 7 ದಿನಗಳು",
  daysChecked: "7 ರಲ್ಲಿ {n} ದಿನ ಮಾಹಿತಿ ನೀಡಿದ್ದೀರಿ",
  areas: { meals: "ಊಟ", movement: "ನಡಿಗೆ", medication: "ಔಷಧಿಗಳು", sleep: "ನಿದ್ದೆ" },
  onPlan: "ಯೋಜನೆಯಂತೆ", noData: "ಇನ್ನೂ ಮಾಹಿತಿ ಇಲ್ಲ. ನಿಮ್ಮ ದಿನ ಹೇಗಿತ್ತು ಎಂದು ಸಾಥಿಗೆ ತಿಳಿಸಿ.",
  barriersTitle: "ಯಾವುದು ಅಡ್ಡಿಯಾಯಿತು", timesLabel: "{n} ಬಾರಿ",
  reviewsTitle: "ಯೋಜನೆಯ ಪರಿಶೀಲನೆ", noReviews: "ನಿಮ್ಮ ಮೊದಲ ಪರಿಶೀಲನೆ 7ನೇ ದಿನ.",
  reviewTrigger: { day7: "7ನೇ ದಿನದ ಪರಿಶೀಲನೆ", day15: "15ನೇ ದಿನದ ಪರಿಶೀಲನೆ", day30: "30ನೇ ದಿನದ ಪರಿಶೀಲನೆ", monthly: "ತಿಂಗಳ ಪರಿಶೀಲನೆ", low_adherence: "ದಿನದ ಮಾಹಿತಿಯ ಪರಿಶೀಲನೆ", client: "ನೀವು ಬದಲಾವಣೆ ಕೇಳಿದಿರಿ", staff: "ಕೇರ್ ತಂಡದ ಪರಿಶೀಲನೆ" },
  reviewStatus: { drafting: "ಈಗ ಪರಿಶೀಲನೆ ನಡೆಯುತ್ತಿದೆ", drafted: "ಹೊಸ ಆವೃತ್ತಿ ವೈದ್ಯರ ಬಳಿ ಇದೆ", no_change: "ಪರಿಶೀಲಿಸಲಾಗಿದೆ: ಯೋಜನೆ ಹಾಗೆಯೇ ಇರುತ್ತದೆ", failed: "ನಿಮ್ಮ ಕೇರ್ ತಂಡ ಇದನ್ನು ಸ್ವತಃ ನೋಡುತ್ತದೆ", approved: "ಹೊಸ ಆವೃತ್ತಿ ಅನುಮೋದನೆಯಾಗಿದೆ", rejected: "ಪರಿಶೀಲಿಸಲಾಗಿದೆ: ಈಗಿನ ಯೋಜನೆಯೇ ಮುಂದುವರಿಯುತ್ತದೆ" },
  notWorkingTitle: "ಯೋಜನೆ ನಿಮಗೆ ಹೊಂದುತ್ತಿಲ್ಲವೇ?",
  notWorkingText: "ಏನು ಅಡ್ಡಿಯಾಗುತ್ತಿದೆ ಎಂದು ತಿಳಿಸಿ. ನಿಮ್ಮ ಕೇರ್ ತಂಡ ಯೋಜನೆಯಲ್ಲಿ ಬದಲಾವಣೆ ನೋಡುತ್ತದೆ. ಪ್ರತಿ ಬದಲಾವಣೆಯನ್ನು ವೈದ್ಯರು ಅನುಮೋದಿಸುತ್ತಾರೆ, ಸಾಮಾನ್ಯವಾಗಿ ಒಂದೆರಡು ದಿನಗಳಲ್ಲಿ. ಅಲ್ಲಿಯವರೆಗೆ ಈಗಿನ ಯೋಜನೆಯನ್ನೇ ಮುಂದುವರಿಸಿ.",
  notWorkingReasons: "ಯಾವುದು ಕಷ್ಟವಾಗುತ್ತಿದೆ? ಅನ್ವಯಿಸುವುದನ್ನು ಆರಿಸಿ.",
  notWorkingNote: "ಇನ್ನೇನಾದರೂ? (ಬೇಕಿದ್ದರೆ)",
  notWorkingSend: "ಯೋಜನೆ ಬದಲಾಯಿಸಲು ಕೇಳಿ",
  notWorkingDone: "ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ಕೇರ್ ತಂಡ ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ನೋಡುತ್ತಿದೆ. ವೈದ್ಯರ ಅನುಮೋದನೆಯ ನಂತರ ಯಾವುದೇ ಬದಲಾವಣೆ ಇಲ್ಲೇ ಕಾಣಿಸುತ್ತದೆ.",
  notWorkingBusy: "ನಿಮ್ಮ ಯೋಜನೆಯ ಪರಿಶೀಲನೆ ಈಗಾಗಲೇ ನಡೆಯುತ್ತಿದೆ. ವೈದ್ಯರ ಅನುಮೋದನೆಯ ನಂತರ ಯಾವುದೇ ಬದಲಾವಣೆ ಇಲ್ಲೇ ಕಾಣಿಸುತ್ತದೆ.",
  notWorkingPick: "ದಯವಿಟ್ಟು ಒಂದು ಕಾರಣ ಆರಿಸಿ ಅಥವಾ ಕೆಲವು ಪದಗಳನ್ನು ಬರೆಯಿರಿ.",
  cancel: "ಬೇಡ",
  reasons: { time: "ಸಮಯವಿಲ್ಲ", work: "ಕೆಲಸ", family_meals: "ಮನೆಯ ಊಟ", eating_out: "ಹೊರಗೆ ಊಟ", travel: "ಪ್ರಯಾಣ", social: "ಅತಿಥಿಗಳು ಅಥವಾ ಸಮಾರಂಭ", taste: "ರುಚಿ ಇಷ್ಟವಿಲ್ಲ", hunger: "ಹಸಿವು ಉಳಿಯುತ್ತದೆ", cost: "ಖರ್ಚು", health: "ಆರೋಗ್ಯ ತೊಂದರೆ", mood: "ಒತ್ತಡ ಅಥವಾ ಬೇಸರ", knowledge: "ಏನು ಮಾಡಬೇಕು ಗೊತ್ತಿಲ್ಲ", other: "ಬೇರೆ ಏನಾದರೂ" },
  detailsAndChoices: "ನಿಮ್ಮ ವಿವರಗಳು ಮತ್ತು ಆಯ್ಕೆಗಳು",
  install: {
    title: "ಆಪ್ ಅನ್ನು ನಿಮ್ಮ ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ನಲ್ಲಿ ಇರಿಸಿ",
    text: "ಮುಂದಿನ ಸಲ ಬೇರೆ ಆಪ್‌ಗಳಂತೆ ಒಂದೇ ಟ್ಯಾಪ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ. ಆಪ್ ಸ್ಟೋರ್ ಬೇಕಿಲ್ಲ.",
    button: "ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ ಸೇರಿಸಿ",
    ios: [
      "ಶೇರ್ ಬಟನ್ {share} ಒತ್ತಿ. Safari ಯಲ್ಲಿ ಇದು ಮೂರು ಚುಕ್ಕೆಗಳ ಬಟನ್ {more} ಒಳಗೆ ಇರಬಹುದು.",
      "{add} “Add to Home Screen” ಆಯ್ಕೆಮಾಡಿ, ನಂತರ “Add” ಒತ್ತಿ.",
      "ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ನಿಂದ Health Reset ತೆರೆಯಿರಿ ಮತ್ತು ಒಮ್ಮೆ ಲಾಗ್ ಇನ್ ಮಾಡಿ.",
    ],
    menu: [
      "ಬ್ರೌಸರ್ ಮೆನು {menu} ತೆರೆಯಿರಿ.",
      "“Add to Home screen” ಅಥವಾ “Install app” ಆಯ್ಕೆಮಾಡಿ.",
      "ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ನಿಂದ Health Reset ತೆರೆಯಿರಿ.",
    ],
    notNow: "ಈಗ ಬೇಡ",
    done: "ಸೇರಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ನಲ್ಲಿ Health Reset ನೋಡಿ.",
    ok: "ಸರಿ",
  },
};

export const APP: Record<Lang, AppDict> = { en, hi, kn };

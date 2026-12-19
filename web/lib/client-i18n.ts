// Words for the client account pages (sign-up, login, /app) in each language.
// Hindi and Kannada were written by AI: a native speaker must check them.
import type { Lang } from "./i18n";

export type ClientDict = {
  loginLink: string;
  signupTitle: string;
  loginTitle: string;
  name: string;
  email: string;
  password: string;
  passwordHint: string;
  signupButton: string;
  loginButton: string;
  toLogin: string;
  toSignup: string;
  checkEmail: string;
  working: string;
  errors: { generic: string; badLogin: string; weakPassword: string; exists: string; required: string };
  app: {
    hello: string; // {name}
    logout: string;
    notLinkedTitle: string;
    notLinked: string;
    waitingTitle: string;
    waiting: string;
    planTitle: string;
    approvedBy: string; // {name} {date}
    message: string;
    meals: string;
    day: string;
    walking: string;
    minutes: string;
    habits: string;
    medicines: string;
    medicinesNote: string;
    target: string;
    detailsTitle: string;
    phone: string;
    language: string;
    privacy: string;
    choicesTitle: string;
    stop: string;
    stopConfirm: string;
    stopped: string;
    del: string;
    delConfirm: string;
    deleted: string;
    optedOut: string;
    emergency: string;
  };
};

export const CLIENT: Record<Lang, ClientDict> = {
  en: {
    loginLink: "Client login",
    signupTitle: "Create your account",
    loginTitle: "Log in",
    name: "Your name",
    email: "Email",
    password: "Password",
    passwordHint: "At least 8 characters.",
    signupButton: "Create account",
    loginButton: "Log in",
    toLogin: "Already have an account? Log in",
    toSignup: "New here? Create an account",
    checkEmail: "Almost done. We sent a link to {email}. Open it to confirm your account.",
    working: "Please wait…",
    errors: {
      generic: "Something went wrong. Please try again.",
      badLogin: "That email and password do not match.",
      weakPassword: "Please use a password of at least 8 characters.",
      exists: "An account with this email already exists. Please log in.",
      required: "Please fill in every field.",
    },
    app: {
      hello: "Hello, {name}",
      logout: "Log out",
      notLinkedTitle: "We are connecting your account",
      notLinked: "Our team will connect this account to your programme sign-up, usually within a day. Your plan will appear here after that.",
      waitingTitle: "Your plan is being prepared",
      waiting: "A clinician must check and approve your plan before you see it. We will tell you on WhatsApp when it is ready.",
      planTitle: "Your plan",
      approvedBy: "Approved by {name} on {date}",
      message: "From your care team",
      meals: "Meals",
      day: "Day",
      walking: "Walking and activity",
      minutes: "minutes a day",
      habits: "Daily habits",
      medicines: "Medicine reminders",
      medicinesNote: "Take your medicines exactly as your doctor prescribed. Ask your doctor before changing anything.",
      target: "This week's goal",
      detailsTitle: "Your details",
      phone: "WhatsApp number",
      language: "Language",
      privacy: "How we use your information",
      choicesTitle: "Your choices",
      stop: "Stop messages",
      stopConfirm: "Stop all messages from Saathi?",
      stopped: "Done. Saathi will not message you. Tell our team if you want to start again.",
      del: "Delete my data",
      delConfirm: "Ask us to delete all your information? Your programme will stop.",
      deleted: "Your request is recorded. Our team will delete your information and confirm with you.",
      optedOut: "You have stopped messages.",
      emergency: "Saathi is an AI companion, not a doctor. In an emergency, call 112.",
    },
  },
  hi: {
    loginLink: "क्लाइंट लॉगिन",
    signupTitle: "अपना अकाउंट बनाएँ",
    loginTitle: "लॉग इन करें",
    name: "आपका नाम",
    email: "ईमेल",
    password: "पासवर्ड",
    passwordHint: "कम से कम 8 अक्षर।",
    signupButton: "अकाउंट बनाएँ",
    loginButton: "लॉग इन करें",
    toLogin: "पहले से अकाउंट है? लॉग इन करें",
    toSignup: "नए हैं? अकाउंट बनाएँ",
    checkEmail: "बस एक कदम बाकी। हमने {email} पर एक लिंक भेजा है। अकाउंट पक्का करने के लिए उसे खोलें।",
    working: "कृपया रुकें…",
    errors: {
      generic: "कुछ गड़बड़ हो गई। कृपया फिर से कोशिश करें।",
      badLogin: "ईमेल और पासवर्ड मेल नहीं खाते।",
      weakPassword: "कृपया कम से कम 8 अक्षर का पासवर्ड रखें।",
      exists: "इस ईमेल से अकाउंट पहले से है। कृपया लॉग इन करें।",
      required: "कृपया सभी जानकारी भरें।",
    },
    app: {
      hello: "नमस्ते, {name} जी",
      logout: "लॉग आउट",
      notLinkedTitle: "हम आपका अकाउंट जोड़ रहे हैं",
      notLinked: "हमारी टीम इस अकाउंट को आपके प्रोग्राम साइन-अप से जोड़ेगी, आमतौर पर एक दिन में। उसके बाद आपकी योजना यहाँ दिखेगी।",
      waitingTitle: "आपकी योजना तैयार हो रही है",
      waiting: "आपको दिखाने से पहले डॉक्टर आपकी योजना जाँचकर मंज़ूर करेंगे। तैयार होने पर हम WhatsApp पर बताएँगे।",
      planTitle: "आपकी योजना",
      approvedBy: "{name} द्वारा {date} को मंज़ूर",
      message: "आपकी केयर टीम की ओर से",
      meals: "खाना",
      day: "दिन",
      walking: "टहलना और व्यायाम",
      minutes: "मिनट रोज़",
      habits: "रोज़ की आदतें",
      medicines: "दवाई की याद",
      medicinesNote: "दवाइयाँ ठीक वैसे ही लें जैसे डॉक्टर ने बताया है। कुछ भी बदलने से पहले डॉक्टर से पूछें।",
      target: "इस हफ़्ते का लक्ष्य",
      detailsTitle: "आपकी जानकारी",
      phone: "WhatsApp नंबर",
      language: "भाषा",
      privacy: "हम आपकी जानकारी का उपयोग कैसे करते हैं",
      choicesTitle: "आपके विकल्प",
      stop: "संदेश बंद करें",
      stopConfirm: "साथी के सभी संदेश बंद करें?",
      stopped: "हो गया। साथी अब आपको संदेश नहीं भेजेगी। फिर से शुरू करना हो तो हमारी टीम को बताएँ।",
      del: "मेरी जानकारी मिटाएँ",
      delConfirm: "क्या आप अपनी पूरी जानकारी मिटवाना चाहते हैं? आपका प्रोग्राम बंद हो जाएगा।",
      deleted: "आपका अनुरोध दर्ज हो गया है। हमारी टीम आपकी जानकारी मिटाकर आपको बताएगी।",
      optedOut: "आपने संदेश बंद किए हुए हैं।",
      emergency: "साथी एक AI सहायक है, डॉक्टर नहीं। आपात स्थिति में 112 पर कॉल करें।",
    },
  },
  kn: {
    loginLink: "ಕ್ಲೈಂಟ್ ಲಾಗಿನ್",
    signupTitle: "ನಿಮ್ಮ ಖಾತೆ ತೆರೆಯಿರಿ",
    loginTitle: "ಲಾಗ್ ಇನ್",
    name: "ನಿಮ್ಮ ಹೆಸರು",
    email: "ಇಮೇಲ್",
    password: "ಪಾಸ್‌ವರ್ಡ್",
    passwordHint: "ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು.",
    signupButton: "ಖಾತೆ ತೆರೆಯಿರಿ",
    loginButton: "ಲಾಗ್ ಇನ್",
    toLogin: "ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ? ಲಾಗ್ ಇನ್ ಮಾಡಿ",
    toSignup: "ಹೊಸಬರೇ? ಖಾತೆ ತೆರೆಯಿರಿ",
    checkEmail: "ಇನ್ನೊಂದು ಹೆಜ್ಜೆ. {email} ಗೆ ಒಂದು ಲಿಂಕ್ ಕಳುಹಿಸಿದ್ದೇವೆ. ಖಾತೆ ಖಚಿತಪಡಿಸಲು ಅದನ್ನು ತೆರೆಯಿರಿ.",
    working: "ದಯವಿಟ್ಟು ಕಾಯಿರಿ…",
    errors: {
      generic: "ಏನೋ ತಪ್ಪಾಯಿತು. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      badLogin: "ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಹೊಂದುತ್ತಿಲ್ಲ.",
      weakPassword: "ದಯವಿಟ್ಟು ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳ ಪಾಸ್‌ವರ್ಡ್ ಬಳಸಿ.",
      exists: "ಈ ಇಮೇಲ್‌ನಲ್ಲಿ ಈಗಾಗಲೇ ಖಾತೆ ಇದೆ. ದಯವಿಟ್ಟು ಲಾಗ್ ಇನ್ ಮಾಡಿ.",
      required: "ದಯವಿಟ್ಟು ಎಲ್ಲಾ ವಿವರಗಳನ್ನು ತುಂಬಿ.",
    },
    app: {
      hello: "ನಮಸ್ಕಾರ, {name}",
      logout: "ಲಾಗ್ ಔಟ್",
      notLinkedTitle: "ನಿಮ್ಮ ಖಾತೆಯನ್ನು ಜೋಡಿಸುತ್ತಿದ್ದೇವೆ",
      notLinked: "ನಮ್ಮ ತಂಡ ಈ ಖಾತೆಯನ್ನು ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮದ ನೋಂದಣಿಗೆ ಜೋಡಿಸುತ್ತದೆ, ಸಾಮಾನ್ಯವಾಗಿ ಒಂದು ದಿನದೊಳಗೆ. ನಂತರ ನಿಮ್ಮ ಯೋಜನೆ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.",
      waitingTitle: "ನಿಮ್ಮ ಯೋಜನೆ ತಯಾರಾಗುತ್ತಿದೆ",
      waiting: "ನಿಮಗೆ ತೋರಿಸುವ ಮೊದಲು ವೈದ್ಯರು ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸಬೇಕು. ಸಿದ್ಧವಾದಾಗ WhatsApp ನಲ್ಲಿ ತಿಳಿಸುತ್ತೇವೆ.",
      planTitle: "ನಿಮ್ಮ ಯೋಜನೆ",
      approvedBy: "{name} ಅವರಿಂದ {date} ರಂದು ಅನುಮೋದಿತ",
      message: "ನಿಮ್ಮ ಆರೈಕೆ ತಂಡದಿಂದ",
      meals: "ಊಟ",
      day: "ದಿನ",
      walking: "ನಡಿಗೆ ಮತ್ತು ವ್ಯಾಯಾಮ",
      minutes: "ನಿಮಿಷ ಪ್ರತಿದಿನ",
      habits: "ದಿನನಿತ್ಯದ ಅಭ್ಯಾಸಗಳು",
      medicines: "ಔಷಧಿ ನೆನಪು",
      medicinesNote: "ವೈದ್ಯರು ಹೇಳಿದಂತೆಯೇ ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳಿ. ಏನನ್ನಾದರೂ ಬದಲಾಯಿಸುವ ಮೊದಲು ವೈದ್ಯರನ್ನು ಕೇಳಿ.",
      target: "ಈ ವಾರದ ಗುರಿ",
      detailsTitle: "ನಿಮ್ಮ ವಿವರಗಳು",
      phone: "WhatsApp ಸಂಖ್ಯೆ",
      language: "ಭಾಷೆ",
      privacy: "ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ನಾವು ಹೇಗೆ ಬಳಸುತ್ತೇವೆ",
      choicesTitle: "ನಿಮ್ಮ ಆಯ್ಕೆಗಳು",
      stop: "ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಿ",
      stopConfirm: "ಸಾಥಿಯ ಎಲ್ಲಾ ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಬೇಕೇ?",
      stopped: "ಆಯಿತು. ಸಾಥಿ ಇನ್ನು ನಿಮಗೆ ಸಂದೇಶ ಕಳುಹಿಸುವುದಿಲ್ಲ. ಮತ್ತೆ ಶುರು ಮಾಡಬೇಕಾದರೆ ನಮ್ಮ ತಂಡಕ್ಕೆ ತಿಳಿಸಿ.",
      del: "ನನ್ನ ಮಾಹಿತಿ ಅಳಿಸಿ",
      delConfirm: "ನಿಮ್ಮ ಎಲ್ಲಾ ಮಾಹಿತಿಯನ್ನು ಅಳಿಸಲು ಕೇಳಬೇಕೇ? ನಿಮ್ಮ ಕಾರ್ಯಕ್ರಮ ನಿಲ್ಲುತ್ತದೆ.",
      deleted: "ನಿಮ್ಮ ವಿನಂತಿ ದಾಖಲಾಗಿದೆ. ನಮ್ಮ ತಂಡ ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ಅಳಿಸಿ ನಿಮಗೆ ತಿಳಿಸುತ್ತದೆ.",
      optedOut: "ನೀವು ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಿದ್ದೀರಿ.",
      emergency: "ಸಾಥಿ ಒಬ್ಬ AI ಜೊತೆಗಾರ್ತಿ, ವೈದ್ಯರಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.",
    },
  },
};

export const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

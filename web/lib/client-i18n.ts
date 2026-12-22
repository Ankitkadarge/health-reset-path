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
  showPassword: string;
  hidePassword: string;
  signupButton: string;
  loginButton: string;
  checkEmail: string;
  working: string;
  errors: { generic: string; badLogin: string; weakPassword: string; exists: string; required: string; updated: string; restarted: string; offline: string };
  app: {
    hello: string; // {name}
    logout: string;
    notLinkedTitle: string;
    notLinked: string;
    waitingTitle: string;
    waiting: string;
    planTitle: string;
    approvedBy: string; // {name} {date}
    demoPlan: string; // {date}: a demo plan, made by AI and not reviewed by a clinician
    waitingDemo: string; // demo mode: the plan arrives in minutes, unreviewed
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
    aiNotDoctor: string;  // under Saathi's name at the top of the chat
    minShort: string;     // after the minutes box: "min"
    todayTitle: string;
    todayDay: string;
    quickTitle: string;
    sleptWell: string;
    sleptBad: string;
    medsTaken: string;
    medsMissed: string;
    walkedLabel: string;
    logWalk: string;
    loggedToday: string;
    listTitle: string;     // today's list, in the Today tab
    listNote: string;
    listProgress: string;  // {done} {total}
    allDone: string;
    markDone: string;
    doneUndo: string;      // read out on a ticked step
    missedLabel: string;
    walkSoFar: string;     // {n} {goal}
    chatTitle: string;
    chatHint: string;
    chatPlaceholder: string;
    send: string;
    addPhoto: string;
    removePhoto: string;
    chatEmpty: string;
    errTooMany: string;
    errSignin: string;
    errPaused: string;
    you: string;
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
    showPassword: "Show password",
    hidePassword: "Hide password",
    signupButton: "Create account",
    loginButton: "Log in",
    checkEmail: "Almost done. We sent a link to {email}. Open it to confirm your account.",
    working: "Please wait…",
    errors: {
      generic: "Something went wrong. Please try again.",
      updated: "The app was just updated. Please try again.",
      restarted: "The app restarted to reconnect. Please try again.",
      offline: "Could not connect. Please check your internet and try again.",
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
      waiting: "A doctor or dietitian checks and approves your plan before you see it, usually within a day. It will appear here, and Saathi will greet you in the chat.",
      planTitle: "Your plan",
      approvedBy: "Approved by {name} on {date}",
      demoPlan: "Demo plan, made by AI on {date}. Not yet reviewed by a doctor or dietitian: follow your own doctor's advice.",
      waitingDemo: "Our AI is making your demo plan. It usually appears here within a few minutes, and Saathi will greet you in the chat. It is not reviewed by a doctor or dietitian first.",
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
      phone: "Mobile number",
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
      aiNotDoctor: "Not a doctor. In an emergency, call 112.",
      minShort: "min",
      todayTitle: "Today",
      todayDay: "Day {n} of your plan",
      quickTitle: "Quick check-in",
      sleptWell: "😴 Slept well",
      sleptBad: "😕 Slept badly",
      medsTaken: "💊 Took my medicines as prescribed",
      medsMissed: "💊 Missed a medicine",
      walkedLabel: "Minutes walked today",
      logWalk: "Save",
      loggedToday: "Done today",
      listTitle: "Today's list",
      listNote: "Small steps from your plan. Tick each one off as you go, and Saathi sends a short report in the evening.",
      listProgress: "{done} of {total} done",
      allDone: "Every step done today. Well done!",
      markDone: "Mark done",
      doneUndo: "Done. Tap to undo.",
      missedLabel: "Missed today",
      walkSoFar: "{n} of {goal} minutes so far",
      chatTitle: "Saathi, your AI companion",
      chatHint: "Tell Saathi what you ate, send a photo of your meal, or ask about your plan.",
      chatPlaceholder: "Type a message…",
      send: "Send",
      addPhoto: "📷 Photo",
      removePhoto: "Remove photo",
      chatEmpty: "No messages yet. Say hello to Saathi!",
      errTooMany: "You have sent many messages this hour. Please try again a little later.",
      errSignin: "You have been signed out. Please reload the page and log in again.",
      errPaused: "You have stopped messages. Type START in the chat to begin again.",
      you: "You",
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
    showPassword: "पासवर्ड दिखाएँ",
    hidePassword: "पासवर्ड छिपाएँ",
    signupButton: "अकाउंट बनाएँ",
    loginButton: "लॉग इन करें",
    checkEmail: "बस एक कदम बाकी। हमने {email} पर एक लिंक भेजा है। अकाउंट पक्का करने के लिए उसे खोलें।",
    working: "कृपया रुकें…",
    errors: {
      generic: "कुछ गड़बड़ हो गई। कृपया फिर से कोशिश करें।",
      updated: "ऐप अभी अपडेट हुआ है। कृपया फिर से कोशिश करें।",
      restarted: "दोबारा जुड़ने के लिए ऐप फिर से शुरू हुआ है। कृपया फिर से कोशिश करें।",
      offline: "जुड़ नहीं पाया। कृपया अपना इंटरनेट देखें और फिर से कोशिश करें।",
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
      waiting: "आपको दिखाने से पहले डॉक्टर या डायटीशियन आपका प्लान जाँचकर मंज़ूर करेंगे, आम तौर पर एक दिन के अंदर। प्लान यहीं दिखेगा और साथी चैट में आपसे बात करेगी।",
      planTitle: "आपकी योजना",
      approvedBy: "{name} द्वारा {date} को मंज़ूर",
      demoPlan: "डेमो प्लान, AI ने {date} को बनाया। अभी किसी डॉक्टर या डायटीशियन ने नहीं जाँचा है: अपने डॉक्टर की सलाह मानें।",
      waitingDemo: "हमारा AI आपका डेमो प्लान बना रहा है। आम तौर पर कुछ ही मिनटों में यह यहाँ दिखेगा और साथी चैट में आपसे बात करेगी। इसे पहले कोई डॉक्टर या डायटीशियन नहीं जाँचता।",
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
      phone: "मोबाइल नंबर",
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
      aiNotDoctor: "डॉक्टर नहीं। आपात स्थिति में 112 पर कॉल करें।",
      minShort: "मिनट",
      todayTitle: "आज",
      todayDay: "आपकी योजना का दिन {n}",
      quickTitle: "झटपट जानकारी दें",
      sleptWell: "😴 नींद अच्छी रही",
      sleptBad: "😕 नींद ठीक नहीं रही",
      medsTaken: "💊 दवाइयाँ डॉक्टर के बताए अनुसार लीं",
      medsMissed: "💊 एक दवाई छूट गई",
      walkedLabel: "आज कितने मिनट टहले",
      logWalk: "सेव करें",
      loggedToday: "आज हो गया",
      listTitle: "आज की सूची",
      listNote: "आपकी योजना के छोटे-छोटे कदम। हर कदम पूरा होते ही टिक करें, शाम को साथी एक छोटी सी रिपोर्ट भेजेगी।",
      listProgress: "{total} में से {done} पूरे",
      allDone: "आज के सारे कदम पूरे। शाबाश!",
      markDone: "पूरा हुआ",
      doneUndo: "पूरा हो गया। हटाने के लिए टैप करें।",
      missedLabel: "आज छूट गई",
      walkSoFar: "अब तक {goal} में से {n} मिनट",
      chatTitle: "साथी, आपकी AI सहायक",
      chatHint: "साथी को बताएँ आपने क्या खाया, खाने की फ़ोटो भेजें, या अपनी योजना के बारे में पूछें।",
      chatPlaceholder: "संदेश लिखें…",
      send: "भेजें",
      addPhoto: "📷 फ़ोटो",
      removePhoto: "फ़ोटो हटाएँ",
      chatEmpty: "अभी कोई संदेश नहीं। साथी को नमस्ते कहें!",
      errTooMany: "आपने इस घंटे बहुत संदेश भेजे हैं। कृपया थोड़ी देर बाद कोशिश करें।",
      errSignin: "आप साइन आउट हो गए हैं। कृपया पेज दोबारा खोलें और फिर से लॉग इन करें।",
      errPaused: "आपने संदेश बंद किए हुए हैं। फिर से शुरू करने के लिए चैट में START लिखें।",
      you: "आप",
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
    showPassword: "ಪಾಸ್‌ವರ್ಡ್ ತೋರಿಸಿ",
    hidePassword: "ಪಾಸ್‌ವರ್ಡ್ ಮರೆಮಾಡಿ",
    signupButton: "ಖಾತೆ ತೆರೆಯಿರಿ",
    loginButton: "ಲಾಗ್ ಇನ್",
    checkEmail: "ಇನ್ನೊಂದು ಹೆಜ್ಜೆ. {email} ಗೆ ಒಂದು ಲಿಂಕ್ ಕಳುಹಿಸಿದ್ದೇವೆ. ಖಾತೆ ಖಚಿತಪಡಿಸಲು ಅದನ್ನು ತೆರೆಯಿರಿ.",
    working: "ದಯವಿಟ್ಟು ಕಾಯಿರಿ…",
    errors: {
      generic: "ಏನೋ ತಪ್ಪಾಯಿತು. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      updated: "ಆಪ್ ಈಗಷ್ಟೇ ಅಪ್‌ಡೇಟ್ ಆಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      restarted: "ಮತ್ತೆ ಸಂಪರ್ಕಿಸಲು ಆಪ್ ಮರುಪ್ರಾರಂಭವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      offline: "ಸಂಪರ್ಕ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ, ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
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
      waiting: "ನಿಮಗೆ ತೋರಿಸುವ ಮೊದಲು ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸುತ್ತಾರೆ, ಸಾಮಾನ್ಯವಾಗಿ ಒಂದು ದಿನದೊಳಗೆ. ಯೋಜನೆ ಇಲ್ಲೇ ಕಾಣಿಸುತ್ತದೆ, ಸಾಥಿ ಚಾಟ್‌ನಲ್ಲಿ ನಿಮ್ಮನ್ನು ಮಾತನಾಡಿಸುತ್ತಾಳೆ.",
      planTitle: "ನಿಮ್ಮ ಯೋಜನೆ",
      approvedBy: "{name} ಅವರಿಂದ {date} ರಂದು ಅನುಮೋದಿತ",
      demoPlan: "ಡೆಮೊ ಯೋಜನೆ, {date} ರಂದು AI ತಯಾರಿಸಿದೆ. ಇನ್ನೂ ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ಪರಿಶೀಲಿಸಿಲ್ಲ: ನಿಮ್ಮ ವೈದ್ಯರ ಸಲಹೆಯನ್ನು ಪಾಲಿಸಿ.",
      waitingDemo: "ನಮ್ಮ AI ನಿಮ್ಮ ಡೆಮೊ ಯೋಜನೆ ತಯಾರಿಸುತ್ತಿದೆ. ಸಾಮಾನ್ಯವಾಗಿ ಕೆಲವೇ ನಿಮಿಷಗಳಲ್ಲಿ ಅದು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ, ಸಾಥಿ ಚಾಟ್‌ನಲ್ಲಿ ನಿಮ್ಮನ್ನು ಮಾತನಾಡಿಸುತ್ತಾಳೆ. ಇದನ್ನು ಮೊದಲು ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು ಪರಿಶೀಲಿಸುವುದಿಲ್ಲ.",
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
      phone: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ",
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
      aiNotDoctor: "ವೈದ್ಯರಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.",
      minShort: "ನಿಮಿಷ",
      todayTitle: "ಇಂದು",
      todayDay: "ನಿಮ್ಮ ಯೋಜನೆಯ ದಿನ {n}",
      quickTitle: "ತ್ವರಿತ ಮಾಹಿತಿ",
      sleptWell: "😴 ನಿದ್ದೆ ಚೆನ್ನಾಗಿತ್ತು",
      sleptBad: "😕 ನಿದ್ದೆ ಸರಿಯಾಗಲಿಲ್ಲ",
      medsTaken: "💊 ವೈದ್ಯರು ಹೇಳಿದಂತೆ ಔಷಧಿ ತೆಗೆದುಕೊಂಡೆ",
      medsMissed: "💊 ಒಂದು ಔಷಧಿ ತಪ್ಪಿಹೋಯಿತು",
      walkedLabel: "ಇಂದು ಎಷ್ಟು ನಿಮಿಷ ನಡೆದಿರಿ",
      logWalk: "ಉಳಿಸಿ",
      loggedToday: "ಇಂದು ಆಯಿತು",
      listTitle: "ಇಂದಿನ ಪಟ್ಟಿ",
      listNote: "ನಿಮ್ಮ ಯೋಜನೆಯ ಸಣ್ಣ ಹೆಜ್ಜೆಗಳು. ಪ್ರತಿ ಹೆಜ್ಜೆ ಮುಗಿದಂತೆ ಟಿಕ್ ಮಾಡಿ, ಸಂಜೆ ಸಾಥಿ ಚಿಕ್ಕ ವರದಿ ಕಳುಹಿಸುತ್ತಾಳೆ.",
      listProgress: "{total} ರಲ್ಲಿ {done} ಮುಗಿದಿದೆ",
      allDone: "ಇಂದಿನ ಎಲ್ಲಾ ಹೆಜ್ಜೆಗಳು ಮುಗಿದಿವೆ. ಶಭಾಷ್!",
      markDone: "ಮುಗಿದಿದೆ",
      doneUndo: "ಮುಗಿದಿದೆ. ತೆಗೆಯಲು ಟ್ಯಾಪ್ ಮಾಡಿ.",
      missedLabel: "ಇಂದು ತಪ್ಪಿತು",
      walkSoFar: "ಇಲ್ಲಿಯವರೆಗೆ {goal} ರಲ್ಲಿ {n} ನಿಮಿಷ",
      chatTitle: "ಸಾಥಿ, ನಿಮ್ಮ AI ಜೊತೆಗಾರ್ತಿ",
      chatHint: "ನೀವು ಏನು ತಿಂದಿರಿ ಎಂದು ಸಾಥಿಗೆ ತಿಳಿಸಿ, ಊಟದ ಫೋಟೋ ಕಳುಹಿಸಿ, ಅಥವಾ ನಿಮ್ಮ ಯೋಜನೆಯ ಬಗ್ಗೆ ಕೇಳಿ.",
      chatPlaceholder: "ಸಂದೇಶ ಬರೆಯಿರಿ…",
      send: "ಕಳುಹಿಸಿ",
      addPhoto: "📷 ಫೋಟೋ",
      removePhoto: "ಫೋಟೋ ತೆಗೆಯಿರಿ",
      chatEmpty: "ಇನ್ನೂ ಸಂದೇಶಗಳಿಲ್ಲ. ಸಾಥಿಗೆ ನಮಸ್ಕಾರ ಹೇಳಿ!",
      errTooMany: "ಈ ಗಂಟೆಯಲ್ಲಿ ನೀವು ತುಂಬಾ ಸಂದೇಶ ಕಳುಹಿಸಿದ್ದೀರಿ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.",
      errSignin: "ನೀವು ಸೈನ್ ಔಟ್ ಆಗಿದ್ದೀರಿ. ಪುಟವನ್ನು ಮತ್ತೆ ತೆರೆಯಿರಿ ಮತ್ತು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ.",
      errPaused: "ನೀವು ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಿದ್ದೀರಿ. ಮತ್ತೆ ಶುರು ಮಾಡಲು ಚಾಟ್‌ನಲ್ಲಿ START ಎಂದು ಬರೆಯಿರಿ.",
      you: "ನೀವು",
    },
  },
};

export const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

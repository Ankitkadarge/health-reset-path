// Privacy notice in each language. Plain words, matching the consent on the sign-up form.
// Hindi and Kannada were written by AI: a native speaker must check them, and a lawyer
// should review the notice before the programme grows beyond the first users.
import type { Lang } from "./i18n";

type Privacy = {
  link: string;
  title: string;
  updated: string;
  back: string;
  sections: { h: string; p: string[] }[];
};

export const PRIVACY: Record<Lang, Privacy> = {
  en: {
    link: "Privacy",
    title: "Privacy: how we use your information",
    updated: "Last updated 20 December 2026.",
    back: "Back to the home page",
    sections: [
      { h: "Who we are", p: ["Health Reset Path is a programme that helps adults follow a diet and activity plan approved by a clinician, with daily support from Saathi on WhatsApp."] },
      { h: "What we collect", p: [
        "When you sign up: your name, WhatsApp number, language, age, the health conditions you tick, and a blood report if you choose to upload one.",
        "Later, only with you: your medicines, test results, daily routine, and the messages and meal photos you send Saathi.",
      ]},
      { h: "Why we collect it", p: ["To prepare your plan, have a clinician check and approve it, and for Saathi to check in with you every day. We collect only what the plan needs."] },
      { h: "Who sees it", p: [
        "Our care team and the clinician who approves your plan.",
        "To draft your plan, we send your health details (first name only, no phone number) to our AI provider, OpenAI, and ask it not to keep them.",
        "We never sell your information and never use it for advertising.",
      ]},
      { h: "Where it is kept", p: ["On secure servers in Mumbai, India. Only our team can open it."] },
      { h: "Your choices", p: [
        "Reply STOP to Saathi on WhatsApp to stop messages at any time.",
        "Reply DELETE to have all your information deleted. You can also tell the team member who calls you.",
      ]},
      { h: "Important", p: ["Saathi is an AI companion, not a doctor or nurse. It never changes your medicines. In an emergency, call 112."] },
    ],
  },
  hi: {
    link: "गोपनीयता",
    title: "गोपनीयता: हम आपकी जानकारी का उपयोग कैसे करते हैं",
    updated: "अंतिम बदलाव 20 दिसंबर 2026।",
    back: "होम पेज पर वापस जाएँ",
    sections: [
      { h: "हम कौन हैं", p: ["Health Reset Path एक कार्यक्रम है जो वयस्कों को डॉक्टर द्वारा मंज़ूर डाइट और व्यायाम योजना अपनाने में मदद करता है। WhatsApp पर साथी रोज़ आपका साथ देती है।"] },
      { h: "हम क्या जानकारी लेते हैं", p: [
        "साइन अप करते समय: आपका नाम, WhatsApp नंबर, भाषा, उम्र, आपके चुने हुए स्वास्थ्य मुद्दे, और अगर आप चाहें तो ब्लड रिपोर्ट।",
        "बाद में, सिर्फ़ आपसे बात करके: आपकी दवाइयाँ, जाँच के नतीजे, दिनचर्या, और साथी को भेजे गए संदेश और खाने की फ़ोटो।",
      ]},
      { h: "हम यह जानकारी क्यों लेते हैं", p: ["आपकी योजना बनाने, डॉक्टर से उसकी जाँच और मंज़ूरी करवाने, और साथी के रोज़ आपका हाल पूछने के लिए। हम सिर्फ़ उतनी ही जानकारी लेते हैं जितनी योजना के लिए ज़रूरी है।"] },
      { h: "यह जानकारी कौन देखता है", p: [
        "हमारी केयर टीम और आपकी योजना मंज़ूर करने वाले डॉक्टर।",
        "योजना का ड्राफ़्ट बनाने के लिए हम आपकी स्वास्थ्य जानकारी (सिर्फ़ पहला नाम, फ़ोन नंबर नहीं) अपने AI प्रदाता OpenAI को भेजते हैं, और उससे कहते हैं कि वह इसे न रखे।",
        "हम आपकी जानकारी कभी नहीं बेचते और विज्ञापन के लिए कभी उपयोग नहीं करते।",
      ]},
      { h: "जानकारी कहाँ रखी जाती है", p: ["भारत में, मुंबई के सुरक्षित सर्वर पर। इसे सिर्फ़ हमारी टीम खोल सकती है।"] },
      { h: "आपके विकल्प", p: [
        "संदेश बंद करवाने के लिए WhatsApp पर साथी को कभी भी STOP लिखें।",
        "अपनी पूरी जानकारी मिटवाने के लिए DELETE लिखें। आप हमारी टीम के उस सदस्य को भी बता सकते हैं जो आपको फ़ोन करता है।",
      ]},
      { h: "ज़रूरी बात", p: ["साथी एक AI सहायक है, डॉक्टर या नर्स नहीं। वह आपकी दवाइयाँ कभी नहीं बदलती। आपात स्थिति में 112 पर कॉल करें।"] },
    ],
  },
  kn: {
    link: "ಗೌಪ್ಯತೆ",
    title: "ಗೌಪ್ಯತೆ: ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ನಾವು ಹೇಗೆ ಬಳಸುತ್ತೇವೆ",
    updated: "ಕೊನೆಯ ಬದಲಾವಣೆ 20 ಡಿಸೆಂಬರ್ 2026.",
    back: "ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ",
    sections: [
      { h: "ನಾವು ಯಾರು", p: ["Health Reset Path ಒಂದು ಕಾರ್ಯಕ್ರಮ. ವೈದ್ಯರು ಅನುಮೋದಿಸಿದ ಆಹಾರ ಮತ್ತು ವ್ಯಾಯಾಮ ಯೋಜನೆಯನ್ನು ಪಾಲಿಸಲು ಇದು ವಯಸ್ಕರಿಗೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ. WhatsApp ನಲ್ಲಿ ಸಾಥಿ ಪ್ರತಿದಿನ ನಿಮ್ಮ ಜೊತೆಗಿರುತ್ತಾಳೆ."] },
      { h: "ನಾವು ಯಾವ ಮಾಹಿತಿ ಪಡೆಯುತ್ತೇವೆ", p: [
        "ಸೇರುವಾಗ: ನಿಮ್ಮ ಹೆಸರು, WhatsApp ಸಂಖ್ಯೆ, ಭಾಷೆ, ವಯಸ್ಸು, ನೀವು ಆರಿಸಿದ ಆರೋಗ್ಯ ಸಮಸ್ಯೆಗಳು, ಮತ್ತು ನೀವು ಬಯಸಿದರೆ ರಕ್ತ ಪರೀಕ್ಷೆಯ ವರದಿ.",
        "ನಂತರ, ನಿಮ್ಮೊಂದಿಗೆ ಮಾತನಾಡಿ ಮಾತ್ರ: ನಿಮ್ಮ ಔಷಧಿಗಳು, ಪರೀಕ್ಷೆಯ ಫಲಿತಾಂಶಗಳು, ದಿನಚರಿ, ಮತ್ತು ಸಾಥಿಗೆ ಕಳುಹಿಸುವ ಸಂದೇಶಗಳು ಮತ್ತು ಊಟದ ಫೋಟೋಗಳು.",
      ]},
      { h: "ಏಕೆ ಪಡೆಯುತ್ತೇವೆ", p: ["ನಿಮ್ಮ ಯೋಜನೆ ತಯಾರಿಸಲು, ವೈದ್ಯರಿಂದ ಅದನ್ನು ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸಲು, ಮತ್ತು ಸಾಥಿ ಪ್ರತಿದಿನ ನಿಮ್ಮನ್ನು ವಿಚಾರಿಸಲು. ಯೋಜನೆಗೆ ಬೇಕಾದಷ್ಟು ಮಾಹಿತಿ ಮಾತ್ರ ಪಡೆಯುತ್ತೇವೆ."] },
      { h: "ಯಾರು ನೋಡುತ್ತಾರೆ", p: [
        "ನಮ್ಮ ಆರೈಕೆ ತಂಡ ಮತ್ತು ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ಅನುಮೋದಿಸುವ ವೈದ್ಯರು.",
        "ಯೋಜನೆಯ ಕರಡು ತಯಾರಿಸಲು, ನಿಮ್ಮ ಆರೋಗ್ಯ ಮಾಹಿತಿಯನ್ನು (ಮೊದಲ ಹೆಸರು ಮಾತ್ರ, ಫೋನ್ ಸಂಖ್ಯೆ ಇಲ್ಲ) ನಮ್ಮ AI ಸೇವೆ OpenAI ಗೆ ಕಳುಹಿಸುತ್ತೇವೆ ಮತ್ತು ಅದನ್ನು ಇಟ್ಟುಕೊಳ್ಳದಂತೆ ಕೇಳುತ್ತೇವೆ.",
        "ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ನಾವು ಎಂದಿಗೂ ಮಾರುವುದಿಲ್ಲ, ಜಾಹೀರಾತಿಗೆ ಬಳಸುವುದಿಲ್ಲ.",
      ]},
      { h: "ಎಲ್ಲಿ ಇಡಲಾಗುತ್ತದೆ", p: ["ಭಾರತದಲ್ಲಿ, ಮುಂಬೈನ ಸುರಕ್ಷಿತ ಸರ್ವರ್‌ಗಳಲ್ಲಿ. ನಮ್ಮ ತಂಡ ಮಾತ್ರ ಇದನ್ನು ತೆರೆಯಬಹುದು."] },
      { h: "ನಿಮ್ಮ ಆಯ್ಕೆಗಳು", p: [
        "ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಲು WhatsApp ನಲ್ಲಿ ಸಾಥಿಗೆ ಯಾವಾಗ ಬೇಕಾದರೂ STOP ಎಂದು ಬರೆಯಿರಿ.",
        "ನಿಮ್ಮ ಎಲ್ಲಾ ಮಾಹಿತಿಯನ್ನು ಅಳಿಸಲು DELETE ಎಂದು ಬರೆಯಿರಿ. ನಿಮಗೆ ಕರೆ ಮಾಡುವ ನಮ್ಮ ತಂಡದ ಸದಸ್ಯರಿಗೂ ತಿಳಿಸಬಹುದು.",
      ]},
      { h: "ಮುಖ್ಯ ವಿಷಯ", p: ["ಸಾಥಿ ಒಬ್ಬ AI ಜೊತೆಗಾರ್ತಿ, ವೈದ್ಯರು ಅಥವಾ ನರ್ಸ್ ಅಲ್ಲ. ಅವಳು ನಿಮ್ಮ ಔಷಧಿಗಳನ್ನು ಎಂದಿಗೂ ಬದಲಾಯಿಸುವುದಿಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ."] },
    ],
  },
};

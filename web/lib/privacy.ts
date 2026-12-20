// Privacy notice in each language. Plain words, matching the consent on the enrolment page (/start).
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
      { h: "Who we are", p: ["Health Reset Path is a programme that helps adults follow a diet and activity plan approved by a clinician, with daily support from Saathi, our AI companion in the web app."] },
      { h: "What we collect", p: [
        "When you enrol: your name, mobile number, email (for your account), language, age, health conditions, medicines, test results (and a blood report if you upload one), your daily routine and your goals.",
        "During the programme: your check-ins, your chats with Saathi and any meal photos you send.",
      ]},
      { h: "Why we collect it", p: ["To draft your plan, have a doctor or registered dietitian check and approve it, follow up with you every day, and adjust the plan when something is not working. We collect only what the plan needs."] },
      { h: "Who sees it", p: [
        "Our care team (coordinators) and the doctor or dietitian who approves your plan.",
        "To draft your plan and Saathi's replies, an AI service (OpenAI) reads your answers and messages with your first name only, never your phone number or email. We ask it not to keep them. It may process them outside India.",
        "We never sell your information and never use it for advertising.",
      ]},
      { h: "Where it is kept", p: ["In a secure database in Mumbai, India. Only our team can open it."] },
      { h: "Phone reminders", p: ["If you turn on reminders, your phone's browser gives us a private address for that phone. We use it only to send Saathi's short reminders, which never show health details. Each note goes through your phone's notification service (Google or Apple), locked so that only your phone can read it. Turn reminders off at any time under “Your details and choices”. Logging out also stops them on that phone."] },
      { h: "Your choices", p: [
        "Type STOP in the chat, or press “Stop messages” under “Your details and choices” in the app, to withdraw your consent at any time.",
        "Type DELETE, or press “Delete my data”, to have all your information deleted. Our team will confirm with you.",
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
      { h: "हम कौन हैं", p: ["Health Reset Path एक कार्यक्रम है जो वयस्कों को डॉक्टर द्वारा मंज़ूर डाइट और व्यायाम योजना अपनाने में मदद करता है। वेब ऐप में हमारी AI साथी, साथी, रोज़ आपका साथ देती है।"] },
      { h: "हम क्या जानकारी लेते हैं", p: [
        "जुड़ते समय: आपका नाम, मोबाइल नंबर, ईमेल (आपके अकाउंट के लिए), भाषा, उम्र, बीमारियाँ, दवाइयाँ, टेस्ट के नतीजे (और अगर आप अपलोड करें तो ब्लड रिपोर्ट), आपकी दिनचर्या और आपके लक्ष्य।",
        "प्रोग्राम के दौरान: आपकी रोज़ की जानकारी, साथी के साथ आपकी बातचीत और खाने की फ़ोटो जो आप भेजें।",
      ]},
      { h: "हम यह जानकारी क्यों लेते हैं", p: ["आपकी योजना का ड्राफ़्ट बनाने, डॉक्टर या रजिस्टर्ड डायटीशियन से उसकी जाँच और मंज़ूरी करवाने, रोज़ आपका हाल पूछने, और कुछ ठीक न चले तो योजना बदलने के लिए। हम सिर्फ़ उतनी ही जानकारी लेते हैं जितनी योजना के लिए ज़रूरी है।"] },
      { h: "यह जानकारी कौन देखता है", p: [
        "हमारी केयर टीम (कोऑर्डिनेटर) और आपकी योजना मंज़ूर करने वाले डॉक्टर या डायटीशियन।",
        "योजना और साथी के जवाब तैयार करने के लिए एक AI सेवा (OpenAI) आपके जवाब और संदेश पढ़ती है, सिर्फ़ आपके पहले नाम के साथ, कभी आपका फ़ोन नंबर या ईमेल नहीं। हम उससे कहते हैं कि वह इन्हें न रखे। यह काम भारत के बाहर भी हो सकता है।",
        "हम आपकी जानकारी कभी नहीं बेचते और विज्ञापन के लिए कभी उपयोग नहीं करते।",
      ]},
      { h: "जानकारी कहाँ रखी जाती है", p: ["भारत में, मुंबई के एक सुरक्षित डेटाबेस में। इसे सिर्फ़ हमारी टीम खोल सकती है।"] },
      { h: "फ़ोन पर रिमाइंडर", p: ["अगर आप रिमाइंडर चालू करते हैं, तो आपके फ़ोन का ब्राउज़र हमें उस फ़ोन का एक निजी पता देता है। हम इसका उपयोग सिर्फ़ साथी के छोटे रिमाइंडर भेजने के लिए करते हैं, जिनमें सेहत की कोई जानकारी नहीं होती। हर संदेश आपके फ़ोन की नोटिफ़िकेशन सेवा (Google या Apple) से होकर आता है, इस तरह बंद करके कि उसे सिर्फ़ आपका फ़ोन पढ़ सके। “आपकी जानकारी और विकल्प” में आप रिमाइंडर कभी भी बंद कर सकते हैं। लॉग आउट करने पर भी उस फ़ोन पर रिमाइंडर बंद हो जाते हैं।"] },
      { h: "आपके विकल्प", p: [
        "अपनी सहमति कभी भी वापस लेने के लिए चैट में STOP लिखें, या ऐप में “आपकी जानकारी और विकल्प” के नीचे “संदेश बंद करें” दबाएँ।",
        "अपनी पूरी जानकारी मिटवाने के लिए DELETE लिखें, या “मेरी जानकारी मिटाएँ” दबाएँ। हमारी टीम आपको पुष्टि करेगी।",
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
      { h: "ನಾವು ಯಾರು", p: ["Health Reset Path ಒಂದು ಕಾರ್ಯಕ್ರಮ. ವೈದ್ಯರು ಅನುಮೋದಿಸಿದ ಆಹಾರ ಮತ್ತು ವ್ಯಾಯಾಮ ಯೋಜನೆಯನ್ನು ಪಾಲಿಸಲು ಇದು ವಯಸ್ಕರಿಗೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ. ವೆಬ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ನಮ್ಮ AI ಜೊತೆಗಾರ್ತಿ ಸಾಥಿ ಪ್ರತಿದಿನ ನಿಮ್ಮ ಜೊತೆಗಿರುತ್ತಾಳೆ."] },
      { h: "ನಾವು ಯಾವ ಮಾಹಿತಿ ಪಡೆಯುತ್ತೇವೆ", p: [
        "ಸೇರುವಾಗ: ನಿಮ್ಮ ಹೆಸರು, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ, ಇಮೇಲ್ (ನಿಮ್ಮ ಖಾತೆಗಾಗಿ), ಭಾಷೆ, ವಯಸ್ಸು, ಕಾಯಿಲೆಗಳು, ಔಷಧಿಗಳು, ಪರೀಕ್ಷಾ ಫಲಿತಾಂಶಗಳು (ಮತ್ತು ನೀವು ಅಪ್‌ಲೋಡ್ ಮಾಡಿದರೆ ರಕ್ತ ಪರೀಕ್ಷೆಯ ವರದಿ), ನಿಮ್ಮ ದಿನಚರಿ ಮತ್ತು ನಿಮ್ಮ ಗುರಿಗಳು.",
        "ಕಾರ್ಯಕ್ರಮದ ಸಮಯದಲ್ಲಿ: ನಿಮ್ಮ ದಿನದ ಮಾಹಿತಿ, ಸಾಥಿ ಜೊತೆಗಿನ ಮಾತುಕತೆ ಮತ್ತು ನೀವು ಕಳುಹಿಸುವ ಊಟದ ಫೋಟೋಗಳು.",
      ]},
      { h: "ಏಕೆ ಪಡೆಯುತ್ತೇವೆ", p: ["ನಿಮ್ಮ ಯೋಜನೆಯ ಕರಡು ತಯಾರಿಸಲು, ವೈದ್ಯರು ಅಥವಾ ನೋಂದಾಯಿತ ಆಹಾರ ತಜ್ಞರಿಂದ ಅದನ್ನು ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸಲು, ಪ್ರತಿದಿನ ನಿಮ್ಮನ್ನು ವಿಚಾರಿಸಲು, ಮತ್ತು ಏನಾದರೂ ಸರಿಹೋಗದಿದ್ದರೆ ಯೋಜನೆಯನ್ನು ಬದಲಿಸಲು. ಯೋಜನೆಗೆ ಬೇಕಾದಷ್ಟು ಮಾಹಿತಿ ಮಾತ್ರ ಪಡೆಯುತ್ತೇವೆ."] },
      { h: "ಯಾರು ನೋಡುತ್ತಾರೆ", p: [
        "ನಮ್ಮ ಕೇರ್ ತಂಡ (ಸಂಯೋಜಕರು) ಮತ್ತು ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ಅನುಮೋದಿಸುವ ವೈದ್ಯರು ಅಥವಾ ಆಹಾರ ತಜ್ಞರು.",
        "ಯೋಜನೆ ಮತ್ತು ಸಾಥಿಯ ಉತ್ತರಗಳನ್ನು ತಯಾರಿಸಲು ಒಂದು AI ಸೇವೆ (OpenAI) ನಿಮ್ಮ ಉತ್ತರಗಳು ಮತ್ತು ಸಂದೇಶಗಳನ್ನು ನಿಮ್ಮ ಮೊದಲ ಹೆಸರಿನೊಂದಿಗೆ ಮಾತ್ರ ಓದುತ್ತದೆ, ನಿಮ್ಮ ಫೋನ್ ನಂಬರ್ ಅಥವಾ ಇಮೇಲ್ ಎಂದಿಗೂ ಅಲ್ಲ. ಅವನ್ನು ಇಟ್ಟುಕೊಳ್ಳದಂತೆ ನಾವು ಕೇಳುತ್ತೇವೆ. ಇದು ಭಾರತದ ಹೊರಗೆ ನಡೆಯಬಹುದು.",
        "ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ನಾವು ಎಂದಿಗೂ ಮಾರುವುದಿಲ್ಲ, ಜಾಹೀರಾತಿಗೆ ಬಳಸುವುದಿಲ್ಲ.",
      ]},
      { h: "ಎಲ್ಲಿ ಇಡಲಾಗುತ್ತದೆ", p: ["ಭಾರತದಲ್ಲಿ, ಮುಂಬೈನ ಸುರಕ್ಷಿತ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ. ನಮ್ಮ ತಂಡ ಮಾತ್ರ ಇದನ್ನು ತೆರೆಯಬಹುದು."] },
      { h: "ಫೋನ್‌ನಲ್ಲಿ ರಿಮೈಂಡರ್‌ಗಳು", p: ["ನೀವು ರಿಮೈಂಡರ್‌ಗಳನ್ನು ಆನ್ ಮಾಡಿದರೆ, ನಿಮ್ಮ ಫೋನ್‌ನ ಬ್ರೌಸರ್ ಆ ಫೋನ್‌ಗೆ ಒಂದು ಖಾಸಗಿ ವಿಳಾಸವನ್ನು ನಮಗೆ ನೀಡುತ್ತದೆ. ಸಾಥಿಯ ಚಿಕ್ಕ ರಿಮೈಂಡರ್‌ಗಳನ್ನು ಕಳುಹಿಸಲು ಮಾತ್ರ ನಾವು ಇದನ್ನು ಬಳಸುತ್ತೇವೆ; ಅವುಗಳಲ್ಲಿ ಆರೋಗ್ಯದ ಯಾವುದೇ ವಿವರ ಇರುವುದಿಲ್ಲ. ಪ್ರತಿ ಸಂದೇಶ ನಿಮ್ಮ ಫೋನ್‌ನ ನೋಟಿಫಿಕೇಶನ್ ಸೇವೆಯ (Google ಅಥವಾ Apple) ಮೂಲಕ ಬರುತ್ತದೆ, ನಿಮ್ಮ ಫೋನ್ ಮಾತ್ರ ಓದುವಂತೆ ಲಾಕ್ ಮಾಡಿ. “ನಿಮ್ಮ ವಿವರಗಳು ಮತ್ತು ಆಯ್ಕೆಗಳು” ಅಡಿಯಲ್ಲಿ ರಿಮೈಂಡರ್‌ಗಳನ್ನು ಯಾವಾಗ ಬೇಕಾದರೂ ಆಫ್ ಮಾಡಬಹುದು. ಲಾಗ್ ಔಟ್ ಮಾಡಿದರೂ ಆ ಫೋನ್‌ನಲ್ಲಿ ಅವು ನಿಲ್ಲುತ್ತವೆ."] },
      { h: "ನಿಮ್ಮ ಆಯ್ಕೆಗಳು", p: [
        "ನಿಮ್ಮ ಒಪ್ಪಿಗೆಯನ್ನು ಯಾವಾಗ ಬೇಕಾದರೂ ಹಿಂಪಡೆಯಲು ಚಾಟ್‌ನಲ್ಲಿ STOP ಎಂದು ಬರೆಯಿರಿ, ಅಥವಾ ಆ್ಯಪ್‌ನಲ್ಲಿ “ನಿಮ್ಮ ವಿವರಗಳು ಮತ್ತು ಆಯ್ಕೆಗಳು” ಅಡಿಯಲ್ಲಿ “ಸಂದೇಶಗಳನ್ನು ನಿಲ್ಲಿಸಿ” ಒತ್ತಿ.",
        "ನಿಮ್ಮ ಎಲ್ಲಾ ಮಾಹಿತಿಯನ್ನು ಅಳಿಸಲು DELETE ಎಂದು ಬರೆಯಿರಿ, ಅಥವಾ “ನನ್ನ ಮಾಹಿತಿ ಅಳಿಸಿ” ಒತ್ತಿ. ನಮ್ಮ ತಂಡ ನಿಮಗೆ ಖಚಿತಪಡಿಸುತ್ತದೆ.",
      ]},
      { h: "ಮುಖ್ಯ ವಿಷಯ", p: ["ಸಾಥಿ ಒಬ್ಬ AI ಜೊತೆಗಾರ್ತಿ, ವೈದ್ಯರು ಅಥವಾ ನರ್ಸ್ ಅಲ್ಲ. ಅವಳು ನಿಮ್ಮ ಔಷಧಿಗಳನ್ನು ಎಂದಿಗೂ ಬದಲಾಯಿಸುವುದಿಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 112 ಗೆ ಕರೆ ಮಾಡಿ."] },
    ],
  },
};

export type Lang = "en" | "mr" | "hi" | "kn" | "gu";

const LABELS: Record<Lang, Record<string, string>> = {
  en: {
    dashboard: "Dashboard",
    horoscopes: "Horoscopes",
    settings: "Settings",
    language: "Language",
    previewMock: "Preview (mock)",
    live: "Live",
  },
  mr: {
    dashboard: "डॅशबोर्ड",
    horoscopes: "कुंडली",
    settings: "सेटिंग्ज",
    language: "भाषा",
    previewMock: "पूर्वावलोकन (मॉक)",
    live: "लाइव्ह",
  },
  hi: {
    dashboard: "डैशबोर्ड",
    horoscopes: "कुंडली",
    settings: "सेटिंग्स",
    language: "भाषा",
    previewMock: "पूर्वावलोकन (मॉक)",
    live: "लाइव",
  },
  kn: {
    dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    horoscopes: "ಕುಂಡಲಿ",
    settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    language: "ಭಾಷೆ",
    previewMock: "ಪ್ರಿವ್ಯೂ (ಮಾಕ್)",
    live: "ಲೈವ್",
  },
  gu: {
    dashboard: "ડેશબોર્ડ",
    horoscopes: "કુંડળી",
    settings: "સેટિંગ્સ",
    language: "ભાષા",
    previewMock: "પ્રીવ્યૂ (મોક)",
    live: "લાઇવ",
  },
};

const STORAGE_KEY = "astro_office_lang";

export function getLang(): Lang {
  const raw = localStorage.getItem(STORAGE_KEY) || "en";
  if (raw === "mr" || raw === "hi" || raw === "kn" || raw === "gu") return raw;
  return "en";
}

export function setLang(lang: Lang) {
  localStorage.setItem(STORAGE_KEY, lang);
}

export function t(key: string, lang: Lang = getLang()) {
  return LABELS[lang]?.[key] || LABELS.en[key] || key;
}

export const LANG_OPTIONS: { id: Lang; label: string }[] = [
  { id: "en", label: "EN" },
  { id: "mr", label: "MR" },
  { id: "hi", label: "HI" },
  { id: "kn", label: "KN" },
  { id: "gu", label: "GU" },
];

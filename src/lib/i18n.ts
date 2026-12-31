import { useEffect, useState } from "react";

export type AppLanguage = "en" | "zh" | "hi" | "es";

export const APP_LANGUAGES: { code: AppLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "zh", label: "中文 (Chinese)" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "es", label: "Español (Spanish)" },
];

const STORAGE_KEY = "upgrade-language";
const EVENT_NAME = "upgrade-language-change";

export function normalizeLanguage(code?: string | null): AppLanguage {
  if (code === "zh" || code === "hi" || code === "es") return code;
  return "en";
}

export function setAppLanguage(code: AppLanguage) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, code);
  document.documentElement.lang = code;
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: code }));
}

export function useLanguage(): AppLanguage {
  const [lang, setLang] = useState<AppLanguage>("en");

  useEffect(() => {
    const initial = normalizeLanguage(localStorage.getItem(STORAGE_KEY));
    setLang(initial);
    document.documentElement.lang = initial;
    function onChange(e: Event) {
      if (!(e instanceof CustomEvent) || typeof e.detail !== "string") return;
      const next = normalizeLanguage(e.detail);
      setLang(next);
    }
    window.addEventListener(EVENT_NAME, onChange);
    return () => window.removeEventListener(EVENT_NAME, onChange);
  }, []);

  return lang;
}

const dict = {
  en: {
    yourSpace: "YOUR SPACE",
    myWorkspace: "My workspace",
    dashboard: "Dashboard",
    habits: "Habits",
    stats: "Stats",
    streak: "Streak",
    journal: "Journal",
    profile: "Profile",
    settings: "Settings",
    yourAccount: "Your account",
    tagline1: "Your journey. Your pace.",
    tagline2: "Your private space.",
  },
  zh: {
    yourSpace: "你的空间",
    myWorkspace: "我的工作区",
    dashboard: "仪表盘",
    habits: "习惯",
    stats: "统计",
    streak: "连续记录",
    journal: "日记",
    profile: "个人资料",
    settings: "设置",
    yourAccount: "你的账户",
    tagline1: "你的旅程，你的节奏。",
    tagline2: "你的专属私人空间。",
  },
  hi: {
    yourSpace: "आपका स्थान",
    myWorkspace: "मेरा कार्यक्षेत्र",
    dashboard: "डैशबोर्ड",
    habits: "आदतें",
    stats: "आँकड़े",
    streak: "स्ट्रीक",
    journal: "डायरी",
    profile: "प्रोफ़ाइल",
    settings: "सेटिंग्स",
    yourAccount: "आपका खाता",
    tagline1: "आपकी यात्रा। आपकी गति।",
    tagline2: "आपका निजी स्थान।",
  },
  es: {
    yourSpace: "TU ESPACIO",
    myWorkspace: "Mi espacio",
    dashboard: "Panel",
    habits: "Hábitos",
    stats: "Estadísticas",
    streak: "Racha",
    journal: "Diario",
    profile: "Perfil",
    settings: "Ajustes",
    yourAccount: "Tu cuenta",
    tagline1: "Tu camino. Tu ritmo.",
    tagline2: "Tu espacio privado.",
  },
} as const;

export function t(lang: AppLanguage) {
  return dict[lang] ?? dict.en;
}

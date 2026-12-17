import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { en } from "./en";
import { ru } from "./ru";

export const dictionaries = { en, ru };
export type Language = keyof typeof dictionaries;

const dateFormats = {
  en: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
  ru: new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }),
};

export function formatDate(date: string, language: Language) {
  return dateFormats[language].format(new Date(date));
}

export function localDate(date: Date) {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
    .toISOString().slice(0, 10);
}

const preference = "marketplace.language";

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(preference);
    if (saved === "ru" || saved === "en") return saved;
  } catch {
    // NOTE: Browser privacy settings can block local storage.
  }
  return navigator.language.split("-")[0] === "ru" ? "ru" : "en";
}

const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
  t: typeof en;
} | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, select] = useState(initialLanguage);
  const t = dictionaries[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.title;
  }, [language, t]);

  function setLanguage(next: Language) {
    select(next);
    try {
      localStorage.setItem(preference, next);
    } catch {
      // NOTE: The in-memory choice still applies when storage is disabled.
    }
  }

  return (
    <LanguageContext value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("Missing LanguageProvider");
  return context;
}

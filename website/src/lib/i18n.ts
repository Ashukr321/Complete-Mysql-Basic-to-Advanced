// Client-safe language constants (content.ts uses fs, so keep these separate).
export const LANGS = ["en", "hinglish", "hi"] as const;
export type Lang = (typeof LANGS)[number];
export type Localized = Record<Lang, string>;

export const LANG_LABELS: Localized = {
  en: "English",
  hinglish: "Hinglish",
  hi: "हिंदी",
};

export const isLang = (v: unknown): v is Lang => typeof v === "string" && (LANGS as readonly string[]).includes(v);

"use client";

import { useSyncExternalStore } from "react";
import { Languages } from "lucide-react";
import { LANGS, LANG_LABELS, isLang, type Lang } from "@/lib/i18n";

const EVENT = "langchange";
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};
const getLang = (): Lang => {
  const l = document.documentElement.dataset.lang;
  return isLang(l) ? l : "en";
};

export function LangSwitch() {
  const lang = useSyncExternalStore(subscribe, getLang, () => "en" as Lang);
  const change = (l: Lang) => {
    const root = document.documentElement;
    root.dataset.lang = l;
    root.lang = l === "hi" ? "hi" : "en";
    try {
      localStorage.setItem("lang", l);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <label className="relative flex items-center rounded-md text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800">
      <Languages className="pointer-events-none absolute left-2 size-4" aria-hidden />
      <span className="sr-only">Language</span>
      <select
        value={lang}
        onChange={(e) => isLang(e.target.value) && change(e.target.value)}
        className="cursor-pointer appearance-none bg-transparent py-2 pr-2 pl-8 text-sm font-medium outline-none"
      >
        {LANGS.map((l) => (
          <option key={l} value={l} className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100">
            {LANG_LABELS[l]}
          </option>
        ))}
      </select>
    </label>
  );
}

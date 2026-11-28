import { LANGS, type Localized } from "@/lib/i18n";

/** Renders all language variants; CSS shows only the active one. */
export function L({ v }: { v: Localized }) {
  if (v.en === v.hinglish && v.en === v.hi) return <>{v.en}</>;
  return (
    <>
      {LANGS.map((l) => (
        <span key={l} data-l={l} lang={l === "hi" ? "hi" : "en"}>
          {v[l]}
        </span>
      ))}
    </>
  );
}

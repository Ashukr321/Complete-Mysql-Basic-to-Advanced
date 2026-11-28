import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getAllDocs, getCategories } from "@/lib/content";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import { L } from "@/components/L";

const INTRO = {
  en: SITE_DESCRIPTION,
  hinglish:
    "MySQL aur DBMS ko basics se advanced tak seekho — queries, joins, keys, indexing, transactions, normalization, scaling aur interview preparation, English, Hinglish aur Hindi mein.",
  hi: "MySQL और DBMS को बुनियाद से एडवांस तक सीखें — queries, joins, keys, indexing, transactions, normalization, scaling और interview की तैयारी, English, Hinglish और हिंदी में।",
};
const START = { en: "Start reading", hinglish: "Padhna shuru karo", hi: "पढ़ना शुरू करें" };

export default function Home() {
  const categories = getCategories();
  const docs = getAllDocs();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <span className="inline-flex rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
        {docs.length} topics · {categories.length} categories
      </span>
      <h1 className="mt-5 text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl dark:text-white">{SITE_NAME}</h1>
      <p className="mt-4 max-w-2xl text-lg text-neutral-600 dark:text-neutral-400">
        <L v={INTRO} />
      </p>
      {docs[0] && (
        <Link
          href={docs[0].href}
          className="mt-7 inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          <L v={START} /> <ArrowRight className="size-4" />
        </Link>
      )}

      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <section
            key={c.slug}
            className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-5 transition hover:border-orange-400/60 dark:border-neutral-800 dark:bg-neutral-900/50 dark:hover:border-orange-500/40"
          >
            <h2 className="font-semibold text-neutral-900 dark:text-white">
              <Link href={c.docs[0]?.href ?? "/"}>
                <L v={c.title} />
              </Link>
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm">
              {c.docs.map((d) => (
                <li key={d.href}>
                  <Link href={d.href} className="text-neutral-600 hover:text-orange-700 dark:text-neutral-400 dark:hover:text-orange-400">
                    <L v={d.title} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

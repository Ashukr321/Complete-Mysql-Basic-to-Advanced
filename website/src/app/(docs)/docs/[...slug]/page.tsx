import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { getAllDocs, getDoc, getNeighbours, LANGS } from "@/lib/content";
import { SITE_NAME } from "@/lib/site";
import { L } from "@/components/L";
import { Markdown } from "@/components/Markdown";

export const dynamicParams = false;

type Props = { params: Promise<{ slug: string[] }> };

export function generateStaticParams() {
  return getAllDocs().map((d) => ({ slug: d.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = getDoc((await params).slug.join("/"));
  if (!doc) return {};
  const title = `${doc.title.en} — ${doc.categoryTitle.en}`;
  return {
    title,
    description: doc.description,
    alternates: { canonical: doc.href },
    openGraph: { type: "article", title, description: doc.description, url: doc.href, siteName: SITE_NAME },
    twitter: { card: "summary", title, description: doc.description },
  };
}

const PREV = { en: "Previous", hinglish: "Pichla", hi: "पिछला" };
const NEXT = { en: "Next", hinglish: "Agla", hi: "अगला" };
const FULL = { en: "Open full screen", hinglish: "Full screen mein kholo", hi: "फ़ुल स्क्रीन में खोलें" };

const fileName = (u: string) => decodeURIComponent(u.split("/").pop() ?? "").replace(/\.[a-z]+$/i, "").trim();

export default async function DocPage({ params }: Props) {
  const doc = getDoc((await params).slug.join("/"));
  if (!doc) notFound();
  const { prev, next } = getNeighbours(doc.slug);
  const categoryHome = getAllDocs().find((d) => d.category === doc.category)!;

  return (
    <article className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-neutral-500">
        <Link href="/" className="hover:text-neutral-900 dark:hover:text-white">
          {SITE_NAME}
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href={categoryHome.href} className="hover:text-neutral-900 dark:hover:text-white">
          <L v={doc.categoryTitle} />
        </Link>
        {doc.group && (
          <>
            <ChevronRight className="size-3.5" />
            <span>{doc.group}</span>
          </>
        )}
        <ChevronRight className="size-3.5" />
        <span className="text-neutral-800 dark:text-neutral-200">
          <L v={doc.title} />
        </span>
      </nav>

      <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl dark:text-white">
        <L v={doc.title} />
      </h1>

      {LANGS.map((lang) => (
        <div
          key={lang}
          data-l={lang}
          lang={lang === "hi" ? "hi" : "en"}
          className="prose prose-neutral mt-6 max-w-none dark:prose-invert prose-headings:scroll-mt-20 prose-a:text-orange-700 prose-a:no-underline hover:prose-a:underline prose-code:before:content-none prose-code:after:content-none prose-pre:overflow-x-auto prose-img:mx-auto dark:prose-a:text-orange-400"
        >
          <Markdown>{doc.variants[lang].body}</Markdown>
        </div>
      ))}

      {doc.images.map((src) => (
        <figure key={src} className="mt-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={fileName(src)} loading="lazy" className="mx-auto rounded-lg border border-neutral-200 dark:border-neutral-800" />
          <figcaption className="mt-2 text-center text-sm text-neutral-500">{fileName(src)}</figcaption>
        </figure>
      ))}

      {doc.visualizations.map((src) => (
        <section key={src} className="mt-8">
          <div className="mb-2 flex items-center justify-between gap-3 text-sm">
            <span className="font-medium text-neutral-700 dark:text-neutral-300">{fileName(src)}</span>
            <a href={src} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-orange-700 hover:underline dark:text-orange-400">
              <Maximize2 className="size-3.5" /> <L v={FULL} />
            </a>
          </div>
          <iframe
            src={src}
            title={fileName(src)}
            sandbox="allow-scripts"
            loading="lazy"
            className="h-[70vh] w-full rounded-lg border border-neutral-200 bg-white dark:border-neutral-800"
          />
        </section>
      ))}

      <nav aria-label="Pagination" className="mt-12 grid gap-3 border-t border-neutral-200 pt-6 sm:grid-cols-2 dark:border-neutral-800">
        {prev ? (
          <Link href={prev.href} className="rounded-lg border border-neutral-200 p-4 hover:border-orange-400/60 dark:border-neutral-800 dark:hover:border-orange-500/40">
            <span className="flex items-center gap-1 text-xs text-neutral-500">
              <ChevronLeft className="size-3.5" /> <L v={PREV} />
            </span>
            <span className="mt-1 block font-medium text-neutral-900 dark:text-white">
              <L v={prev.title} />
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={next.href} className="rounded-lg border border-neutral-200 p-4 text-right hover:border-orange-400/60 dark:border-neutral-800 dark:hover:border-orange-500/40">
            <span className="flex items-center justify-end gap-1 text-xs text-neutral-500">
              <L v={NEXT} /> <ChevronRight className="size-3.5" />
            </span>
            <span className="mt-1 block font-medium text-neutral-900 dark:text-white">
              <L v={next.title} />
            </span>
          </Link>
        )}
      </nav>
    </article>
  );
}

import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 dark:bg-neutral-950">
      <div className="w-full max-w-md text-center">
        <p className="text-sm font-semibold tracking-[0.2em] text-orange-700 uppercase dark:text-orange-400">404</p>
        <h1 className="mt-3 text-2xl font-bold text-neutral-900 dark:text-white">Page not found</h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">This topic doesn&apos;t exist in {SITE_NAME}.</p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          Back to all topics
        </Link>
      </div>
    </main>
  );
}

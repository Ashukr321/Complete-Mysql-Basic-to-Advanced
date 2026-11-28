"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 dark:bg-neutral-950">
      <div className="w-full max-w-md text-center">
        <p className="text-sm font-semibold tracking-[0.2em] text-red-600 uppercase dark:text-red-400">Error</p>
        <h1 className="mt-3 text-2xl font-bold text-neutral-900 dark:text-white">Something went wrong</h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">Try again, or go back to the topic list.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}

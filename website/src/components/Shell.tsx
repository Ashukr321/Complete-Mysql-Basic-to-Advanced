"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Database, PanelLeft, Search, X } from "lucide-react";
import type { NavCategory } from "@/lib/content";
import { SITE_NAME } from "@/lib/site";
import { Sidebar } from "./Sidebar";
import { SearchPalette } from "./SearchPalette";
import { ThemeToggle } from "./ThemeToggle";
import { LangSwitch } from "./LangSwitch";

const noop = () => () => {};
const modKey = () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl");

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

export function Shell({ nav, children }: { nav: NavCategory[]; children: React.ReactNode }) {
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const mod = useSyncExternalStore(noop, modKey, () => "Ctrl");

  const toggleSidebar = useCallback(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) setDesktopOpen((o) => !o);
    else setMobileOpen((o) => !o);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && !e.altKey && e.code === "KeyK") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      } else if (mod && !e.altKey && !e.shiftKey && e.code === "KeyB") {
        e.preventDefault();
        toggleSidebar();
      } else if (!mod && !e.altKey && e.code === "Slash" && !isTyping(e.target)) {
        e.preventDefault();
        if (e.shiftKey) toggleSidebar();
        else setSearchOpen(true);
      } else if (e.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleSidebar]);

  const brand = (
    <Link href="/" className="flex items-center gap-2 font-semibold text-neutral-900 dark:text-white">
      <span className="grid size-7 place-items-center rounded-md bg-gradient-to-br from-orange-500 to-amber-600 text-white">
        <Database className="size-4" aria-hidden />
      </span>
      <span className="truncate text-sm">{SITE_NAME}</span>
    </Link>
  );

  return (
    <div className="flex min-h-screen bg-white text-neutral-800 dark:bg-neutral-950 dark:text-neutral-200">
      {/* Desktop sidebar */}
      <aside
        aria-label="Topics"
        className={`sticky top-0 hidden h-screen shrink-0 overflow-hidden border-neutral-200 transition-[width,visibility] duration-300 ease-in-out lg:block dark:border-neutral-800 ${
          desktopOpen ? "w-64 border-r" : "invisible w-0"
        }`}
      >
        <div className="flex h-full w-64 flex-col">
          <div className="flex h-14 shrink-0 items-center border-b border-neutral-200 px-4 dark:border-neutral-800">{brand}</div>
          <Sidebar nav={nav} />
        </div>
      </aside>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${mobileOpen ? "" : "pointer-events-none"}`} aria-hidden={!mobileOpen}>
        <div
          className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${mobileOpen ? "opacity-100" : "opacity-0"}`}
          onClick={() => setMobileOpen(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Topics"
          inert={!mobileOpen}
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-neutral-200 bg-white transition-transform duration-300 ease-in-out dark:border-neutral-800 dark:bg-neutral-950 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-200 px-4 dark:border-neutral-800">
            {brand}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-md p-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Close menu"
            >
              <X className="size-5" />
            </button>
          </div>
          <Sidebar nav={nav} onNavigate={() => setMobileOpen(false)} />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-neutral-200 bg-white/85 px-3 backdrop-blur sm:px-4 dark:border-neutral-800 dark:bg-neutral-950/85">
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-md p-2 text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
            aria-label="Toggle sidebar"
            title="Toggle sidebar (Shift + /)"
          >
            <PanelLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-sm text-neutral-500 hover:border-neutral-300 sm:max-w-xs dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
          >
            <Search className="size-4 shrink-0" />
            <span className="truncate">Search topics…</span>
            <kbd className="ml-auto hidden shrink-0 rounded border border-neutral-300 px-1.5 font-mono text-[11px] sm:inline dark:border-neutral-700">
              {mod} K
            </kbd>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <LangSwitch />
            <ThemeToggle />
          </div>
        </header>
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <SearchPalette nav={nav} open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}

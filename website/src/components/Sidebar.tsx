"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import type { NavCategory } from "@/lib/content";
import { L } from "./L";

export function Sidebar({ nav, onNavigate }: { nav: NavCategory[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 overflow-y-auto overscroll-contain px-2 py-3 text-sm">
      {nav.map((c) => (
        <CategorySection key={c.slug} cat={c} pathname={pathname} onNavigate={onNavigate} />
      ))}
    </nav>
  );
}

function CategorySection({ cat, pathname, onNavigate }: { cat: NavCategory; pathname: string; onNavigate?: () => void }) {
  const isActive = cat.docs.some((d) => d.href === pathname);
  const [toggled, setToggled] = useState<boolean | undefined>();
  const open = toggled ?? isActive;
  const id = `cat-${cat.slug}`;

  return (
    <div className="mb-0.5">
      <button
        type="button"
        onClick={() => setToggled(!open)}
        aria-expanded={open}
        aria-controls={id}
        className={`flex w-full items-center justify-between rounded-md px-2 py-2 text-left font-medium hover:bg-neutral-100 dark:hover:bg-neutral-900 ${
          isActive ? "text-neutral-900 dark:text-white" : "text-neutral-700 dark:text-neutral-300"
        }`}
      >
        <span className="truncate">
          <L v={cat.title} />
        </span>
        <ChevronRight className={`size-4 shrink-0 text-neutral-400 transition-transform duration-300 ${open ? "rotate-90" : ""}`} />
      </button>
      <div
        id={id}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <ul className="overflow-hidden border-l border-neutral-200 pl-2 ml-3 dark:border-neutral-800">
          {cat.docs.map((d, i) => {
            const heading = d.group && d.group !== cat.docs[i - 1]?.group ? d.group : undefined;
            const active = d.href === pathname;
            return (
              <li key={d.href}>
                {heading && (
                  <div className="px-2 pt-3 pb-1 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">{heading}</div>
                )}
                <Link
                  href={d.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`block truncate rounded-md px-2 py-1.5 transition-colors ${
                    active
                      ? "bg-orange-500/10 font-medium text-orange-700 dark:text-orange-400"
                      : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
                  }`}
                >
                  <L v={d.title} />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

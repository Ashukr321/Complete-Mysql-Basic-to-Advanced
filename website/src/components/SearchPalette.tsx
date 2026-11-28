"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import type { NavCategory } from "@/lib/content";
import { L } from "./L";

// Every typed word must appear somewhere in the item's keywords (cmdk's default fuzzy match is too loose).
function filter(_value: string, search: string, keywords?: string[]) {
  const hay = (keywords ?? []).join(" ").toLowerCase();
  const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
  return terms.every((t) => hay.includes(t)) ? 1 : 0;
}

export function SearchPalette({
  nav,
  open,
  onOpenChange,
}: {
  nav: NavCategory[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Search topics"
      filter={filter}
      className="overflow-hidden rounded-xl border border-neutral-200 bg-white text-neutral-800 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
    >
      <Command.Input
        placeholder="Search topics…"
        className="w-full border-b border-neutral-200 bg-transparent px-4 py-3.5 text-base outline-none placeholder:text-neutral-400 dark:border-neutral-800"
      />
      <Command.List className="max-h-[60vh] overflow-y-auto overscroll-contain p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-neutral-500">No topics found.</Command.Empty>
        {nav.map((c) => (
          <Command.Group key={c.slug} heading={c.title.en}>
            {c.docs.map((d) => (
              <Command.Item
                key={d.href}
                value={d.href}
                keywords={[d.title.en, d.title.hinglish, d.title.hi, d.group ?? "", c.title.en, c.title.hi]}
                onSelect={() => {
                  onOpenChange(false);
                  router.push(d.href);
                }}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm"
              >
                <FileText className="size-4 shrink-0 text-neutral-400" />
                <span className="truncate">
                  <L v={d.title} />
                </span>
                {d.group && <span className="ml-auto shrink-0 text-xs text-neutral-500">{d.group}</span>}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}

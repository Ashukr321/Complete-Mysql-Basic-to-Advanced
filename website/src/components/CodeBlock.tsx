"use client";

import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

export function CodeBlock({ lang, children }: { lang?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ref.current?.innerText.replace(/\n$/, "") ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="not-prose my-5 overflow-hidden rounded-xl border border-neutral-200 bg-[#0d1117] shadow-sm dark:border-neutral-800">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-1.5">
        <span className="font-mono text-[11px] font-semibold tracking-wider text-orange-300/90 uppercase">{lang ?? "code"}</span>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : "Copy code"}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-neutral-400 transition hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre ref={ref} className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-[#e6edf3]">
        {children}
      </pre>
    </div>
  );
}

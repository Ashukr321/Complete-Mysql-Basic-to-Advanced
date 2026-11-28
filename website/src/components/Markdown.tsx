import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeHighlight from "rehype-highlight";
import { CodeBlock } from "./CodeBlock";

type HastEl = { type?: string; tagName?: string; properties?: { className?: unknown } };

/** Language from the <code class="language-xxx"> inside a <pre>. */
function codeLang(pre: { children?: HastEl[] } | undefined): string | undefined {
  const code = pre?.children?.find((c) => c.tagName === "code");
  const cls = code?.properties?.className;
  const list = Array.isArray(cls) ? cls.map(String) : [];
  return list.find((c) => c.startsWith("language-"))?.slice("language-".length);
}

export function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      // Highlighting runs at build time on the server: coloured tokens with no client JS.
      rehypePlugins={[rehypeRaw, [rehypeHighlight, { detect: false }]]}
      components={{
        pre: ({ node, children }) => <CodeBlock lang={codeLang(node as { children?: HastEl[] })}>{children}</CodeBlock>,
        table: ({ node, ...props }) => (
          <div className="not-prose my-6 overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-800">
            <table
              className="w-full border-collapse text-sm [&_code]:rounded [&_code]:bg-neutral-100 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.85em] dark:[&_code]:bg-neutral-800 [&_td]:border-t [&_td]:border-neutral-200 [&_td]:px-3 [&_td]:py-2 [&_td]:align-top dark:[&_td]:border-neutral-800 [&_th]:bg-neutral-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold dark:[&_th]:bg-neutral-900"
              {...props}
            />
          </div>
        ),
        a: ({ node, href, ...props }) =>
          href && /^https?:/.test(href) ? (
            <a href={href} target="_blank" rel="noreferrer" {...props} />
          ) : href?.startsWith("/docs/") ? (
            <Link href={href} {...props} />
          ) : (
            <a href={href} {...props} />
          ),
        img: ({ node, src, alt, ...props }) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={typeof src === "string" ? src : undefined}
            alt={alt ?? ""}
            loading="lazy"
            className="rounded-lg border border-neutral-200 dark:border-neutral-800"
            {...props}
          />
        ),
      }}
    >
      {children}
    </ReactMarkdown>
  );
}

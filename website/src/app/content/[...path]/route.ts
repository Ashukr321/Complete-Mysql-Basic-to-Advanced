import fs from "node:fs";
import path from "node:path";
import { contentRoot, listAssets } from "@/lib/content";

// Only the files listed here are servable; anything else (e.g. ../README.md, website/package.json) is a 404.
export const dynamicParams = false;

const TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
};

export function generateStaticParams() {
  return listAssets().map((p) => ({ path: p.split("/") }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path.map((p) => decodeURIComponent(p));
  const rel = parts.join("/");
  if (!listAssets().includes(rel)) return new Response("Not found", { status: 404 });
  const file = fs.readFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ contentRoot(), rel));
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": TYPES[path.extname(rel).toLowerCase()] ?? "application/octet-stream",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

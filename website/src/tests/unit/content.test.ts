import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { assetUrl, getAllDocs, getCategories, getDoc, IGNORED_IMAGES, IMAGE_EXTS, LANGS, listAssets } from "@/lib/content";

// Runs against the real notes at the repo root.
const docs = getAllDocs();

describe("content loader (real notes)", () => {
  it("finds categories and docs", () => {
    expect(getCategories().length).toBeGreaterThan(5);
    expect(docs.length).toBeGreaterThan(20);
  });

  it("has unique, URL-safe slugs and a title for every doc in every language", () => {
    const slugs = docs.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const d of docs) {
      expect(d.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/);
      for (const l of LANGS) expect(d.title[l].trim()).not.toBe("");
    }
  });

  it("maps a README to its folder URL and returns undefined for a missing file", () => {
    const cat = getCategories()[1];
    expect(getDoc(cat.slug)?.source).toMatch(/README\.md$/);
    expect(getDoc(cat.slug)?.href).toBe(`/docs/${cat.slug}`);
    expect(getDoc("does-not/exist")).toBeUndefined();
  });

  it("turns the root README into an Overview page", () => {
    expect(getDoc(`${getCategories()[0].slug}/overview`)?.source).toBe("README.md");
  });

  it("never titles a doc 'Concept'", () => {
    expect(docs.filter((d) => d.title.en === "Concept")).toEqual([]);
  });

  it("shows every repo image on at least one page", () => {
    const shown = new Set(docs.flatMap((d) => [...d.images, ...d.linkedImages]));
    const bodies = docs.flatMap((d) => LANGS.map((l) => d.variants[l].body)).join("\n");
    const missing = listAssets(undefined, IMAGE_EXTS)
      .filter((p) => !IGNORED_IMAGES.includes(p))
      .filter((p) => !shown.has(assetUrl(p)) && !bodies.includes(assetUrl(p)));
    expect(missing).toEqual([]);
  });

  it("rewrites note links to doc URLs and never leaves a .md link behind", () => {
    for (const d of docs)
      for (const l of LANGS) expect(d.variants[l].body).not.toMatch(/\]\((?!https?:)[^)]*\.md(#[^)]*)?\)/);
  });

  it("does not serve anything from website/, .git or .claude", () => {
    for (const a of listAssets()) expect(a).not.toMatch(/^(website|\.git|\.claude)\//);
  });
});

describe("content loader (fixture)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "notes-"));
  const old = process.env.CONTENT_DIR;
  fs.mkdirSync(path.join(dir, "01_Intro", "diagrams"), { recursive: true });
  fs.writeFileSync(path.join(dir, "01_Intro", "README.md"), "# Intro\n\nWelcome to the intro section of the fixture notes.");
  fs.writeFileSync(path.join(dir, "01_Intro", "empty.md"), "");
  fs.writeFileSync(path.join(dir, "01_Intro", "links.md"), "# Links\n\nSee [the intro](README.md) and [missing](nope.md).");
  fs.writeFileSync(path.join(dir, "01_Intro", "diagrams", "flow.svg"), "<svg xmlns='http://www.w3.org/2000/svg'/>");

  afterAll(() => {
    process.env.CONTENT_DIR = old;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("gives an image-only folder its own page, fills empty docs and drops broken links", async () => {
    process.env.CONTENT_DIR = dir;
    const { getDoc: get } = await import("@/lib/content");
    const page = get("intro/diagrams");
    expect(page?.images).toEqual(["/content/01_Intro/diagrams/flow.svg"]);
    expect(get("intro/empty")?.variants.en.body).toBe("This topic is still being written.");
    const links = get("intro/links")!.variants.en.body;
    expect(links).toContain("[the intro](/docs/intro)");
    expect(links).toContain("and missing.");
  });
});

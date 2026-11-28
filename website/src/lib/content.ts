import fs from "node:fs";
import path from "node:path";

/**
 * Build-time loader for the markdown notes that live at the repo root.
 * Every page is prerendered, so none of this runs on the server at request time.
 */

import { LANGS, type Lang, type Localized } from "./i18n";

export { LANGS, LANG_LABELS, type Lang, type Localized } from "./i18n";

export type Variant = { title: string; description: string; body: string };

export type Doc = {
    slug: string;
    href: string;
    category: string;
    categoryTitle: Localized;
    group?: string;
    title: Localized;
    description: string;
    variants: Record<Lang, Variant>;
    /** Auto-placed images (served URLs) that the body does not already show. */
    images: string[];
    /** Images the markdown links to (served URLs). */
    linkedImages: string[];
    visualizations: string[];
    /** Repo-relative path of the source file or folder. */
    source: string;
};

export type Category = {
    slug: string;
    title: Localized;
    docs: Doc[];
};

export const IMAGE_EXTS = [".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif"];
export const ASSET_EXTS = [...IMAGE_EXTS, ".html"];
const SKIP_DIRS = new Set([
    "website",
    "node_modules",
    ".git",
    ".claude",
    ".next",
    ".vercel",
]);
/** Repo images that are unrelated to the notes (repo-relative paths). */
export const IGNORED_IMAGES: string[] = [];

const ACRONYMS = [
    "SQL",
    "DBMS",
    "RDBMS",
    "DDL",
    "DML",
    "DQL",
    "DCL",
    "TCL",
    "ACID",
    "CTE",
    "CTEs",
    "ER",
    "CAP",
    "BCNF",
    "1NF",
    "2NF",
    "3NF",
    "4NF",
    "5NF",
    "JSON",
    "API",
    "NULL",
    "OLTP",
    "OLAP",
    "MVCC",
    "PACELC",
];
const ACRONYM_MAP = new Map(ACRONYMS.map((a) => [a.toLowerCase(), a]));

const EMPTY_TEXT: Localized = {
    en: "This topic is still being written.",
    hinglish: "Yeh topic abhi likha ja raha hai.",
    hi: "यह विषय अभी लिखा जा रहा है।",
};

export function contentRoot(): string {
    return process.env.CONTENT_DIR
        ? path.resolve(/*turbopackIgnore: true*/ process.env.CONTENT_DIR)
        : path.resolve(/*turbopackIgnore: true*/ process.cwd(), "..");
}

const stripNumber = (name: string) => name.replace(/^\d+[-_ .]*/, "");
const toPosix = (p: string) => p.split(path.sep).join("/");

export function slugify(name: string): string {
    return stripNumber(name)
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export function humanize(name: string): string {
    return stripNumber(name)
        .replace(/[-_]+/g, " ")
        .trim()
        .split(/\s+/)
        .map(
            (w) =>
                ACRONYM_MAP.get(w.toLowerCase()) ??
                (w === "and" || w === "vs" || w === "of"
                    ? w
                    : w[0].toUpperCase() + w.slice(1)),
        )
        .join(" ");
}

function splitLang(file: string): { base: string; lang: Lang } {
    const m = file.match(/^(.*?)(?:\.(hinglish|hi))?\.md$/i);
    if (!m) return { base: file, lang: "en" };
    return { base: m[1], lang: (m[2]?.toLowerCase() as Lang) ?? "en" };
}

/** Pull the first `# H1` (≤60 chars) out of the body. */
function takeTitle(md: string): { h1?: string; body: string } {
    const lines = md.replace(/^﻿/, "").split(/\r?\n/);
    let inFence = false;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
        if (inFence) continue;
        const m = line.match(/^#\s+(.+?)\s*#*\s*$/);
        if (m) {
            if (m[1].length > 60) return { body: md };
            return {
                h1: m[1].trim(),
                body: [...lines.slice(0, i), ...lines.slice(i + 1)]
                    .join("\n")
                    .trim(),
            };
        }
        if (line.trim()) break; // H1 must be the first content line
    }
    return { body: md.trim() };
}

const stripInline = (s: string) =>
    s
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/<[^>]+>/g, "")
        .replace(/[*_`~]/g, "")
        .replace(/\s+/g, " ")
        .trim();

export function describe(body: string): string {
    let inFence = false;
    for (const para of body.split(/\n\s*\n/)) {
        const t = para.trim();
        const fences = (t.match(/^\s*(```|~~~)/gm) ?? []).length;
        if (inFence || fences) {
            if (fences % 2 === 1) inFence = !inFence;
            continue;
        }
        if (!t || /^(#|\||>|!\[|<|[-*+] |\d+\. |---)/.test(t)) continue;
        const text = stripInline(t);
        if (text.length < 20) continue;
        if (text.length <= 160) return text;
        const cut = text.slice(0, 157);
        return cut.slice(0, cut.lastIndexOf(" ")) + "…";
    }
    return "";
}

/* ---------------------------------------------------------------- walking */

type RawDoc = {
    slug: string;
    category: string;
    group?: string;
    dirAbs: string;
    fileBase: string; // "" for folder-only pages
    isReadme: boolean;
    files: Partial<Record<Lang, string>>; // absolute paths
    source: string;
    fallbackTitle: string;
};

function listDir(dir: string) {
    return fs
        .readdirSync(/*turbopackIgnore: true*/ dir, { withFileTypes: true })
        .filter((e) => !e.name.startsWith(".") && !SKIP_DIRS.has(e.name))
        .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
}

function hasMarkdown(dir: string): boolean {
    return listDir(dir).some((e) =>
        e.isDirectory()
            ? hasMarkdown(path.join(/*turbopackIgnore: true*/ dir, e.name))
            : e.name.toLowerCase().endsWith(".md"),
    );
}

function hasImages(dir: string): boolean {
    return listDir(dir).some(
        (e) =>
            !e.isDirectory() &&
            IMAGE_EXTS.includes(path.extname(e.name).toLowerCase()),
    );
}

function collect(
    root: string,
    dir: string,
    category: string,
    slugParts: string[],
    group: string | undefined,
    out: RawDoc[],
) {
    const entries = listDir(dir);
    const mdGroups = new Map<string, Partial<Record<Lang, string>>>();
    for (const e of entries) {
        if (e.isDirectory() || !e.name.toLowerCase().endsWith(".md")) continue;
        const { base, lang } = splitLang(e.name);
        const g = mdGroups.get(base) ?? {};
        g[lang] = path.join(/*turbopackIgnore: true*/ dir, e.name);
        mdGroups.set(base, g);
    }
    const folderName = path.basename(dir);
    const bases = [...mdGroups.keys()].sort((a, b) => {
        const ra = a.toLowerCase() === "readme" ? 0 : 1;
        const rb = b.toLowerCase() === "readme" ? 0 : 1;
        return ra - rb || a.localeCompare(b, "en", { numeric: true });
    });
    for (const base of bases) {
        const files = mdGroups.get(base)!;
        const isReadme = base.toLowerCase() === "readme";
        const named = isReadme || base.toLowerCase() === "concept";
        const primary = files.en ?? Object.values(files)[0]!;
        out.push({
            slug: [...slugParts, ...(isReadme ? [] : [slugify(base)])].join(
                "/",
            ),
            category,
            group,
            dirAbs: dir,
            fileBase: base,
            isReadme,
            files,
            source: toPosix(path.relative(root, primary)),
            fallbackTitle: named ? humanize(folderName) : humanize(base),
        });
    }
    if (!mdGroups.size && hasImages(dir) && slugParts.length > 1) {
        out.push({
            slug: slugParts.join("/"),
            category,
            group,
            dirAbs: dir,
            fileBase: "",
            isReadme: true,
            files: {},
            source: toPosix(path.relative(root, dir)),
            fallbackTitle: humanize(folderName),
        });
    }
    for (const e of entries) {
        if (!e.isDirectory()) continue;
        const sub = path.join(/*turbopackIgnore: true*/ dir, e.name);
        if (
            !hasMarkdown(sub) &&
            !hasImages(sub) &&
            !listDir(sub).some((x) => x.isDirectory())
        )
            continue;
        collect(
            root,
            sub,
            category,
            [...slugParts, slugify(e.name)],
            group ? `${group} / ${humanize(e.name)}` : humanize(e.name),
            out,
        );
    }
}

export function listAssets(root = contentRoot(), exts = ASSET_EXTS): string[] {
    const out: string[] = [];
    const walk = (dir: string) => {
        for (const e of listDir(dir)) {
            const abs = path.join(/*turbopackIgnore: true*/ dir, e.name);
            if (e.isDirectory()) walk(abs);
            else if (exts.includes(path.extname(e.name).toLowerCase()))
                out.push(toPosix(path.relative(root, abs)));
        }
    };
    walk(root);
    return out;
}

export const assetUrl = (repoPath: string) =>
    "/content/" + repoPath.split("/").map(encodeURIComponent).join("/");

/* ------------------------------------------------------------- rewriting */

function safeDecode(s: string) {
    try {
        return decodeURIComponent(s);
    } catch {
        return s;
    }
}

/** Resolve a relative link from a doc folder to a repo-relative path, or undefined if it leaves the repo. */
function resolveRel(
    root: string,
    dirAbs: string,
    target: string,
): string | undefined {
    const clean = safeDecode(target.split("#")[0].split("?")[0]);
    if (!clean) return undefined;
    const abs = path.resolve(/*turbopackIgnore: true*/ dirAbs, clean);
    const rel = path.relative(root, abs);
    if (rel.startsWith("..") || path.isAbsolute(rel)) return undefined;
    return toPosix(rel);
}

const isExternal = (u: string) => /^([a-z]+:|\/\/|#|\/)/i.test(u);

type Rewriter = {
    mdTarget: (repoPath: string) => string | undefined;
    assets: Set<string>;
};

/** Rewrite links/images outside code blocks. Returns the new body and the repo images it shows. */
function rewrite(
    body: string,
    root: string,
    dirAbs: string,
    r: Rewriter,
): { body: string; images: string[] } {
    const images: string[] = [];
    const parts = body.split(/(^\s*(?:```|~~~)[\s\S]*?^\s*(?:```|~~~)\s*$)/m);
    const out = parts.map((part, i) => {
        if (i % 2 === 1) return part; // fenced code
        // Mask inline code so it's left alone (it may also sit inside link text).
        const codes: string[] = [];
        let seg = part.replace(
            /`[^`\n]*`/g,
            (c) => `\u0000${codes.push(c) - 1}\u0000`,
        );
        seg = seg.replace(
            /(!?)\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(\s+"[^"]*")?\s*\)/g,
            (all, bang, text, url, title = "") => {
                if (isExternal(url)) return all;
                const rel = resolveRel(root, dirAbs, url);
                if (bang) {
                    if (rel && r.assets.has(rel)) {
                        images.push(rel);
                        return `![${text}](${assetUrl(rel)}${title})`;
                    }
                    return all;
                }
                if (rel && rel.toLowerCase().endsWith(".md")) {
                    const href = r.mdTarget(rel);
                    const hash = url.includes("#")
                        ? "#" + url.split("#")[1]
                        : "";
                    return href ? `[${text}](${href}${hash})` : text;
                }
                if (rel && r.assets.has(rel))
                    return `[${text}](${assetUrl(rel)})`;
                return text; // link to a file we don't serve
            },
        );
        seg = seg.replace(
            /(<img\b[^>]*?\bsrc=)(["'])([^"']+)\2/gi,
            (all, pre, q, url) => {
                if (isExternal(url)) return all;
                const rel = resolveRel(root, dirAbs, url);
                if (rel && r.assets.has(rel)) {
                    images.push(rel);
                    return `${pre}${q}${assetUrl(rel)}${q}`;
                }
                return all;
            },
        );
        return seg.replace(/\u0000(\d+)\u0000/g, (_m, n) => codes[Number(n)]);
    });
    return { body: out.join(""), images };
}

/* ----------------------------------------------------------------- build */

const words = (s: string) =>
    stripNumber(s)
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(Boolean);

let cache: { root: string; categories: Category[] } | undefined;

export function getCategories(): Category[] {
    const root = contentRoot();
    if (cache?.root === root) return cache.categories;

    const catDirs = listDir(root).filter(
        (e) => e.isDirectory() && /^\d+[-_]/.test(e.name),
    );
    const raw: RawDoc[] = [];
    for (const d of catDirs) {
        const slug = slugify(d.name);
        collect(
            root,
            path.join(/*turbopackIgnore: true*/ root, d.name),
            slug,
            [slug],
            undefined,
            raw,
        );
    }

    // Root README → "Overview" page at the top of the first category.
    const rootFiles: Partial<Record<Lang, string>> = {};
    for (const e of listDir(root)) {
        if (e.isDirectory()) continue;
        const { base, lang } = splitLang(e.name);
        if (
            e.name.toLowerCase().endsWith(".md") &&
            base.toLowerCase() === "readme"
        )
            rootFiles[lang] = path.join(/*turbopackIgnore: true*/ root, e.name);
    }
    if (Object.keys(rootFiles).length && catDirs.length) {
        const first = slugify(catDirs[0].name);
        raw.unshift({
            slug: `${first}/overview`,
            category: first,
            dirAbs: root,
            fileBase: "README",
            isReadme: true,
            files: rootFiles,
            source: toPosix(
                path.relative(
                    root,
                    rootFiles.en ?? Object.values(rootFiles)[0]!,
                ),
            ),
            fallbackTitle: "Overview",
        });
    }

    const assetList = listAssets(root);
    const assets = new Set(assetList);
    const images = assetList.filter(
        (a) =>
            IMAGE_EXTS.includes(path.extname(a).toLowerCase()) &&
            !IGNORED_IMAGES.includes(a),
    );

    // md source path → href
    const hrefBySource = new Map<string, string>();
    for (const d of raw)
        for (const f of Object.values(d.files))
            hrefBySource.set(
                toPosix(path.relative(root, f!)),
                `/docs/${d.slug}`,
            );
    const rewriter: Rewriter = {
        assets,
        mdTarget: (rel) => {
            if (hrefBySource.has(rel)) return hrefBySource.get(rel);
            const { base } = splitLang(path.posix.basename(rel));
            return hrefBySource.get(
                path.posix
                    .join(path.posix.dirname(rel), base + ".md")
                    .replace(/^\.\//, ""),
            );
        },
    };

    const docs: Doc[] = raw.map((d) => {
        const variants = {} as Record<Lang, Variant>;
        const linked = new Set<string>();
        const read = (lang: Lang) => {
            const file = d.files[lang];
            if (!file) return undefined;
            const { h1, body } = takeTitle(
                fs.readFileSync(/*turbopackIgnore: true*/ file, "utf8"),
            );
            const res = rewrite(body, root, path.dirname(file), rewriter);
            res.images.forEach((i) => linked.add(i));
            return { h1, body: res.body };
        };
        const en = read("en");
        const enTitle =
            d.isReadme && d.fileBase
                ? d.fallbackTitle
                : en?.h1
                  ? fixCase(en.h1)
                  : d.fallbackTitle;
        for (const lang of LANGS) {
            const v = lang === "en" ? en : (read(lang) ?? en);
            const body = v?.body?.trim() ? v.body : EMPTY_TEXT[lang];
            const title =
                lang === "en" ? enTitle : v?.h1 && v !== en ? v.h1 : enTitle;
            variants[lang] = { title, body, description: describe(body) };
        }
        return {
            slug: d.slug,
            href: `/docs/${d.slug}`,
            category: d.category,
            categoryTitle: { en: "", hinglish: "", hi: "" },
            group: d.group,
            title: {
                en: variants.en.title,
                hinglish: variants.hinglish.title,
                hi: variants.hi.title,
            },
            description:
                variants.en.description ||
                `${variants.en.title} — notes and examples.`,
            variants,
            images: [],
            linkedImages: [...linked].map(assetUrl),
            visualizations: d.isReadme
                ? listDir(d.dirAbs)
                      .filter(
                          (e) =>
                              !e.isDirectory() &&
                              e.name.toLowerCase().endsWith(".html"),
                      )
                      .map((e) =>
                          assetUrl(
                              toPosix(
                                  path.relative(
                                      root,
                                      path.join(
                                          /*turbopackIgnore: true*/ d.dirAbs,
                                          e.name,
                                      ),
                                  ),
                              ),
                          ),
                      )
                : [],
            source: d.source,
            _dir: toPosix(path.relative(root, d.dirAbs)),
            _base: d.fileBase,
            _readme: d.isReadme,
        } as Doc & { _dir: string; _base: string; _readme: boolean };
    });

    // Image placement.
    const linkedAnywhere = new Set(docs.flatMap((d) => d.linkedImages));
    for (const img of images) {
        const url = assetUrl(img);
        const imgWords = words(
            path.posix.basename(img, path.posix.extname(img)),
        );
        let placed = linkedAnywhere.has(url);
        for (const doc of docs as (Doc & { _base: string; _dir: string })[]) {
            const name =
                doc._base.toLowerCase() === "readme" || !doc._base
                    ? path.posix.basename(doc._dir)
                    : doc._base;
            const docWords = new Set(words(name));
            if (imgWords.length && imgWords.every((w) => docWords.has(w))) {
                if (
                    !doc.linkedImages.includes(url) &&
                    !doc.images.includes(url)
                )
                    doc.images.push(url);
                placed = true;
            }
        }
        if (placed) continue;
        // Nearest doc in the image's folder, else walk up (README preferred).
        let dir = path.posix.dirname(img);
        for (;;) {
            const here = (
                docs as (Doc & { _dir: string; _readme: boolean })[]
            ).filter((d) => d._dir === (dir === "." ? "" : dir));
            const target = here.find((d) => d._readme) ?? here[0];
            if (target) {
                target.images.push(url);
                break;
            }
            if (dir === "." || dir === "") break;
            dir = path.posix.dirname(dir);
        }
    }

    const categories: Category[] = catDirs.map((d) => {
        const slug = slugify(d.name);
        const catDocs = docs.filter((x) => x.category === slug);
        const readme = catDocs.find((x) => x.slug === slug);
        const title: Localized = {
            en: humanize(d.name),
            hinglish: readme?.title.hinglish ?? humanize(d.name),
            hi: readme?.title.hi ?? humanize(d.name),
        };
        for (const x of catDocs) x.categoryTitle = title;
        return { slug, title, docs: catDocs };
    });

    for (const d of docs as unknown as Record<string, unknown>[]) {
        delete d._dir;
        delete d._base;
        delete d._readme;
    }
    cache = { root, categories };
    return categories;
}

function fixCase(title: string) {
    return title.replace(
        /\b[a-z0-9]+\b/gi,
        (w) => ACRONYM_MAP.get(w.toLowerCase()) ?? w,
    );
}

export function getAllDocs(): Doc[] {
    return getCategories().flatMap((c) => c.docs);
}

export function getDoc(slug: string): Doc | undefined {
    return getAllDocs().find((d) => d.slug === slug);
}

export function getNeighbours(slug: string): { prev?: Doc; next?: Doc } {
    const all = getAllDocs();
    const i = all.findIndex((d) => d.slug === slug);
    return {
        prev: i > 0 ? all[i - 1] : undefined,
        next: i >= 0 ? all[i + 1] : undefined,
    };
}

/** Lightweight data for the client (sidebar + search). */
export type NavDoc = Pick<Doc, "href" | "title" | "group">;
export type NavCategory = { slug: string; title: Localized; docs: NavDoc[] };

export function getNav(): NavCategory[] {
    return getCategories().map((c) => ({
        slug: c.slug,
        title: c.title,
        docs: c.docs.map(({ href, title, group }) => ({ href, title, group })),
    }));
}

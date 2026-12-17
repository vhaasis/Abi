import { createHash } from "node:crypto";

const ENTITIES: Record<string, string> = {
  "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&nbsp;": " ",
};

export function stripHtml(s: string): string {
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-z#0-9]+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Kurzer Teaser: höchstens 2 Sätze und 220 Zeichen. */
export function makeTeaser(raw: string | undefined, title: string): string {
  if (!raw) return "";
  // Zeilen sind in Feeds oft eigene Aussagen → als Satzende behandeln
  const lines = raw
    .split(/\n+/)
    .map((l) => stripHtml(l))
    .filter(Boolean)
    .map((l) => (/[.!?:…]$/.test(l) ? l : `${l}.`));
  let text = lines.join(" ");
  if (!text || text.toLowerCase().startsWith(title.toLowerCase())) return "";
  // Satzende nur bei Satzzeichen + Leerzeichen (schützt Dezimalzahlen wie 2.3)
  const sentences = text.split(/(?<=[.!?])\s+(?=[\p{Lu}\d"„(])/u);
  text = sentences.slice(0, 2).join(" ").trim();
  if (text.length > 220) text = text.slice(0, 217).replace(/\s+\S*$/, "") + "…";
  return text;
}

export function hash(s: string): string {
  return createHash("sha1").update(s).digest("hex").slice(0, 16);
}

const STOPWORDS = new Set(
  "a an the and or of to in on for at by with as is are was be vs from after amid its it this that than over into up down new us".split(" "),
);

export function titleTokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/\bu\.s\.?(?=\s|$)/g, "us")
      .replace(/[^\p{L}\p{N}%.\s]/gu, " ")
      .split(/\s+/)
      .map((t) => t.replace(/\.$/, ""))
      .filter((t) => t.length > 1 && !STOPWORDS.has(t)),
  );
}

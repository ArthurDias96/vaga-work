import { safeHttps, stripHtml } from "./text";

export interface NewsItem { source: string; title: string; url: string; date: string | null; summary: string }

const pick = (block: string, tag: string) => {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"));
  if (!m) return "";
  return m[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1").trim();
};

/** Lê RSS 2.0 e Atom sem dependências. */
export function parseFeed(xml: string, source: string): NewsItem[] {
  const isAtom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const blocks = xml.match(isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi) || [];
  return blocks.map((b) => {
    const link = isAtom ? (b.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || "" : pick(b, "link") || pick(b, "guid");
    const date = pick(b, "pubDate") || pick(b, "updated") || pick(b, "published") || pick(b, "dc:date");
    const t = Date.parse(date);
    return {
      source,
      title: stripHtml(pick(b, "title")),
      url: safeHttps(link.trim()),
      date: Number.isNaN(t) ? null : new Date(t).toISOString(),
      summary: stripHtml(pick(b, "description") || pick(b, "summary") || pick(b, "content")).slice(0, 300),
    };
  }).filter((i) => i.title && i.url);
}

import { NextResponse } from "next/server";
import { AiError, callClaude } from "@/lib/anthropic";
import { checkAuth } from "@/lib/auth";
import { parseFeed, type NewsItem } from "@/lib/rss";
import { FEEDS } from "@/lib/tech";

export const maxDuration = 60;

async function readFeed(f: (typeof FEEDS)[number]): Promise<NewsItem[]> {
  const res = await fetch(f.url, {
    headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml", "User-Agent": "vaga-work/0.1" },
    next: { revalidate: 3 * 3600 },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`respondeu ${res.status}`);
  return parseFeed(await res.text(), f.name).slice(0, 15);
}

export async function GET(req: Request) {
  const denied = checkAuth(req);
  if (denied) return denied;
  const settled = await Promise.allSettled(FEEDS.map(readFeed));
  const items: NewsItem[] = [];
  const errors: string[] = [];
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") items.push(...r.value);
    else errors.push(`${FEEDS[i].name}: ${r.reason instanceof Error ? r.reason.message : "falhou"}`);
  });
  items.sort((a, b) => (Date.parse(b.date ?? "") || 0) - (Date.parse(a.date ?? "") || 0));
  return NextResponse.json({ items: items.slice(0, 80), errors, fetchedAt: new Date().toISOString() });
}

/** Resumo em português das notícias selecionadas. */
export async function POST(req: Request) {
  const denied = checkAuth(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => null)) as { items?: NewsItem[] } | null;
  const items = (body?.items ?? []).slice(0, 25);
  if (!items.length) return NextResponse.json({ error: "Nenhuma notícia para resumir." }, { status: 400 });
  const list = items.map((i, n) => `${n + 1}. [${i.source}] ${i.title} — ${i.summary}`).join("\n");
  try {
    const text = await callClaude({
      maxTokens: 900,
      messages: [{ role: "user", content: `Você é um tech lead brasileiro de front-end e e-commerce. Resuma em português, em até 6 tópicos curtos, o que destas notícias importa para um dev front-end pleno que quer virar sênior. Para cada tópico, diga em meia frase o que fazer (estudar, testar, ignorar). Use só o que está nas notícias.\n\n${list}` }],
    });
    return NextResponse.json({ summary: text.trim() });
  } catch (e) {
    const err = e instanceof AiError ? e : new AiError("Falha ao falar com a IA.");
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
}

import { getJson } from "./http";
import { safeHttps, stripHtml } from "../text";
import type { Job, Workplace } from "../types";

/** Quadros públicos Greenhouse e Lever de empresas configuradas em config.ts. */

interface GhJob { id: number; title: string; absolute_url: string; location?: { name?: string }; updated_at?: string; content?: string }

export async function fetchGreenhouse(token: string, name: string): Promise<Job[]> {
  const r = await getJson<{ jobs?: GhJob[] }>(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs?content=true`, 3600);
  return (r.jobs ?? []).map((j) => {
    const loc = j.location?.name || "";
    return {
      key: `greenhouse:${token}:${j.id}`,
      source: "greenhouse" as const,
      via: name,
      title: j.title.trim(),
      company: name,
      location: loc || "Não informado",
      workplace: (/remot/i.test(loc) ? "remoto" : /h[ií]brid|hybrid/i.test(loc) ? "híbrido" : "—") as Workplace,
      contract: "",
      publishedAt: j.updated_at || null,
      url: safeHttps(j.absolute_url),
      description: stripHtml(j.content ? decodeEntities(j.content) : ""),
      international: !/brasil|brazil|s[aã]o paulo|remote.*latam/i.test(loc),
      query: name,
    };
  });
}

interface LeverJob { id: string; text: string; hostedUrl: string; createdAt?: number; workplaceType?: string; categories?: { location?: string; commitment?: string }; descriptionPlain?: string }

export async function fetchLever(token: string, name: string): Promise<Job[]> {
  const r = await getJson<LeverJob[]>(`https://api.lever.co/v0/postings/${encodeURIComponent(token)}?mode=json`, 3600);
  return (Array.isArray(r) ? r : []).map((j) => {
    const loc = j.categories?.location || "";
    const wt = (j.workplaceType || "").toLowerCase();
    return {
      key: `lever:${token}:${j.id}`,
      source: "lever" as const,
      via: name,
      title: j.text.trim(),
      company: name,
      location: loc || "Não informado",
      workplace: (wt === "remote" ? "remoto" : wt === "hybrid" ? "híbrido" : wt === "onsite" ? "presencial" : "—") as Workplace,
      contract: j.categories?.commitment || "",
      publishedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null,
      url: safeHttps(j.hostedUrl),
      description: j.descriptionPlain || "",
      international: !/brasil|brazil|s[aã]o paulo/i.test(loc),
      query: name,
    };
  });
}

function decodeEntities(s: string): string {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}

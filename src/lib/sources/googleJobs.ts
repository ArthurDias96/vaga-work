import { getJson } from "./http";
import { normalize, safeHttps } from "../text";
import type { Job, Workplace } from "../types";

/**
 * Google Jobs via SerpApi (opcional, precisa de SERPAPI_KEY).
 * É o jeito autorizado de trazer vagas que estão no LinkedIn, Indeed, Glassdoor, Catho etc.,
 * sem robô entrando nesses sites. Cada busca gasta 1 crédito do seu plano SerpApi.
 */
interface SerpJob {
  job_id: string;
  title: string;
  company_name: string;
  location?: string;
  via?: string;
  description?: string;
  detected_extensions?: { posted_at?: string; schedule_type?: string; work_from_home?: boolean };
  apply_options?: { title: string; link: string }[];
  share_link?: string;
}

const PREFERRED = ["linkedin", "indeed", "gupy", "glassdoor", "catho", "infojobs", "vagas.com"];

function postedAt(text?: string): string | null {
  if (!text) return null;
  const n = Number((text.match(/\d+/) || [])[0] || 0);
  const t = normalize(text);
  const days = /hora|hour|minut/.test(t) ? 0 : /dia|day/.test(t) ? n : /semana|week/.test(t) ? n * 7 : /mes|month/.test(t) ? n * 30 : null;
  return days == null ? null : new Date(Date.now() - days * 864e5).toISOString();
}

export function googleJobsEnabled() {
  return Boolean(process.env.SERPAPI_KEY);
}

export async function searchGoogleJobs(term: string, location = "Brazil"): Promise<Job[]> {
  const key = process.env.SERPAPI_KEY;
  if (!key) return [];
  const params = new URLSearchParams({ engine: "google_jobs", q: term, location, gl: "br", hl: "pt", api_key: key });
  // Cache de 12 h para não gastar crédito à toa.
  const r = await getJson<{ jobs_results?: SerpJob[]; error?: string }>(`https://serpapi.com/search.json?${params}`, 12 * 3600, 25000);
  if (r.error && !r.jobs_results) throw new Error(r.error);

  return (r.jobs_results ?? []).map((j) => {
    const options = j.apply_options ?? [];
    const best =
      PREFERRED.map((p) => options.find((o) => normalize(`${o.title} ${o.link}`).includes(p))).find(Boolean) || options[0];
    const via = best?.title || (j.via || "").replace(/^(via|por)\s+/i, "") || "Google Jobs";
    const text = normalize(`${j.title} ${j.location ?? ""} ${j.description ?? ""}`.slice(0, 3000));
    const workplace: Workplace = j.detected_extensions?.work_from_home || /remot/.test(text) ? "remoto" : /hibrid/.test(text) ? "híbrido" : "—";
    return {
      key: `google:${j.job_id}`,
      source: "google" as const,
      via,
      title: j.title.trim(),
      company: j.company_name,
      location: j.location || "Brasil",
      workplace,
      contract: j.detected_extensions?.schedule_type || "",
      publishedAt: postedAt(j.detected_extensions?.posted_at),
      url: safeHttps(best?.link) || safeHttps(j.share_link),
      description: (j.description || "").slice(0, 8000),
      international: false,
      query: term,
    };
  });
}

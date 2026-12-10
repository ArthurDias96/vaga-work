import { getJson } from "./http";
import { normalize, safeHttps, stripHtml } from "../text";
import type { Job, Workplace } from "../types";

/**
 * Vagas públicas da Gupy.
 * Endpoint atual: portal.gupy.io/api/job-search/jobs (o antigo portal.api.gupy.io/api/v1/jobs foi desativado).
 * Se ele falhar, lê a lista que vem embutida na própria página de busca (__NEXT_DATA__).
 */
interface GupyJob {
  id: number;
  name: string;
  description?: string | null;
  careerPageName?: string;
  type?: string;
  publishedDate?: string | null;
  applicationDeadline?: string | null;
  isRemoteWork?: boolean;
  isRemote?: boolean;
  workplaceType?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  jobUrl?: string;
}

const CONTRACT: Record<string, string> = {
  vacancy_type_effective: "CLT",
  vacancy_legal_entity: "PJ",
  vacancy_type_internship: "Estágio",
  vacancy_type_trainee: "Trainee",
  vacancy_type_apprentice: "Jovem aprendiz",
  vacancy_type_temporary: "Temporário",
  vacancy_type_associate: "Associado",
  vacancy_type_talent_pool: "Banco de talentos",
  vacancy_type_freelancer: "Freelancer",
  vacancy_type_autonomous: "Autônomo",
};

const PAGES = 2; // até 200 vagas por termo
const PAGE_SIZE = 100;

function workplace(j: GupyJob): Workplace {
  const w = (j.workplaceType || "").toLowerCase();
  if (w === "remote" || j.isRemoteWork || j.isRemote) return "remoto";
  if (w === "hybrid") return "híbrido";
  if (w === "on-site") return "presencial";
  return "—";
}

async function fetchApi(term: string): Promise<GupyJob[]> {
  const out: GupyJob[] = [];
  for (let p = 0; p < PAGES; p++) {
    const params = new URLSearchParams({
      jobName: term,
      limit: String(PAGE_SIZE),
      offset: String(p * PAGE_SIZE),
      sortBy: "publishedDate",
      sortOrder: "desc",
    });
    const r = await getJson<{ data?: GupyJob[] }>(`https://portal.gupy.io/api/job-search/jobs?${params}`);
    if (!Array.isArray(r.data)) throw new Error("formato da Gupy mudou");
    out.push(...r.data);
    if (r.data.length < PAGE_SIZE) break;
  }
  return out;
}

async function fetchPage(term: string): Promise<GupyJob[]> {
  const params = new URLSearchParams({ term, sortBy: "publishedDate" });
  const res = await fetch(`https://portal.gupy.io/job-search/${params}`, {
    headers: { Accept: "text/html", "User-Agent": "vaga-work/0.1 (radar pessoal de vagas)" },
    next: { revalidate: 1800 },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`portal.gupy.io respondeu ${res.status}`);
  const html = await res.text();
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  const data = m ? JSON.parse(m[1])?.props?.pageProps?.initialJobList?.data : null;
  if (!Array.isArray(data)) throw new Error("página da Gupy mudou");
  return data as GupyJob[];
}

export async function searchGupy(term: string): Promise<Job[]> {
  let raw: GupyJob[];
  try {
    raw = await fetchApi(term);
  } catch (apiError) {
    try {
      raw = await fetchPage(term);
    } catch {
      throw apiError;
    }
  }
  const now = Date.now();
  return raw
    .filter((j) => {
      if (!j?.id || !j.name || !j.jobUrl) return false;
      const country = normalize(j.country || "");
      if (country && !["br", "brasil", "brazil"].includes(country)) return false; // só Brasil aqui
      if (j.type === "vacancy_type_talent_pool" || /banco de talentos|talent pool/.test(normalize(j.name))) return false;
      if (j.applicationDeadline && Date.parse(j.applicationDeadline) < now) return false; // prazo vencido
      try { return new URL(j.jobUrl).hostname.endsWith(".gupy.io"); } catch { return false; }
    })
    .map((j) => {
      const wp = workplace(j);
      const place = [j.city, j.state].filter(Boolean).join(", ");
      return {
        key: `gupy:${j.id}`,
        source: "gupy" as const,
        via: "Gupy",
        title: j.name.trim(),
        company: j.careerPageName || "Empresa não informada",
        location: wp === "remoto" ? (place ? `Remoto · ${place}` : "Remoto") : place || "Brasil",
        workplace: wp,
        contract: CONTRACT[j.type || ""] || "",
        publishedAt: j.publishedDate || null,
        url: safeHttps(j.jobUrl),
        description: stripHtml(j.description),
        international: false,
        query: term,
      };
    });
}

import { getJson } from "./http";
import { safeHttps, stripHtml } from "../text";
import type { Job, Workplace } from "../types";

/**
 * API pública do portal da Gupy (a mesma que portal.gupy.io usa).
 * Não exige login. Paginação de 10 em 10 no endpoint v1.
 */
interface GupyJob {
  id: number;
  name: string;
  description?: string | null;
  careerPageName?: string;
  type?: string;
  publishedDate?: string | null;
  isRemoteWork?: boolean;
  workplaceType?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  jobUrl?: string;
}
interface GupyResponse { data?: GupyJob[] }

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

function workplace(j: GupyJob): Workplace {
  const w = (j.workplaceType || "").toLowerCase();
  if (w === "remote" || j.isRemoteWork) return "remoto";
  if (w === "hybrid") return "híbrido";
  if (w === "on-site") return "presencial";
  return "—";
}

const PAGES = 3; // até 30 vagas por termo

async function fetchV1(term: string): Promise<GupyJob[]> {
  const out: GupyJob[] = [];
  for (let p = 0; p < PAGES; p++) {
    const url = `https://portal.api.gupy.io/api/v1/jobs?jobName=${encodeURIComponent(term)}&limit=10&offset=${p * 10}`;
    const r = await getJson<GupyResponse>(url);
    const page = r.data ?? [];
    out.push(...page);
    if (page.length < 10) break;
  }
  return out;
}

async function fetchLegacy(term: string): Promise<GupyJob[]> {
  const r = await getJson<GupyResponse>(`https://portal.api.gupy.io/api/job?name=${encodeURIComponent(term)}&offset=0&limit=30`);
  return r.data ?? [];
}

export async function searchGupy(term: string): Promise<Job[]> {
  let raw: GupyJob[];
  try {
    raw = await fetchV1(term);
  } catch {
    raw = await fetchLegacy(term); // se o v1 mudar, tenta o endpoint antigo
  }
  return raw
    .filter((j) => j.name && j.jobUrl)
    .map((j) => {
      const wp = workplace(j);
      const place = [j.city, j.state].filter(Boolean).join(", ");
      return {
        key: `gupy:${j.id}`,
        source: "gupy" as const,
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

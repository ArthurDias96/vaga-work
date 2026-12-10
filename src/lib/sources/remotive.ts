import { getJson } from "./http";
import { safeHttps, stripHtml } from "../text";
import type { Job } from "../types";

/**
 * API pública da Remotive (vagas remotas internacionais).
 * Termos de uso pedem poucas chamadas por dia e link de volta para a Remotive:
 * por isso o cache é de 6 horas e cada vaga abre o anúncio original.
 */
interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  job_type?: string;
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

export async function searchRemotive(term: string): Promise<Job[]> {
  const r = await getJson<{ jobs?: RemotiveJob[] }>(
    `https://remotive.com/api/remote-jobs?category=software-dev&search=${encodeURIComponent(term)}&limit=40`,
    6 * 3600,
  );
  return (r.jobs ?? []).map((j) => ({
    key: `remotive:${j.id}`,
    source: "remotive" as const,
    via: "Remotive",
    title: j.title.trim(),
    company: j.company_name,
    location: `Remoto · ${j.candidate_required_location || "Worldwide"}`,
    workplace: "remoto" as const,
    contract: [j.job_type?.replace(/_/g, " "), j.salary].filter(Boolean).join(" · "),
    publishedAt: j.publication_date || null,
    url: safeHttps(j.url),
    description: stripHtml(j.description),
    international: true,
    query: term,
  }));
}

import { safeHttps } from "../text";
import type { Job, Workplace } from "../types";

/**
 * Repositórios da comunidade em que empresas publicam vagas como issues
 * (frontendbr/vagas, react-brasil/vagas). API pública do GitHub: 60 chamadas/hora
 * sem token; com GITHUB_TOKEN (opcional) o limite sobe.
 */
export const COMMUNITY_REPOS = [
  { repo: "frontendbr/vagas", name: "Front-end BR" },
  { repo: "react-brasil/vagas", name: "React Brasil" },
];

interface Issue {
  number: number;
  title: string;
  html_url: string;
  body?: string | null;
  created_at: string;
  pull_request?: unknown;
  labels?: { name: string }[];
}

const MAX_AGE_DAYS = 45;

export async function fetchCommunity(repo: string, name: string): Promise<Job[]> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "vaga-work" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${repo}/issues?state=open&sort=created&direction=desc&per_page=100`, {
    headers,
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`api.github.com respondeu ${res.status}${res.status === 403 ? " (limite por hora; defina GITHUB_TOKEN)" : ""}`);
  const issues = (await res.json()) as Issue[];
  const cutoff = Date.now() - MAX_AGE_DAYS * 864e5;

  return issues
    .filter((i) => !i.pull_request && Date.parse(i.created_at) >= cutoff)
    .map((i) => {
      const labels = (i.labels ?? []).map((l) => l.name).join(" ");
      const text = `${i.title} ${labels}`;
      // Título costuma seguir o padrão "[Cidade] Cargo na Empresa".
      const place = (i.title.match(/^\s*\[([^\]]+)\]/) || [])[1] || "";
      const company = (i.title.match(/\b(?:na|no|at|@)\s+([^\[\]|–-]{2,60})\s*$/i) || [])[1]?.trim() || name;
      const workplace: Workplace = /remot/i.test(text) ? "remoto" : /h[ií]brid/i.test(text) ? "híbrido" : /presencial/i.test(text) ? "presencial" : "—";
      return {
        key: `github:${repo}#${i.number}`,
        source: "github" as const,
        via: name,
        title: i.title.replace(/^\s*\[[^\]]+\]\s*/, "").trim(),
        company,
        location: place || (workplace === "remoto" ? "Remoto" : "Não informado"),
        workplace,
        contract: [/\bclt\b/i.test(text) && "CLT", /\bpj\b/i.test(text) && "PJ"].filter(Boolean).join(" / "),
        publishedAt: i.created_at,
        url: safeHttps(i.html_url),
        description: (i.body || "").slice(0, 8000),
        international: false,
        query: name,
      };
    });
}

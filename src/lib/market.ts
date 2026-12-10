import { normalize } from "./text";
import type { Level, ScoredJob, TrackRecord } from "./types";

/** Tecnologias acompanhadas no radar de mercado. `mine` = está no seu perfil. */
export const SKILLS: { name: string; re: RegExp; mine?: boolean }[] = [
  { name: "React", re: /\breact(\.?js)?\b(?!\s*native)/, mine: true },
  { name: "Next.js", re: /\bnext\.?js\b|\bnextjs\b/, mine: true },
  { name: "TypeScript", re: /\btypescript\b|\bts\b/, mine: true },
  { name: "JavaScript", re: /\bjavascript\b|\bes6\b/, mine: true },
  { name: "Node.js", re: /\bnode(\.?js)?\b/, mine: true },
  { name: "VTEX", re: /\bvtex\b/, mine: true },
  { name: "Wake / Deco", re: /wake commerce|deco\.?cx/, mine: true },
  { name: "Shopify", re: /\bshopify\b/, mine: true },
  { name: "Tailwind", re: /\btailwind\b/, mine: true },
  { name: "Sass/SCSS", re: /\bsass\b|\bscss\b/, mine: true },
  { name: "GraphQL", re: /\bgraphql\b/, mine: true },
  { name: "REST APIs", re: /\brest(ful)?\b|\bapis? rest\b/, mine: true },
  { name: "Git", re: /\bgit\b|\bgithub\b|\bgitlab\b/, mine: true },
  { name: "C# / .NET", re: /\bc#|\.net\b|\bdotnet\b/, mine: true },
  { name: "Acessibilidade", re: /acessibilidade|\bwcag\b|accessibility|\ba11y\b/, mine: true },
  { name: "SEO", re: /\bseo\b/, mine: true },
  { name: "Docker", re: /\bdocker\b/, mine: true },
  { name: "CI/CD", re: /ci\/cd|\bcicd\b|github actions|pipeline/, mine: true },
  { name: "AWS", re: /\baws\b|amazon web services/ },
  { name: "Testes (Jest/Vitest)", re: /\bjest\b|\bvitest\b|testes? unit|unit test/ },
  { name: "Testes E2E (Cypress/Playwright)", re: /\bcypress\b|\bplaywright\b|\be2e\b/ },
  { name: "Testing Library", re: /testing library|testing-library/ },
  { name: "Redux / Zustand", re: /\bredux\b|\bzustand\b/, mine: true },
  { name: "React Query", re: /react query|tanstack/ },
  { name: "Vue", re: /\bvue(\.?js)?\b|\bnuxt\b/ },
  { name: "Angular", re: /\bangular\b/ },
  { name: "React Native", re: /react native/ },
  { name: "Storybook", re: /\bstorybook\b/ },
  { name: "Design System", re: /design system/ },
  { name: "Micro-frontends", re: /micro.?front/ },
  { name: "Figma", re: /\bfigma\b/ },
  { name: "Scrum / ágil", re: /\bscrum\b|\bkanban\b|metodologias? ageis|agile/, mine: true },
  { name: "Inglês", re: /\bingles\b|\benglish\b/ },
  { name: "IA / LLM", re: /intelig[eê]ncia artificial|\bllm\b|\bia generativa|\bopenai\b|\bgenai\b/ },
  { name: "Web Vitals / performance", re: /web vitals|lighthouse|performance web|\blcp\b|\bcls\b/, mine: true },
];

export interface SkillStat { name: string; count: number; pct: number; mine: boolean }

export function skillStats(jobs: ScoredJob[]): SkillStat[] {
  const texts = jobs.map((j) => normalize(`${j.title} ${j.description}`));
  const withDesc = Math.max(1, jobs.length);
  return SKILLS.map((s) => {
    const re = new RegExp(s.re.source, "i");
    const count = texts.filter((t) => re.test(t)).length;
    return { name: s.name, count, pct: count / withDesc, mine: Boolean(s.mine) };
  }).filter((s) => s.count > 0).sort((a, b) => b.count - a.count);
}

export interface SalaryStat { level: Level | "Todos"; n: number; min: number; median: number; max: number }

/** Lê valores mensais "R$ 7.000" nas descrições (ignora valores fora de 1 mil a 60 mil). */
export function salaryStats(jobs: ScoredJob[]): SalaryStat[] {
  const by = new Map<string, number[]>();
  for (const j of jobs) {
    if (j.international) continue;
    const vals = (j.description.match(/R\$\s?\d{1,3}(?:\.\d{3})+(?:,\d{2})?|R\$\s?\d{4,5}(?:,\d{2})?/g) || [])
      .map((v) => Number(v.replace(/R\$\s?/, "").replace(/\./g, "").replace(",", ".")))
      .filter((v) => v >= 1000 && v <= 60000);
    if (!vals.length) continue;
    const mid = vals.length > 1 ? (Math.min(...vals) + Math.max(...vals)) / 2 : vals[0];
    for (const k of [j.level, "Todos"]) by.set(k, [...(by.get(k) ?? []), mid]);
  }
  const order = ["Estágio", "Trainee", "Júnior", "Pleno", "Sênior", "Lead", "—", "Todos"];
  return [...by.entries()]
    .map(([level, arr]) => {
      const s = [...arr].sort((a, b) => a - b);
      const h = Math.floor(s.length / 2);
      const median = s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
      return { level: level as SalaryStat["level"], n: s.length, min: s[0], median, max: s[s.length - 1] };
    })
    .sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
}

export function topCompanies(jobs: ScoredJob[], n = 10) {
  const m = new Map<string, { count: number; best: number }>();
  for (const j of jobs) {
    const c = m.get(j.company) ?? { count: 0, best: 0 };
    m.set(j.company, { count: c.count + 1, best: Math.max(c.best, j.score) });
  }
  return [...m.entries()].map(([company, v]) => ({ company, ...v })).sort((a, b) => b.count - a.count || b.best - a.best).slice(0, n);
}

export function share<T extends string>(jobs: ScoredJob[], pick: (j: ScoredJob) => T) {
  const m = new Map<T, number>();
  jobs.forEach((j) => m.set(pick(j), (m.get(pick(j)) ?? 0) + 1));
  return [...m.entries()].map(([k, n]) => ({ key: k, n, pct: n / Math.max(1, jobs.length) })).sort((a, b) => b.n - a.n);
}

export interface FunnelRow { key: string; applied: number; interview: number; rate: number }

export function funnel(recs: TrackRecord[], pick: (r: TrackRecord) => string): FunnelRow[] {
  const m = new Map<string, { applied: number; interview: number }>();
  for (const r of recs) {
    if (r.status !== "aplicada" && r.status !== "entrevista") continue;
    const k = pick(r) || "Outros";
    const v = m.get(k) ?? { applied: 0, interview: 0 };
    v.applied++;
    if (r.status === "entrevista") v.interview++;
    m.set(k, v);
  }
  return [...m.entries()].map(([key, v]) => ({ key, ...v, rate: v.interview / v.applied })).sort((a, b) => b.applied - a.applied);
}

export const FOLLOW_UP_DAYS = 7;

export function daysSince(date?: string): number {
  if (!date) return Infinity;
  const [y, m, d] = date.split("-").map(Number);
  const then = new Date(y, m - 1, d).getTime();
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((now.getTime() - then) / 864e5);
}

export function needsFollowUp(r: TrackRecord): boolean {
  return r.status === "aplicada" && daysSince(r.appliedAt) >= FOLLOW_UP_DAYS && daysSince(r.followUpAt) >= FOLLOW_UP_DAYS;
}

export function followUpText(r: TrackRecord, lang: "pt" | "en", name = "Arthur Dias"): string {
  const j = r.job;
  if (lang === "en") {
    return `Hi! I applied for the ${j.title} position at ${j.company} last week and I'm still very interested. I have about four years of experience in e-commerce front-end with React, Next.js and VTEX. Is there any update on the process? Thank you!\n${name}`;
  }
  return `Olá! Tudo bem? Me candidatei à vaga de ${j.title} na ${j.company} há alguns dias e continuo com muito interesse. Tenho cerca de 4 anos em front-end para e-commerce (React, Next.js, VTEX e Wake). Teria alguma atualização sobre o processo? Fico à disposição para conversar.\nObrigado!\n${name}`;
}

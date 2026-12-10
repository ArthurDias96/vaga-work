import { NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { COMPANY_BOARDS, INTL_TERMS, QUERY_GROUPS } from "@/lib/config";
import { scoreJob } from "@/lib/score";
import { fetchGreenhouse, fetchLever } from "@/lib/sources/boards";
import { COMMUNITY_REPOS, fetchCommunity } from "@/lib/sources/github";
import { googleJobsEnabled, searchGoogleJobs } from "@/lib/sources/googleJobs";
import { searchGupy } from "@/lib/sources/gupy";
import { searchRemotive } from "@/lib/sources/remotive";
import { normalize } from "@/lib/text";
import type { Job, ScoredJob } from "@/lib/types";

export const maxDuration = 60;

type Task = { label: string; run: () => Promise<Job[]> };

async function runPool(tasks: Task[], size: number) {
  const jobs: Job[] = [];
  const errors: string[] = [];
  const queue = [...tasks];
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (queue.length) {
        const t = queue.shift()!;
        try {
          jobs.push(...(await t.run()));
        } catch (e) {
          errors.push(`${t.label}: ${e instanceof Error ? e.message : "falhou"}`);
        }
      }
    }),
  );
  return { jobs, errors };
}

export async function GET(req: Request) {
  const denied = checkAuth(req);
  if (denied) return denied;

  const sp = new URL(req.url).searchParams;
  const groups = (sp.get("groups") || QUERY_GROUPS.filter((g) => g.defaultOn).map((g) => g.id).join(",")).split(",");
  const intl = sp.get("intl") === "1";
  const community = sp.get("community") !== "0";
  const google = sp.get("google") !== "0" && googleJobsEnabled();

  const terms = [...new Set(QUERY_GROUPS.filter((g) => groups.includes(g.id)).flatMap((g) => g.terms))];
  const tasks: Task[] = terms.map((t) => ({ label: `Gupy "${t}"`, run: () => searchGupy(t) }));
  if (community) COMMUNITY_REPOS.forEach((r) => tasks.push({ label: `GitHub ${r.repo}`, run: () => fetchCommunity(r.repo, r.name) }));
  if (google) {
    // Um termo por grupo para economizar créditos da SerpApi.
    QUERY_GROUPS.filter((g) => groups.includes(g.id)).forEach((g) =>
      tasks.push({ label: `LinkedIn/Indeed (Google Jobs) "${g.terms[0]}"`, run: () => searchGoogleJobs(g.terms[0]) }),
    );
  }
  if (intl) INTL_TERMS.forEach((t) => tasks.push({ label: `Remotive "${t}"`, run: () => searchRemotive(t) }));
  COMPANY_BOARDS.forEach((b) =>
    tasks.push({ label: `${b.name} (${b.ats})`, run: () => (b.ats === "greenhouse" ? fetchGreenhouse(b.token, b.name) : fetchLever(b.token, b.name)) }),
  );

  const { jobs, errors } = await runPool(tasks, 4);

  // Remove duplicadas: mesma vaga por id, ou mesmo cargo + empresa vindo de termos diferentes.
  const seen = new Set<string>();
  const unique: ScoredJob[] = [];
  for (const j of jobs) {
    const twin = normalize(`${j.title}|${j.company}|${j.location}`);
    if (seen.has(j.key) || seen.has(twin)) continue;
    seen.add(j.key);
    seen.add(twin);
    unique.push(scoreJob(j));
  }
  unique.sort((a, b) => b.score - a.score);

  return NextResponse.json({ jobs: unique, errors, fetchedAt: new Date().toISOString(), tasks: tasks.length });
}

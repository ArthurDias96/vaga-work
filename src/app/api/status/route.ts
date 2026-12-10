import { NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { googleJobsEnabled } from "@/lib/sources/googleJobs";

/** Diz para a tela quais recursos opcionais estão ligados no servidor. */
export async function GET(req: Request) {
  const denied = checkAuth(req);
  if (denied) return denied;
  return NextResponse.json({ ai: Boolean(process.env.ANTHROPIC_API_KEY), google: googleJobsEnabled() });
}

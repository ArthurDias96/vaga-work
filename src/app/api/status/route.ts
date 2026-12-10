import { NextResponse } from "next/server";
import { aiEnabled } from "@/lib/anthropic";
import { checkAuth } from "@/lib/auth";
import { googleJobsEnabled } from "@/lib/sources/googleJobs";

/** Diz para a tela quais recursos opcionais estão ligados no servidor. */
export async function GET(req: Request) {
  const denied = checkAuth(req);
  if (denied) return denied;
  return NextResponse.json({ ai: aiEnabled(), google: googleJobsEnabled() });
}

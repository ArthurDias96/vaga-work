import { NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import type { AiPrep, ScoredJob } from "@/lib/types";

export const maxDuration = 60;

export async function GET(req: Request) {
  const denied = checkAuth(req);
  if (denied) return denied;
  return NextResponse.json({ enabled: Boolean(process.env.ANTHROPIC_API_KEY) });
}

export async function POST(req: Request) {
  const denied = checkAuth(req);
  if (denied) return denied;
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ error: "Defina ANTHROPIC_API_KEY no .env.local para usar a IA." }, { status: 501 });

  const body = (await req.json().catch(() => null)) as { job?: ScoredJob; profile?: string; extra?: string } | null;
  if (!body?.job || !body.profile) return NextResponse.json({ error: "Faltou a vaga ou o perfil." }, { status: 400 });
  const { job, profile, extra } = body;
  const desc = (extra?.trim() || job.description || "").slice(0, 8000);

  const prompt = `Você ajuda um desenvolvedor brasileiro a se candidatar a vagas.

Perfil do candidato:
${profile.slice(0, 6000)}

Vaga:
Cargo: ${job.title}
Empresa: ${job.company}
Local: ${job.location} (${job.workplace})
Contrato: ${job.contract || "não informado"}
Internacional: ${job.international ? "sim" : "não"}
Descrição: ${desc || "(não fornecida; avalie só pelo cargo e empresa e diga isso no veredito)"}

Responda APENAS com um objeto JSON válido, sem texto antes ou depois:
{"nota": número de 0 a 100, "veredito": "uma frase dizendo se vale aplicar e por quê", "cv": "PT" | "EN" | "ES", "destacar": ["3 a 5 pontos reais do perfil para destacar"], "palavras_chave": ["termos da vaga para usar no currículo e nas respostas"], "mensagem": "mensagem curta ao recrutador, 4 a 6 linhas, no idioma da vaga, primeira pessoa", "alertas": ["riscos: inglês exigido, nível diferente, salário, presencial etc."]}
Nunca invente experiência, empresa ou certificação que não esteja no perfil.`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 1500,
      messages: [{ role: "user", content: prompt }],
    }),
    signal: AbortSignal.timeout(55000),
  });
  if (!res.ok) return NextResponse.json({ error: `A API da IA respondeu ${res.status}.` }, { status: 502 });

  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const text = (data.content ?? []).filter((c) => c.type === "text").map((c) => c.text).join("");
  const match = text.match(/\{[\s\S]*\}/);
  try {
    const parsed = JSON.parse(match ? match[0] : text) as AiPrep;
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error: "A IA respondeu num formato inesperado. Tente de novo." }, { status: 502 });
  }
}

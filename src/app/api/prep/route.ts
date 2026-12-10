import { NextResponse } from "next/server";
import { AiError, callClaude, parseJson } from "@/lib/anthropic";
import { checkAuth } from "@/lib/auth";
import type { AiPrep, ScoredJob } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  const denied = checkAuth(req);
  if (denied) return denied;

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

  try {
    const text = await callClaude({ messages: [{ role: "user", content: prompt }], maxTokens: 1500 });
    return NextResponse.json(parseJson<AiPrep>(text));
  } catch (e) {
    const err = e instanceof AiError ? e : new AiError("Falha ao falar com a IA.");
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
}

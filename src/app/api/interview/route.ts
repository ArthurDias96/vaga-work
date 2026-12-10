import { NextResponse } from "next/server";
import { AiError, callClaude, parseJson, type ChatMessage } from "@/lib/anthropic";
import { checkAuth } from "@/lib/auth";

export const maxDuration = 60;

type Mode = "rh" | "tecnica" | "misto";
type Lang = "pt" | "en";

interface Body {
  mode: Mode;
  lang: Lang;
  profile: string;
  job?: { title: string; company: string; description?: string } | null;
  messages: ChatMessage[];
  finish?: boolean;
}

export interface InterviewTurn { reply: string; correcao?: string; fim?: boolean }
export interface InterviewFeedback {
  nota: number;
  resumo: string;
  pontos_fortes: string[];
  melhorar: string[];
  respostas_modelo: { pergunta: string; resposta: string }[];
  ingles?: string;
}

const MODE_TEXT: Record<Mode, string> = {
  rh: "entrevista comportamental de RH: trajetória, motivação, trabalho em equipe, conflitos, pretensão e disponibilidade",
  tecnica: "entrevista técnica de front-end: JavaScript, TypeScript, React, Next.js, CSS, performance (Core Web Vitals), acessibilidade, Git e, se a vaga pedir, VTEX ou e-commerce",
  misto: "entrevista com o tech lead: metade técnica, metade comportamental, incluindo perguntas sobre projetos reais do candidato",
};

function system(b: Body) {
  const job = b.job
    ? `Vaga: ${b.job.title} na ${b.job.company}.\nDescrição: ${(b.job.description || "não informada").slice(0, 5000)}`
    : "Vaga: desenvolvedor front-end pleno em e-commerce (genérica).";
  const lang = b.lang === "en"
    ? `Conduza a entrevista EM INGLÊS, com frases simples e claras, porque o candidato tem inglês básico (A2 indo para B1). Depois de cada resposta do candidato, se houver erro de inglês, preencha "correcao" em português, curta, mostrando a frase corrigida. Se não houver erro, deixe "correcao" vazio.`
    : `Conduza a entrevista em português. Deixe "correcao" vazio.`;
  return `Você é um entrevistador experiente de uma empresa brasileira de tecnologia. Faça uma ${MODE_TEXT[b.mode]}.
${job}

Perfil do candidato (use para personalizar as perguntas, sem revelar que leu):
${b.profile.slice(0, 5000)}

Regras:
- Faça UMA pergunta por vez, como numa entrevista real. Pode comentar brevemente a resposta anterior antes da próxima pergunta.
- Aprofunde quando a resposta for vaga ("pode dar um exemplo?").
- Depois de 6 a 8 perguntas, agradeça, encerre e marque "fim": true.
- ${lang}
- Responda SEMPRE e SOMENTE com JSON válido: {"reply": "sua fala", "correcao": "texto ou vazio", "fim": false}`;
}

export async function POST(req: Request) {
  const denied = checkAuth(req);
  if (denied) return denied;
  const b = (await req.json().catch(() => null)) as Body | null;
  if (!b?.profile || !Array.isArray(b.messages)) return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  const messages = b.messages.slice(-30).map((m) => ({ role: m.role, content: String(m.content).slice(0, 4000) }));

  try {
    if (b.finish) {
      const transcript = messages.map((m) => `${m.role === "assistant" ? "Entrevistador" : "Candidato"}: ${m.content}`).join("\n");
      const text = await callClaude({
        maxTokens: 2000,
        messages: [{
          role: "user",
          content: `Avalie o candidato nesta ${MODE_TEXT[b.mode]}${b.job ? ` para a vaga ${b.job.title} na ${b.job.company}` : ""}.
Transcrição:
${transcript}

Responda SOMENTE com JSON válido, em português:
{"nota": 0-100, "resumo": "2 frases", "pontos_fortes": ["..."], "melhorar": ["dicas práticas e específicas"], "respostas_modelo": [{"pergunta": "uma pergunta em que ele foi mal", "resposta": "como responder melhor, em primeira pessoa, ${b.lang === "en" ? "em inglês simples" : "em português"}, sem inventar experiência"}]${b.lang === "en" ? ', "ingles": "avaliação curta do inglês: nível aparente e os 3 erros mais frequentes"' : ""}}`,
        }],
      });
      return NextResponse.json(parseJson<InterviewFeedback>(text));
    }

    const convo: ChatMessage[] = messages.length ? messages : [{ role: "user", content: b.lang === "en" ? "Hi, I'm ready to start." : "Olá, estou pronto para começar." }];
    if (convo[0].role !== "user") convo.unshift({ role: "user", content: "Olá." });
    const text = await callClaude({ system: system(b), messages: convo, maxTokens: 700 });
    return NextResponse.json(parseJson<InterviewTurn>(text));
  } catch (e) {
    const err = e instanceof AiError ? e : new AiError("Falha ao falar com a IA.");
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
}

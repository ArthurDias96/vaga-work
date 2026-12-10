/** Chamada mínima à API de mensagens da Anthropic, usada pelas rotas do servidor. */
export interface ChatMessage { role: "user" | "assistant"; content: string }

export class AiError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}

export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export async function callClaude(opts: { system?: string; messages: ChatMessage[]; maxTokens?: number }): Promise<string> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new AiError("Defina ANTHROPIC_API_KEY no .env.local para usar a IA.", 501);
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: opts.maxTokens ?? 1500,
      ...(opts.system ? { system: opts.system } : {}),
      messages: opts.messages,
    }),
    signal: AbortSignal.timeout(55000),
  });
  if (!res.ok) throw new AiError(`A API da IA respondeu ${res.status}.`);
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  return (data.content ?? []).filter((c) => c.type === "text").map((c) => c.text).join("");
}

/** Extrai o primeiro objeto JSON de uma resposta de texto. */
export function parseJson<T>(text: string): T {
  const m = text.match(/\{[\s\S]*\}/);
  try {
    return JSON.parse(m ? m[0] : text) as T;
  } catch {
    throw new AiError("A IA respondeu num formato inesperado. Tente de novo.");
  }
}

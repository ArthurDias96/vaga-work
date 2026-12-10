import { NextResponse } from "next/server";

/**
 * Proteção simples para quando o app estiver publicado.
 * Se APP_PASSWORD estiver definida, toda rota /api exige o cabeçalho x-app-key igual a ela.
 */
export function checkAuth(req: Request): NextResponse | null {
  const pass = process.env.APP_PASSWORD;
  if (!pass) return null;
  if (req.headers.get("x-app-key") === pass) return null;
  return NextResponse.json({ error: "Senha do app ausente ou errada. Ajuste em Configurações." }, { status: 401 });
}

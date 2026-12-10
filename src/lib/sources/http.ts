/** fetch com timeout e cache da Vercel/Next (revalida a cada 30 min por padrão). */
export async function getJson<T>(url: string, revalidate = 1800, timeoutMs = 12000): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "vaga-work/0.1 (radar pessoal de vagas)" },
    next: { revalidate },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${new URL(url).host} respondeu ${res.status}`);
  return (await res.json()) as T;
}

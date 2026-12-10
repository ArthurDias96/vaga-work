"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { skillStats } from "@/lib/market";
import type { NewsItem } from "@/lib/rss";
import { TOPICS, type Topic } from "@/lib/tech";
import type { ScoredJob } from "@/lib/types";
import { useApiHeaders } from "@/lib/useAppKey";
import { usePersistent } from "@/lib/usePersistent";

type St = "todo" | "doing" | "done";
const ST: Record<St, string> = { todo: "A estudar", doing: "Estudando", done: "Domino" };
const GROUPS: Topic["group"][] = ["Base sólida", "Qualidade", "Arquitetura", "Diferenciais"];

export function Tech() {
  const headers = useApiHeaders();
  const [status, setStatus] = usePersistent<Record<string, St>>("vw.tech.status", {});
  const [found] = usePersistent<ScoredJob[]>("vw.found", []);
  const [read, setRead] = usePersistent<Record<string, boolean>>("vw.news.read", {});
  const [items, setItems] = useState<NewsItem[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState("");
  const [summary, setSummary] = useState("");
  const [summarizing, setSummarizing] = useState(false);
  const [aiOn, setAiOn] = useState(false);

  const demand = useMemo(() => {
    const m = new Map<string, number>();
    skillStats(found.filter((j) => j.score >= 50)).forEach((s) => m.set(s.name, s.pct));
    return m;
  }, [found]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/news", { headers });
      const d = await r.json();
      if (!r.ok) { setErrors([d.error || `Erro ${r.status}`]); return; }
      setItems(d.items); setErrors(d.errors || []);
    } catch { setErrors(["Não consegui falar com o servidor."]); }
    finally { setLoading(false); }
  }, [headers]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { fetch("/api/status", { headers }).then((r) => r.json()).then((d) => setAiOn(Boolean(d.ai))).catch(() => {}); }, [headers]);

  const sources = [...new Set(items.map((i) => i.source))];
  const shown = items.filter((i) => !source || i.source === source);
  const done = TOPICS.filter((t) => status[t.id] === "done").length;

  const summarize = async () => {
    setSummarizing(true); setSummary("");
    try {
      const r = await fetch("/api/news", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ items: shown.filter((i) => !read[i.url]).slice(0, 20) }) });
      const d = await r.json();
      setSummary(r.ok ? d.summary : d.error || "Falhou.");
    } catch { setSummary("Não consegui resumir agora."); }
    finally { setSummarizing(false); }
  };

  return (
    <>
      <header className="band top">
        <div className="wrap">
          <p className="mut small eyebrow">Tech · estudar e ficar por dentro</p>
          <h1>Trilha para Sênior em front-end e e-commerce</h1>
          <div className="read kpis">
            <div><b>{done}/{TOPICS.length}</b><span>tópicos dominados</span></div>
            <div><b>{TOPICS.filter((t) => status[t.id] === "doing").length}</b><span>estudando agora</span></div>
            <div><b>{items.filter((i) => !read[i.url]).length}</b><span>notícias não lidas</span></div>
          </div>
        </div>
      </header>

      <main className="band">
        <div className="wrap">
          <p className="small mut">A porcentagem ao lado de cada tópico mostra em quantas vagas com nota 50+ ele aparece, calculada com as vagas do seu radar.</p>
          {GROUPS.map((g) => (
            <section key={g} className="phase">
              <h2>{g}</h2>
              <div className="list">
                {TOPICS.filter((t) => t.group === g).map((t) => {
                  const st = status[t.id] ?? "todo";
                  const pct = t.skill ? demand.get(t.skill) : undefined;
                  return (
                    <article key={t.id} className={`course ${st === "done" ? "done" : st === "doing" ? "doing" : ""}`}>
                      <div>
                        <h3>{t.title}{pct !== undefined && <span className="tag hot dem">{Math.round(pct * 100)}% das vagas</span>}</h3>
                        <p className="small why">{t.why}</p>
                        <div className="tags">{t.resources.map((r) => <a key={r.url} className="tag" href={r.url} target={r.url.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer">{r.label} ↗</a>)}</div>
                      </div>
                      <div className="seg" role="group" aria-label={`Status de ${t.title}`}>
                        {(Object.keys(ST) as St[]).map((s) => <button key={s} aria-pressed={st === s} onClick={() => setStatus({ ...status, [t.id]: s })}>{ST[s]}</button>)}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </main>

      <section className="band line-top">
        <div className="wrap">
          <div className="phead">
            <div><h2>Notícias dos blogs oficiais</h2><p className="small mut">React, Next.js, web.dev, Chrome, MDN e Smashing. Atualiza a cada 3 horas.</p></div>
            <div className="row-btns">
              <button onClick={load} disabled={loading}>{loading ? "Carregando…" : "Atualizar"}</button>
              {aiOn && <button className="pri" onClick={summarize} disabled={summarizing || !shown.length}>{summarizing ? "Resumindo…" : "Resumir com IA"}</button>}
            </div>
          </div>
          {summary && <div className="note summary"><b>Resumo para você</b><pre>{summary}</pre></div>}
          {errors.length > 0 && <p className="small mut">Fontes indisponíveis agora: {errors.join(" · ")}</p>}
          <div className="chips-row">
            <button className="chip" aria-pressed={!source} onClick={() => setSource("")}>Todas</button>
            {sources.map((s) => <button key={s} className="chip" aria-pressed={source === s} onClick={() => setSource(s)}>{s}</button>)}
          </div>
          <div className="news">
            {shown.length === 0 && !loading && <div className="empty">Nenhuma notícia carregada.</div>}
            {shown.map((i) => (
              <a key={i.url} className={`newsitem${read[i.url] ? " read" : ""}`} href={i.url} target="_blank" rel="noopener noreferrer" onClick={() => setRead({ ...read, [i.url]: true })}>
                <span className="small mut">{i.source}{i.date ? ` · ${new Date(i.date).toLocaleDateString("pt-BR")}` : ""}</span>
                <b>{i.title}</b>
                {i.summary && <span className="small">{i.summary}</span>}
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

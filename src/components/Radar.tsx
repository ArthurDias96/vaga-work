"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { QUERY_GROUPS } from "@/lib/config";
import { DEFAULT_KIT, DEFAULT_PROFILE, type KitItem } from "@/lib/defaults";
import { scoreJob } from "@/lib/score";
import { localDate, normalize, safeHttps } from "@/lib/text";
import type { AiPrep, Level, ScoredJob, Status, TrackRecord } from "@/lib/types";
import { usePersistent } from "@/lib/usePersistent";
import { ApplyMode } from "./ApplyMode";
import { JobCard } from "./JobCard";
import { Kit } from "./Kit";
import { Meter } from "./Meter";
import { Settings } from "./Settings";

const TABS: [Status, string][] = [["nova", "Novas"], ["salva", "Salvas"], ["aplicada", "Aplicadas"], ["entrevista", "Entrevista"], ["descartada", "Descartadas"]];
const LEVELS: Level[] = ["Estágio", "Trainee", "Júnior", "Pleno", "Sênior", "Lead", "—"];
const PAGE = 60;

type Undo = { key: string; prev?: TrackRecord } | null;

export function Radar() {
  const [found, setFound] = usePersistent<ScoredJob[]>("vw.found", []);
  const [track, setTrack] = usePersistent<Record<string, TrackRecord>>("vw.track", {});
  const [groups, setGroups] = usePersistent<string[]>("vw.groups", QUERY_GROUPS.filter((g) => g.defaultOn).map((g) => g.id));
  const [intl, setIntl] = usePersistent<boolean>("vw.intl", false);
  const [community, setCommunity] = usePersistent<boolean>("vw.community", true);
  const [useGoogle, setUseGoogle] = usePersistent<boolean>("vw.google", true);
  const [profile, setProfile] = usePersistent<string>("vw.profile", DEFAULT_PROFILE);
  const [kit, setKit] = usePersistent<KitItem[]>("vw.kit", DEFAULT_KIT);
  const [appKey, setAppKey] = usePersistent<string>("vw.appkey", "");
  const [lastRun, setLastRun] = usePersistent<string>("vw.lastRun", "");

  const [tab, setTab] = useState<Status>("nova");
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("");
  const [workplace, setWorkplace] = useState("");
  const [minScore, setMinScore] = useState(0);
  const [sort, setSort] = useState<"score" | "date">("score");
  const [limit, setLimit] = useState(PAGE);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [settings, setSettings] = useState(false);
  const [applying, setApplying] = useState(false);
  const [autoAi, setAutoAi] = usePersistent<boolean>("vw.autoAi", true);
  const [toast, setToast] = useState<{ msg: string; undo: boolean } | null>(null);
  const [undo, setUndo] = useState<Undo>(null);

  const headers = useMemo(() => (appKey ? { "x-app-key": appKey } : undefined), [appKey]);

  useEffect(() => {
    fetch("/api/status", { headers })
      .then((r) => r.json())
      .then((d) => { setAiEnabled(Boolean(d.ai)); setGoogleEnabled(Boolean(d.google)); })
      .catch(() => { setAiEnabled(false); setGoogleEnabled(false); });
  }, [headers]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const notify = useCallback((msg: string, canUndo = false) => setToast({ msg, undo: canUndo }), []);
  const copy = useCallback(async (text: string) => {
    try { await navigator.clipboard.writeText(text); notify("Copiado."); } catch { notify("Não consegui copiar. Selecione e copie manualmente."); }
  }, [notify]);

  const search = async () => {
    if (!groups.length && !intl) { notify("Marque pelo menos um tipo de vaga."); return; }
    setLoading(true); setErrors([]);
    try {
      const params = new URLSearchParams({
        groups: groups.join(","),
        intl: intl ? "1" : "0",
        community: community ? "1" : "0",
        google: useGoogle ? "1" : "0",
      });
      const res = await fetch(`/api/jobs?${params}`, { headers });
      const data = await res.json();
      if (!res.ok) { setErrors([data.error || `Erro ${res.status}`]); return; }
      const incoming = data.jobs as ScoredJob[];
      const known = new Set(found.map((j) => j.key));
      const fresh = incoming.filter((j) => !known.has(j.key)).length;
      // Mantém as vagas antigas que ainda não saíram da lista e atualiza as que voltaram.
      const map = new Map(found.map((j) => [j.key, j]));
      incoming.forEach((j) => map.set(j.key, j));
      setFound([...map.values()].slice(-1500));
      setErrors(data.errors || []);
      setLastRun(data.fetchedAt);
      notify(`${incoming.length} vagas encontradas, ${fresh} novas.`);
    } catch {
      setErrors(["Não consegui falar com o servidor. Ele está rodando?"]);
    } finally {
      setLoading(false);
    }
  };

  const setStatus = useCallback((job: ScoredJob, status: Status) => {
    const old = track[job.key];
    const rec: TrackRecord = { ...(old ?? {}), job, status, updatedAt: Date.now() };
    if (status === "aplicada" && !rec.appliedAt) rec.appliedAt = localDate();
    if (status === "nova") delete rec.appliedAt;
    setTrack((prev) => ({ ...prev, [job.key]: rec }));
    setUndo({ key: job.key, prev: old });
    const msg: Record<Status, string> = { aplicada: "Marcada como aplicada.", salva: "Vaga salva.", entrevista: "Boa! Entrevista registrada.", descartada: "Vaga descartada.", nova: "Voltou para novas." };
    notify(msg[status], true);
  }, [track, setTrack, notify]);

  const doUndo = () => {
    if (!undo) return;
    setTrack((prev) => {
      const next = { ...prev };
      if (undo.prev) next[undo.key] = undo.prev; else delete next[undo.key];
      return next;
    });
    setUndo(null); setToast(null);
  };

  const prep = useCallback(async (job: ScoredJob, extra: string) => {
    try {
      const res = await fetch("/api/prep", {
        method: "POST",
        headers: { "content-type": "application/json", ...(headers ?? {}) },
        body: JSON.stringify({ job, profile, extra }),
      });
      const data = await res.json();
      if (!res.ok) { notify(data.error || "A análise falhou."); return; }
      setTrack((prev) => {
        const old = prev[job.key];
        return { ...prev, [job.key]: { ...(old ?? {}), job, status: old?.status ?? "nova", ai: data as AiPrep, updatedAt: Date.now() } };
      });
    } catch { notify("Não consegui analisar agora. Tente de novo."); }
  }, [headers, profile, setTrack, notify]);

  const manual = (title: string, company: string, url: string) => {
    const job = scoreJob({
      key: `manual:${Date.now()}`, source: "manual", via: "Manual", title, company: company || "Empresa não informada", location: "Registro manual",
      workplace: "—", contract: "", publishedAt: null, url: safeHttps(url), description: "", international: false, query: "manual",
    });
    setStatus(job, "aplicada");
  };

  const all = useMemo(() => {
    const map = new Map<string, ScoredJob>(found.map((j) => [j.key, j]));
    Object.values(track).forEach((r) => { if (!map.has(r.job.key)) map.set(r.job.key, r.job); });
    return [...map.values()];
  }, [found, track]);

  const statusOf = useCallback((k: string): Status => track[k]?.status ?? "nova", [track]);

  const counts = useMemo(() => {
    const c: Record<Status, number> = { nova: 0, salva: 0, aplicada: 0, entrevista: 0, descartada: 0 };
    all.forEach((j) => c[statusOf(j.key)]++);
    return c;
  }, [all, statusOf]);

  const list = useMemo(() => {
    const nq = normalize(q);
    const out = all.filter((j) =>
      statusOf(j.key) === tab &&
      (!level || j.level === level) &&
      (!workplace || j.workplace === workplace) &&
      j.score >= minScore &&
      (!nq || normalize(`${j.title} ${j.company} ${j.location}`).includes(nq)),
    );
    out.sort(sort === "date" ? (a, b) => (Date.parse(b.publishedAt ?? "") || 0) - (Date.parse(a.publishedAt ?? "") || 0) : (a, b) => b.score - a.score);
    return out;
  }, [all, tab, level, workplace, minScore, q, sort, statusOf]);

  // Fila do Modo aplicar: salvas primeiro, depois novas; respeita os filtros, maior nota primeiro.
  const queue = useMemo(() => {
    const nq = normalize(q);
    const ok = (j: ScoredJob) =>
      (!level || j.level === level) && (!workplace || j.workplace === workplace) && j.score >= minScore &&
      (!nq || normalize(`${j.title} ${j.company} ${j.location}`).includes(nq));
    const by = (s: Status) => all.filter((j) => statusOf(j.key) === s && ok(j)).sort((a, b) => b.score - a.score);
    return [...by("salva"), ...by("nova")];
  }, [all, statusOf, q, level, workplace, minScore]);

  const recs = Object.values(track);
  const today = localDate();
  const appliedToday = recs.filter((r) => r.appliedAt === today && (r.status === "aplicada" || r.status === "entrevista")).length;
  const appliedTotal = recs.filter((r) => r.status === "aplicada" || r.status === "entrevista").length;
  const interviews = recs.filter((r) => r.status === "entrevista").length;

  useEffect(() => setLimit(PAGE), [tab, q, level, workplace, minScore, sort]);

  return (
    <>
      <header className="band top">
        <div className="wrap">
          <div className="head">
            <div><p className="mut small eyebrow">Arthur Dias · Front-End / E-commerce</p><h1>Radar de vagas</h1></div>
            <Meter today={appliedToday} total={appliedTotal} interviews={interviews} />
          </div>
        </div>
      </header>

      <section className="band ctl-band">
        <div className="wrap ctl">
          <div className="grp">
            <span>O que buscar</span>
            {QUERY_GROUPS.map((g) => (
              <label key={g.id} className="chip">
                <input type="checkbox" checked={groups.includes(g.id)} onChange={(e) => setGroups(e.target.checked ? [...groups, g.id] : groups.filter((x) => x !== g.id))} />
                {g.label}
              </label>
            ))}
            <label className="chip">
              <input type="checkbox" checked={intl} onChange={(e) => setIntl(e.target.checked)} />
              Internacional remoto (inglês)
            </label>
          </div>
          <div className="grp">
            <span>Fontes (a Gupy sempre entra)</span>
            <label className="chip">
              <input type="checkbox" checked={community} onChange={(e) => setCommunity(e.target.checked)} />
              Comunidades no GitHub (Front-end BR, React Brasil)
            </label>
            <label className="chip" title={googleEnabled ? "" : "Defina SERPAPI_KEY no servidor"}>
              <input type="checkbox" checked={useGoogle && googleEnabled} disabled={!googleEnabled} onChange={(e) => setUseGoogle(e.target.checked)} />
              LinkedIn, Indeed e Glassdoor {googleEnabled ? "(via Google Jobs)" : "(precisa da SERPAPI_KEY)"}
            </label>
          </div>
          <div className="run">
            <button className="pri" onClick={search} disabled={loading}>{loading ? "Buscando…" : "Buscar vagas"}</button>
            <span className="small mut">{lastRun ? `Última busca: ${new Date(lastRun).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}` : "Nenhuma busca feita ainda."}</span>
            <button className="go" onClick={() => setApplying(true)} disabled={!queue.length}>
              Modo aplicar ({queue.length})
            </button>
            <button className="ghost" onClick={() => setSettings(true)}>Configurações</button>
          </div>
          {errors.length > 0 && (
            <div className="note small" role="status">
              <b>Algumas fontes falharam</b> (as outras foram carregadas):
              <ul>{errors.slice(0, 6).map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
          )}
        </div>
      </section>

      <main className="band list-band">
        <div className="wrap">
          <div className="tabs" role="tablist">
            {TABS.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}<em>{counts[id]}</em></button>
            ))}
          </div>
          <div className="flt">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar por cargo, empresa ou cidade" aria-label="Filtrar vagas" />
            <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Nível">
              <option value="">Todos os níveis</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l === "—" ? "Sem nível" : l}</option>)}
            </select>
            <select value={workplace} onChange={(e) => setWorkplace(e.target.value)} aria-label="Modelo">
              <option value="">Remoto, híbrido e presencial</option>
              <option value="remoto">Só remoto</option>
              <option value="híbrido">Só híbrido</option>
              <option value="presencial">Só presencial</option>
            </select>
            <select value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} aria-label="Nota mínima">
              <option value={0}>Qualquer nota</option>
              <option value={50}>Nota 50+</option>
              <option value={65}>Nota 65+</option>
              <option value={80}>Nota 80+</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as "score" | "date")} aria-label="Ordenar">
              <option value="score">Maior aderência</option>
              <option value="date">Mais recentes</option>
            </select>
          </div>
          <div className="list">
            {list.length === 0 ? (
              <div className="empty">{tab === "nova" ? (found.length ? "Nada novo com esses filtros." : "Escolha o que buscar e toque em Buscar vagas.") : "Nenhuma vaga aqui ainda."}</div>
            ) : (
              list.slice(0, limit).map((j) => (
                <JobCard key={j.key} job={j} rec={track[j.key]} aiEnabled={aiEnabled} onStatus={setStatus} onPrep={prep} onCopy={copy} />
              ))
            )}
            {list.length > limit && <button onClick={() => setLimit((l) => l + PAGE)}>Mostrar mais ({list.length - limit} restantes)</button>}
          </div>
        </div>
      </main>

      <Kit kit={kit} onCopy={copy} onManual={manual} />

      <Settings
        open={settings} onClose={() => setSettings(false)}
        profile={profile} setProfile={setProfile} kit={kit} setKit={setKit}
        appKey={appKey} setAppKey={setAppKey} track={track} setTrack={setTrack} notify={notify}
      />

      {applying && (
        <ApplyMode
          queue={queue} track={track} kit={kit} aiEnabled={aiEnabled} appliedToday={appliedToday}
          autoAi={autoAi} setAutoAi={setAutoAi}
          onStatus={setStatus} onPrep={prep} onCopy={copy} onClose={() => setApplying(false)}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          <span>{toast.msg}</span>
          {toast.undo && undo && <button onClick={doUndo}>Desfazer</button>}
        </div>
      )}
    </>
  );
}

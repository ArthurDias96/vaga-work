"use client";
import { useMemo, useState } from "react";
import { daysSince, FOLLOW_UP_DAYS, followUpText, funnel, needsFollowUp, salaryStats, share, skillStats, topCompanies } from "@/lib/market";
import { brl } from "@/lib/tax";
import { localDate } from "@/lib/text";
import type { ScoredJob, TrackRecord } from "@/lib/types";
import { usePersistent } from "@/lib/usePersistent";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Bar({ label, pct, value, accent }: { label: string; pct: number; value: string; accent?: boolean }) {
  return (
    <div className="hbar">
      <span className="hl">{label}</span>
      <div className="ht"><i className={accent ? "acc" : ""} style={{ width: `${Math.max(2, pct * 100)}%` }} /></div>
      <b className="hv">{value}</b>
    </div>
  );
}

export function Dashboard() {
  const [found] = usePersistent<ScoredJob[]>("vw.found", []);
  const [track, setTrack] = usePersistent<Record<string, TrackRecord>>("vw.track", {});
  const [lang, setLang] = useState<"pt" | "en">("pt");
  const [copied, setCopied] = useState("");

  const jobs = useMemo(() => {
    const m = new Map(found.map((j) => [j.key, j]));
    Object.values(track).forEach((r) => { if (!m.has(r.job.key)) m.set(r.job.key, r.job); });
    return [...m.values()].filter((j) => j.source !== "manual");
  }, [found, track]);

  const relevant = useMemo(() => jobs.filter((j) => j.score >= 50), [jobs]);
  const skills = useMemo(() => skillStats(relevant), [relevant]);
  const salaries = useMemo(() => salaryStats(jobs), [jobs]);
  const companies = useMemo(() => topCompanies(relevant), [relevant]);
  const places = useMemo(() => share(relevant, (j) => (j.workplace === "—" ? "não informado" : j.workplace)), [relevant]);
  const levels = useMemo(() => share(relevant, (j) => (j.level === "—" ? "sem nível" : j.level)), [relevant]);
  const recs = Object.values(track);
  const bySource = funnel(recs, (r) => r.job.via || r.job.source);
  const byLevel = funnel(recs, (r) => r.job.level === "—" ? "sem nível" : r.job.level);
  const applied = recs.filter((r) => r.status === "aplicada" || r.status === "entrevista").length;
  const interviews = recs.filter((r) => r.status === "entrevista").length;
  const pending = recs.filter(needsFollowUp).sort((a, b) => (a.appliedAt ?? "").localeCompare(b.appliedAt ?? ""));
  const gaps = skills.filter((s) => !s.mine && s.pct >= 0.08).slice(0, 5);
  const maxSkill = skills[0]?.count || 1;

  const copy = async (r: TrackRecord) => {
    try { await navigator.clipboard.writeText(followUpText(r, lang)); setCopied(r.job.key); setTimeout(() => setCopied(""), 1500); } catch { /* sem clipboard */ }
  };
  const markSent = (r: TrackRecord) => setTrack({ ...track, [r.job.key]: { ...r, followUpAt: localDate(), updatedAt: Date.now() } });

  return (
    <>
      <header className="band top">
        <div className="wrap">
          <p className="mut small eyebrow">Painel · calculado com as vagas que o radar já coletou</p>
          <h1>{skills[0] ? `${skills[0].name} aparece em ${Math.round(skills[0].pct * 100)}% das vagas que combinam com você` : "Seu painel de mercado"}</h1>
          <div className="read kpis">
            <div><b>{jobs.length}</b><span>vagas coletadas</span></div>
            <div><b>{relevant.length}</b><span>com nota 50+</span></div>
            <div><b>{applied}</b><span>candidaturas</span></div>
            <div><b>{applied ? `${Math.round((interviews / applied) * 100)}%` : "—"}</b><span>viram entrevista</span></div>
            <div><b>{pending.length}</b><span>pedem follow-up</span></div>
          </div>
        </div>
      </header>

      {jobs.length === 0 ? (
        <main className="band"><div className="wrap"><div className="empty">Faça uma busca na aba Vagas para o painel ter dados.</div></div></main>
      ) : (
        <main className="band">
          <div className="wrap dash">
            <section className="panel-card span2">
              <h2>O que o mercado está pedindo</h2>
              <p className="small mut">Percentual das {relevant.length} vagas com nota 50+ que citam cada tecnologia no título ou na descrição. Em laranja, o que você já tem no perfil.</p>
              <div className="hbars">{skills.slice(0, 18).map((s) => <Bar key={s.name} label={s.name} pct={s.count / maxSkill} value={`${Math.round(s.pct * 100)}%`} accent={s.mine} />)}</div>
              {gaps.length > 0 && <p className="note small"><b>Para estudar:</b> {gaps.map((g) => `${g.name} (${Math.round(g.pct * 100)}%)`).join(", ")}. Veja a trilha na aba Tech.</p>}
            </section>

            <section className="panel-card">
              <h2>Faixas salariais</h2>
              <p className="small mut">Só vagas brasileiras que publicam valor na descrição. Amostra pequena = número pouco confiável.</p>
              {salaries.length ? (
                <table className="lines">
                  <thead><tr><td className="small mut">Nível</td><td className="num small mut">Mediana</td><td className="num small mut">Faixa</td><td className="num small mut">Vagas</td></tr></thead>
                  <tbody>{salaries.map((s) => <tr key={s.level} className={s.level === "Todos" ? "total" : ""}><td>{s.level === "—" ? "Sem nível" : s.level}</td><td className="num">{brl(s.median)}</td><td className="num small">{brl(s.min)} a {brl(s.max)}</td><td className="num">{s.n}</td></tr>)}</tbody>
                </table>
              ) : <p className="small mut">Nenhuma vaga coletada informa salário ainda.</p>}
            </section>

            <section className="panel-card">
              <h2>Modelo e nível</h2>
              <div className="hbars">{places.map((p) => <Bar key={p.key} label={cap(p.key)} pct={p.pct} value={`${Math.round(p.pct * 100)}%`} />)}</div>
              <div className="hbars" style={{ marginTop: 14 }}>{levels.map((p) => <Bar key={p.key} label={cap(p.key)} pct={p.pct} value={`${p.n}`} />)}</div>
            </section>

            <section className="panel-card">
              <h2>Quem mais contrata</h2>
              <p className="small mut">Empresas com mais vagas de nota 50+.</p>
              <ol className="rank">{companies.map((c) => <li key={c.company}><span>{c.company}</span><b>{c.count}</b></li>)}</ol>
            </section>

            <section className="panel-card">
              <h2>Seu funil</h2>
              {applied === 0 ? <p className="small mut">Marque vagas como aplicadas para ver de onde vêm as entrevistas.</p> : (
                <>
                  <p className="small mut">Por fonte</p>
                  <table className="lines"><tbody>{bySource.map((r) => <tr key={r.key}><td>{r.key}</td><td className="num">{r.applied} aplic.</td><td className="num">{r.interview} entrev.</td><td className="num"><b>{Math.round(r.rate * 100)}%</b></td></tr>)}</tbody></table>
                  <p className="small mut" style={{ marginTop: 12 }}>Por nível</p>
                  <table className="lines"><tbody>{byLevel.map((r) => <tr key={r.key}><td>{r.key}</td><td className="num">{r.applied} aplic.</td><td className="num">{r.interview} entrev.</td><td className="num"><b>{Math.round(r.rate * 100)}%</b></td></tr>)}</tbody></table>
                </>
              )}
            </section>

            <section className="panel-card span2" id="followup">
              <div className="phead">
                <div>
                  <h2>Follow-up</h2>
                  <p className="small mut">Candidaturas sem resposta há {FOLLOW_UP_DAYS} dias ou mais. Mande pelo LinkedIn ou e-mail do recrutador, uma vez por semana no máximo.</p>
                </div>
                <div className="seg">
                  <button aria-pressed={lang === "pt"} onClick={() => setLang("pt")}>Português</button>
                  <button aria-pressed={lang === "en"} onClick={() => setLang("en")}>Inglês</button>
                </div>
              </div>
              {pending.length === 0 ? <p className="small mut">Nada pendente. Quando uma candidatura passar de {FOLLOW_UP_DAYS} dias sem resposta, ela aparece aqui.</p> : (
                <div className="list">
                  {pending.map((r) => (
                    <div key={r.job.key} className="fu">
                      <div><b>{r.job.title}</b><p className="meta">{r.job.company} · aplicada há {daysSince(r.appliedAt)} dias{r.followUpAt ? ` · último follow-up há ${daysSince(r.followUpAt)} dias` : ""}</p></div>
                      <div className="row-btns">
                        <button onClick={() => copy(r)}>{copied === r.job.key ? "Copiado" : "Copiar mensagem"}</button>
                        <button className="pri" onClick={() => markSent(r)}>Enviei</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </main>
      )}
    </>
  );
}

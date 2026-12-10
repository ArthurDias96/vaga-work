"use client";
import { useMemo, useState } from "react";
import { COURSES, DAILY_MINUTES_GOAL, INTERVIEW_PHRASES, PHASES, type Phase } from "@/lib/english";
import { localDate } from "@/lib/text";
import { usePersistent } from "@/lib/usePersistent";

type CourseStatus = "todo" | "doing" | "done";
const STATUS_LABEL: Record<CourseStatus, string> = { todo: "Não comecei", doing: "Estudando", done: "Concluído" };

function lastDays(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (n - 1 - i));
    return d;
  });
}

export function English() {
  const [status, setStatus] = usePersistent<Record<string, CourseStatus>>("vw.en.status", {});
  const [log, setLog] = usePersistent<Record<string, number>>("vw.en.log", {});
  const [level, setLevel] = usePersistent<string>("vw.en.level", "A2");
  const [phase, setPhase] = useState<Phase | 0>(0);
  const [showPt, setShowPt] = useState(false);
  const [toast, setToast] = useState("");

  const today = localDate();
  const todayMin = log[today] ?? 0;
  const add = (m: number) => setLog({ ...log, [today]: Math.max(0, todayMin + m) });

  const streak = useMemo(() => {
    let s = 0;
    const d = new Date();
    if (!(log[localDate(d)] > 0)) d.setDate(d.getDate() - 1); // hoje ainda não conta contra
    while (log[localDate(d)] > 0) { s++; d.setDate(d.getDate() - 1); }
    return s;
  }, [log]);

  const week = lastDays(7).map((d) => ({ d, key: localDate(d), min: log[localDate(d)] ?? 0 }));
  const weekTotal = week.reduce((a, w) => a + w.min, 0);
  const done = COURSES.filter((c) => status[c.id] === "done").length;
  const list = COURSES.filter((c) => !phase || c.phase === phase);

  const speak = (text: string) => {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = 0.9;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch { setToast("Seu navegador não tem leitura em voz alta."); }
  };

  return (
    <>
      <header className="band top">
        <div className="wrap head">
          <div>
            <p className="mut small eyebrow">Inglês para dev · cursos gratuitos</p>
            <h1>Plano de inglês</h1>
          </div>
          <div className="read">
            <div><b>{todayMin}</b><span>min hoje (meta {DAILY_MINUTES_GOAL})</span></div>
            <div><b>{streak}</b><span>{streak === 1 ? "dia seguido" : "dias seguidos"}</span></div>
            <div><b>{done}/{COURSES.length}</b><span>cursos concluídos</span></div>
          </div>
          <div className="habit">
            <div className="week" aria-label={`${weekTotal} minutos nos últimos 7 dias`}>
              {week.map((w) => (
                <div key={w.key} className={`day${w.key === today ? " today" : ""}`}>
                  <div className="col"><i style={{ height: `${Math.min(w.min / DAILY_MINUTES_GOAL, 1) * 100}%` }} className={w.min >= DAILY_MINUTES_GOAL ? "hit" : ""} /></div>
                  <span>{w.d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}</span>
                </div>
              ))}
            </div>
            <div className="habit-ctl">
              <span className="small mut">Registrar estudo de hoje</span>
              <div className="row-btns">
                <button onClick={() => add(10)}>+10 min</button>
                <button onClick={() => add(15)}>+15 min</button>
                <button onClick={() => add(30)}>+30 min</button>
                <button onClick={() => add(-10)} disabled={!todayMin}>−10</button>
              </div>
              <label className="small mut lvl">
                Meu nível atual
                <select value={level} onChange={(e) => setLevel(e.target.value)}>
                  {["A1", "A2", "B1", "B2", "C1", "C2"].map((l) => <option key={l}>{l}</option>)}
                </select>
              </label>
            </div>
          </div>
        </div>
      </header>

      <main className="band">
        <div className="wrap">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={phase === 0} onClick={() => setPhase(0)}>Todos</button>
            {([1, 2, 3] as Phase[]).map((p) => (
              <button key={p} role="tab" aria-selected={phase === p} onClick={() => setPhase(p)}>{PHASES[p].title}</button>
            ))}
          </div>

          {([1, 2, 3] as Phase[]).filter((p) => !phase || p === phase).map((p) => (
            <section key={p} className="phase">
              <h2>{PHASES[p].title}</h2>
              <p className="mut">{PHASES[p].goal}</p>
              <div className="list">
                {list.filter((c) => c.phase === p).map((c) => {
                  const st = status[c.id] ?? "todo";
                  return (
                    <article key={c.id} className={`course ${st}`}>
                      <div>
                        <p className="meta">{c.provider} · {c.level}{c.effort ? ` · ${c.effort}` : ""}</p>
                        <h3><a href={c.url} target="_blank" rel="noopener noreferrer">{c.title} ↗</a></h3>
                        <p className="small">{c.focus}</p>
                        <p className="small why">{c.why}</p>
                        <div className="tags"><span className="tag hot">{c.free}</span></div>
                      </div>
                      <div className="seg" role="group" aria-label={`Status de ${c.title}`}>
                        {(Object.keys(STATUS_LABEL) as CourseStatus[]).map((s) => (
                          <button key={s} aria-pressed={st === s} onClick={() => setStatus({ ...status, [c.id]: s })}>{STATUS_LABEL[s]}</button>
                        ))}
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
            <div>
              <h2>Frases para entrevista</h2>
              <p className="mut small">Ouça, repita em voz alta e grave no celular para comparar.</p>
            </div>
            <button onClick={() => setShowPt((s) => !s)}>{showPt ? "Esconder português" : "Mostrar português"}</button>
          </div>
          <div className="phrases">
            {INTERVIEW_PHRASES.map((ph) => (
              <div key={ph.en} className="phrase">
                {showPt && <span className="small mut">{ph.pt}</span>}
                <p>{ph.en}</p>
                <button onClick={() => speak(ph.en)} aria-label={`Ouvir: ${ph.en}`}>▶ Ouvir</button>
              </div>
            ))}
          </div>
          <p className="small mut">Dica: com a IA ligada no Radar, use o pitch em inglês do kit como base para treinar sua apresentação.</p>
        </div>
      </section>

      {toast && <div className="toast" role="status" onClick={() => setToast("")}><span>{toast}</span></div>}
    </>
  );
}

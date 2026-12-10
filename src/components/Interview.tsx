"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_PROFILE } from "@/lib/defaults";
import { CARDS, CATEGORIES } from "@/lib/questions";
import { localDate } from "@/lib/text";
import type { TrackRecord } from "@/lib/types";
import { useApiHeaders } from "@/lib/useAppKey";
import { usePersistent } from "@/lib/usePersistent";

type Mode = "rh" | "tecnica" | "misto";
type Lang = "pt" | "en";
interface Msg { role: "user" | "assistant"; content: string; correcao?: string }
interface Feedback {
  nota: number; resumo: string; pontos_fortes: string[]; melhorar: string[];
  respostas_modelo: { pergunta: string; resposta: string }[]; ingles?: string;
}
interface Session { date: string; mode: Mode; lang: Lang; job: string; nota: number }

const MODES: [Mode, string][] = [["rh", "RH / comportamental"], ["tecnica", "Técnica front-end"], ["misto", "Tech lead (misto)"]];

// Tipagem mínima da Web Speech API (não vem no lib.dom de todos os navegadores).
type Recognizer = { lang: string; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

export function Interview() {
  const headers = useApiHeaders();
  const [profile] = usePersistent<string>("vw.profile", DEFAULT_PROFILE);
  const [track] = usePersistent<Record<string, TrackRecord>>("vw.track", {});
  const [history, setHistory] = usePersistent<Session[]>("vw.interviews", []);
  const [known, setKnown] = usePersistent<Record<string, boolean>>("vw.cards", {});

  const [mode, setMode] = useState<Mode>("rh");
  const [lang, setLang] = useState<Lang>("pt");
  const [jobKey, setJobKey] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ended, setEnded] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const recRef = useRef<Recognizer | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const jobs = useMemo(() => Object.values(track).filter((r) => ["salva", "aplicada", "entrevista"].includes(r.status)).map((r) => r.job), [track]);
  const job = jobs.find((j) => j.key === jobKey);
  const started = msgs.length > 0;
  const canSpeak = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, feedback]);

  const call = async (body: object) => {
    const res = await fetch("/api/interview", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "A IA não respondeu.");
    return data;
  };
  const base = () => ({ mode, lang, profile, job: job ? { title: job.title, company: job.company, description: job.description } : null });

  const send = async (text?: string) => {
    setError("");
    const next: Msg[] = text ? [...msgs, { role: "user", content: text }] : msgs;
    setMsgs(next); setInput(""); setBusy(true);
    try {
      const d = await call({ ...base(), messages: next.map(({ role, content }) => ({ role, content })) });
      const withFix = text && d.correcao ? next.map((m, i) => (i === next.length - 1 ? { ...m, correcao: d.correcao } : m)) : next;
      setMsgs([...withFix, { role: "assistant", content: d.reply }]);
      if (d.fim) setEnded(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Erro."); }
    finally { setBusy(false); }
  };

  const finish = async () => {
    setBusy(true); setError("");
    try {
      const d = (await call({ ...base(), finish: true, messages: msgs.map(({ role, content }) => ({ role, content })) })) as Feedback;
      setFeedback(d); setEnded(true);
      setHistory([{ date: localDate(), mode, lang, job: job ? `${job.title} · ${job.company}` : "Vaga genérica", nota: d.nota }, ...history].slice(0, 20));
    } catch (e) { setError(e instanceof Error ? e.message : "Erro."); }
    finally { setBusy(false); }
  };

  const reset = () => { setMsgs([]); setFeedback(null); setEnded(false); setError(""); };

  const speak = (t: string) => {
    try { const u = new SpeechSynthesisUtterance(t); u.lang = lang === "en" ? "en-US" : "pt-BR"; u.rate = lang === "en" ? 0.9 : 1; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* sem voz */ }
  };

  const mic = () => {
    if (listening) { recRef.current?.stop(); return; }
    const W = window as unknown as Record<string, new () => Recognizer>;
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = lang === "en" ? "en-US" : "pt-BR";
    r.interimResults = false;
    r.onresult = (e) => { const t = Array.from(e.results).map((x) => x[0].transcript).join(" "); setInput((v) => (v ? `${v} ${t}` : t)); };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    recRef.current = r; r.start(); setListening(true);
  };

  // Cartões
  const [cat, setCat] = useState("");
  const [flip, setFlip] = useState(false);
  const [ci, setCi] = useState(0);
  const deck = useMemo(() => CARDS.filter((c) => (!cat || c.cat === cat) && !known[c.id]), [cat, known]);
  const card = deck[ci % Math.max(deck.length, 1)];
  const knownCount = CARDS.filter((c) => known[c.id]).length;

  return (
    <>
      <header className="band top">
        <div className="wrap">
          <p className="mut small eyebrow">Entrevista · treino com IA</p>
          <h1>Simulador de entrevista</h1>
          <p className="lead">A IA faz o papel de recrutador ou tech lead, uma pergunta por vez. No fim, você recebe nota, pontos fortes e como responder melhor.</p>
          {history.length > 0 && (
            <div className="hist">
              {history.slice(0, 6).map((h, i) => (
                <div key={i} className="hcell"><b>{h.nota}</b><span className="small mut">{h.date.split("-").reverse().slice(0, 2).join("/")} · {MODES.find((m) => m[0] === h.mode)?.[1]} · {h.lang.toUpperCase()}</span></div>
              ))}
            </div>
          )}
        </div>
      </header>

      <main className="band">
        <div className="wrap iv">
          {!started && (
            <div className="setup">
              <div className="grp"><span>Tipo de entrevista</span>
                <div className="seg">{MODES.map(([m, l]) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{l}</button>)}</div>
              </div>
              <div className="grp"><span>Idioma</span>
                <div className="seg">
                  <button aria-pressed={lang === "pt"} onClick={() => setLang("pt")}>Português</button>
                  <button aria-pressed={lang === "en"} onClick={() => setLang("en")}>Inglês (com correções)</button>
                </div>
              </div>
              <label className="fld wide"><span>Vaga (das que você salvou ou aplicou)</span>
                <select value={jobKey} onChange={(e) => setJobKey(e.target.value)}>
                  <option value="">Vaga genérica: front-end pleno em e-commerce</option>
                  {jobs.map((j) => <option key={j.key} value={j.key}>{j.title} · {j.company}</option>)}
                </select>
              </label>
              <div><button className="pri big" onClick={() => send()} disabled={busy}>{busy ? "Começando…" : "Começar entrevista"}</button></div>
            </div>
          )}

          {started && (
            <div className="chat">
              <div className="chat-head small mut">
                {MODES.find((m) => m[0] === mode)?.[1]} · {lang === "en" ? "Inglês" : "Português"} · {job ? `${job.title} · ${job.company}` : "Vaga genérica"}
                <button className="link" onClick={reset}>Recomeçar</button>
              </div>
              {msgs.map((m, i) => (
                <div key={i} className={`bubble ${m.role}`}>
                  <p>{m.content}</p>
                  {m.role === "assistant" && <button className="link" onClick={() => speak(m.content)}>▶ Ouvir</button>}
                  {m.correcao && <p className="fix small"><b>Correção:</b> {m.correcao}</p>}
                </div>
              ))}
              {busy && <div className="bubble assistant"><p className="mut">Pensando…</p></div>}
              {error && <p className="note small">{error}</p>}

              {feedback ? (
                <div className="fb">
                  <div className="apply-score"><b>{feedback.nota}</b><span>nota da entrevista</span></div>
                  <p>{feedback.resumo}</p>
                  <div className="two">
                    <div><h3>Pontos fortes</h3><ul>{feedback.pontos_fortes?.map((x) => <li key={x}>{x}</li>)}</ul></div>
                    <div><h3>Para melhorar</h3><ul>{feedback.melhorar?.map((x) => <li key={x}>{x}</li>)}</ul></div>
                  </div>
                  {feedback.ingles && <p className="note small"><b>Seu inglês:</b> {feedback.ingles}</p>}
                  {feedback.respostas_modelo?.length > 0 && <div>
                    <h3>Como responder melhor</h3>
                    {feedback.respostas_modelo.map((r) => <div key={r.pergunta} className="model"><p className="small mut">{r.pergunta}</p><p>{r.resposta}</p></div>)}
                  </div>}
                  <button className="pri" onClick={reset}>Nova entrevista</button>
                </div>
              ) : (
                <form className="composer" onSubmit={(e) => { e.preventDefault(); if (input.trim() && !busy) send(input.trim()); }}>
                  <textarea
                    value={input} onChange={(e) => setInput(e.target.value)} rows={3}
                    placeholder={ended ? "A entrevista terminou. Veja o feedback." : lang === "en" ? "Type or speak your answer…" : "Digite ou fale sua resposta…"}
                    aria-label="Sua resposta" disabled={ended}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (input.trim() && !busy) send(input.trim()); } }}
                  />
                  <div className="row-btns">
                    <button type="submit" className="pri" disabled={busy || ended || !input.trim()}>Responder</button>
                    {canSpeak && !ended && <button type="button" onClick={mic} aria-pressed={listening}>{listening ? "■ Parar" : "🎙 Falar"}</button>}
                    <button type="button" onClick={finish} disabled={busy || msgs.filter((m) => m.role === "user").length < 1}>Encerrar e ver feedback</button>
                  </div>
                </form>
              )}
              <div ref={endRef} />
            </div>
          )}
        </div>
      </main>

      <section className="band line-top">
        <div className="wrap">
          <div className="phead">
            <div><h2>Cartões de revisão</h2><p className="small mut">{knownCount} de {CARDS.length} marcadas como "já sei". Tente responder em voz alta antes de virar.</p></div>
            {knownCount > 0 && <button className="link" onClick={() => setKnown({})}>Zerar progresso</button>}
          </div>
          <div className="chips-row">
            <button className="chip" aria-pressed={!cat} onClick={() => { setCat(""); setCi(0); setFlip(false); }}>Todas</button>
            {CATEGORIES.map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => { setCat(c); setCi(0); setFlip(false); }}>{c}</button>)}
          </div>
          {card ? (
            <div className="flash">
              <span className="small mut">{card.cat} · {deck.length} restantes</span>
              <p className="fq">{card.q}</p>
              {flip ? <p className="fa">{card.a}</p> : <button onClick={() => setFlip(true)}>Ver resposta</button>}
              <div className="row-btns">
                <button className="pri" onClick={() => { setKnown({ ...known, [card.id]: true }); setFlip(false); }}>Já sei</button>
                <button onClick={() => { setCi(ci + 1); setFlip(false); }}>Revisar depois</button>
              </div>
            </div>
          ) : <div className="empty">Você marcou todas desta categoria. Boa!</div>}
        </div>
      </section>
    </>
  );
}

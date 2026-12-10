"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DAILY_GOAL } from "@/lib/config";
import type { KitItem } from "@/lib/defaults";
import { safeHttps } from "@/lib/text";
import type { ScoredJob, Status, TrackRecord } from "@/lib/types";

interface Props {
  queue: ScoredJob[];
  track: Record<string, TrackRecord>;
  kit: KitItem[];
  aiEnabled: boolean;
  appliedToday: number;
  autoAi: boolean;
  setAutoAi: (v: boolean) => void;
  onStatus: (job: ScoredJob, s: Status) => void;
  onPrep: (job: ScoredJob, extra: string) => Promise<void>;
  onCopy: (text: string) => void;
  onClose: () => void;
}

/**
 * Fila de candidatura: uma vaga por vez, da maior nota para a menor.
 * Abrir → colar o kit / mensagem → "Apliquei" → próxima.
 * Atalhos: O abre a vaga, A marca aplicada, S salva, P pula, D descarta, Esc fecha.
 */
export function ApplyMode(p: Props) {
  // Congela a fila ao abrir, para a lista não "pular" enquanto você marca as vagas.
  const [ids] = useState(() => p.queue.map((j) => j.key));
  const byKey = useMemo(() => new Map(p.queue.map((j) => [j.key, j])), [p.queue]);
  const [i, setI] = useState(0);
  const [opened, setOpened] = useState(false);
  const [desc, setDesc] = useState(false);
  const requested = useRef(new Set<string>());

  const job = ids[i] ? byKey.get(ids[i]) ?? p.track[ids[i]]?.job : undefined;
  const rec = job ? p.track[job.key] : undefined;
  const url = safeHttps(job?.url);

  const prepare = useCallback((j?: ScoredJob) => {
    if (!j || !p.aiEnabled || !p.autoAi || p.track[j.key]?.ai || requested.current.has(j.key)) return;
    requested.current.add(j.key);
    void p.onPrep(j, "");
  }, [p]);

  // Prepara a vaga atual e já adianta a próxima.
  useEffect(() => {
    prepare(job);
    const next = ids[i + 1] ? byKey.get(ids[i + 1]) : undefined;
    prepare(next);
  }, [i, job, ids, byKey, prepare]);

  const next = useCallback(() => { setI((n) => n + 1); setOpened(false); setDesc(false); }, []);
  const act = useCallback((s: Status) => { if (job) { p.onStatus(job, s); next(); } }, [job, p, next]);
  const open = useCallback(() => {
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
    setOpened(true);
  }, [url]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select") || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "escape") p.onClose();
      else if (!job) return;
      else if (k === "o") open();
      else if (k === "a") act("aplicada");
      else if (k === "s") act("salva");
      else if (k === "d") act("descartada");
      else if (k === "p" || k === "arrowright") next();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [job, open, act, next, p]);

  const goalLeft = Math.max(0, DAILY_GOAL - p.appliedToday);
  const ai = rec?.ai;
  const loadingAi = Boolean(job && p.aiEnabled && p.autoAi && !ai && requested.current.has(job.key));

  return (
    <div className="apply" role="dialog" aria-modal="true" aria-label="Modo aplicar">
      <div className="apply-bar">
        <b>Modo aplicar</b>
        <span className="mut small">
          Vaga {Math.min(i + 1, ids.length)} de {ids.length} · {p.appliedToday} de {DAILY_GOAL} hoje{goalLeft ? `, faltam ${goalLeft}` : ", meta batida!"}
        </span>
        <div className="bar"><i style={{ width: `${Math.min(p.appliedToday / DAILY_GOAL, 1) * 100}%` }} /></div>
        {p.aiEnabled && (
          <label className="chip small">
            <input type="checkbox" checked={p.autoAi} onChange={(e) => p.setAutoAi(e.target.checked)} />
            IA automática
          </label>
        )}
        <button onClick={p.onClose}>Sair (Esc)</button>
      </div>

      {!job ? (
        <div className="apply-done">
          <h2>Fila concluída</h2>
          <p className="mut">Você passou por todas as vagas da fila. Busque de novo mais tarde ou baixe a nota mínima para ver mais.</p>
          <button className="pri" onClick={p.onClose}>Voltar para a lista</button>
        </div>
      ) : (
        <div className="apply-body">
          <section className="apply-job">
            <div className="apply-score"><b>{job.score}</b><span>nota</span></div>
            <h2>{job.title}</h2>
            <p className="meta">{[job.company, job.location, job.contract, job.via && `via ${job.via}`].filter(Boolean).join(" · ")}</p>
            <div className="tags">
              <span className="tag">{job.level === "—" ? "Nível não informado" : job.level}</span>
              {job.workplace !== "—" && <span className="tag">{job.workplace}</span>}
              {job.tags.map((t) => <span key={t.label} className={`tag ${t.kind}`}>{t.label}</span>)}
            </div>

            <ol className="steps">
              <li className={opened ? "done" : ""}>
                <button className="go big" onClick={open} disabled={!url}>Abrir a vaga ↗ <kbd>O</kbd></button>
                {!url && <span className="small mut"> Essa vaga não tem link.</span>}
              </li>
              <li>Preencha o formulário com o kit e a mensagem pronta.</li>
              <li>
                <div className="row-btns">
                  <button className="pri big" onClick={() => act("aplicada")}>Apliquei <kbd>A</kbd></button>
                  <button onClick={() => act("salva")}>Salvar p/ depois <kbd>S</kbd></button>
                  <button onClick={next}>Pular <kbd>P</kbd></button>
                  <button onClick={() => act("descartada")}>Descartar <kbd>D</kbd></button>
                </div>
              </li>
            </ol>

            {(ai || loadingAi) && (
              <div className="ai">
                {loadingAi && <p className="mut small">Preparando com IA…</p>}
                {ai && (
                  <>
                    <p><b>IA: {ai.nota}</b> · Envie o CV <b>{ai.cv}</b> · {ai.veredito}</p>
                    {ai.alertas?.length > 0 && <div className="note small"><b>Atenção</b><ul>{ai.alertas.map((a) => <li key={a}>{a}</li>)}</ul></div>}
                    <div>
                      <b className="small">Mensagem para o recrutador</b>
                      <pre>{ai.mensagem}</pre>
                      <button onClick={() => p.onCopy(ai.mensagem)}>Copiar mensagem</button>
                    </div>
                    {ai.palavras_chave?.length > 0 && <p className="small"><b>Palavras-chave:</b> {ai.palavras_chave.join(", ")}</p>}
                  </>
                )}
              </div>
            )}
            {!p.aiEnabled && <p className="small mut">Ligue a IA (ANTHROPIC_API_KEY) para ver aqui a mensagem pronta de cada vaga.</p>}

            {job.description && (
              <div>
                <button className="link" onClick={() => setDesc((d) => !d)}>{desc ? "Esconder descrição" : "Ver descrição da vaga"}</button>
                {desc && <pre className="desc">{job.description}</pre>}
              </div>
            )}
          </section>

          <aside className="apply-kit">
            <h3>Kit · toque para copiar</h3>
            {p.kit.filter((k) => k.value).map((k) => (
              <button key={k.label} className="kit-btn" onClick={() => p.onCopy(k.value)} title={k.value}>
                <span>{k.label}</span>
                <em>{k.value}</em>
              </button>
            ))}
            {p.kit.some((k) => !k.value) && <p className="small mut">Campos vazios do kit ficam escondidos. Preencha em Configurações.</p>}
          </aside>
        </div>
      )}
    </div>
  );
}

"use client";
import { useState } from "react";
import { needsFollowUp } from "@/lib/market";
import { safeHttps } from "@/lib/text";
import type { AiPrep, ScoredJob, Status, TrackRecord } from "@/lib/types";

function ago(iso: string | null) {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (!t) return "";
  const d = Math.floor((Date.now() - t) / 864e5);
  return d <= 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`;
}

interface Props {
  job: ScoredJob;
  rec?: TrackRecord;
  aiEnabled: boolean;
  onStatus: (job: ScoredJob, s: Status) => void;
  onPrep: (job: ScoredJob, extra: string) => Promise<void>;
  onCopy: (text: string) => void;
}

export function JobCard({ job, rec, aiEnabled, onStatus, onPrep, onCopy }: Props) {
  const [open, setOpen] = useState(false);
  const [extra, setExtra] = useState("");
  const [busy, setBusy] = useState(false);
  const [showDesc, setShowDesc] = useState(false);
  const status = rec?.status ?? "nova";
  const url = safeHttps(job.url);

  const run = async () => {
    setBusy(true);
    try { await onPrep(job, extra); } finally { setBusy(false); }
  };

  return (
    <article className="job">
      <div className="sc"><b>{job.score}</b><span><i style={{ width: `${job.score}%` }} /></span></div>
      <div>
        <h3>{url ? <a href={url} target="_blank" rel="noopener noreferrer">{job.title}</a> : job.title}</h3>
        <p className="meta">
          {[job.company, job.location, job.contract, ago(job.publishedAt), job.via ? `via ${job.via}` : ""].filter(Boolean).join(" · ")}
        </p>
        <div className="tags">
          <span className="tag">{job.level === "—" ? "Nível não informado" : job.level}</span>
          {job.workplace !== "—" && <span className="tag">{job.workplace}</span>}
          {job.tags.map((t) => <span key={t.label} className={`tag ${t.kind}`}>{t.label}</span>)}
          {rec?.appliedAt && <span className="tag st">Aplicada em {rec.appliedAt.split("-").reverse().join("/")}</span>}
          {rec && needsFollowUp(rec) && <a className="tag warn" href="/painel#followup">Fazer follow-up</a>}
        </div>
      </div>
      <div className="act">
        {url && <a className="btn go" href={url} target="_blank" rel="noopener noreferrer">Abrir vaga ↗</a>}
        {status !== "aplicada" && status !== "entrevista" && <button onClick={() => onStatus(job, "aplicada")}>Marcar aplicada</button>}
        {status === "nova" && <button onClick={() => onStatus(job, "salva")}>Salvar</button>}
        {status === "aplicada" && <button onClick={() => onStatus(job, "entrevista")}>Chamaram p/ entrevista</button>}
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open}>{rec?.ai ? "Ver preparo" : "Preparar"}</button>
        {status !== "descartada" ? <button onClick={() => onStatus(job, "descartada")}>Descartar</button> : <button onClick={() => onStatus(job, "nova")}>Voltar p/ novas</button>}
      </div>
      {open && (
        <div className="prep">
          {job.description && (
            <div>
              <button className="link" onClick={() => setShowDesc((s) => !s)}>{showDesc ? "Esconder descrição" : "Ver descrição da vaga"}</button>
              {showDesc && <pre className="desc">{job.description}</pre>}
            </div>
          )}
          {aiEnabled ? (
            <>
              {!job.description && (
                <>
                  <label className="small mut" htmlFor={`x-${job.key}`}>Cole a descrição da vaga (opcional, deixa a análise mais precisa)</label>
                  <textarea id={`x-${job.key}`} value={extra} onChange={(e) => setExtra(e.target.value)} />
                </>
              )}
              <div><button className="pri" onClick={run} disabled={busy}>{busy ? "Analisando…" : rec?.ai ? "Analisar de novo" : "Analisar com IA"}</button></div>
            </>
          ) : (
            <p className="small mut">Para a análise com IA, defina ANTHROPIC_API_KEY no servidor (veja o README).</p>
          )}
          {rec?.ai && <AiView ai={rec.ai} onCopy={onCopy} />}
        </div>
      )}
    </article>
  );
}

function AiView({ ai, onCopy }: { ai: AiPrep; onCopy: (t: string) => void }) {
  return (
    <div className="ai">
      <p><b>Nota da IA: {ai.nota}</b> · Use o CV <b>{ai.cv}</b><br />{ai.veredito}</p>
      {ai.destacar?.length > 0 && <div><b className="small">Destaque</b><ul>{ai.destacar.map((d) => <li key={d}>{d}</li>)}</ul></div>}
      {ai.palavras_chave?.length > 0 && <p className="small"><b>Palavras-chave:</b> {ai.palavras_chave.join(", ")}</p>}
      {ai.alertas?.length > 0 && <div className="note small"><b>Atenção</b><ul>{ai.alertas.map((a) => <li key={a}>{a}</li>)}</ul></div>}
      <div><b className="small">Mensagem para o recrutador</b><pre>{ai.mensagem}</pre><button onClick={() => onCopy(ai.mensagem)}>Copiar mensagem</button></div>
    </div>
  );
}

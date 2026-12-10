"use client";
import { useState } from "react";
import { EXTERNAL_SOURCES, type KitItem } from "@/lib/defaults";

interface Props {
  kit: KitItem[];
  onCopy: (t: string) => void;
  onManual: (title: string, company: string, url: string) => void;
}

export function Kit({ kit, onCopy, onManual }: Props) {
  const [t, setT] = useState("");
  const [c, setC] = useState("");
  const [u, setU] = useState("");
  return (
    <section className="band line-top" id="kit">
      <div className="wrap kit">
        <div>
          <h2>Kit de candidatura</h2>
          <p className="mut small">Copie e cole nos formulários. Edite os campos em Configurações.</p>
          {kit.map((k, i) => (
            <div className="row" key={i}>
              <span>{k.label}</span>
              <p>{k.value || <em className="mut">vazio, preencha em Configurações</em>}</p>
              <button disabled={!k.value} onClick={() => onCopy(k.value)}>Copiar</button>
            </div>
          ))}
        </div>
        <div className="src">
          <h2>Outras fontes</h2>
          <p className="mut small">Essas não têm API aberta. Abra, aplique por lá e registre aqui embaixo para contar na meta.</p>
          {EXTERNAL_SOURCES.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer"><b>{s.label}</b><span className="mut">↗</span></a>
          ))}
          <form
            className="flt"
            onSubmit={(e) => {
              e.preventDefault();
              if (!t.trim()) return;
              onManual(t.trim(), c.trim(), u.trim());
              setT(""); setC(""); setU("");
            }}
          >
            <input value={t} onChange={(e) => setT(e.target.value)} placeholder="Cargo" aria-label="Cargo" required />
            <input value={c} onChange={(e) => setC(e.target.value)} placeholder="Empresa" aria-label="Empresa" />
            <input value={u} onChange={(e) => setU(e.target.value)} placeholder="Link da vaga (https://…)" aria-label="Link da vaga" />
            <button type="submit">Registrar aplicada</button>
          </form>
        </div>
      </div>
    </section>
  );
}

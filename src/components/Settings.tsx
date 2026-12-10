"use client";
import { useRef } from "react";
import type { KitItem } from "@/lib/defaults";
import type { TrackRecord } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  profile: string;
  setProfile: (v: string) => void;
  kit: KitItem[];
  setKit: (v: KitItem[]) => void;
  appKey: string;
  setAppKey: (v: string) => void;
  track: Record<string, TrackRecord>;
  setTrack: (v: Record<string, TrackRecord>) => void;
  notify: (m: string) => void;
}

export function Settings(p: Props) {
  const file = useRef<HTMLInputElement>(null);
  if (!p.open) return null;

  const exportJson = async () => {
    const text = JSON.stringify({ version: 1, track: p.track, kit: p.kit, profile: p.profile }, null, 2);
    try { await navigator.clipboard.writeText(text); p.notify("Backup copiado. Cole num arquivo .json para guardar."); }
    catch { p.notify("Não consegui copiar. Tente de novo."); }
  };
  const importJson = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (data.track) p.setTrack({ ...p.track, ...data.track });
      if (Array.isArray(data.kit)) p.setKit(data.kit);
      if (typeof data.profile === "string") p.setProfile(data.profile);
      p.notify("Backup importado.");
    } catch { p.notify("Arquivo inválido."); }
  };

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Configurações" onClick={(e) => e.target === e.currentTarget && p.onClose()}>
      <div className="panel">
        <div className="phead"><h2>Configurações</h2><button onClick={p.onClose}>Fechar</button></div>
        <p className="small mut">Tudo aqui fica salvo só neste navegador.</p>

        <label className="lbl" htmlFor="profile">Meu perfil (usado pela IA)</label>
        <textarea id="profile" rows={10} value={p.profile} onChange={(e) => p.setProfile(e.target.value)} />

        <h3 className="lbl">Kit de candidatura</h3>
        {p.kit.map((k, i) => (
          <div key={i} className="kitedit">
            <input aria-label="Rótulo" value={k.label} onChange={(e) => p.setKit(p.kit.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
            <textarea aria-label={k.label} rows={k.value.length > 80 ? 3 : 1} value={k.value} onChange={(e) => p.setKit(p.kit.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
            <button onClick={() => p.setKit(p.kit.filter((_, j) => j !== i))} aria-label={`Remover ${k.label}`}>Remover</button>
          </div>
        ))}
        <button onClick={() => p.setKit([...p.kit, { label: "Novo campo", value: "" }])}>Adicionar campo</button>

        <label className="lbl" htmlFor="appkey">Senha do app (só se APP_PASSWORD estiver definida no servidor)</label>
        <input id="appkey" type="password" value={p.appKey} onChange={(e) => p.setAppKey(e.target.value)} autoComplete="off" />

        <h3 className="lbl">Backup das candidaturas</h3>
        <div className="flt">
          <button onClick={exportJson}>Copiar backup (JSON)</button>
          <button onClick={() => file.current?.click()}>Importar backup</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        </div>
      </div>
    </div>
  );
}

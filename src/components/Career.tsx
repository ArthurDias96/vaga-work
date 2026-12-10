"use client";
import { useMemo } from "react";
import { CONTRACTS, NEGOTIATION_TIPS, RED_FLAGS } from "@/lib/careerGuide";
import { brl, cltEquivalent, cltNet, internNet, pjNet, TABLES_YEAR, type Result } from "@/lib/tax";
import { usePersistent } from "@/lib/usePersistent";

type Kind = "clt" | "pj" | "estagio";
interface Offer {
  id: string;
  name: string;
  kind: Kind;
  value: number;
  benefits: number;
  dependents: number;
  bonus: number;
  months: number;
  accountant: number;
  otherCosts: number;
  transport: number;
}

const blank = (n: number, kind: Kind, value: number): Offer => ({
  id: `o${Date.now()}${n}`, name: `Proposta ${n}`, kind, value, benefits: 0, dependents: 0, bonus: 0, months: 12, accountant: 300, otherCosts: 0, transport: 0,
});

function compute(o: Offer): Result & { extra?: string } {
  if (o.kind === "pj") {
    const r = pjNet({ invoice: o.value, monthsPaid: o.months, accountant: o.accountant, otherCosts: o.otherCosts, benefits: o.benefits });
    return { ...r, extra: `Equivale a um CLT de ${brl(cltEquivalent(r.annualTotal))} bruto por mês` };
  }
  if (o.kind === "estagio") return internNet({ stipend: o.value, transport: o.transport, benefits: o.benefits });
  return cltNet({ gross: o.value, benefits: o.benefits, dependents: o.dependents, annualBonus: o.bonus });
}

function Num({ label, value, onChange, hint }: { label: string; value: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <label className="fld">
      <span>{label}</span>
      <input type="number" inputMode="decimal" min={0} step="any" value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} />
      {hint && <em className="small mut">{hint}</em>}
    </label>
  );
}

export function Career() {
  const [offers, setOffers] = usePersistent<Offer[]>("vw.offers", [blank(1, "clt", 7000), blank(2, "pj", 10000)]);
  const results = useMemo(() => offers.map(compute), [offers]);
  const best = Math.max(...results.map((r) => r.annualTotal), 1);
  const bestIdx = results.findIndex((r) => r.annualTotal === best);
  const set = (id: string, patch: Partial<Offer>) => setOffers(offers.map((o) => (o.id === id ? { ...o, ...patch } : o)));

  return (
    <>
      <header className="band top">
        <div className="wrap">
          <p className="mut small eyebrow">Carreira · tabelas de {TABLES_YEAR}</p>
          <h1>Qual proposta paga mais?</h1>
          <p className="lead">Compare CLT, PJ e estágio pelo que realmente entra no ano: líquido, 13º, férias, FGTS e benefícios.</p>

          <div className="bars" aria-label="Total anual por proposta">
            {offers.map((o, i) => (
              <div key={o.id} className={`barrow${i === bestIdx ? " best" : ""}`}>
                <span className="bl">{o.name} <em className="mut">· {o.kind.toUpperCase()}</em></span>
                <div className="bt"><i style={{ width: `${(results[i].annualTotal / best) * 100}%` }} /></div>
                <b className="bv">{brl(results[i].annualTotal)}<em className="mut small"> /ano</em></b>
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="band">
        <div className="wrap">
          <div className="offers">
            {offers.map((o, i) => {
              const r = results[i];
              return (
                <article key={o.id} className={`offer${i === bestIdx ? " best" : ""}`}>
                  <div className="ohead">
                    <input className="oname" aria-label="Nome da proposta" value={o.name} onChange={(e) => set(o.id, { name: e.target.value })} />
                    {offers.length > 1 && <button className="link" onClick={() => setOffers(offers.filter((x) => x.id !== o.id))}>Remover</button>}
                  </div>
                  <div className="seg" role="group" aria-label="Regime">
                    {(["clt", "pj", "estagio"] as Kind[]).map((k) => (
                      <button key={k} aria-pressed={o.kind === k} onClick={() => set(o.id, { kind: k })}>{k === "estagio" ? "Estágio" : k.toUpperCase()}</button>
                    ))}
                  </div>
                  <div className="fields">
                    <Num label={o.kind === "pj" ? "Nota fiscal por mês (R$)" : o.kind === "estagio" ? "Bolsa por mês (R$)" : "Salário bruto (R$)"} value={o.value} onChange={(v) => set(o.id, { value: v })} />
                    <Num label="Benefícios por mês (R$)" value={o.benefits} onChange={(v) => set(o.id, { benefits: v })} hint="VR, VA, plano de saúde, home office" />
                    {o.kind === "clt" && <>
                      <Num label="Dependentes no IR" value={o.dependents} onChange={(v) => set(o.id, { dependents: Math.round(v) })} />
                      <Num label="PLR ou bônus no ano (R$)" value={o.bonus} onChange={(v) => set(o.id, { bonus: v })} />
                    </>}
                    {o.kind === "pj" && <>
                      <Num label="Meses pagos no ano" value={o.months} onChange={(v) => set(o.id, { months: Math.min(13, Math.max(1, Math.round(v))) })} hint="12 sem recesso pago; 13 se pagar um extra" />
                      <Num label="Contador por mês (R$)" value={o.accountant} onChange={(v) => set(o.id, { accountant: v })} />
                      <Num label="Outros custos por mês (R$)" value={o.otherCosts} onChange={(v) => set(o.id, { otherCosts: v })} hint="Plano de saúde próprio, previdência" />
                    </>}
                    {o.kind === "estagio" && <Num label="Auxílio-transporte (R$)" value={o.transport} onChange={(v) => set(o.id, { transport: v })} />}
                  </div>
                  <table className="lines">
                    <tbody>
                      {r.lines.map((l) => (
                        <tr key={l.label} className={l.label.startsWith("Líquido") ? "strong" : ""}>
                          <td>{l.label}</td>
                          <td className="num">{l.label.startsWith("Meses") ? l.value : brl(l.value)}</td>
                        </tr>
                      ))}
                      <tr className="total"><td>Total no ano</td><td className="num">{brl(r.annualTotal)}</td></tr>
                    </tbody>
                  </table>
                  {r.extra && <p className="small note">{r.extra}</p>}
                </article>
              );
            })}
            {offers.length < 3 && (
              <button className="addoffer" onClick={() => setOffers([...offers, blank(offers.length + 1, "clt", 7000)])}>+ Adicionar proposta</button>
            )}
          </div>
          <p className="small mut">
            Estimativas com as tabelas de {TABLES_YEAR}: INSS progressivo, IR com o redutor da Lei 15.270/2025 e Simples Nacional (Anexo III com Fator R, ou V).
            13º, férias e PLR são aproximados. Confirme valores finais com um contador antes de decidir.
          </p>
        </div>
      </main>

      <section className="band line-top">
        <div className="wrap">
          <h2>Tipos de contrato</h2>
          <div className="guide">
            {CONTRACTS.map((c) => (
              <details key={c.id} className="gcard">
                <summary><b>{c.title}</b><span className="mut small">{c.summary}</span></summary>
                <div className="gbody">
                  <p className="small"><b>O que você tem</b></p>
                  <ul>{c.rights.map((x) => <li key={x}>{x}</li>)}</ul>
                  <p className="small"><b>Fique de olho</b></p>
                  <ul>{c.watch.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="band line-top">
        <div className="wrap two">
          <div>
            <h2>Sinais de alerta em vagas</h2>
            <p className="small mut">O radar marca automaticamente as vagas com cara de golpe ou de PJ disfarçado.</p>
            <div className="flags">
              {RED_FLAGS.map((f) => (
                <div key={f.title} className="flag"><b>{f.title}</b><p className="small">{f.detail}</p></div>
              ))}
            </div>
          </div>
          <div>
            <h2>Negociação</h2>
            <ol className="tips">{NEGOTIATION_TIPS.map((t) => <li key={t}>{t}</li>)}</ol>
          </div>
        </div>
      </section>
    </>
  );
}

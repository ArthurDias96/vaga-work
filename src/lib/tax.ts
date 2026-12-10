/**
 * Cálculos de remuneração no Brasil, tabelas de 2026.
 * Fontes: Portaria Interministerial MPS/MF de jan/2026 (INSS), Lei 15.270/2025 (redutor do IR),
 * LC 123/2006 (Simples Nacional, Anexos III e V). São estimativas: confirme com um contador.
 */

export const TABLES_YEAR = 2026;

/** INSS empregado (CLT): progressivo por faixa. */
const INSS_BRACKETS: [number, number][] = [
  [1621.0, 0.075],
  [2902.84, 0.09],
  [4354.27, 0.12],
  [8475.55, 0.14],
];
export const INSS_CEILING = 8475.55;

export function inssEmployee(gross: number): number {
  let prev = 0;
  let total = 0;
  for (const [limit, rate] of INSS_BRACKETS) {
    if (gross <= prev) break;
    total += (Math.min(gross, limit) - prev) * rate;
    prev = limit;
  }
  return round(total);
}

/** INSS sobre pró-labore (contribuinte individual): 11% até o teto. */
export function inssProLabore(proLabore: number): number {
  return round(Math.min(proLabore, INSS_CEILING) * 0.11);
}

/** Tabela progressiva mensal do IRRF (vigente desde maio/2025, mantida em 2026). */
const IR_BRACKETS: [number, number, number][] = [
  [2428.8, 0, 0],
  [2826.65, 0.075, 182.16],
  [3751.05, 0.15, 394.16],
  [4664.68, 0.225, 675.49],
  [Infinity, 0.275, 908.73],
];
export const IR_SIMPLIFIED_DISCOUNT = 607.2;
export const IR_PER_DEPENDENT = 189.59;

/**
 * IRRF mensal com o redutor da Lei 15.270/2025.
 * @param taxableGross rendimento tributável bruto (usado no redutor)
 * @param deductions deduções legais (INSS + dependentes); usa o desconto simplificado se for maior
 */
export function irrfMonthly(taxableGross: number, deductions: number): number {
  const base = Math.max(0, taxableGross - Math.max(deductions, IR_SIMPLIFIED_DISCOUNT));
  const [, rate, ded] = IR_BRACKETS.find(([limit]) => base <= limit)!;
  const table = Math.max(0, base * rate - ded);
  let reducer = 0;
  if (taxableGross <= 5000) reducer = table; // zera o imposto
  else if (taxableGross <= 7350) reducer = Math.max(0, 978.62 - 0.133145 * taxableGross);
  return round(Math.max(0, table - reducer));
}

export interface CltInput {
  gross: number;
  dependents?: number;
  /** Benefícios mensais em dinheiro ou equivalente (VR, VA, auxílio home office, plano de saúde pago pela empresa). */
  benefits?: number;
  /** Desconto mensal em folha por benefícios (coparticipação, VT etc.). */
  benefitDeductions?: number;
  /** PLR/bônus anual bruto (tributação exclusiva, tratado aqui de forma simplificada). */
  annualBonus?: number;
}

export interface Result {
  monthlyNet: number;
  annualNet: number;
  /** Valor que não cai na conta todo mês mas é seu (FGTS). */
  annualSavings: number;
  annualBenefits: number;
  /** Total anual comparável: líquido + benefícios + FGTS. */
  annualTotal: number;
  lines: { label: string; value: number }[];
}

export function cltNet(i: CltInput): Result {
  const dep = (i.dependents ?? 0) * IR_PER_DEPENDENT;
  const inss = inssEmployee(i.gross);
  const ir = irrfMonthly(i.gross, inss + dep);
  const monthlyNet = round(i.gross - inss - ir - (i.benefitDeductions ?? 0));

  // 13º: tributação exclusiva; aproximado pelo mesmo cálculo mensal.
  const thirteenth = round(i.gross - inssEmployee(i.gross) - irrfMonthly(i.gross, inssEmployee(i.gross) + dep));
  // Férias: o salário do mês de férias já está nos 12 meses; o extra é o 1/3 constitucional,
  // que soma na base de INSS e IR do mês de férias.
  const vacGross = i.gross * (4 / 3);
  const vacNet = vacGross - inssEmployee(vacGross) - irrfMonthly(vacGross, inssEmployee(vacGross) + dep);
  const vacationBonus = round(vacNet - (i.gross - inss - ir));
  const bonusNet = i.annualBonus ? round(i.annualBonus * 0.85) : 0; // PLR: estimativa conservadora

  const annualNet = round(monthlyNet * 12 + thirteenth + vacationBonus + bonusNet);
  const fgts = round(i.gross * 0.08 * (12 + 1 + 1 / 3));
  const annualBenefits = round((i.benefits ?? 0) * 12);

  return {
    monthlyNet,
    annualNet,
    annualSavings: fgts,
    annualBenefits,
    annualTotal: round(annualNet + fgts + annualBenefits),
    lines: [
      { label: "Salário bruto", value: i.gross },
      { label: "INSS", value: -inss },
      { label: "Imposto de Renda", value: -ir },
      ...(i.benefitDeductions ? [{ label: "Descontos de benefícios", value: -i.benefitDeductions }] : []),
      { label: "Líquido mensal", value: monthlyNet },
      { label: "13º salário (líquido, estimado)", value: thirteenth },
      { label: "1/3 de férias (líquido, estimado)", value: vacationBonus },
      ...(bonusNet ? [{ label: "PLR/bônus (líquido, estimado)", value: bonusNet }] : []),
      { label: "FGTS no ano (8%, não cai na conta)", value: fgts },
    ],
  };
}

/** Simples Nacional: [limite RBT12, alíquota nominal, parcela a deduzir]. */
const ANEXO_III: [number, number, number][] = [
  [180000, 0.06, 0],
  [360000, 0.112, 9360],
  [720000, 0.135, 17640],
  [1800000, 0.16, 35640],
  [3600000, 0.21, 125640],
  [4800000, 0.33, 648000],
];
const ANEXO_V: [number, number, number][] = [
  [180000, 0.155, 0],
  [360000, 0.18, 4500],
  [720000, 0.195, 9900],
  [1800000, 0.205, 17100],
  [3600000, 0.23, 62100],
  [4800000, 0.305, 540000],
];

export function simplesEffectiveRate(rbt12: number, anexo: "III" | "V"): number {
  const table = anexo === "III" ? ANEXO_III : ANEXO_V;
  const row = table.find(([limit]) => rbt12 <= limit) ?? table[table.length - 1];
  const [, nominal, ded] = row;
  if (rbt12 <= 0) return nominal;
  return Math.max(0, (rbt12 * nominal - ded) / rbt12);
}

export interface PjInput {
  /** Valor mensal da nota fiscal. */
  invoice: number;
  /** Meses pagos por ano (12 se não houver "13º" ou recesso pago). */
  monthsPaid?: number;
  /** Pró-labore mensal. Padrão: 28% da nota, o mínimo para ficar no Anexo III (Fator R). */
  proLabore?: number;
  accountant?: number;
  /** Outros custos mensais (plano de saúde próprio, previdência, equipamento). */
  otherCosts?: number;
  /** Benefícios pagos pela contratante, se houver. */
  benefits?: number;
}

export function pjNet(i: PjInput): Result & { anexo: "III" | "V"; dasRate: number } {
  const months = i.monthsPaid ?? 12;
  const proLabore = i.proLabore ?? round(i.invoice * 0.28);
  const fatorR = i.invoice > 0 ? proLabore / i.invoice : 0;
  const anexo = fatorR >= 0.28 ? "III" : "V";
  const rbt12 = i.invoice * months;
  const dasRate = simplesEffectiveRate(rbt12, anexo);
  const das = round(i.invoice * dasRate);
  const inss = inssProLabore(proLabore);
  const ir = irrfMonthly(proLabore, inss);
  const accountant = i.accountant ?? 300;
  const other = i.otherCosts ?? 0;
  // Lucro distribuído ao sócio é isento (até R$ 50 mil por mês por empresa, sem retenção).
  const monthlyNet = round(i.invoice - das - inss - ir - accountant - other);
  const annualNet = round(monthlyNet * months);
  const annualBenefits = round((i.benefits ?? 0) * 12);
  return {
    anexo,
    dasRate,
    monthlyNet,
    annualNet,
    annualSavings: 0,
    annualBenefits,
    annualTotal: round(annualNet + annualBenefits),
    lines: [
      { label: "Nota fiscal mensal", value: i.invoice },
      { label: `Simples Nacional (Anexo ${anexo}, ${(dasRate * 100).toFixed(2)}%)`, value: -das },
      { label: `INSS sobre pró-labore de ${brl(proLabore)}`, value: -inss },
      { label: "IR sobre pró-labore", value: -ir },
      { label: "Contador", value: -accountant },
      ...(other ? [{ label: "Outros custos", value: -other }] : []),
      { label: "Líquido mensal", value: monthlyNet },
      { label: `Meses pagos no ano`, value: months },
    ],
  };
}

export interface InternInput {
  stipend: number;
  transport?: number;
  benefits?: number;
}

/** Estágio: bolsa sem INSS e sem FGTS; IR só se passar da faixa; recesso de 30 dias remunerado. */
export function internNet(i: InternInput): Result {
  const ir = irrfMonthly(i.stipend, 0);
  const monthlyNet = round(i.stipend - ir + (i.transport ?? 0));
  const annualNet = round(monthlyNet * 12);
  const annualBenefits = round((i.benefits ?? 0) * 12);
  return {
    monthlyNet,
    annualNet,
    annualSavings: 0,
    annualBenefits,
    annualTotal: round(annualNet + annualBenefits),
    lines: [
      { label: "Bolsa", value: i.stipend },
      { label: "Imposto de Renda", value: -ir },
      ...(i.transport ? [{ label: "Auxílio-transporte", value: i.transport }] : []),
      { label: "Líquido mensal", value: monthlyNet },
    ],
  };
}

/** Salário CLT bruto que dá o mesmo total anual que uma proposta PJ (busca binária). */
export function cltEquivalent(targetAnnualTotal: number, benefits = 0): number {
  let lo = 0;
  let hi = 100000;
  for (let n = 0; n < 60; n++) {
    const mid = (lo + hi) / 2;
    if (cltNet({ gross: mid, benefits }).annualTotal < targetAnnualTotal) lo = mid;
    else hi = mid;
  }
  return round(hi);
}

export function round(n: number) {
  return Math.round(n * 100) / 100;
}

export function brl(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

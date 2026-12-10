import { SALARY_FLOOR } from "./config";
import { normalize } from "./text";
import type { Job, Level, ScoredJob } from "./types";

function detectLevel(t: string, contract: string): Level {
  const c = normalize(contract);
  if (/estagi|intern/.test(t) || /estagi|internship/.test(c)) return "Estágio";
  if (/trainee/.test(t) || /trainee/.test(c)) return "Trainee";
  if (/junior|\bjr\b/.test(t)) return "Júnior";
  if (/tech lead|lider|\blead\b|staff|especialista|principal/.test(t)) return "Lead";
  if (/senior|\bsr\b/.test(t)) return "Sênior";
  if (/pleno|\bpl\b|\bmid\b/.test(t)) return "Pleno";
  return "—";
}

/**
 * Nota de 0 a 100 de aderência ao perfil (front-end com foco em e-commerce).
 * O título pesa mais; a descrição, quando existe, soma pontos menores.
 */
export function scoreJob(job: Job): ScoredJob {
  const title = normalize(job.title);
  const desc = normalize(job.description).slice(0, 8000);
  const tags: ScoredJob["tags"] = [];
  let s = 30;

  const inTitle = (r: RegExp) => r.test(title);
  const inDesc = (r: RegExp) => r.test(desc);

  const ecomPlat = /vtex|wake commerce|wake|deco\.?cx|shopify|nuvemshop|tray\b|vnda|magento|salesforce commerce/;
  if (inTitle(/vtex/)) { s += 30; tags.push({ label: "VTEX", kind: "hot" }); }
  else if (inDesc(/vtex/)) { s += 15; tags.push({ label: "Pede VTEX", kind: "hot" }); }
  if (inTitle(/wake|deco\.?cx/) || inDesc(/wake commerce|deco\.?cx/)) { s += 15; tags.push({ label: "Wake/Deco", kind: "hot" }); }
  if (inTitle(/e-?commerce|loja virtual|varejo|commerce/)) { s += 18; tags.push({ label: "E-commerce", kind: "hot" }); }
  else if (inDesc(/e-?commerce|loja virtual/) || inDesc(ecomPlat)) { s += 8; tags.push({ label: "E-commerce na descrição", kind: "info" }); }

  if (inTitle(/front|react|next|typescript|javascript|\bweb\b|\bui\b/)) { s += 18; tags.push({ label: "Front-end", kind: "info" }); }
  else if (inDesc(/react|next\.?js|typescript/)) s += 8;
  if (inTitle(/full ?stack/)) { s += 8; tags.push({ label: "Full stack", kind: "info" }); }

  if (inTitle(/android|\bios\b|flutter|kotlin|swift|mobile/)) s -= 20;
  if (inTitle(/dados|\bdata\b|\bqa\b|teste|suporte|infra|devops|\bsap\b|cobol|\bjava\b|php|python|salesforce|\bgo\b|golang|ruby|delphi/)) s -= 25;

  const level = detectLevel(title, job.contract);
  if (level === "Pleno" || level === "Sênior") s += 8;

  const nums = (job.description.match(/R\$\s?\d{1,3}(?:\.\d{3})+/g) || []).map((n) => Number(n.replace(/\D/g, "")));
  if (nums.length && !job.international) {
    const max = Math.max(...nums);
    const floor = ["Júnior", "Estágio", "Trainee"].includes(level) ? SALARY_FLOOR.junior : SALARY_FLOOR.plenoSenior;
    if (max < floor) { s -= 12; tags.push({ label: "Abaixo da pretensão", kind: "warn" }); }
  }

  // Sinais de alerta (ver aba Carreira).
  if (/taxa de inscri|pagar (uma )?taxa|investimento inicial|compra (do|de) kit|curso obrigatorio pago/.test(desc)) {
    s -= 40;
    tags.push({ label: "Possível golpe: pede pagamento", kind: "warn" });
  }
  const pj = /\bpj\b|pessoa juridica/.test(`${title} ${normalize(job.contract)} ${desc}`);
  if (pj && /horario (fixo|comercial)|exclusividade|cumprir expediente|bater ponto/.test(desc)) {
    tags.push({ label: "PJ com cara de CLT", kind: "warn" });
  }

  if (job.international) tags.push({ label: "Internacional (inglês)", kind: "warn" });
  if (/ingles fluente|ingles avancado|fluent english|advanced english/.test(desc)) {
    s -= 10;
    tags.push({ label: "Pede inglês avançado", kind: "warn" });
  }

  return { ...job, score: Math.max(0, Math.min(100, Math.round(s))), level, tags };
}

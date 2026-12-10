/**
 * Termos de busca e fontes. Edite à vontade: é aqui que o radar
 * decide o que procurar.
 */
export interface QueryGroup {
  id: string;
  label: string;
  terms: string[];
  defaultOn: boolean;
}

export const QUERY_GROUPS: QueryGroup[] = [
  { id: "vtex", label: "VTEX", terms: ["vtex"], defaultOn: true },
  { id: "ecom", label: "E-commerce", terms: ["front-end e-commerce", "desenvolvedor e-commerce"], defaultOn: true },
  { id: "front", label: "Front-end", terms: ["front-end", "frontend"], defaultOn: true },
  { id: "react", label: "React / Next.js", terms: ["react", "next.js"], defaultOn: true },
  { id: "full", label: "Full stack", terms: ["full stack"], defaultOn: true },
  { id: "est", label: "Estágio / Trainee", terms: ["estágio desenvolvimento", "trainee tecnologia"], defaultOn: true },
  { id: "lead", label: "Tech Lead", terms: ["tech lead"], defaultOn: false },
];

/** Termos em inglês usados na fonte internacional (Remotive). */
export const INTL_TERMS = ["react", "frontend", "vtex", "next.js"];

/**
 * Quadros públicos de empresas que usam Greenhouse ou Lever.
 * O "token" é o trecho do link de vagas da empresa:
 *   boards.greenhouse.io/<token>   →  { ats: "greenhouse", token: "<token>" }
 *   jobs.lever.co/<token>          →  { ats: "lever", token: "<token>" }
 * Comece vazio e adicione as empresas que você quer acompanhar.
 */
export const COMPANY_BOARDS: { ats: "greenhouse" | "lever"; token: string; name: string }[] = [];

/** Pretensão mínima usada para marcar vagas abaixo do esperado. */
export const SALARY_FLOOR = { junior: 4000, plenoSenior: 7000 };

/** Meta diária de candidaturas mostrada na régua. */
export const DAILY_GOAL = 10;

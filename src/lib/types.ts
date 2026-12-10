export type Source = "gupy" | "remotive" | "greenhouse" | "lever";

export type Level = "Estágio" | "Trainee" | "Júnior" | "Pleno" | "Sênior" | "Lead" | "—";

export type Workplace = "remoto" | "híbrido" | "presencial" | "—";

export interface Job {
  /** Chave estável: fonte + id da vaga na fonte. */
  key: string;
  source: Source;
  title: string;
  company: string;
  location: string;
  workplace: Workplace;
  /** Tipo de contrato como a fonte informa (CLT, PJ, Estágio…). */
  contract: string;
  publishedAt: string | null;
  url: string;
  /** Texto puro da descrição (pode vir vazio). */
  description: string;
  international: boolean;
  /** Termo de busca que trouxe a vaga. */
  query: string;
}

export interface ScoredJob extends Job {
  score: number;
  level: Level;
  tags: { label: string; kind: "hot" | "warn" | "info" }[];
}

export type Status = "nova" | "salva" | "aplicada" | "entrevista" | "descartada";

export interface AiPrep {
  nota: number;
  veredito: string;
  cv: "PT" | "EN" | "ES";
  destacar: string[];
  palavras_chave: string[];
  mensagem: string;
  alertas: string[];
}

export interface TrackRecord {
  job: ScoredJob;
  status: Status;
  appliedAt?: string;
  updatedAt: number;
  notes?: string;
  ai?: AiPrep;
}

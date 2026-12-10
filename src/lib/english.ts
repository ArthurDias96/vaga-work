/**
 * Catálogo curado de cursos gratuitos de inglês, em ordem de estudo.
 * Não existe API que liste cursos gratuitos de forma confiável, então a lista é mantida aqui.
 * Para adicionar um curso, inclua um item em COURSES.
 */
export type Phase = 1 | 2 | 3;

export interface Course {
  id: string;
  phase: Phase;
  title: string;
  provider: string;
  level: string;
  focus: string;
  /** O que é de graça e o que não é. */
  free: string;
  effort?: string;
  why: string;
  url: string;
}

export const PHASES: Record<Phase, { title: string; goal: string }> = {
  1: { title: "Fase 1 · Sair do A2", goal: "Medir o nível e firmar a base com vocabulário de dev." },
  2: { title: "Fase 2 · Chegar ao B1", goal: "Inglês de trabalho: reuniões, currículo e entrevista." },
  3: { title: "Fase 3 · Rumo ao B2", goal: "Inglês técnico de TI e um certificado para o LinkedIn." },
};

export const COURSES: Course[] = [
  {
    id: "efset",
    phase: 1,
    title: "EF SET: teste de nível",
    provider: "EF Education First",
    level: "A1 a C2",
    focus: "Diagnóstico de leitura e audição",
    free: "Grátis, com certificado para o LinkedIn",
    effort: "50 min",
    why: "Faça agora para ter o ponto de partida e refaça a cada 2 ou 3 meses para medir a evolução.",
    url: "https://www.efset.org/",
  },
  {
    id: "fcc-a2",
    phase: 1,
    title: "A2 English for Developers",
    provider: "freeCodeCamp",
    level: "A2",
    focus: "Inglês do dia a dia de um dev: apresentações, stand-up, código, ferramentas",
    free: "Curso e certificação verificada grátis (prova em app para computador)",
    why: "É exatamente o seu nível e usa vocabulário de desenvolvimento. O certificado vai direto no currículo.",
    url: "https://www.freecodecamp.org/learn/a2-english-for-developers/",
  },
  {
    id: "bbc",
    phase: 1,
    title: "6 Minute English e outros",
    provider: "BBC Learning English",
    level: "A2 a B2",
    focus: "Audição curta com transcrição",
    free: "Grátis",
    effort: "6 min por episódio",
    why: "Um episódio por dia treina o ouvido. Ouça uma vez sem texto e outra lendo a transcrição.",
    url: "https://www.bbc.co.uk/learningenglish/",
  },
  {
    id: "usalearns",
    phase: 1,
    title: "2nd English Course",
    provider: "USA Learns",
    level: "Intermediário inicial",
    focus: "Vídeos com situações reais, gramática e pronúncia",
    free: "Grátis",
    why: "Bom complemento em vídeo para a gramática que o curso de dev não aprofunda.",
    url: "https://www.usalearns.org/free-online-english-courses",
  },
  {
    id: "fcc-b1",
    phase: 2,
    title: "B1 English for Developers",
    provider: "freeCodeCamp",
    level: "B1",
    focus: "Gramática mais complexa e temas de trabalho",
    free: "Curso e certificação verificada grátis",
    why: "Continuação direta do A2, com conversas de trabalho em time.",
    url: "https://www.freecodecamp.org/learn/b1-english-for-developers/",
  },
  {
    id: "coursera-career",
    phase: 2,
    title: "English for Career Development",
    provider: "University of Pennsylvania · Coursera",
    level: "B1",
    focus: "Currículo, cover letter, networking e entrevista em inglês",
    free: "Assistir é grátis; o certificado é pago (dá para pedir auxílio financeiro)",
    effort: "cerca de 4 semanas, 10 h por semana",
    why: "Foca no que você vai precisar em vaga internacional: currículo em inglês e entrevista.",
    url: "https://www.coursera.org/learn/careerdevelopment",
  },
  {
    id: "cisco-it1",
    phase: 3,
    title: "English for IT 1",
    provider: "Cisco Networking Academy",
    level: "B1 → B2",
    focus: "Inglês técnico de TI: leitura, vocabulário e audição",
    free: "Grátis, com selo digital",
    effort: "40 a 50 h",
    why: "Pede B1 como pré-requisito. Comece quando terminar a Fase 2.",
    url: "https://www.netacad.com/",
  },
  {
    id: "cisco-it2",
    phase: 3,
    title: "English for IT 2",
    provider: "Cisco Networking Academy",
    level: "B2",
    focus: "Continuação do English for IT 1",
    free: "Grátis, com selo digital",
    effort: "40 a 50 h",
    why: "Os dois cursos juntos preparam para o exame English for IT B2.",
    url: "https://www.netacad.com/",
  },
];

/** Frases de entrevista para treinar em voz alta, escritas a partir do seu perfil. */
export const INTERVIEW_PHRASES: { pt: string; en: string }[] = [
  { pt: "Fale sobre você.", en: "I'm a front-end developer with about four years of experience, mostly in large e-commerce projects with React, Next.js and TypeScript." },
  { pt: "Com quais plataformas você trabalhou?", en: "I've worked with VTEX IO, VTEX CMS, Wake Commerce and Deco.cx. I'm a certified VTEX IO developer." },
  { pt: "Conte um resultado que você entregou.", en: "On one project, I reduced the loading time of critical pages by about thirty percent." },
  { pt: "Como você trabalha em time?", en: "I use pull requests and code reviews every day, and I like to discuss technical decisions with the team." },
  { pt: "Por que você quer essa vaga?", en: "I want to keep growing in e-commerce, where performance has a direct impact on sales." },
  { pt: "Pedir para repetir.", en: "Sorry, could you repeat that, please? / Could you speak a little more slowly?" },
  { pt: "Ganhar tempo para pensar.", en: "That's a good question. Let me think for a second." },
  { pt: "Sobre o seu inglês.", en: "I am still improving my English, and I study every day." },
];

export const DAILY_MINUTES_GOAL = 30;

/** Trilha de estudo para chegar a Sênior em front-end e-commerce, só com material gratuito. */
export interface Topic {
  id: string;
  group: "Base sólida" | "Qualidade" | "Arquitetura" | "Diferenciais";
  title: string;
  why: string;
  /** Nome da tecnologia no Painel, para mostrar a demanda do mercado. */
  skill?: string;
  resources: { label: string; url: string }[];
}

export const TOPICS: Topic[] = [
  {
    id: "perf", group: "Base sólida", title: "Performance web e Core Web Vitals", skill: "Web Vitals / performance",
    why: "Em e-commerce, velocidade vira venda. É o assunto que mais diferencia um pleno de um sênior em loja grande.",
    resources: [
      { label: "web.dev · Learn Performance", url: "https://web.dev/learn/performance" },
      { label: "web.dev · Web Vitals", url: "https://web.dev/articles/vitals" },
    ],
  },
  {
    id: "react", group: "Base sólida", title: "React a fundo (render, estado, efeitos)", skill: "React",
    why: "Entender quando e por que o React re-renderiza é pergunta certa em entrevista técnica.",
    resources: [
      { label: "react.dev · Learn", url: "https://react.dev/learn" },
      { label: "react.dev · You Might Not Need an Effect", url: "https://react.dev/learn/you-might-not-need-an-effect" },
    ],
  },
  {
    id: "next", group: "Base sólida", title: "Next.js App Router e Server Components", skill: "Next.js",
    why: "Padrão atual de projetos novos, inclusive headless commerce.",
    resources: [{ label: "nextjs.org · Learn", url: "https://nextjs.org/learn" }],
  },
  {
    id: "ts", group: "Base sólida", title: "TypeScript além do básico", skill: "TypeScript",
    why: "Generics, narrowing e tipos utilitários aparecem em code review e em teste técnico.",
    resources: [{ label: "TypeScript Handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html" }],
  },
  {
    id: "css", group: "Base sólida", title: "CSS moderno (grid, container queries, cascade layers)", skill: "Sass/SCSS",
    why: "Resolver layout sem gambiarra e manter o legado sob controle.",
    resources: [{ label: "web.dev · Learn CSS", url: "https://web.dev/learn/css" }],
  },
  {
    id: "test", group: "Qualidade", title: "Testes: unitário, componente e E2E", skill: "Testes (Jest/Vitest)",
    why: "Costuma ser a maior lacuna de quem vem de agência. Vagas sênior quase sempre pedem.",
    resources: [
      { label: "Vitest · Guia", url: "https://vitest.dev/guide/" },
      { label: "Testing Library · Docs", url: "https://testing-library.com/docs/" },
      { label: "Playwright · Intro", url: "https://playwright.dev/docs/intro" },
    ],
  },
  {
    id: "a11y", group: "Qualidade", title: "Acessibilidade (WCAG na prática)", skill: "Acessibilidade",
    why: "Exigência legal crescente em lojas e um ótimo assunto para se destacar.",
    resources: [
      { label: "web.dev · Learn Accessibility", url: "https://web.dev/learn/accessibility" },
      { label: "MDN · Accessibility", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility" },
    ],
  },
  {
    id: "git", group: "Qualidade", title: "Git avançado (rebase, bisect, fluxo de times)", skill: "Git",
    why: "Tech lead resolve conflito, organiza branch e revisa PR com segurança.",
    resources: [{ label: "Pro Git (em português)", url: "https://git-scm.com/book/pt-br/v2" }],
  },
  {
    id: "patterns", group: "Arquitetura", title: "Padrões de front-end e design de sistemas", skill: "Design System",
    why: "Entrevista sênior pede para desenhar a arquitetura de uma PDP, carrinho ou busca.",
    resources: [{ label: "patterns.dev", url: "https://www.patterns.dev/" }],
  },
  {
    id: "vtex", group: "Arquitetura", title: "VTEX IO e headless commerce", skill: "VTEX",
    why: "Seu diferencial mais raro. Vale aprofundar em apps, GraphQL e integrações.",
    resources: [{ label: "VTEX Developer Portal", url: "https://developers.vtex.com/" }],
  },
  {
    id: "aws", group: "Diferenciais", title: "Cloud básica (AWS)", skill: "AWS",
    why: "Aparece como diferencial em vagas full stack e internacionais.",
    resources: [{ label: "AWS Skill Builder (cursos gratuitos)", url: "https://skillbuilder.aws/" }],
  },
  {
    id: "english", group: "Diferenciais", title: "Inglês técnico", skill: "Inglês",
    why: "Abre as vagas em dólar. O plano completo está na aba Inglês.",
    resources: [{ label: "Abrir a aba Inglês", url: "/ingles" }],
  },
];

/** Feeds oficiais lidos pelo servidor. */
export const FEEDS = [
  { id: "react", name: "React", url: "https://react.dev/rss.xml" },
  { id: "next", name: "Next.js", url: "https://nextjs.org/feed.xml" },
  { id: "webdev", name: "web.dev", url: "https://web.dev/static/blog/feed.xml" },
  { id: "chrome", name: "Chrome for Developers", url: "https://developer.chrome.com/static/blog/feed.xml" },
  { id: "mdn", name: "MDN Blog", url: "https://developer.mozilla.org/en-US/blog/rss.xml" },
  { id: "smashing", name: "Smashing Magazine", url: "https://www.smashingmagazine.com/feed/" },
];

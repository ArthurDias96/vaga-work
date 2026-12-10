/**
 * Valores iniciais. Ficam só no seu navegador depois que você edita em Configurações.
 * Dados de contato começam vazios de propósito: não vão para o repositório.
 */
export const DEFAULT_PROFILE = `Desenvolvedor Front-End Pleno / Full Stack, cerca de 4 anos de experiência.
Foco: e-commerce de médio e grande porte. Aceita São Paulo presencial, híbrido ou remoto.
Stack: React, Next.js, TypeScript, JavaScript (ES6+), Node.js, C#/.NET, HTML5, CSS3, Sass, Tailwind CSS, GraphQL, REST.
E-commerce: VTEX IO (certificado VTEX IO Developer), VTEX CMS, Wake Commerce (Storefront SSR, Scriban), Deco.cx, Shopify, Nuvemshop, Tray.
Qualidade: Core Web Vitals, SEO técnico, acessibilidade (WCAG), componentização, code review, CI/CD.
Experiência:
- Grupo Oásis (2026–atual): lojas Wake Commerce para vários clientes do varejo.
- ADF Soluções Digital (fundador, 2025–atual): sites, lojas e SaaS com React, Next.js e TypeScript.
- FIFA Friends (2025–atual): plataforma full stack com C#/.NET, ASP.NET Core, PostgreSQL, React e infraestrutura em nuvem.
- Rede Autoestima-se (2024–2026): plataforma em Next.js e TypeScript.
- Benova (2024): React e TypeScript em lojas Wake Commerce e VTEX IO (PDP, vitrines, checkout).
- M3 E-commerce (2022–2023): lojas VTEX CMS e VTEX IO para a América Latina.
Formação: Análise e Desenvolvimento de Sistemas (em andamento, conclusão 2027).
Idiomas: português nativo, inglês básico (A2), espanhol básico.
Pretensão: júnior a partir de R$ 4.000; pleno/sênior acima de R$ 7.000.`;

export interface KitItem { label: string; value: string }

export const DEFAULT_KIT: KitItem[] = [
  { label: "Nome", value: "Arthur Fernando Dias" },
  { label: "E-mail", value: "" },
  { label: "Telefone", value: "" },
  { label: "LinkedIn", value: "" },
  { label: "Portfólio / GitHub", value: "" },
  { label: "Pretensão (pleno/sênior)", value: "A partir de R$ 7.000 (CLT), negociável conforme benefícios" },
  { label: "Pretensão (júnior/estágio)", value: "A partir de R$ 4.000" },
  { label: "Disponibilidade", value: "Imediata. Remoto, híbrido ou presencial em São Paulo (disponível para mudança)." },
  {
    label: "Resumo curto",
    value:
      "Desenvolvedor Front-End com cerca de 4 anos em e-commerce de médio e grande porte (VTEX IO com certificação, VTEX CMS, Wake Commerce e Deco.cx), com React, Next.js e TypeScript. Atuo do layout ao deploy, com foco em performance (Core Web Vitals), acessibilidade e fluxos de compra.",
  },
  {
    label: "Por que essa vaga?",
    value:
      "Meu foco é e-commerce: já trabalhei em vitrines, PDP, checkout e conta do cliente em lojas de grande porte. Quero levar essa experiência para um time onde performance e conversão sejam prioridade.",
  },
  {
    label: "Pitch em inglês",
    value:
      "Front-end developer with about 4 years in large e-commerce projects (certified VTEX IO developer, Wake Commerce, Deco.cx) using React, Next.js and TypeScript. Focused on performance, accessibility and checkout flows.",
  },
];

export const EXTERNAL_SOURCES = [
  { label: "LinkedIn: front-end VTEX (últimas 24h)", url: "https://www.linkedin.com/jobs/search/?keywords=front-end%20vtex&location=Brasil&f_TPR=r86400" },
  { label: "LinkedIn: react e-commerce (últimas 24h)", url: "https://www.linkedin.com/jobs/search/?keywords=react%20e-commerce&location=Brasil&f_TPR=r86400" },
  { label: "Indeed: front-end remoto", url: "https://br.indeed.com/jobs?q=front-end&l=remoto&fromage=3" },
  { label: "Programathor: front-end", url: "https://programathor.com.br/jobs-front-end" },
  { label: "GeekHunter: vagas", url: "https://www.geekhunter.com.br/vagas" },
];

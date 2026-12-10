# vaga-work · Radar de vagas

Painel pessoal para encontrar vagas de **front-end com foco em e-commerce** (VTEX, Wake, Deco, React/Next.js), dar uma nota de aderência ao perfil e controlar cada candidatura até a entrevista.

O app **não se candidata sozinho**. Ele junta as vagas num lugar só, ordena pelas que mais combinam e deixa tudo pronto (link, respostas, mensagem) para você aplicar em 2 a 3 minutos por vaga. Bots de candidatura violam os termos do LinkedIn e da Gupy e podem bloquear sua conta.

## Modo aplicar

O botão **Modo aplicar** abre uma fila com uma vaga por vez: primeiro as salvas, depois as novas, sempre da maior nota para a menor, respeitando os filtros da lista.

1. **Abrir a vaga** (`O`): abre o anúncio original em outra aba.
2. Preencha com o **kit** (toque para copiar) e a **mensagem da IA**, que fica pronta sozinha. Com a IA ligada, a próxima vaga já é preparada enquanto você aplica a atual.
3. **Apliquei** (`A`), **Salvar** (`S`), **Pular** (`P`) ou **Descartar** (`D`) passa para a próxima. `Esc` sai.

## Aba Inglês

Em `/ingles`: plano em três fases (A2 → B1 → B2) só com cursos gratuitos, status de cada curso, registro de minutos estudados por dia com sequência de dias, e frases de entrevista para ouvir e repetir. Para mudar a lista de cursos, edite `src/lib/english.ts`.

## Fontes

| Fonte | Como | Precisa de chave? |
|---|---|---|
| **Gupy** | API pública do portal (`portal.gupy.io/api/job-search/jobs`), com a página de busca como plano B | Não |
| **Comunidades no GitHub** | Issues de `frontendbr/vagas` e `react-brasil/vagas` (últimos 45 dias) | Não (`GITHUB_TOKEN` opcional aumenta o limite) |
| **LinkedIn, Indeed, Glassdoor, Catho** | Google Jobs via [SerpApi](https://serpapi.com) | Sim, `SERPAPI_KEY` |
| **Remotive** | API pública, vagas remotas internacionais | Não |
| **Greenhouse / Lever** | Quadros públicos por empresa, configurados em `src/lib/config.ts` | Não |

LinkedIn e Indeed não têm API aberta. Raspar esses sites ou usar robô logado viola os termos deles e pode bloquear sua conta, então o app passa pelo Google Jobs, que lista as vagas publicadas lá e devolve o link original para você aplicar.

## Rodando

```bash
npm install
cp .env.example .env.local   # opcional: IA e senha
npm run dev                   # http://localhost:3000
```

### Variáveis (opcionais)

- `ANTHROPIC_API_KEY`: liga o botão **Analisar com IA** (nota, qual CV usar, palavras-chave e mensagem para o recrutador).
- `ANTHROPIC_MODEL`: padrão `claude-sonnet-5-5`.
- `SERPAPI_KEY`: liga LinkedIn, Indeed, Glassdoor e Catho. Cada termo buscado gasta 1 crédito; o resultado fica em cache por 12 horas.
- `GITHUB_TOKEN`: opcional, aumenta o limite de 60 chamadas/hora da API do GitHub.
- `APP_PASSWORD`: protege as rotas `/api` quando o app estiver publicado. Coloque o mesmo valor em **Configurações** dentro do app.

## Publicando na Vercel

1. Importe o repositório em vercel.com.
2. Em *Settings → Environment Variables*, defina `APP_PASSWORD` (e `ANTHROPIC_API_KEY`, se quiser a IA).
3. Deploy. Sem `APP_PASSWORD`, qualquer pessoa com o link pode usar suas rotas e gastar sua chave da IA.

## Onde ficam os dados

Candidaturas, perfil e kit ficam no **localStorage do navegador**. Nada pessoal vai para o repositório: e-mail, telefone e LinkedIn começam vazios e você preenche em **Configurações**. Para trocar de computador, use **Configurações → Copiar backup / Importar backup**.

## Estrutura

```
src/
  app/
    api/jobs/route.ts    busca nas fontes, remove duplicadas e dá nota
    api/prep/route.ts    análise com IA (opcional)
    page.tsx, layout.tsx, globals.css
  components/            Radar, JobCard, Kit, Settings, Meter
  lib/
    config.ts            termos de busca, empresas, pretensão e meta diária
    score.ts             regra da nota de aderência
    sources/             gupy, github, googleJobs (SerpApi), remotive, greenhouse/lever
```

Para ajustar o que o radar procura ou como ele dá nota, edite `src/lib/config.ts` e `src/lib/score.ts`.

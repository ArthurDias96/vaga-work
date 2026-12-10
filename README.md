# vaga-work · Radar de vagas

Painel pessoal para encontrar vagas de **front-end com foco em e-commerce** (VTEX, Wake, Deco, React/Next.js), dar uma nota de aderência ao perfil e controlar cada candidatura até a entrevista.

O app **não se candidata sozinho**. Ele junta as vagas num lugar só, ordena pelas que mais combinam e deixa tudo pronto (link, respostas, mensagem) para você aplicar em 2 a 3 minutos por vaga. Bots de candidatura violam os termos do LinkedIn e da Gupy e podem bloquear sua conta.

## Fontes

| Fonte | Como | Observação |
|---|---|---|
| **Gupy** | API pública do portal (`portal.api.gupy.io`) | Sem login. Principal fonte de vagas no Brasil. |
| **Remotive** | API pública | Vagas remotas internacionais. Cache de 6 h, como os termos da Remotive pedem. |
| **Greenhouse / Lever** | Quadros públicos por empresa | Configure as empresas em `src/lib/config.ts` (`COMPANY_BOARDS`). |
| LinkedIn, Indeed, Programathor, GeekHunter | Links já filtrados | Sem API aberta: aplique por lá e registre no app. |

## Rodando

```bash
npm install
cp .env.example .env.local   # opcional: IA e senha
npm run dev                   # http://localhost:3000
```

### Variáveis (opcionais)

- `ANTHROPIC_API_KEY`: liga o botão **Analisar com IA** (nota, qual CV usar, palavras-chave e mensagem para o recrutador).
- `ANTHROPIC_MODEL`: padrão `claude-sonnet-5-5`.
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
    sources/             gupy, remotive, greenhouse/lever
```

Para ajustar o que o radar procura ou como ele dá nota, edite `src/lib/config.ts` e `src/lib/score.ts`.

/** Conteúdo da aba Carreira. Texto informativo, não substitui orientação jurídica ou contábil. */

export const CONTRACTS = [
  {
    id: "clt",
    title: "CLT (carteira assinada)",
    summary: "Vínculo de emprego com todos os direitos da CLT.",
    rights: ["13º salário", "Férias de 30 dias + 1/3", "FGTS de 8% ao mês", "INSS e aposentadoria", "Seguro-desemprego", "Aviso prévio e multa de 40% do FGTS na demissão sem justa causa"],
    watch: ["O líquido é menor que o bruto (INSS e IR saem na folha)", "Compare o pacote: VR/VA, plano de saúde, PLR, auxílio home office"],
  },
  {
    id: "pj",
    title: "PJ (você emite nota pela sua empresa)",
    summary: "Contrato entre empresas. Mais dinheiro na mão, menos proteção.",
    rights: ["O que estiver no contrato: valor, prazo, recesso, reajuste e aviso de rescisão"],
    watch: [
      "Sem 13º, férias pagas, FGTS ou seguro-desemprego, a não ser que o contrato preveja",
      "Dev de software não pode ser MEI: precisa de ME no Simples Nacional",
      "Com pró-labore de pelo menos 28% do faturamento (Fator R), o imposto cai de 15,5% para 6% na primeira faixa",
      "Reserve para contador, plano de saúde e a sua própria reserva de emergência",
    ],
  },
  {
    id: "estagio",
    title: "Estágio (Lei 11.788/2008)",
    summary: "Para quem está matriculado em curso. Você cursa ADS até 2027, então pode.",
    rights: ["Bolsa e auxílio-transporte (obrigatórios no estágio não obrigatório)", "Recesso de 30 dias remunerado a cada ano", "Seguro contra acidentes pessoais", "Jornada de até 6 h por dia e 30 h por semana (ensino superior)"],
    watch: ["Duração máxima de 2 anos na mesma empresa", "Sem FGTS, 13º ou INSS descontado da bolsa", "O estágio precisa ter relação com o curso e um supervisor"],
  },
  {
    id: "trainee",
    title: "Trainee",
    summary: "Programa para recém-formados ou formandos, normalmente CLT.",
    rights: ["Mesmos direitos da CLT"],
    watch: ["Processo seletivo longo (testes, dinâmicas, painel)", "Costuma exigir formatura em até 2 ou 3 anos"],
  },
  {
    id: "temp",
    title: "Temporário e prazo determinado",
    summary: "CLT com data para acabar.",
    rights: ["Direitos da CLT proporcionais ao período"],
    watch: ["Confira se há chance real de efetivação", "Pergunte o prazo antes de aceitar"],
  },
];

export const RED_FLAGS = [
  { title: "PJ com cara de CLT", detail: "Horário fixo, chefe direto, exclusividade e salário fixo mensal são características de emprego (art. 3º da CLT). Se for assim, negocie um valor maior para compensar os direitos que você abre mão, ou peça CLT." },
  { title: "Pedem dinheiro para participar", detail: "Taxa de inscrição, curso obrigatório pago, compra de kit ou 'investimento inicial'. Empresa séria não cobra para contratar. É golpe." },
  { title: "Banco de talentos", detail: "Não é uma vaga aberta: é cadastro para o futuro. O radar já esconde essas da Gupy." },
  { title: "Salário muito acima do mercado sem explicação", detail: "Desconfie de vaga que promete muito para pouca exigência, principalmente com contato só por WhatsApp ou e-mail gratuito." },
  { title: "Pedido de documentos cedo demais", detail: "CPF, RG, dados bancários ou selfie com documento antes de entrevista e proposta formal. Só envie depois da proposta por escrito." },
  { title: "Teste técnico gigante", detail: "Projeto que leva dias, sem pagamento, e parece trabalho de verdade para o cliente deles. Teste razoável leva de 2 a 6 horas." },
];

export const NEGOTIATION_TIPS = [
  "Peça a proposta por escrito: valor, regime, benefícios, data de início e modelo de trabalho.",
  "Compare sempre o total anual, não o valor do mês. É isso que o comparador acima faz.",
  "Para trocar CLT por PJ, use o 'equivalente CLT' do comparador e peça uma margem a mais: no PJ você perde seguro-desemprego, multa do FGTS e aviso prévio, e paga o próprio plano de saúde.",
  "Se a empresa não sobe o salário, negocie o resto: bônus de contratação, home office, auxílio, data de revisão em 6 meses.",
  "Tenha a sua pretensão mínima definida antes da entrevista e não seja o primeiro a dizer um número se puder evitar.",
];

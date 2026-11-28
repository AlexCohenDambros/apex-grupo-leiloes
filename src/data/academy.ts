/**
 * Conteúdo do curso Apex Academy Leilões de Imóveis, tirado de Escopo_Apex_Academy_Leiloes.pdf
 * (novembro de 2026). Preços são as faixas do briefing: o valor final sai no lançamento.
 */

export type PlanId = 'essencial' | 'professional' | 'mastermind'

export const ACADEMY = {
  modules: 26,
  lessons: 248,
  hours: '~47h',
  stages: 5,
} as const

export const STAGES = [
  { n: 1, title: 'Fundamentos dos leilões imobiliários', modules: 'Módulo 1', lessons: 10, plans: ['essencial', 'professional', 'mastermind'] },
  { n: 2, title: 'Prospecção e análise de oportunidades', modules: 'Módulos 2 a 10', lessons: 91, plans: ['essencial', 'professional', 'mastermind'] },
  { n: 3, title: 'Aquisição e arrematação', modules: 'Módulos 11 a 14', lessons: 44, plans: ['essencial', 'professional', 'mastermind'] },
  { n: 4, title: 'Valorização e monetização dos imóveis', modules: 'Módulos 15 a 17', lessons: 35, plans: ['professional', 'mastermind'] },
  { n: 5, title: 'Estratégias avançadas e profissionalização', modules: 'Módulos 18 a 26', lessons: 68, plans: ['mastermind'], bonus: true },
] as const satisfies readonly { n: number; title: string; modules: string; lessons: number; plans: readonly PlanId[]; bonus?: boolean }[]

/** Onde quem começa costuma travar, e o que o curso entrega para cada ponto. */
export const PAIN_POINTS = [
  {
    problem: 'Oportunidades espalhadas',
    detail: 'Dezenas de sites de leiloeiros, tribunais e bancos.',
    answer: 'Rotina de busca e a ferramenta Apex Leilões.',
  },
  {
    problem: 'Documentos técnicos',
    detail: 'Edital, matrícula e processo usam linguagem jurídica.',
    answer: 'Leitura guiada e checklist jurídico antes do lance.',
  },
  {
    problem: 'Riscos reais',
    detail: 'Imóvel ocupado, dívidas e anulação da arrematação.',
    answer: 'Custo total, lance máximo e plano de saída definidos antes.',
  },
] as const

export const OBJECTIVES = [
  'Entender o mercado, as modalidades e o ciclo completo do investimento',
  'Ler e interpretar edital, matrícula e processo judicial',
  'Calcular a viabilidade e o lance máximo com segurança',
  'Conduzir o pós-arrematação e a desocupação dentro da lei',
] as const

export interface PlanFeature {
  label: string
  plans: readonly PlanId[]
  /** Linha da ferramenta: ganha destaque nos cards. */
  tool?: boolean
  note?: Partial<Record<PlanId, string>>
}

export const PLAN_FEATURES: readonly PlanFeature[] = [
  {
    label: 'Etapas 1 a 3: fundamentos, prospecção e arrematação',
    plans: ['essencial', 'professional', 'mastermind'],
    note: { essencial: 'Etapa 3 só em videoaulas' },
  },
  { label: 'Etapa 4: valorização e monetização', plans: ['professional', 'mastermind'] },
  { label: 'Planilhas, documentos e estudos de caso', plans: ['professional', 'mastermind'] },
  { label: 'Ferramenta Apex Leilões, com código único', plans: ['professional', 'mastermind'], tool: true },
  { label: 'Etapa 5 bônus: estratégias avançadas', plans: ['mastermind'] },
  { label: 'Kit com 12 materiais e ferramentas bônus', plans: ['mastermind'] },
  { label: 'Mentorias em grupo e análises com o time', plans: ['mastermind'] },
  { label: 'Encontros ao vivo e comunidade de investidores', plans: ['mastermind'] },
]

export interface AcademyPlan {
  id: PlanId
  tier: string
  name: string
  price: string
  pitch: string
  modules: number
  lessons: number
  hours: string
  includesTool: boolean
  /** Página de venda do plano. null até a plataforma (Kiwify ou Hotmart) ser escolhida. */
  salesUrl: string | null
}

export const PLANS: readonly AcademyPlan[] = [
  {
    id: 'essencial',
    tier: 'Entrada',
    name: 'Leilões Essencial',
    price: 'R$ 199 – 299',
    pitch: 'Para conhecer o mercado, da introdução à arrematação.',
    modules: 14,
    lessons: 145,
    hours: '~25h',
    includesTool: false,
    salesUrl: null,
  },
  {
    id: 'professional',
    tier: 'Principal',
    name: 'Leilões Professional',
    price: 'R$ 699 – 999',
    pitch: 'Para começar a operar, da busca do imóvel à revenda.',
    modules: 17,
    lessons: 180,
    hours: '~31h',
    includesTool: true,
    salesUrl: null,
  },
  {
    id: 'mastermind',
    tier: 'Premium',
    name: 'Leilões Mastermind',
    price: 'R$ 2.999 – 4.999',
    pitch: 'Para escalar com acompanhamento direto do time Apex Academy.',
    modules: 26,
    lessons: 248,
    hours: '~47h',
    includesTool: true,
    salesUrl: null,
  },
]

export const ACCESS_STEPS = [
  {
    title: 'Compre o Professional ou o Mastermind',
    text: 'Os dois planos incluem o acesso ao Apex Leilões. O Essencial não inclui.',
  },
  {
    title: 'Receba seu código único',
    text: 'Ele chega por e-mail assim que a compra é aprovada e fica na área de membros do curso.',
  },
  {
    title: 'Crie a conta e informe o código',
    text: 'O código é usado uma única vez, na criação da conta, e o acesso é liberado na hora.',
  },
] as const

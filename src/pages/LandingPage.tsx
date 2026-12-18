import { Link } from 'react-router'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Check,
  FileText,
  KeyRound,
  Lock,
  Minus,
  Percent,
  Search,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { Screen } from '@/components/layout/Screen'
import { LotCard } from '@/components/lot/LotCard'
import { repository } from '@/data/repository'
import { useQuery } from '@/lib/useQuery'
import { LotGridSkeleton } from '@/components/lot/LotGridSkeleton'
import { ACADEMY, ACCESS_STEPS, PAIN_POINTS, PLAN_FEATURES, PLANS, STAGES, type PlanId } from '@/data/academy'
import { formatTime } from '@/lib/format'
import { useNow } from '@/lib/useNow'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { publicSrcSet, publicUrl } from '@/lib/basePath'
import { useAuth } from '@/auth/context'

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Search, title: 'Uma busca para todas as fontes', text: 'Caixa e leiloeiros do Paraná, lidos todos os dias e reunidos numa lista só.' },
  { icon: Calculator, title: 'Preço da praça vigente', text: 'O lance atual ou o mínimo da praça que vale hoje, nunca o valor de uma praça que já passou.' },
  { icon: Percent, title: 'Desconto com a mesma regra', text: '1 − preço ÷ avaliação para todo imóvel. Um desconto de 40% aparece como 40%.' },
  { icon: TriangleAlert, title: 'Riscos marcados no card', text: 'Ocupado, parte ideal e direitos do executado aparecem antes de você abrir o edital.' },
  { icon: FileText, title: 'Edital e matrícula à mão', text: 'Os documentos de cada lote ficam reunidos no resumo do imóvel.' },
  { icon: ArrowUpRight, title: 'Direto ao lote no leiloeiro', text: 'Um clique leva à página do lote no site oficial, onde o lance acontece.' },
]

const PLAN_LETTER: Record<PlanId, string> = { essencial: 'E', professional: 'P', mastermind: 'M' }
const PLAN_SHORT: Record<PlanId, string> = { essencial: 'Essencial', professional: 'Professional', mastermind: 'Mastermind' }

const h2 = 'text-[clamp(28px,3.4vw,44px)] leading-tight font-medium tracking-[-0.015em]'

/** Página inicial de quem ainda não entrou: o que é a ferramenta, exemplos, o curso e como liberar o acesso. */
export default function LandingPage() {
  useDocumentTitle('')
  const { status } = useAuth()
  const now = useNow()
  // Funções liberadas para visitantes: só números agregados e 3 exemplos sem link do lote.
  const { data: stats } = useQuery('public-stats', (signal) => repository.getStats(signal), { ttlMs: 120_000 })
  const { data: examples } = useQuery('showcase', (signal) => repository.getShowcase(3, signal), { ttlMs: 120_000 })
  const pending = status === 'pending'
  const primaryCta = pending
    ? { to: '/ativar', label: 'Ativar minha conta' }
    : { to: '/cadastro', label: 'Criar conta com meu código' }

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative isolate flex min-h-svh flex-col overflow-hidden pt-[calc(var(--nav-h)+48px)] pb-6 lg:pt-[calc(var(--nav-h)+72px)] lg:pb-10">
        <img
          className="hero-photo absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center]"
          src={publicUrl('/img/photo-f193940391.jpg')}
          srcSet={publicSrcSet('/img/photo-f193940391-960.jpg 960w, /img/photo-f193940391-1280.jpg 1280w, /img/photo-f193940391.jpg 1920w')}
          sizes="100vw"
          width={1920}
          height={1208}
          alt=""
          fetchPriority="high"
          decoding="async"
        />
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              'linear-gradient(90deg, rgb(5 5 5 / 0.95) 0%, rgb(5 5 5 / 0.84) 40%, rgb(5 5 5 / 0.38) 74%, rgb(5 5 5 / 0.28) 100%), linear-gradient(180deg, rgb(5 5 5 / 0.55) 0%, transparent 30%, transparent 62%, rgb(5 5 5 / 0.96) 100%)',
          }}
        />
        <svg className="pointer-events-none absolute top-[var(--nav-h)] right-0 -z-10 hidden h-48 w-48 md:block" viewBox="0 0 192 192" aria-hidden="true">
          <path d="M40 0 192 152M96 0l96 96" stroke="#e1bc6d" strokeOpacity="0.45" strokeWidth="1" />
        </svg>

        <div className="wrap flex flex-1 flex-col">
          <div data-enter className="max-w-[700px]">
            <p className="inline-flex items-center gap-2 rounded-full border border-gold-deep/60 bg-apex-black/60 px-3.5 py-1.5 text-[13px] font-medium text-gold backdrop-blur-sm">
              <KeyRound size={14} aria-hidden="true" />
              Exclusivo para alunos Apex Academy
            </p>
            <h1 className="mt-6 text-[clamp(36px,5.2vw,66px)] leading-[1.06] font-medium tracking-[-0.02em]">
              Imóveis em leilão no Paraná, <span className="text-gold-gradient">numa busca só</span>
            </h1>
            <p className="mt-6 max-w-[600px] text-[17px] leading-relaxed text-ivory/85 lg:text-[18px]">
              O Apex Leilões reúne a lista da Caixa e os sites dos leiloeiros do PR, mostra o preço da praça vigente e marca
              os riscos de cada imóvel. É a ferramenta dos planos Leilões Professional e Leilões Mastermind.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link to={primaryCta.to} className="btn btn-primary btn-lg">
                {primaryCta.label}
                <ArrowRight size={18} className="arrow" aria-hidden="true" />
              </Link>
              {!pending && (
                <Link to="/entrar" className="btn btn-secondary btn-lg bg-apex-black/40 backdrop-blur-sm">
                  Já tenho conta
                </Link>
              )}
            </div>
            <a href="#curso" className="link-draw mt-6 inline-flex items-center gap-2 text-[15px] font-medium text-ivory/80 hover:text-apex-white">
              Ainda não é aluno? Conheça o curso
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>

          <dl className="mt-auto grid grid-cols-3 gap-4 border-t border-white/10 pt-6 sm:max-w-[720px]">
            <div>
              <dt className="text-[13px] text-warm-gray">Imóveis abertos</dt>
              <dd className="tnum mt-1 font-display text-[clamp(22px,2.4vw,30px)] font-medium text-apex-white">{stats ? stats.activeLots : '—'}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-warm-gray">Cidades do PR</dt>
              <dd className="tnum mt-1 font-display text-[clamp(22px,2.4vw,30px)] font-medium text-apex-white">{stats ? stats.cities.length : '—'}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-warm-gray">Última atualização</dt>
              <dd className="tnum mt-1 font-display text-[clamp(22px,2.4vw,30px)] font-medium text-apex-white">{stats?.lastUpdateAt ? formatTime(stats.lastUpdateAt) : '—'}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ---------- Exemplos ---------- */}
      <Screen id="exemplos">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="label-caps text-gold">Exemplos da busca</p>
            <h2 className={`mt-3 ${h2}`}>
              Assim os imóveis aparecem. <span className="text-warm-gray md:block">Edital e leiloeiro, só com conta ativa.</span>
            </h2>
          </div>
        </div>
        {examples ? (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {examples.map((v) => (
              <LotCard key={v.lot.id} view={v} now={now} locked />
            ))}
          </div>
        ) : (
          <LotGridSkeleton count={3} className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3" />
        )}
        <div className="mt-8 flex flex-col gap-4 rounded-md border border-line bg-graphite px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-3 text-[15px] text-ivory/85">
            <Lock size={18} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
            Filtros, resumo de cada imóvel, documentos e o link para o lote abrem depois que você entra na conta.
          </p>
          <Link to="/entrar?redirect=%2Fbusca" className="btn btn-secondary btn-sm shrink-0">
            Entrar para buscar
          </Link>
        </div>
      </Screen>

      {/* ---------- A ferramenta ---------- */}
      <Screen id="ferramenta" className="bg-graphite">
        <p className="label-caps text-gold">A ferramenta</p>
        <h2 className={`mt-3 max-w-3xl ${h2}`}>
          Da lista do banco ao lote certo. <span className="text-warm-gray md:block">O lance continua no site do leiloeiro.</span>
        </h2>
        <ul className="mt-14 grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="bg-apex-black p-7 transition-colors duration-200 hover:bg-graphite-2">
              <span className="grid size-11 place-items-center rounded-full border border-gold-deep/60 text-gold">
                <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-sans text-[17px] font-medium">{title}</h3>
              <p className="mt-2 text-[15px] text-warm-gray">{text}</p>
            </li>
          ))}
        </ul>
      </Screen>

      {/* ---------- O curso ---------- */}
      <Screen id="curso">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            <p className="label-caps text-gold">Apex Academy</p>
            <h2 className={`mt-3 ${h2}`}>Curso Leilões de Imóveis, do primeiro lance à revenda</h2>
            <p className="mt-6 max-w-[560px] text-[17px] leading-relaxed text-ivory/85">
              Curso online com mentoria que ensina a comprar imóveis em leilão no Brasil: encontrar oportunidades, analisar
              documentos, calcular quanto pagar, arrematar, regularizar e ganhar dinheiro com o imóvel.
            </p>
            <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
              {[
                ['Módulos', ACADEMY.modules],
                ['Aulas', ACADEMY.lessons],
                ['De aula', ACADEMY.hours],
                ['Etapas', ACADEMY.stages],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse border-l border-gold-deep/60 pl-4">
                  <dt className="text-[13px] text-warm-gray">{label}</dt>
                  <dd className="tnum font-display text-[clamp(26px,2.6vw,34px)] font-medium text-apex-white">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <ul className="divide-y divide-line self-start rounded-md border border-line bg-graphite">
            {PAIN_POINTS.map((p) => (
              <li key={p.problem} className="p-6">
                <p className="font-medium text-apex-white">{p.problem}</p>
                <p className="mt-1 text-[14px] text-warm-gray">{p.detail}</p>
                <p className="mt-3 flex items-start gap-2 text-[15px] text-ivory">
                  <ArrowRight size={16} className="mt-1 shrink-0 text-gold" aria-hidden="true" />
                  {p.answer}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <h3 className="label-caps mt-20 text-warm-gray">A jornada do aluno em 5 etapas</h3>
        <ol className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STAGES.map((s) => {
            const bonus = 'bonus' in s && s.bonus
            return (
              <li
                key={s.n}
                className={`flex flex-col rounded-md border bg-graphite p-5 ${bonus ? 'border-gold-deep/70' : 'border-line'} ${s.n === 5 ? 'sm:col-span-2 lg:col-span-1' : ''}`}
              >
                <p className="label-caps text-[11px] text-gold">
                  Etapa {s.n}
                  {bonus && ' · Bônus'}
                </p>
                <p className="mt-3 font-display text-[16px] leading-snug font-medium text-apex-white">{s.title}</p>
                <p className="tnum mt-2 text-[13px] text-warm-gray">
                  {s.modules} · {s.lessons} aulas
                </p>
                <p className="mt-auto flex gap-1.5 pt-5" aria-label={`Incluída em: ${s.plans.map((p) => PLAN_SHORT[p]).join(', ')}`}>
                  {(['essencial', 'professional', 'mastermind'] as const).map((p) => {
                    const on = (s.plans as readonly PlanId[]).includes(p)
                    return (
                      <span
                        key={p}
                        title={PLAN_SHORT[p]}
                        aria-hidden="true"
                        className={`grid size-6 place-items-center rounded-full text-[11px] font-bold ${
                          on ? 'bg-gold text-apex-black' : 'border border-line text-[#5a544b]'
                        }`}
                      >
                        {PLAN_LETTER[p]}
                      </span>
                    )
                  })}
                </p>
              </li>
            )
          })}
        </ol>
        <p className="mt-4 text-[13px] text-warm-gray">E = Essencial · P = Professional · M = Mastermind</p>
      </Screen>

      {/* ---------- Planos ---------- */}
      <Screen id="planos" className="bg-graphite">
        <p className="label-caps text-gold">Planos</p>
        <h2 className={`mt-3 ${h2}`}>
          Três planos. <span className="text-warm-gray md:block">A ferramenta vem no Professional e no Mastermind.</span>
        </h2>

        <ul className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const premium = plan.id === 'mastermind'
            return (
              <li
                key={plan.id}
                className={`relative flex flex-col rounded-md border p-7 ${
                  premium
                    ? 'border-gold-deep bg-apex-black shadow-[0_0_0_6px_rgb(225_188_109/0.05)]'
                    : 'border-line bg-apex-black'
                }`}
              >
                <p className="label-caps text-[11px] text-gold">{plan.tier}</p>
                <h3 className="mt-3 text-[22px] font-semibold">{plan.name}</h3>
                <p className="tnum mt-3 font-display text-[28px] leading-none font-semibold text-apex-white">{plan.price}</p>
                <p className="mt-2 text-[13px] text-warm-gray">Faixa prevista</p>
                <p className="mt-5 text-[15px] text-ivory/85">{plan.pitch}</p>

                <div className="mt-6">
                  {plan.includesTool ? (
                    <p className="inline-flex items-center gap-2 rounded-full border border-gold/70 bg-gold/10 px-3 py-1.5 text-[13px] font-semibold text-gold">
                      <KeyRound size={14} aria-hidden="true" />
                      Inclui o Apex Leilões
                    </p>
                  ) : (
                    <p className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-[13px] font-medium text-warm-gray">
                      <Lock size={14} aria-hidden="true" />
                      Sem acesso à ferramenta
                    </p>
                  )}
                </div>

                <dl className="tnum mt-6 grid grid-cols-3 gap-3 border-y border-line py-4">
                  {[
                    ['Módulos', plan.modules],
                    ['Aulas', plan.lessons],
                    ['De aula', plan.hours],
                  ].map(([label, value]) => (
                    <div key={label} className="flex flex-col-reverse">
                      <dt className="text-[12px] text-warm-gray">{label}</dt>
                      <dd className="font-display text-[18px] font-medium text-apex-white">{value}</dd>
                    </div>
                  ))}
                </dl>

                <ul className="mt-6 space-y-3">
                  {PLAN_FEATURES.map((f) => {
                    const on = f.plans.includes(plan.id)
                    const note = f.note?.[plan.id]
                    return (
                      <li key={f.label} className={`flex items-start gap-3 text-[14px] ${on ? 'text-ivory' : 'text-[#6f6a62]'}`}>
                        {on ? (
                          <Check size={16} strokeWidth={2.4} className={`mt-0.5 shrink-0 ${f.tool ? 'text-gold' : 'text-opportunity'}`} aria-hidden="true" />
                        ) : (
                          <Minus size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                        )}
                        <span className={on && f.tool ? 'font-semibold text-gold' : ''}>
                          {f.label}
                          {note && <span className="block text-[12px] text-warm-gray">{note}</span>}
                          <span className="sr-only">{on ? ' (incluído)' : ' (não incluído)'}</span>
                        </span>
                      </li>
                    )
                  })}
                </ul>

                <div className="mt-auto pt-8">
                  {plan.salesUrl ? (
                    <a href={plan.salesUrl} target="_blank" rel="noopener noreferrer" className={`btn w-full ${premium ? 'btn-primary' : 'btn-secondary'}`}>
                      Quero o {PLAN_SHORT[plan.id]}
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  ) : (
                    <p className="rounded-md border border-dashed border-line py-3 text-center text-[14px] text-warm-gray">
                      Inscrições em breve
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
        <p className="mt-6 max-w-3xl text-[13px] text-warm-gray">
          Os valores são as faixas previstas; o preço final de cada plano será definido no lançamento. Toda compra tem 7 dias de
          direito de arrependimento (CDC, art. 49).
        </p>
      </Screen>

      {/* ---------- Como liberar o acesso ---------- */}
      <Screen id="acesso">
        <p className="label-caps text-gold">Acesso à ferramenta</p>
        <h2 className={`mt-3 ${h2}`}>Como liberar seu acesso ao Apex Leilões</h2>

        <ol className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          <span className="absolute top-6 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-gold-deep/0 via-gold-deep/70 to-gold-deep/0 md:block" aria-hidden="true" />
          {ACCESS_STEPS.map((step, i) => (
            <li key={step.title} className="relative md:text-center">
              <span className="relative grid size-12 place-items-center rounded-full border border-gold bg-apex-black font-display text-[18px] font-semibold text-gold md:mx-auto">
                {i + 1}
              </span>
              <h3 className="mt-6 font-sans text-[18px] font-medium">{step.title}</h3>
              <p className="mt-2 text-[15px] text-warm-gray md:mx-auto md:max-w-[300px]">{step.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-16 flex flex-col items-start gap-6 rounded-md border border-gold-deep/50 bg-graphite p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-[22px] font-medium text-apex-white">Já recebeu seu código?</p>
            <p className="mt-1 text-[15px] text-warm-gray">Crie a conta em dois passos: seus dados e o código de acesso.</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
            <Link to={primaryCta.to} className="btn btn-primary btn-lg">
              {primaryCta.label}
              <ArrowRight size={18} className="arrow" aria-hidden="true" />
            </Link>
            {!pending && (
              <Link to="/entrar" className="btn btn-secondary btn-lg">
                Entrar
              </Link>
            )}
          </div>
        </div>
      </Screen>

      {/* ---------- Princípio de comunicação ---------- */}
      <section className="border-t border-line py-16">
        <div className="wrap">
          <p className="max-w-3xl text-[14px] leading-relaxed text-warm-gray">
            <span className="font-medium text-ivory/85">O curso é educacional.</span> Nenhum material promete lucro ou resultado
            garantido: os riscos de cada leilão aparecem com o mesmo destaque das oportunidades, e os temas jurídicos e tributários
            sempre indicam a consulta a um advogado ou contador. Os imóveis exibidos neste protótipo são fictícios.
          </p>
        </div>
      </section>
    </>
  )
}

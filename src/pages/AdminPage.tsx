import { CircleCheck, CirclePause, TriangleAlert } from 'lucide-react'
import { repository } from '@/data/repository'
import { useQuery } from '@/lib/useQuery'
import { PageSkeleton } from '@/components/ui/PageSkeleton'
import { LoadError } from '@/components/ui/LoadError'
import type { Source } from '@/data/types'
import { formatDateTime, formatInt } from '@/lib/format'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

const health: Record<Source['health'], { label: string; className: string; Icon: typeof CircleCheck }> = {
  ok: { label: 'Saudável', className: 'text-opportunity', Icon: CircleCheck },
  atencao: { label: 'Atenção', className: 'text-amber', Icon: TriangleAlert },
  pausada: { label: 'Pausada', className: 'text-warm-gray', Icon: CirclePause },
}

const permission: Record<Source['termsStatus'], string> = {
  liberado: 'Liberado',
  pendente: 'Pendente',
  bloqueado: 'Bloqueado',
}

/** Limite de falhas de leitura antes do alerta (seção Operação e qualidade). */
const PARSE_ERROR_LIMIT = 0.05

export default function AdminPage() {
  useDocumentTitle('Fontes e coleta')
  const { data, error, reload } = useQuery('source-health', (signal) => repository.getSourceHealth(signal), { ttlMs: 60_000 })
  if (error && !data) {
    return (
      <div className="wrap pt-[calc(var(--nav-h)+48px)] pb-24">
        <LoadError message={error.message} onRetry={reload} />
      </div>
    )
  }
  if (!data) return <PageSkeleton />
  const sources = data
  const active = sources.filter((s) => s.active)
  const totals = active.reduce(
    (acc, s) => ({
      read: acc.read + s.lastRun.read,
      added: acc.added + s.lastRun.added,
      changed: acc.changed + s.lastRun.changed,
      removed: acc.removed + s.lastRun.removed,
    }),
    { read: 0, added: 0, changed: 0, removed: 0 },
  )
  const alerts = sources.filter((s) => s.active && s.lastRun.parseErrorRate > PARSE_ERROR_LIMIT)

  const tiles = [
    { label: 'Lotes lidos na última coleta', value: totals.read },
    { label: 'Novos', value: totals.added },
    { label: 'Alterados', value: totals.changed },
    { label: 'Removidos', value: totals.removed },
  ]

  return (
    <div className="wrap pt-[calc(var(--nav-h)+40px)] pb-24 lg:pt-[calc(var(--nav-h)+56px)]">
      <p className="label-caps text-gold">Painel interno</p>
      <h1 className="mt-3 text-[clamp(28px,3.2vw,42px)] leading-tight font-medium tracking-[-0.015em]">Fontes e coleta</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-warm-gray">
        Saúde de cada fonte na última coleta. Uma fonte só é ativada depois de conferidos os termos de uso e o robots.txt.
        Os números deste protótipo são fictícios.
      </p>

      {alerts.length > 0 && (
        <div role="status" className="mt-8 flex gap-3 rounded-md border border-amber/40 bg-amber/10 p-4 text-[15px]">
          <TriangleAlert size={20} className="mt-0.5 shrink-0 text-amber" aria-hidden="true" />
          <p>
            {alerts.map((s) => (
              <span key={s.id}>
                <strong className="font-semibold">{s.name}:</strong>{' '}
                {(s.lastRun.parseErrorRate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% dos lotes falharam na
                leitura (limite de 5%). O layout do site pode ter mudado; confira o adaptador.
              </span>
            ))}
          </p>
        </div>
      )}

      <dl className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-md border border-line bg-graphite p-5">
            <dt className="text-[13px] text-warm-gray">{t.label}</dt>
            <dd className="tnum mt-2 font-display text-[30px] font-medium text-apex-white">{formatInt(t.value)}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 overflow-x-auto rounded-md border border-line">
        <table className="w-full min-w-[920px] text-left text-[14px]">
          <caption className="sr-only">Situação de cada fonte</caption>
          <thead className="bg-graphite text-[13px] text-warm-gray">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">Fonte</th>
              <th scope="col" className="px-5 py-3 font-medium">Situação</th>
              <th scope="col" className="px-5 py-3 font-medium">Termos / robots.txt</th>
              <th scope="col" className="px-5 py-3 font-medium">Última coleta</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Lidos</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Novos</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Falhas</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Cliques 7 dias</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {sources.map((s) => {
              const h = health[s.health]
              const overLimit = s.lastRun.parseErrorRate > PARSE_ERROR_LIMIT
              return (
                <tr key={s.id} className="transition-colors hover:bg-graphite/60">
                  <th scope="row" className="px-5 py-4 font-normal">
                    <span className="block font-medium text-apex-white">{s.name}</span>
                    <span className="block text-[13px] text-warm-gray">{s.platform} · {s.method}</span>
                  </th>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1.5 font-medium ${h.className}`}>
                      <h.Icon size={16} aria-hidden="true" />
                      {h.label}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-ivory/85">
                    {permission[s.termsStatus]} / {permission[s.robotsStatus]}
                  </td>
                  <td className="tnum px-5 py-4 text-ivory/85">{s.active && s.lastSuccessAt ? formatDateTime(s.lastSuccessAt) : 'Não ativada'}</td>
                  <td className="tnum px-5 py-4 text-right">{formatInt(s.lastRun.read)}</td>
                  <td className="tnum px-5 py-4 text-right">{formatInt(s.lastRun.added)}</td>
                  <td className={`tnum px-5 py-4 text-right ${overLimit ? 'font-semibold text-amber' : ''}`}>
                    {(s.lastRun.parseErrorRate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
                  </td>
                  <td className="tnum px-5 py-4 text-right">{formatInt(s.clicks7d)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

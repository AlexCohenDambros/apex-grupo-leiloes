import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowUpRight, Lock, TriangleAlert } from 'lucide-react'
import { repository } from '@/data/repository'
import { useQuery } from '@/lib/useQuery'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { PageSkeleton } from '@/components/ui/PageSkeleton'
import { LoadError } from '@/components/ui/LoadError'
import NotFoundPage from './NotFoundPage'

const statusLabel = { aberto: 'aberto', suspenso: 'suspenso', vendido: 'vendido', encerrado: 'encerrado', removido: 'removido da fonte' } as const

/**
 * Rota /ir/:id. Registra o clique (lote, fonte, aluno; sem IP) e leva ao site do leiloeiro,
 * sempre para a URL gravada no banco, nunca para uma URL vinda da requisição.
 * Com a praça encerrada ou o lote fora da busca, avisa, mas deixa seguir do mesmo jeito.
 * No protótipo, os lotes são fictícios: a tela mostra o destino e abre o site da fonte.
 */
export default function RedirectPage() {
  const { id = '' } = useParams()
  const { data: view, loading, error, reload } = useQuery(`lot:${id}`, (signal) => repository.getLot(id, signal))
  useDocumentTitle('Saindo para o leiloeiro')

  const registered = useRef<string | null>(null)
  useEffect(() => {
    if (view && registered.current !== view.lot.id) {
      registered.current = view.lot.id
      void repository.registerClick(view.lot.id)
    }
  }, [view])

  if (loading && !view) return <PageSkeleton />
  if (error) {
    return (
      <div className="wrap pt-[calc(var(--nav-h)+48px)] pb-24">
        <LoadError message={error.message} onRetry={reload} />
      </div>
    )
  }
  if (!view) return <NotFoundPage />

  const { lot, source, roundState } = view
  const isOpen = lot.status === 'aberto'
  const destination = source.baseUrl || lot.lotUrl

  return (
    <div className="wrap grid min-h-[80svh] place-items-center pt-[calc(var(--nav-h)+40px)] pb-20">
      <div className="w-full max-w-xl rounded-md border border-line bg-graphite p-8 md:p-10">
        <p className="label-caps text-gold">Saindo para o leiloeiro</p>
        <h1 className="mt-4 text-[clamp(26px,3vw,34px)] leading-tight font-medium">Próxima parada: {source.name}</h1>

        {!isOpen && (
          <p className="mt-5 flex gap-3 rounded-md border border-amber/40 bg-amber/10 p-4 text-[15px]">
            <TriangleAlert size={20} className="mt-0.5 shrink-0 text-amber" aria-hidden="true" />
            <span>
              Este lote está <strong className="font-semibold">{statusLabel[lot.status]}</strong> desde a última coleta. A página no
              site de {source.name} pode já não aceitar lances.
            </span>
          </p>
        )}
        {isOpen && roundState === 'encerrada' && (
          <p className="mt-5 flex gap-3 rounded-md border border-line bg-apex-black p-4 text-[15px]">
            <Lock size={20} className="mt-0.5 shrink-0 text-warm-gray" aria-hidden="true" />
            <span>As praças já aconteceram. O resultado pode ainda não aparecer aqui; confira no site de {source.name}.</span>
          </p>
        )}

        <p className="mt-5 text-[16px] text-ivory/85">
          Na versão final, este clique é registrado e você vai direto para a página do lote no site de {source.name}, sem passar
          por esta tela.
        </p>
        {lot.lotUrl && (
          <p className="mt-4 rounded-md border border-line bg-apex-black px-4 py-3 font-mono text-[13px] break-all text-warm-gray">
            {lot.lotUrl}
          </p>
        )}
        <p className="mt-4 text-[14px] text-warm-gray">
          Este imóvel é fictício, então o endereço acima não leva a um lote real. O botão abre a página inicial de {source.name}.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {destination && (
            <a href={destination} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              Abrir site de {source.name}
              <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          )}
          <Link to={`/imovel/${lot.id}`} className="btn btn-secondary">Voltar ao imóvel</Link>
        </div>
      </div>
    </div>
  )
}

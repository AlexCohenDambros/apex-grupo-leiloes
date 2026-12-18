import { Link, useParams } from 'react-router'
import { repository } from '@/data/repository'
import { useQuery } from '@/lib/useQuery'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { PageSkeleton } from '@/components/ui/PageSkeleton'
import { LoadError } from '@/components/ui/LoadError'
import { AuctioneerExitContent } from '@/components/lot/AuctioneerExit'
import NotFoundPage from './NotFoundPage'

/**
 * Rota /ir/:id: a mesma tela do popup "Ver no leiloeiro", numa página própria.
 * Serve para quem abre o link em outra aba (Ctrl+clique, botão do meio) e para a volta do login.
 * Com a praça encerrada ou o lote fora da busca, avisa, mas deixa seguir do mesmo jeito.
 */
export default function RedirectPage() {
  const { id = '' } = useParams()
  const { data: view, loading, error, reload } = useQuery(`lot:${id}`, (signal) => repository.getLot(id, signal))
  useDocumentTitle('Saindo para o leiloeiro')

  if (loading && !view) return <PageSkeleton />
  if (error) {
    return (
      <div className="wrap pt-[calc(var(--nav-h)+48px)] pb-24">
        <LoadError message={error.message} onRetry={reload} />
      </div>
    )
  }
  if (!view) return <NotFoundPage />

  return (
    <div className="wrap grid min-h-[80svh] place-items-center pt-[calc(var(--nav-h)+40px)] pb-20">
      <div className="w-full max-w-xl rounded-md border border-line bg-graphite p-8 md:p-10">
        <AuctioneerExitContent
          view={view}
          titleId="saida-titulo"
          headingAs="h1"
          secondary={
            <Link to={`/imovel/${view.lot.id}`} className="btn btn-secondary">
              Voltar ao imóvel
            </Link>
          }
        />
      </div>
    </div>
  )
}

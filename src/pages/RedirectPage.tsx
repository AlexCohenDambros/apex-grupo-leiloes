import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowUpRight, TriangleAlert } from 'lucide-react'
import { getLotView } from '@/data/repository'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import NotFoundPage from './NotFoundPage'

/**
 * Rota /ir/:id. Em produção será uma Vercel Function que registra o clique
 * (lote, fonte, horário) e responde com redirecionamento para a URL do lote
 * gravada no banco, nunca para uma URL vinda da requisição.
 * No protótipo, mostra o que aconteceria, já que os lotes são fictícios.
 */
export default function RedirectPage() {
  const { id = '' } = useParams()
  const view = useMemo(() => getLotView(id, new Date()), [id])
  useDocumentTitle('Saindo para o leiloeiro')
  if (!view) return <NotFoundPage />

  const { lot, source } = view
  const isOpen = lot.status === 'aberto'

  return (
    <div className="wrap grid min-h-[80svh] place-items-center pt-[calc(var(--nav-h)+40px)] pb-20">
      <div className="w-full max-w-xl rounded-md border border-line bg-graphite p-8 md:p-10">
        {isOpen ? (
          <>
            <p className="label-caps text-gold">Saindo para o leiloeiro</p>
            <h1 className="mt-4 text-[clamp(26px,3vw,34px)] leading-tight font-medium">
              Próxima parada: {source.name}
            </h1>
            <p className="mt-4 text-[16px] text-ivory/85">
              Na versão final, este clique é registrado e você vai direto para a página do lote no site de {source.name}, sem
              passar por esta tela.
            </p>
            <p className="mt-4 rounded-md border border-line bg-apex-black px-4 py-3 font-mono text-[13px] break-all text-warm-gray">
              {lot.lotUrl}
            </p>
            <p className="mt-4 text-[14px] text-warm-gray">
              Este imóvel é fictício, então o endereço acima não leva a um lote real. O botão abre a página inicial de{' '}
              {source.name}.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={source.baseUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                Abrir site de {source.name}
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
              <Link to={`/imovel/${lot.id}`} className="btn btn-secondary">Voltar ao imóvel</Link>
            </div>
          </>
        ) : (
          <>
            <TriangleAlert size={32} strokeWidth={1.5} className="text-amber" aria-hidden="true" />
            <h1 className="mt-4 text-[clamp(26px,3vw,34px)] leading-tight font-medium">Este lote não está mais aberto</h1>
            <p className="mt-4 text-[16px] text-ivory/85">
              Ele foi marcado como {lot.status} desde a última coleta. Em vez de levar você a uma página vazia no site de{' '}
              {source.name}, paramos aqui.
            </p>
            <Link to="/busca" className="btn btn-primary mt-8">Ver imóveis abertos</Link>
          </>
        )}
      </div>
    </div>
  )
}

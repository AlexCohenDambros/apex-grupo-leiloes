import { Link, useRouteError } from 'react-router'
import { TriangleAlert } from 'lucide-react'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

/**
 * Erro inesperado ao desenhar uma tela. Fica dentro do layout (cabeçalho e rodapé continuam),
 * oferece recarregar ou voltar à busca e não mostra a mensagem técnica ao aluno
 * (ela vai para o console do navegador).
 */
export default function RouteErrorPage() {
  const error = useRouteError()
  useDocumentTitle('Algo deu errado')
  console.error(error)

  return (
    <div className="wrap grid min-h-[75svh] place-items-center pt-[var(--nav-h)] text-center">
      <div className="max-w-md">
        <span className="mx-auto grid size-12 place-items-center rounded-full border border-amber/50 text-amber">
          <TriangleAlert size={22} strokeWidth={1.6} aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-[26px] font-medium">Algo deu errado nesta tela</h1>
        <p className="mt-3 text-[15px] text-warm-gray">
          Um imóvel ou um dado veio num formato que o site não esperava. Recarregue a página; se continuar, avise a equipe Apex.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">
            Recarregar
          </button>
          <Link to="/busca" className="btn btn-secondary">
            Ver imóveis abertos
          </Link>
        </div>
      </div>
    </div>
  )
}

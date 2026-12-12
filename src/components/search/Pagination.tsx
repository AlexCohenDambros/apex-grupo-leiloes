import { Link } from 'react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { pageItems } from './pageItems'
import { useMediaQuery } from '@/lib/useMediaQuery'

interface Props {
  page: number
  pageCount: number
  /** Endereço de cada página (links reais: abrem em nova aba e funcionam com o voltar). */
  hrefFor: (page: number) => string
  onNavigate?: (page: number) => void
  /** Aquece a página antes do clique (passar o mouse ou focar). */
  onIntent?: (page: number) => void
}

export function Pagination({ page, pageCount, hrefFor, onNavigate, onIntent }: Props) {
  // Em tela estreita, menos números vizinhos: a navegação cabe numa linha só.
  const narrow = useMediaQuery('(max-width: 639px)')
  if (pageCount <= 1) return null
  const items = pageItems(page, pageCount, narrow ? 0 : 1)
  const intent = (p: number) => ({ onMouseEnter: () => onIntent?.(p), onFocus: () => onIntent?.(p) })
  const go = (p: number) => () => onNavigate?.(p)

  const arrow = 'btn btn-secondary btn-sm !min-h-10 !px-2.5 sm:!px-3'
  return (
    <nav aria-label="Páginas de resultados" className="mt-12 flex flex-col items-center gap-4">
      <ul className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
        <li>
          {page > 1 ? (
            <Link to={hrefFor(page - 1)} className={arrow} onClick={go(page - 1)} {...intent(page - 1)} rel="prev">
              <ChevronLeft size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Anterior</span>
              <span className="sr-only sm:hidden">Página anterior</span>
            </Link>
          ) : (
            <span className={`${arrow} pointer-events-none opacity-40`} aria-hidden="true">
              <ChevronLeft size={16} />
              <span className="hidden sm:inline">Anterior</span>
            </span>
          )}
        </li>

        {items.map((item, i) =>
          item === 'gap' ? (
            <li key={`gap-${i}`} className="grid h-10 w-6 place-items-center text-warm-gray sm:w-8" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={item}>
              {item === page ? (
                <span
                  aria-current="page"
                  className="tnum grid h-10 min-w-9 place-items-center rounded-sm border border-gold bg-gold/10 px-2.5 text-[14px] font-semibold text-gold sm:min-w-10 sm:px-3"
                >
                  <span className="sr-only">Página </span>
                  {item}
                </span>
              ) : (
                <Link
                  to={hrefFor(item)}
                  onClick={go(item)}
                  {...intent(item)}
                  className="tnum grid h-10 min-w-9 place-items-center rounded-sm border border-line px-2.5 text-[14px] font-medium text-ivory transition-colors hover:border-gold-deep hover:text-gold sm:min-w-10 sm:px-3"
                >
                  <span className="sr-only">Página </span>
                  {item}
                </Link>
              )}
            </li>
          ),
        )}

        <li>
          {page < pageCount ? (
            <Link to={hrefFor(page + 1)} className={arrow} onClick={go(page + 1)} {...intent(page + 1)} rel="next">
              <span className="hidden sm:inline">Próxima</span>
              <span className="sr-only sm:hidden">Próxima página</span>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <span className={`${arrow} pointer-events-none opacity-40`} aria-hidden="true">
              <span className="hidden sm:inline">Próxima</span>
              <ChevronRight size={16} />
            </span>
          )}
        </li>
      </ul>
      <p className="tnum text-[13px] text-warm-gray">
        Página {page} de {pageCount}
      </p>
    </nav>
  )
}

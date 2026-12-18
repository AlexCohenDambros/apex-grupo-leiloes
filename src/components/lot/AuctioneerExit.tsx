import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useHref } from 'react-router'
import { ArrowUpRight, Lock, TriangleAlert, X } from 'lucide-react'
import { repository, type LotView } from '@/data/repository'
import { useQuery } from '@/lib/useQuery'
import { auctioneerDestination } from '@/lib/destination'
import { LoadError } from '@/components/ui/LoadError'

const statusLabel = { aberto: 'aberto', suspenso: 'suspenso', vendido: 'vendido', encerrado: 'encerrado', removido: 'removido da fonte' } as const

interface ContentProps {
  view: LotView
  titleId: string
  /** h1 na rota /ir; h2 dentro do popup. */
  headingAs?: 'h1' | 'h2'
  /** Botão secundário: "Voltar ao imóvel" (link na rota, fechar no popup). */
  secondary: ReactNode
}

/**
 * Conteúdo da saída para o leiloeiro, usado no popup e na rota /ir/:id.
 * Registra o clique (lote, fonte, aluno; sem IP) uma vez por lote e mostra o destino:
 * a página do lote gravada no banco, nunca uma URL vinda da requisição.
 */
export function AuctioneerExitContent({ view, titleId, headingAs: Heading = 'h2', secondary }: ContentProps) {
  const { lot, source, roundState } = view
  const isOpen = lot.status === 'aberto'
  const destination = auctioneerDestination(lot.lotUrl, source.baseUrl)

  const registered = useRef<string | null>(null)
  useEffect(() => {
    if (registered.current !== lot.id) {
      registered.current = lot.id
      void repository.registerClick(lot.id)
    }
  }, [lot.id])

  return (
    <>
      <p className="label-caps text-gold">Saindo para o leiloeiro</p>
      <Heading id={titleId} className="mt-4 pr-10 text-[clamp(24px,3vw,32px)] leading-tight font-medium">
        Próxima parada: {source.name}
      </Heading>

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
        {destination?.isLotPage
          ? `O botão abre a página deste lote no site de ${source.name}, em outra aba. Lance, edital e cadastro acontecem lá.`
          : `Este lote não tem link próprio gravado. O botão abre a página inicial de ${source.name}, em outra aba.`}
      </p>
      {destination && (
        <p className="mt-4 rounded-md border border-line bg-apex-black px-4 py-3 font-mono text-[13px] break-all text-warm-gray">
          {destination.url}
        </p>
      )}
      <p className="mt-4 text-[14px] text-warm-gray">
        Neste protótipo os imóveis são fictícios: o endereço segue o formato do site de {source.name}, mas o lote pode não existir
        lá.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        {destination && (
          <a href={destination.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            {destination.isLotPage ? 'Abrir página do lote' : `Abrir site de ${source.name}`}
            <ArrowUpRight size={17} aria-hidden="true" />
            <span className="sr-only">(abre em nova aba, no site de {source.name})</span>
          </a>
        )}
        {secondary}
      </div>
    </>
  )
}

/**
 * Popup da saída para o leiloeiro. Usa o <dialog> nativo (prende o foco, fecha com Esc e
 * clicando fora). Os dados vêm do mesmo cache da página do imóvel.
 */
function AuctioneerExitDialog({ lotId, backLabel, onClose }: { lotId: string; backLabel: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { data: view, loading, error, reload } = useQuery(`lot:${lotId}`, (signal) => repository.getLot(lotId, signal))
  const titleId = `saida-${lotId}`

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  // Fecha pelo próprio <dialog>: o evento close avisa quem abriu, que devolve o foco.
  const close = () => ref.current?.close()

  return createPortal(
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && close()}
      aria-labelledby={titleId}
      className="m-auto max-h-[calc(100svh-32px)] w-[min(100%-32px,600px)] overflow-y-auto rounded-md border border-line/80 bg-graphite/85 p-0 text-ivory shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl backdrop:bg-black/35 backdrop:backdrop-blur-md"
    >
      <div className="relative p-7 md:p-9">
        <button
          type="button"
          onClick={close}
          className="absolute top-4 right-4 grid size-10 place-items-center rounded-md text-warm-gray hover:bg-apex-black hover:text-ivory"
          aria-label="Fechar"
        >
          <X size={20} aria-hidden="true" />
        </button>

        {view ? (
          <AuctioneerExitContent
            view={view}
            titleId={titleId}
            secondary={
              <button type="button" onClick={close} className="btn btn-secondary" autoFocus>
                {backLabel}
              </button>
            }
          />
        ) : error ? (
          <>
            <h2 id={titleId} className="pr-10 text-[22px] font-medium">Saindo para o leiloeiro</h2>
            <LoadError message={error.message} onRetry={reload} className="mt-5" />
          </>
        ) : (
          <p id={titleId} role="status" className="py-6 text-[15px] text-warm-gray">
            {loading ? 'Carregando o destino…' : 'Imóvel não encontrado.'}
          </p>
        )}
      </div>
    </dialog>,
    document.body,
  )
}

interface LinkProps {
  lotId: string
  className?: string
  /** Texto do botão que fecha o popup. */
  backLabel?: string
  'aria-label'?: string
  children: ReactNode
}

/**
 * Link "Ver no leiloeiro". Um clique comum abre o popup na mesma página; Ctrl/Cmd/Shift ou
 * o botão do meio seguem o href (/ir/:id), que mostra a mesma tela numa rota própria.
 */
export function AuctioneerExitLink({ lotId, className, backLabel = 'Voltar ao imóvel', children, 'aria-label': ariaLabel }: LinkProps) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLAnchorElement>(null)
  // Com o basename do roteador (/apex-grupo-leiloes/ir/... no GitHub Pages).
  const href = useHref(`/ir/${lotId}`)

  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    setOpen(true)
  }

  // O Safari não foca o link no clique; devolve o foco aqui para todo navegador.
  function onClose() {
    setOpen(false)
    anchor.current?.focus()
  }

  return (
    <>
      <a ref={anchor} href={href} onClick={onClick} aria-haspopup="dialog" aria-label={ariaLabel} className={className}>
        {children}
      </a>
      {open && <AuctioneerExitDialog lotId={lotId} backLabel={backLabel} onClose={onClose} />}
    </>
  )
}

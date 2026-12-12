import { RefreshCw, WifiOff } from 'lucide-react'

/** Falha ao carregar dados: explica e oferece tentar de novo, sem derrubar a página. */
export function LoadError({ message, onRetry, className = '' }: { message: string; onRetry: () => void; className?: string }) {
  return (
    <div role="alert" className={`flex flex-col items-start gap-4 rounded-md border border-alert/40 bg-alert/5 p-6 sm:flex-row sm:items-center sm:justify-between ${className}`}>
      <p className="flex items-start gap-3 text-[15px] text-ivory">
        <WifiOff size={20} className="mt-0.5 shrink-0 text-alert" aria-hidden="true" />
        {message}
      </p>
      <button type="button" onClick={onRetry} className="btn btn-secondary btn-sm shrink-0">
        <RefreshCw size={15} aria-hidden="true" />
        Tentar de novo
      </button>
    </div>
  )
}

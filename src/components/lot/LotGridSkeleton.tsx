/** Cards em esqueleto enquanto a página de resultados carrega (mesma altura dos cards reais). */
export function LotGridSkeleton({ count, className = '' }: { count: number; className?: string }) {
  return (
    <ul className={className} aria-busy="true" aria-label="Carregando imóveis">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="overflow-hidden rounded-md border border-line bg-graphite">
          <div className="skeleton aspect-[16/10] rounded-none" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-3.5 w-1/2" />
            <div className="skeleton h-5 w-3/4" />
            <div className="skeleton h-7 w-2/3" />
            <div className="skeleton h-3.5 w-4/5" />
            <div className="skeleton mt-6 h-9 w-full" />
          </div>
        </li>
      ))}
    </ul>
  )
}

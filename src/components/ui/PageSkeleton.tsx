export function PageSkeleton() {
  return (
    <div className="wrap pt-[calc(var(--nav-h)+48px)] pb-24" aria-busy="true" aria-label="Carregando">
      <div className="skeleton h-10 w-2/3 max-w-xl" />
      <div className="skeleton mt-4 h-5 w-1/3 max-w-xs" />
      <div className="mt-12 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-md border border-line">
            <div className="skeleton aspect-[16/10] rounded-none" />
            <div className="space-y-3 p-5">
              <div className="skeleton h-4 w-1/2" />
              <div className="skeleton h-7 w-2/3" />
              <div className="skeleton h-4 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

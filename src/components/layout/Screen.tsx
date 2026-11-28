import type { ReactNode } from 'react'

/** Seção de uma tela no desktop: título no topo, mesmo respiro em todas. */
export function Screen({ id, className = '', children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={`py-24 lg:flex lg:min-h-svh lg:flex-col lg:justify-start lg:pt-[120px] lg:pb-[72px] ${className}`}>
      <div className="wrap">{children}</div>
    </section>
  )
}

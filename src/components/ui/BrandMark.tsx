import { Link } from 'react-router'

/**
 * Marca PROVISÓRIA. O plano exige o logotipo vetorial oficial do Grupo Apex,
 * que ainda não foi recebido; quando chegar, substitui este componente inteiro.
 */
export function BrandMark({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-3" aria-label="Apex Leilões, página inicial">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
        <path d="M7 25 16 7l9 18" fill="none" stroke="var(--color-gold)" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M11 19.5h10" stroke="var(--color-gold)" strokeWidth="1.4" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[15px] font-semibold tracking-[0.28em] text-apex-white">APEX</span>
        <span className="mt-1 font-display text-[10px] font-medium tracking-[0.42em] text-gold">LEILÕES</span>
      </span>
    </Link>
  )
}

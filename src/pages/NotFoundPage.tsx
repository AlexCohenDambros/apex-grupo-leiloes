import { Link } from 'react-router'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

export default function NotFoundPage() {
  useDocumentTitle('Página não encontrada')
  return (
    <div className="wrap grid min-h-[75svh] place-items-center pt-[var(--nav-h)] text-center">
      <div>
        <p className="tnum font-display text-[72px] font-medium text-gold-gradient">404</p>
        <h1 className="mt-2 text-[26px] font-medium">Esta página não existe</h1>
        <p className="mt-3 text-[15px] text-warm-gray">O lote pode ter saído da busca, ou o endereço está incompleto.</p>
        <Link to="/busca" className="btn btn-primary mt-8">Ver imóveis abertos</Link>
      </div>
    </div>
  )
}

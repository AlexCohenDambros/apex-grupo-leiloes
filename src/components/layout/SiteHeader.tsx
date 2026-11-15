import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Menu, Search, X } from 'lucide-react'
import { BrandMark } from '@/components/ui/BrandMark'

const NAV = [
  { to: '/busca?praca=7&ordem=praca-asc', label: 'Praças da semana' },
  { to: '/#cidades', label: 'Cidades' },
  { to: '/#como-funciona', label: 'Como funciona' },
  { to: '/fontes', label: 'Fontes' },
]

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => setOpen(false), [location.pathname, location.search, location.hash])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-[var(--nav-h)] border-b border-line bg-apex-black">
      <div className="wrap flex h-full items-center justify-between gap-6">
        <a
          href="#conteudo"
          className="absolute left-4 top-3 -translate-y-24 rounded-md bg-gold px-4 py-2 text-sm font-semibold text-apex-black focus:translate-y-0"
        >
          Pular para o conteúdo
        </a>

        <div className="flex items-center gap-4">
          <BrandMark />
          <span
            className="hidden rounded-full border border-line px-2.5 py-1 text-[12px] font-medium text-warm-gray sm:inline-block"
            title="Os imóveis mostrados neste protótipo são fictícios"
          >
            Protótipo
          </span>
        </div>

        <nav aria-label="Principal" className="hidden items-center gap-8 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="link-draw text-[15px] font-medium text-ivory/85 hover:text-apex-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link to="/busca" className="btn btn-primary btn-sm hidden sm:inline-flex">
            <Search size={16} strokeWidth={2} aria-hidden="true" />
            Buscar imóveis
          </Link>
          <button
            type="button"
            className="btn btn-secondary btn-sm !px-0 w-11 lg:hidden"
            aria-expanded={open}
            aria-controls="menu-movel"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="menu-movel"
          className="fixed inset-x-0 bottom-0 top-[var(--nav-h)] z-40 overflow-y-auto bg-apex-black lg:hidden"
        >
          <nav aria-label="Menu" className="wrap flex flex-col pt-4">
            {NAV.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="flex min-h-14 items-center border-b border-line font-display text-lg font-medium text-apex-white"
              >
                {item.label}
              </Link>
            ))}
            <Link to="/busca" className="btn btn-primary btn-lg mt-8 w-full">
              <Search size={18} aria-hidden="true" />
              Buscar imóveis
            </Link>
            <p className="mt-6 text-sm text-warm-gray">Protótipo com imóveis fictícios.</p>
          </nav>
        </div>
      )}
    </header>
  )
}

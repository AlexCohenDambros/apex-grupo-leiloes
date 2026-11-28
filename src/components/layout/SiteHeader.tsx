import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { KeyRound, LogOut, Menu, Search, X } from 'lucide-react'
import { BrandMark } from '@/components/ui/BrandMark'
import { SignOutDialog } from '@/components/auth/SignOutDialog'
import { useAuth } from '@/auth/context'
import { initials, fullName } from '@/auth/display'
import { UserMenu } from './UserMenu'

const MEMBER_NAV = [
  { to: '/busca?praca=7&ordem=praca-asc', label: 'Praças da semana' },
  { to: '/#cidades', label: 'Cidades' },
  { to: '/#como-funciona', label: 'Como funciona' },
  { to: '/fontes', label: 'Fontes' },
]

const GUEST_NAV = [
  { to: '/#ferramenta', label: 'A ferramenta' },
  { to: '/#curso', label: 'O curso' },
  { to: '/#planos', label: 'Planos' },
  { to: '/#acesso', label: 'Como acessar' },
]

export function SiteHeader() {
  const { user, status } = useAuth()
  const [open, setOpen] = useState(false)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const location = useLocation()
  const nav = status === 'active' ? MEMBER_NAV : GUEST_NAV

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
          className="absolute top-3 left-4 -translate-y-24 rounded-md bg-gold px-4 py-2 text-sm font-semibold text-apex-black focus:translate-y-0"
        >
          Pular para o conteúdo
        </a>

        <div className="flex items-center gap-4">
          <BrandMark />
          <span
            className="hidden rounded-full border border-line px-2.5 py-1 text-[12px] font-medium text-warm-gray xl:inline-block"
            title="Os imóveis mostrados neste protótipo são fictícios"
          >
            Protótipo
          </span>
        </div>

        <nav aria-label="Principal" className="hidden items-center gap-7 lg:flex xl:gap-8">
          {nav.map((item) => (
            <Link key={item.label} to={item.to} className="link-draw text-[15px] font-medium text-ivory/85 hover:text-apex-white">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {status === 'active' && (
            <Link to="/busca" className="btn btn-primary btn-sm hidden sm:inline-flex">
              <Search size={16} strokeWidth={2} aria-hidden="true" />
              Buscar imóveis
            </Link>
          )}
          {status === 'pending' && (
            <Link to="/ativar" className="btn btn-primary btn-sm hidden sm:inline-flex">
              <KeyRound size={16} aria-hidden="true" />
              Ativar conta
            </Link>
          )}
          {status === 'guest' && (
            <>
              <Link to="/entrar" className="btn btn-secondary btn-sm">
                Entrar
              </Link>
              <Link to="/cadastro" className="btn btn-primary btn-sm hidden sm:inline-flex">
                Criar conta
              </Link>
            </>
          )}
          {user && (
            <div className="hidden lg:block">
              <UserMenu onSignOut={() => setConfirmSignOut(true)} />
            </div>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm w-11 !px-0 lg:hidden"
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
        <div id="menu-movel" className="fixed inset-x-0 top-[var(--nav-h)] bottom-0 z-40 overflow-y-auto bg-apex-black lg:hidden">
          <nav aria-label="Menu" className="wrap flex flex-col pt-4 pb-10">
            {nav.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="flex min-h-14 items-center border-b border-line font-display text-lg font-medium text-apex-white"
              >
                {item.label}
              </Link>
            ))}

            {status === 'guest' && (
              <div className="mt-8 grid gap-3">
                <Link to="/cadastro" className="btn btn-primary btn-lg w-full">
                  Criar conta com meu código
                </Link>
                <Link to="/entrar" className="btn btn-secondary btn-lg w-full">
                  Entrar
                </Link>
              </div>
            )}
            {status === 'active' && (
              <Link to="/busca" className="btn btn-primary btn-lg mt-8 w-full">
                <Search size={18} aria-hidden="true" />
                Buscar imóveis
              </Link>
            )}
            {status === 'pending' && (
              <Link to="/ativar" className="btn btn-primary btn-lg mt-8 w-full">
                <KeyRound size={18} aria-hidden="true" />
                Ativar conta
              </Link>
            )}

            {user && (
              <div className="mt-8 rounded-md border border-line bg-graphite p-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold font-display text-[14px] font-semibold text-apex-black" aria-hidden="true">
                    {initials(user.firstName, user.lastName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-apex-white">
                      {fullName(user)}
                    </p>
                    <p className="truncate text-[13px] text-warm-gray">{user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary mt-4 w-full"
                  onClick={() => {
                    setOpen(false)
                    setConfirmSignOut(true)
                  }}
                >
                  <LogOut size={17} aria-hidden="true" />
                  Sair da conta
                </button>
              </div>
            )}
            <p className="mt-6 text-sm text-warm-gray">Protótipo com imóveis fictícios.</p>
          </nav>
        </div>
      )}

      <SignOutDialog open={confirmSignOut} onClose={() => setConfirmSignOut(false)} />
    </header>
  )
}

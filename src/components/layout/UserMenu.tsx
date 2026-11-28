import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ChevronDown, KeyRound, LogOut, Search } from 'lucide-react'
import { useAuth } from '@/auth/context'
import { PLAN_LABEL } from '@/auth/mockAuth'
import { fullName as getFullName, initials } from '@/auth/display'

/** Menu da conta no cabeçalho (desktop): nome, plano e o botão de sair. */
export function UserMenu({ onSignOut }: { onSignOut: () => void }) {
  const { user, status } = useAuth()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const location = useLocation()

  useEffect(() => setOpen(false), [location.pathname, location.search, location.hash])

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null
  const fullName = getFullName(user)

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="menu-conta"
        className="flex min-h-11 items-center gap-2.5 rounded-full border border-line py-1 pr-3 pl-1 transition-colors hover:border-gold-deep"
      >
        <span className="grid size-8 place-items-center rounded-full bg-gold font-display text-[13px] font-semibold text-apex-black" aria-hidden="true">
          {initials(user.firstName, user.lastName)}
        </span>
        <span className="hidden max-w-[120px] truncate text-[14px] font-medium text-ivory xl:inline">{user.firstName}</span>
        <span className="sr-only">Conta de {fullName}</span>
        <ChevronDown size={16} className={`text-warm-gray transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          id="menu-conta"
          className="absolute top-[calc(100%+10px)] right-0 z-50 w-[300px] overflow-hidden rounded-md border border-line bg-graphite shadow-[0_24px_48px_-12px_rgb(0_0_0/0.7)]"
        >
          <div className="border-b border-line px-5 py-4">
            <p className="truncate font-medium text-apex-white">{fullName}</p>
            <p className="truncate text-[13px] text-warm-gray">{user.email}</p>
            {status === 'active' && user.plan ? (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold/10 px-2.5 py-1 text-[12px] font-semibold text-gold">
                <KeyRound size={12} aria-hidden="true" />
                {PLAN_LABEL[user.plan]}
              </p>
            ) : (
              <p className="mt-3 inline-flex items-center rounded-full border border-amber/50 bg-amber/10 px-2.5 py-1 text-[12px] font-semibold text-amber">
                Ativação pendente
              </p>
            )}
          </div>
          <div className="p-2">
            {status === 'active' ? (
              <Link to="/busca" className="flex min-h-11 items-center gap-3 rounded-md px-3 text-[14px] text-ivory hover:bg-graphite-2">
                <Search size={17} className="text-warm-gray" aria-hidden="true" />
                Buscar imóveis
              </Link>
            ) : (
              <Link to="/ativar" className="flex min-h-11 items-center gap-3 rounded-md px-3 text-[14px] text-ivory hover:bg-graphite-2">
                <KeyRound size={17} className="text-warm-gray" aria-hidden="true" />
                Informar código de acesso
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onSignOut()
              }}
              className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-[14px] text-ivory hover:bg-graphite-2"
            >
              <LogOut size={17} className="text-warm-gray" aria-hidden="true" />
              Sair da conta
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

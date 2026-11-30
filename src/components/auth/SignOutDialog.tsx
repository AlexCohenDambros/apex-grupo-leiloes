import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { LogOut } from 'lucide-react'
import { useAuth } from '@/auth/context'

/**
 * Confirmação antes de sair da conta. Usa o <dialog> nativo: prende o foco,
 * fecha com Esc e devolve o foco ao botão que abriu.
 */
export function SignOutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { signOut, user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  async function confirm() {
    onClose()
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="sair-titulo"
      aria-describedby="sair-texto"
      className="m-auto w-[min(100%-32px,440px)] rounded-md border border-line bg-graphite p-0 text-ivory backdrop:bg-black/70 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-7">
        <span className="grid size-11 place-items-center rounded-full border border-gold-deep/60 text-gold">
          <LogOut size={20} strokeWidth={1.6} aria-hidden="true" />
        </span>
        <h2 id="sair-titulo" className="mt-5 text-[22px] font-semibold">
          Sair da sua conta?
        </h2>
        <p id="sair-texto" className="mt-2 text-[15px] text-warm-gray">
          {user ? <span className="text-ivory/90">{user.email}</span> : 'Você'} vai precisar entrar de novo com e-mail e senha
          para usar a busca de imóveis neste navegador.
        </p>
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onClose} autoFocus>
            Continuar conectado
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void confirm()}>
            Sair da conta
          </button>
        </div>
      </div>
    </dialog>
  )
}

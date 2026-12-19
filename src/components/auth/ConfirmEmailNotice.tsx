import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { MailCheck } from 'lucide-react'
import { useAuth } from '@/auth/context'
import { AuthError } from '@/auth/types'
import { AuthHeading, FormAlert } from './bits'
import { useBotShield } from './useBotShield'

const RESEND_SECONDS = 60

/**
 * Depois do cadastro, quando o Supabase exige confirmar o e-mail: o link do e-mail
 * abre /ativar já logado, onde o aluno informa o código.
 */
export function ConfirmEmailNotice({ email }: { email: string }) {
  const { resendConfirmation } = useAuth()
  const [cooldown, setCooldown] = useState(RESEND_SECONDS)
  const [sending, setSending] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'info'; text: string } | null>(null)
  // O reenvio também passa pelo CAPTCHA, quando ele está ligado no Supabase.
  const shield = useBotShield('recovery')

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function resend() {
    const guard = shield.check()
    if (!guard.ok) {
      setFeedback({ tone: 'error', text: guard.reason === 'honeypot' ? 'Não foi possível reenviar agora.' : guard.message })
      return
    }
    setSending(true)
    setFeedback(null)
    try {
      await resendConfirmation(email, guard.captchaToken)
      setFeedback({ tone: 'info', text: 'Enviamos um novo link. Pode levar alguns minutos.' })
      setCooldown(RESEND_SECONDS)
    } catch (err) {
      setFeedback({ tone: 'error', text: err instanceof AuthError ? err.message : 'Não foi possível reenviar agora.' })
    } finally {
      setSending(false)
      shield.reset()
    }
  }

  return (
    <div data-enter>
      <span className="grid size-14 place-items-center rounded-full border border-gold-deep/60 bg-gold/10 text-gold">
        <MailCheck size={26} strokeWidth={1.6} aria-hidden="true" />
      </span>
      <div className="mt-6" role="status">
        <AuthHeading title="Confirme seu e-mail">
          Enviamos um link para <span className="text-ivory">{email}</span>. Abra o e-mail e clique no link: você volta para
          cá já conectado, para informar o código de acesso. Se este e-mail já tiver uma conta, nenhum link novo é enviado:
          entre com sua senha ou recupere o acesso.
        </AuthHeading>
      </div>

      <ol className="mt-8 space-y-3 rounded-md border border-line bg-graphite p-5 text-[14px] text-ivory/90">
        <li className="flex gap-3"><span className="tnum font-semibold text-gold">1</span>Abra o e-mail do Apex Leilões (olhe também o spam).</li>
        <li className="flex gap-3"><span className="tnum font-semibold text-gold">2</span>Clique em confirmar e-mail.</li>
        <li className="flex gap-3"><span className="tnum font-semibold text-gold">3</span>Informe o código que você recebeu na compra do curso.</li>
      </ol>

      {feedback && (
        <div className="mt-6">
          <FormAlert tone={feedback.tone}>{feedback.text}</FormAlert>
        </div>
      )}

      <div className="mt-8 space-y-3">
        {shield.fields}
        <button type="button" className="btn btn-secondary w-full" disabled={cooldown > 0 || sending} onClick={() => void resend()}>
          {sending ? 'Reenviando…' : cooldown > 0 ? `Reenviar e-mail em ${cooldown}s` : 'Reenviar e-mail'}
        </button>
        <Link to="/entrar" className="btn btn-primary btn-lg w-full">
          Já confirmei: entrar
        </Link>
      </div>
    </div>
  )
}

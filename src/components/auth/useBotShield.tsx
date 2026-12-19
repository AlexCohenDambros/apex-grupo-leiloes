import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import { turnstileSiteKey } from '@/lib/supabase'
import { TOO_FAST_MESSAGE, botVerdict, type BotFormKind } from '@/lib/botGuard'
import { loadTurnstile } from './turnstile'

export type ShieldResult =
  | { ok: true; captchaToken: string | null }
  /** honeypot: a tela finge que deu certo (ou dá o erro genérico) e não chama o servidor. */
  | { ok: false; reason: 'honeypot' }
  | { ok: false; reason: 'too_fast' | 'captcha'; message: string }

const CAPTCHA_PENDING = 'Aguarde a verificação de segurança terminar (leva alguns segundos) e tente de novo.'
const CAPTCHA_LOAD_ERROR =
  'Não foi possível carregar a verificação de segurança. Confira sua conexão, libere este site no bloqueador de anúncios e recarregue a página.'

/**
 * Proteção contra robôs dos formulários de conta: campo escondido (honeypot), tempo mínimo de
 * preenchimento e, com VITE_TURNSTILE_SITE_KEY e o Supabase configurados, o CAPTCHA do Cloudflare
 * Turnstile, cujo token o Supabase Auth confere no servidor.
 *
 * Uso: coloque `fields` dentro do <form>, chame `check()` no envio e `reset()` depois de cada
 * tentativa (o token do CAPTCHA vale uma vez).
 */
export function useBotShield(kind: BotFormKind) {
  const siteKey = turnstileSiteKey
  const honeypotId = useId()
  const [honeypot, setHoneypot] = useState('')
  const startedAt = useRef(0)
  // Elemento do CAPTCHA (callback ref): se a tela troca de bloco, o widget é desenhado no novo.
  const [box, setBox] = useState<HTMLDivElement | null>(null)
  const widgetId = useRef<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    startedAt.current = Date.now()
  }, [])

  useEffect(() => {
    if (!siteKey || !box) return
    let cancelled = false
    loadTurnstile().then(
      (turnstile) => {
        if (cancelled) return
        widgetId.current =
          turnstile.render(box, {
            sitekey: siteKey,
            action: kind,
            theme: 'dark',
            language: 'pt-br',
            size: 'flexible',
            // Só aparece quando a Cloudflare precisa de um clique; no resto do tempo, nada na tela.
            appearance: 'interaction-only',
            callback: (t) => setToken(t),
            'expired-callback': () => setToken(null),
            'timeout-callback': () => setToken(null),
            'error-callback': () => setToken(null),
          }) ?? null
      },
      () => !cancelled && setLoadError(true),
    )
    return () => {
      cancelled = true
      if (widgetId.current) window.turnstile?.remove(widgetId.current)
      widgetId.current = null
      setToken(null)
    }
  }, [siteKey, kind, box])

  const check = useCallback((): ShieldResult => {
    const verdict = botVerdict({ kind, honeypot, startedAt: startedAt.current, now: Date.now() })
    if (verdict === 'honeypot') return { ok: false, reason: 'honeypot' }
    if (verdict === 'too_fast') return { ok: false, reason: 'too_fast', message: TOO_FAST_MESSAGE }
    if (!siteKey) return { ok: true, captchaToken: null }
    if (loadError) return { ok: false, reason: 'captcha', message: CAPTCHA_LOAD_ERROR }
    if (!token) return { ok: false, reason: 'captcha', message: CAPTCHA_PENDING }
    return { ok: true, captchaToken: token }
  }, [kind, honeypot, siteKey, loadError, token])

  const reset = useCallback(() => {
    if (!siteKey) return
    setToken(null)
    if (widgetId.current) window.turnstile?.reset(widgetId.current)
  }, [siteKey])

  const fields = (
    <>
      {/* Campo isca: invisível, fora do Tab e oculto do leitor de tela. Pessoas não preenchem. */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor={honeypotId}>Deixe este campo vazio</label>
        <input
          id={honeypotId}
          name="apx_hp"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>
      {siteKey && <div ref={setBox} className="captcha-box" />}
      {siteKey && loadError && (
        <p className="flex items-start gap-1.5 text-[13px] text-alert">
          <CircleAlert size={15} className="mt-[3px] shrink-0" aria-hidden="true" />
          {CAPTCHA_LOAD_ERROR}
        </p>
      )}
    </>
  )

  return { check, reset, fields, captchaEnabled: siteKey !== null }
}

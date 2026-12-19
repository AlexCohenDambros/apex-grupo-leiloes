/**
 * Barreiras leves contra robôs nos formulários de conta (entrar, criar conta, recuperar senha).
 * Funções puras, testadas em botGuard.test.ts.
 *
 * - Honeypot: um campo escondido de quem usa o site (fora da tela, sem foco pelo Tab e oculto do
 *   leitor de tela). Pessoas nunca o preenchem; robôs que preenchem tudo, sim.
 * - Tempo mínimo: um robô envia o formulário milissegundos depois de a página abrir.
 *
 * Isto só barra robôs simples que usam a tela. A proteção que vale contra quem chama a API
 * direto é o CAPTCHA conferido pelo Supabase Auth (Turnstile) e os limites do servidor.
 */

export type BotFormKind = 'login' | 'signup' | 'recovery'

/**
 * Tempo mínimo entre abrir o formulário e enviar. Baixo o bastante para quem usa o
 * preenchimento automático do navegador: no login, menos de 1 segundo.
 */
export const MIN_FILL_MS: Record<BotFormKind, number> = {
  login: 800,
  recovery: 1000,
  signup: 2500,
}

export type BotVerdict = 'ok' | 'honeypot' | 'too_fast'

export interface BotCheckInput {
  kind: BotFormKind
  /** Valor do campo escondido. */
  honeypot: string
  /** Quando o formulário apareceu (ms). 0 = ainda não marcado. */
  startedAt: number
  now: number
}

export function botVerdict({ kind, honeypot, startedAt, now }: BotCheckInput): BotVerdict {
  if (honeypot.trim() !== '') return 'honeypot'
  if (startedAt <= 0 || now - startedAt < MIN_FILL_MS[kind]) return 'too_fast'
  return 'ok'
}

export const TOO_FAST_MESSAGE = 'Aguarde um instante e envie de novo.'

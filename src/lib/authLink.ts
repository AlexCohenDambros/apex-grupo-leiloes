/**
 * Links de e-mail do Supabase Auth (nova senha). Funções puras, testadas em authLink.test.ts.
 *
 * O link chega de um destes jeitos, conforme o modelo do e-mail no Supabase:
 *  - `?token_hash=…&type=recovery`  modelo recomendado (README). Funciona em qualquer navegador ou
 *    aparelho, e o token só é gasto quando o aluno salva a nova senha (robôs de e-mail que "abrem"
 *    o link antes, como os do Outlook, não o invalidam).
 *  - `?code=…`  modelo padrão ({{ .ConfirmationURL }}) com o fluxo PKCE. O supabase-js troca o código
 *    pela sessão sozinho, mas só no mesmo navegador em que o link foi pedido.
 *  - `?error=…&error_code=otp_expired` ou o mesmo no `#`: link expirado, já usado ou recusado.
 *
 * A descrição do erro que vem na URL nunca é mostrada: qualquer um pode montar um link com texto
 * falso. A tela usa só o código do erro, de uma lista conhecida, e escreve a própria mensagem.
 */

export const AUTH_LINK_TYPES = ['recovery', 'signup', 'invite', 'magiclink', 'email_change', 'email'] as const
export type AuthLinkType = (typeof AUTH_LINK_TYPES)[number]

export interface AuthLinkParams {
  type: AuthLinkType | null
  /** Hash do token de uso único (`token_hash`), só com letras, números, "_" e "-". */
  tokenHash: string | null
  /** Código do fluxo PKCE (`code`). */
  code: string | null
  /** Código do erro devolvido pelo Supabase (`otp_expired`, `access_denied`…). */
  errorCode: string | null
}

/** Parâmetros que só servem ao login por link e saem da URL depois de lidos. */
const AUTH_KEYS = [
  'token_hash',
  'type',
  'code',
  'error',
  'error_code',
  'error_description',
  'access_token',
  'refresh_token',
  'expires_in',
  'expires_at',
  'token_type',
  'provider_token',
  'provider_refresh_token',
  'sb_flow_id',
]

const TOKEN_RE = /^[A-Za-z0-9_-]{8,512}$/
const ERROR_CODE_RE = /^[a-z0-9_]{1,64}$/

function paramsOf(search: string, hash: string): [URLSearchParams, URLSearchParams] {
  return [new URLSearchParams(search.replace(/^\?/, '')), new URLSearchParams(hash.replace(/^#/, ''))]
}

/** Lê o link do e-mail a partir de `location.search` e `location.hash`. Valores fora do formato viram null. */
export function parseAuthLink(search: string, hash: string): AuthLinkParams {
  const [q, h] = paramsOf(search, hash)
  const get = (key: string) => q.get(key) ?? h.get(key)

  const rawType = get('type')
  const type = (AUTH_LINK_TYPES as readonly string[]).includes(rawType ?? '') ? (rawType as AuthLinkType) : null
  const rawToken = get('token_hash')
  const rawCode = get('code')

  let errorCode: string | null = null
  if (get('error') !== null || get('error_code') !== null || get('error_description') !== null) {
    const raw = get('error_code') ?? get('error') ?? ''
    errorCode = ERROR_CODE_RE.test(raw) ? raw : 'unknown'
  }

  return {
    type,
    tokenHash: rawToken && TOKEN_RE.test(rawToken) ? rawToken : null,
    code: rawCode && TOKEN_RE.test(rawCode) ? rawCode : null,
    errorCode,
  }
}

/** Link de nova senha com token (modelo recomendado). */
export function isRecoveryTokenLink(link: AuthLinkParams): boolean {
  return link.type === 'recovery' && link.tokenHash !== null && link.errorCode === null
}

/** A URL traz algo do login por link (token, código ou erro). */
export function hasAuthLinkParams(search: string, hash: string): boolean {
  const [q, h] = paramsOf(search, hash)
  return AUTH_KEYS.some((k) => q.has(k) || h.has(k))
}

/**
 * Tira da URL os parâmetros do link, para o token não ficar no histórico nem ir no Referer.
 * Os outros parâmetros continuam. Um `#` com dados de login sai inteiro.
 */
export function stripAuthLinkParams(search: string, hash: string): { search: string; hash: string } {
  const [q, h] = paramsOf(search, hash)
  for (const k of AUTH_KEYS) q.delete(k)
  const hashIsAuth = AUTH_KEYS.some((k) => h.has(k))
  const rest = q.toString()
  return { search: rest ? `?${rest}` : '', hash: hashIsAuth ? '' : hash }
}

export type RecoveryProblem = 'expired' | 'invalid'

/** Expirado (ou já usado) x recusado por outro motivo. */
export function recoveryProblemOf(errorCode: string | null): RecoveryProblem {
  return errorCode === 'otp_expired' ? 'expired' : 'invalid'
}

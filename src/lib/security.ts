/**
 * Política de segurança do conteúdo (CSP) e chave do CAPTCHA. Funções puras, sem import.meta.env:
 * também são usadas pelo vite.config.ts no build. Testadas em security.test.ts, que confere
 * se a CSP do vercel.json continua igual à gerada aqui.
 */

/** Cloudflare Turnstile: script e iframe do CAPTCHA. */
export const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com'
export const TURNSTILE_SCRIPT = `${TURNSTILE_ORIGIN}/turnstile/v0/api.js?render=explicit`

/** Qualquer projeto Supabase (usado no vercel.json, que não lê variáveis de ambiente). */
export const SUPABASE_WILDCARD = ['https://*.supabase.co', 'wss://*.supabase.co']

/** Origem https e wss do projeto Supabase. URL inválida ou sem https: nenhuma. */
export function supabaseOrigins(url: string | null | undefined): string[] {
  if (!url) return []
  try {
    const u = new URL(url.trim())
    if (u.protocol !== 'https:') return []
    return [u.origin, `wss://${u.host}`]
  } catch {
    return []
  }
}

export interface CspOptions {
  /** Origens liberadas para o fetch do Supabase (supabaseOrigins ou SUPABASE_WILDCARD). */
  connect: string[]
  /** Libera o script e o iframe do Turnstile. */
  captcha: boolean
  /**
   * true no cabeçalho HTTP (Vercel): acrescenta frame-ancestors e upgrade-insecure-requests,
   * que o navegador ignora numa <meta>.
   */
  header: boolean
}

export function buildCsp({ connect, captcha, header }: CspOptions): string {
  const directives: [string, string[]][] = [
    ['default-src', ["'self'"]],
    ['script-src', ["'self'", ...(captcha ? [TURNSTILE_ORIGIN] : [])]],
    // React aplica estilos pelo CSSOM (não é bloqueado); 'unsafe-inline' cobre o iframe do Turnstile.
    ['style-src', ["'self'", "'unsafe-inline'"]],
    ['img-src', ["'self'", 'data:', 'blob:']],
    ['font-src', ["'self'", 'data:']],
    ['connect-src', ["'self'", ...connect]],
    ['frame-src', captcha ? [TURNSTILE_ORIGIN] : ["'none'"]],
    ['worker-src', ["'self'", 'blob:']],
    ['manifest-src', ["'self'"]],
    ['object-src', ["'none'"]],
    ['base-uri', ["'self'"]],
    ['form-action', ["'self'"]],
  ]
  if (header) directives.push(['frame-ancestors', ["'none'"]])
  const parts = directives.map(([name, values]) => `${name} ${values.join(' ')}`)
  if (header) parts.push('upgrade-insecure-requests')
  return parts.join('; ')
}

/**
 * Chave secreta do Turnstile: mesmo começo da pública ("0x…"), porém com 35 caracteres
 * (a pública tem cerca de 24). Ela fica só no Supabase, nunca no front.
 */
export function looksLikeTurnstileSecret(raw: string | null | undefined): boolean {
  const key = raw?.trim() ?? ''
  return /^[0-9]x[0-9A-Za-z_-]+$/.test(key) && key.length >= 32
}

/**
 * Chave pública (site key) do Turnstile. Formato da Cloudflare: "0x4AAAA…" (produção)
 * ou "1x0000…"/"2x0000…"/"3x0000…" (chaves de teste). Fora disso: sem CAPTCHA.
 */
export function parseTurnstileSiteKey(raw: string | null | undefined): string | null {
  const key = raw?.trim() ?? ''
  if (looksLikeTurnstileSecret(key)) return null
  return /^[0-9]x[0-9A-Za-z_-]{10,29}$/.test(key) ? key : null
}

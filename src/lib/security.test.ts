import { describe, expect, it } from 'vitest'
import vercelRaw from '../../vercel.json?raw'
import {
  SUPABASE_WILDCARD,
  TURNSTILE_ORIGIN,
  buildCsp,
  looksLikeTurnstileSecret,
  parseTurnstileSiteKey,
  supabaseOrigins,
} from './security'

interface VercelConfig {
  rewrites: { source: string; destination: string }[]
  headers: { source: string; headers: { key: string; value: string }[] }[]
}

const vercel = JSON.parse(vercelRaw) as VercelConfig
const globalHeaders = Object.fromEntries(
  (vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value]),
)

describe('supabaseOrigins', () => {
  it('libera só a origem do projeto, em https e wss', () => {
    expect(supabaseOrigins('https://abcd1234.supabase.co/')).toEqual(['https://abcd1234.supabase.co', 'wss://abcd1234.supabase.co'])
  })
  it('recusa URL sem https ou inválida', () => {
    expect(supabaseOrigins('http://abcd.supabase.co')).toEqual([])
    expect(supabaseOrigins('javascript:alert(1)')).toEqual([])
    expect(supabaseOrigins(undefined)).toEqual([])
  })
})

describe('buildCsp', () => {
  it('na <meta> (GitHub Pages): sem frame-ancestors, que a meta ignora', () => {
    const csp = buildCsp({ connect: supabaseOrigins('https://x1.supabase.co'), captcha: false, header: false })
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("script-src 'self';")
    expect(csp).toContain("connect-src 'self' https://x1.supabase.co wss://x1.supabase.co")
    expect(csp).toContain("frame-src 'none'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).not.toContain('frame-ancestors')
    expect(csp).not.toContain('unsafe-eval')
  })

  it('com CAPTCHA, libera só o script e o iframe do Turnstile', () => {
    const csp = buildCsp({ connect: [], captcha: true, header: false })
    expect(csp).toContain(`script-src 'self' ${TURNSTILE_ORIGIN}`)
    expect(csp).toContain(`frame-src ${TURNSTILE_ORIGIN}`)
  })

  it('o vercel.json usa a mesma CSP, com frame-ancestors none', () => {
    const expected = buildCsp({ connect: SUPABASE_WILDCARD, captcha: true, header: true })
    expect(globalHeaders['content-security-policy']).toBe(expected)
    expect(expected).toContain("frame-ancestors 'none'")
  })
})

describe('vercel.json', () => {
  it('manda os cabeçalhos de segurança em todas as rotas', () => {
    expect(globalHeaders['x-frame-options']).toBe('DENY')
    expect(globalHeaders['x-content-type-options']).toBe('nosniff')
    expect(globalHeaders['referrer-policy']).toBe('strict-origin-when-cross-origin')
    expect(globalHeaders['strict-transport-security']).toMatch(/max-age=\d{8,}/)
    expect(globalHeaders['permissions-policy']).toContain('camera=()')
    expect(globalHeaders['x-robots-tag']).toContain('noindex')
  })

  it('reescreve as rotas da SPA para o index.html', () => {
    expect(vercel.rewrites).toContainEqual({ source: '/(.*)', destination: '/index.html' })
  })
})

describe('chave do Turnstile', () => {
  it('aceita a chave pública e as chaves de teste', () => {
    expect(parseTurnstileSiteKey('0x4AAAAAAABkMYinukE8nzYS')).toBe('0x4AAAAAAABkMYinukE8nzYS')
    expect(parseTurnstileSiteKey(' 1x00000000000000000000AA ')).toBe('1x00000000000000000000AA')
  })
  it('sem chave ou fora do formato: sem CAPTCHA', () => {
    expect(parseTurnstileSiteKey(undefined)).toBeNull()
    expect(parseTurnstileSiteKey('')).toBeNull()
    expect(parseTurnstileSiteKey('minha-chave')).toBeNull()
  })
  it('reconhece a chave secreta, que nunca pode ir para o front', () => {
    const secret = '0x4AAAAAAABkMYinukE8nzYS_abcdefghij'
    expect(looksLikeTurnstileSecret(secret)).toBe(true)
    expect(parseTurnstileSiteKey(secret)).toBeNull()
    expect(looksLikeTurnstileSecret('1x0000000000000000000000000000000AA')).toBe(true)
    expect(looksLikeTurnstileSecret('0x4AAAAAAABkMYinukE8nzYS')).toBe(false)
  })
})

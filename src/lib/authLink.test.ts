import { describe, expect, it } from 'vitest'
import { hasAuthLinkParams, isRecoveryTokenLink, parseAuthLink, recoveryProblemOf, stripAuthLinkParams } from './authLink'

const HASH = 'pkce_0a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5'

describe('parseAuthLink', () => {
  it('lê o link de nova senha com token_hash (modelo recomendado)', () => {
    const link = parseAuthLink(`?token_hash=${HASH}&type=recovery`, '')
    expect(link).toEqual({ type: 'recovery', tokenHash: HASH, code: null, errorCode: null })
    expect(isRecoveryTokenLink(link)).toBe(true)
  })

  it('lê o código do fluxo PKCE', () => {
    const link = parseAuthLink('?code=0f3c9a2e-41b7-4c1d-9a0e-5b2f6d7c8e9a', '')
    expect(link.code).toBe('0f3c9a2e-41b7-4c1d-9a0e-5b2f6d7c8e9a')
    expect(isRecoveryTokenLink(link)).toBe(false)
  })

  it('lê o erro do link expirado, na query ou no #', () => {
    const inHash = parseAuthLink('', '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid')
    expect(inHash.errorCode).toBe('otp_expired')
    const inQuery = parseAuthLink('?error=access_denied&error_description=x', '')
    expect(inQuery.errorCode).toBe('access_denied')
  })

  it('um link com erro não vale como link de nova senha, mesmo com token', () => {
    expect(isRecoveryTokenLink(parseAuthLink(`?token_hash=${HASH}&type=recovery&error_code=otp_expired`, ''))).toBe(false)
  })

  it('descarta valores fora do formato (entrada não confiável)', () => {
    const link = parseAuthLink('?token_hash=<script>alert(1)</script>&type=admin&code=a b', '#error_code=<img src=x>')
    expect(link).toEqual({ type: null, tokenHash: null, code: null, errorCode: 'unknown' })
    expect(parseAuthLink('?token_hash=curto&type=recovery', '').tokenHash).toBeNull()
  })

  it('sem nada do login por link', () => {
    expect(parseAuthLink('?pagina=2', '#topo')).toEqual({ type: null, tokenHash: null, code: null, errorCode: null })
    expect(hasAuthLinkParams('?pagina=2', '#topo')).toBe(false)
    expect(hasAuthLinkParams(`?token_hash=${HASH}`, '')).toBe(true)
    expect(hasAuthLinkParams('', '#error=access_denied')).toBe(true)
  })
})

describe('stripAuthLinkParams', () => {
  it('tira o token e mantém os outros parâmetros', () => {
    expect(stripAuthLinkParams(`?token_hash=${HASH}&type=recovery&utm=email`, '')).toEqual({ search: '?utm=email', hash: '' })
  })

  it('tira o # com dados de login inteiro e mantém um # comum', () => {
    expect(stripAuthLinkParams('', '#error=access_denied&error_code=otp_expired')).toEqual({ search: '', hash: '' })
    expect(stripAuthLinkParams('?code=abcdefgh123', '#form')).toEqual({ search: '', hash: '#form' })
  })
})

describe('recoveryProblemOf', () => {
  it('separa link expirado de link recusado', () => {
    expect(recoveryProblemOf('otp_expired')).toBe('expired')
    expect(recoveryProblemOf('access_denied')).toBe('invalid')
    expect(recoveryProblemOf(null)).toBe('invalid')
  })
})

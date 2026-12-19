import { describe, expect, it } from 'vitest'
import { MIN_FILL_MS, botVerdict } from './botGuard'

const t0 = 1_000_000

describe('botVerdict', () => {
  it('pessoa: campo escondido vazio e tempo normal', () => {
    expect(botVerdict({ kind: 'login', honeypot: '', startedAt: t0, now: t0 + 5000 })).toBe('ok')
    expect(botVerdict({ kind: 'signup', honeypot: '', startedAt: t0, now: t0 + MIN_FILL_MS.signup })).toBe('ok')
  })

  it('robô que preenche o campo escondido, mesmo devagar', () => {
    expect(botVerdict({ kind: 'login', honeypot: 'https://spam.example', startedAt: t0, now: t0 + 60_000 })).toBe('honeypot')
    expect(botVerdict({ kind: 'recovery', honeypot: ' x ', startedAt: t0, now: t0 + 60_000 })).toBe('honeypot')
  })

  it('envio rápido demais para uma pessoa', () => {
    expect(botVerdict({ kind: 'signup', honeypot: '', startedAt: t0, now: t0 + 300 })).toBe('too_fast')
    expect(botVerdict({ kind: 'recovery', honeypot: '', startedAt: t0, now: t0 + MIN_FILL_MS.recovery - 1 })).toBe('too_fast')
  })

  it('formulário sem hora de início conta como rápido demais', () => {
    expect(botVerdict({ kind: 'login', honeypot: '', startedAt: 0, now: t0 })).toBe('too_fast')
  })

  it('o login aceita o preenchimento automático do navegador (menos de 1 s)', () => {
    expect(MIN_FILL_MS.login).toBeLessThan(1000)
    expect(MIN_FILL_MS.signup).toBeGreaterThan(MIN_FILL_MS.login)
  })
})

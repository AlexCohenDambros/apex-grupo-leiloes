import { describe, expect, it } from 'vitest'
import { mockLots } from './mock-lots'
import { roundState } from '@/lib/pricing'

describe('mockLots', () => {
  it('carrega sem erro, com ids únicos e mais de 3 páginas de 12', () => {
    const ids = mockLots.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(mockLots.length).toBeGreaterThan(36)
  })

  it('tem exemplos de praça encerrada e de praça marcada', () => {
    const now = new Date()
    const states = new Set(mockLots.map((l) => roundState(l, now)))
    expect(states.has('encerrada')).toBe(true)
    expect(states.has('agendada')).toBe(true)
  })

  it('ids seguem o formato aceito pelo banco (slug)', () => {
    for (const l of mockLots) expect(l.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)+$/)
  })
})

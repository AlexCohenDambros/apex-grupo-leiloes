import { describe, expect, it } from 'vitest'
import { countdownLabel } from './countdown'

const now = new Date('2026-11-15T12:00:00Z')
const plus = (ms: number) => new Date(now.getTime() + ms)
const H = 3_600_000

describe('countdownLabel', () => {
  it('some com 7 dias ou mais', () => {
    expect(countdownLabel(plus(7 * 24 * H), now)).toBeNull()
  })
  it('mostra dias e horas abaixo de 7 dias', () => {
    expect(countdownLabel(plus(2 * 24 * H + 4 * H + 5 * 60_000), now)).toBe('Faltam 2 d 4 h')
  })
  it('mostra horas e minutos no último dia', () => {
    expect(countdownLabel(plus(5 * H + 12 * 60_000), now)).toBe('Faltam 5 h 12 min')
  })
  it('avisa quando a praça já começou', () => {
    expect(countdownLabel(plus(-1000), now)).toBe('Praça em andamento')
  })
})

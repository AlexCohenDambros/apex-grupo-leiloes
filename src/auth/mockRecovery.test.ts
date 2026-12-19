import { describe, expect, it } from 'vitest'
import { MOCK_RECOVERY_TTL_MS, checkMockRecovery } from './mockRecovery'

const now = 1_700_000_000_000
const ticket = { email: 'ana@exemplo.com', tokenHash: 'mock_0123456789abcdef', expiresAt: now + MOCK_RECOVERY_TTL_MS }

describe('checkMockRecovery', () => {
  it('aceita o token do último pedido, dentro do prazo', () => {
    expect(checkMockRecovery(ticket, ticket.tokenHash, now)).toEqual({ ok: true, email: 'ana@exemplo.com' })
  })

  it('recusa token diferente, vazio ou sem pedido guardado', () => {
    expect(checkMockRecovery(ticket, 'mock_outro_token_000', now)).toEqual({ ok: false, reason: 'invalid' })
    expect(checkMockRecovery(ticket, '', now)).toEqual({ ok: false, reason: 'invalid' })
    expect(checkMockRecovery(null, ticket.tokenHash, now)).toEqual({ ok: false, reason: 'invalid' })
    expect(checkMockRecovery({ email: 1 }, ticket.tokenHash, now)).toEqual({ ok: false, reason: 'invalid' })
  })

  it('recusa o link depois de 1 hora', () => {
    expect(checkMockRecovery(ticket, ticket.tokenHash, now + MOCK_RECOVERY_TTL_MS)).toEqual({ ok: false, reason: 'expired' })
  })
})

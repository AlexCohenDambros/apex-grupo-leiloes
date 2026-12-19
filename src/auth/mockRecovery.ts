/**
 * Link de nova senha da autenticação SIMULADA. Imita o Supabase: um token de uso único,
 * válido por 1 hora, que só é gasto quando a nova senha é salva. Função pura, testada em
 * mockRecovery.test.ts; o armazenamento fica em mockAuth.ts.
 */

export const MOCK_RECOVERY_TTL_MS = 60 * 60 * 1000

export interface MockRecoveryTicket {
  email: string
  tokenHash: string
  /** ms desde 1970 */
  expiresAt: number
}

export type MockRecoveryCheck = { ok: true; email: string } | { ok: false; reason: 'invalid' | 'expired' }

function isTicket(v: unknown): v is MockRecoveryTicket {
  if (!v || typeof v !== 'object') return false
  const t = v as Record<string, unknown>
  return typeof t.email === 'string' && typeof t.tokenHash === 'string' && typeof t.expiresAt === 'number'
}

/** Confere o token do link contra o último pedido guardado neste navegador. */
export function checkMockRecovery(stored: unknown, tokenHash: string, now: number): MockRecoveryCheck {
  if (!isTicket(stored) || !tokenHash || stored.tokenHash !== tokenHash) return { ok: false, reason: 'invalid' }
  if (now >= stored.expiresAt) return { ok: false, reason: 'expired' }
  return { ok: true, email: stored.email }
}

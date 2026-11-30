import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Cliente Supabase do navegador. Usa SOMENTE a chave publishable (ou a anon antiga):
 * ela é pública por definição e quem protege os dados são as regras RLS do banco.
 * A chave secreta (sb_secret_… ou service_role) nunca pode chegar aqui.
 */

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY)?.trim()
const forceMock = import.meta.env.VITE_AUTH_MODE === 'mock'

function assertPublicKey(k: string): void {
  if (k.startsWith('sb_secret_')) {
    throw new Error('A chave secreta do Supabase está no .env do front. Troque pela chave publishable.')
  }
  const parts = k.split('.')
  if (parts.length === 3 && parts[1]) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))) as { role?: string }
      if (payload.role === 'service_role') {
        throw new Error('A chave service_role do Supabase está no .env do front. Troque pela chave publishable (ou anon).')
      }
    } catch (e) {
      if (e instanceof Error && e.message.includes('service_role')) throw e
    }
  }
}

function makeClient(): SupabaseClient | null {
  if (forceMock || !url || !key) return null
  assertPublicKey(key)
  return createClient(url, key, {
    auth: {
      persistSession: true, // continua logado entre visitas
      autoRefreshToken: true,
      detectSessionInUrl: true, // links de confirmação e de nova senha
      flowType: 'pkce',
    },
  })
}

export const supabase = makeClient()

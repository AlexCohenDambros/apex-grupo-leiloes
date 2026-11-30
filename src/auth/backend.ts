import { supabase } from '@/lib/supabase'
import { mockBackend } from './mockAuth'
import { createSupabaseBackend } from './supabaseAuth'
import type { AuthBackend } from './types'

/** Supabase quando o .env está configurado; simulação quando não está (ou com VITE_AUTH_MODE=mock). */
export const authBackend: AuthBackend = supabase ? createSupabaseBackend(supabase) : mockBackend

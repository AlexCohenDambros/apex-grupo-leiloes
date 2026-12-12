/**
 * Camada de acesso a dados. É o ÚNICO módulo que as telas usam para ler imóveis e fontes.
 * Supabase quando o .env está configurado; dados simulados quando não está
 * (ou com VITE_AUTH_MODE=mock), o mesmo critério da autenticação.
 */
import { supabase } from '@/lib/supabase'
import { mockRepository } from './mockRepository'
import { createSupabaseRepository } from './supabaseRepository'
import type { LotRepository } from './repositoryTypes'

export const repository: LotRepository = supabase ? createSupabaseRepository(supabase) : mockRepository

export * from './repositoryTypes'

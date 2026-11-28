/**
 * "Backend" de autenticação SIMULADO para o protótipo, sem servidor.
 *
 * - Nenhuma senha é guardada: o login aceita qualquer e-mail e senha válidos.
 * - Os dados de conta ficam só no localStorage deste navegador.
 * - Qualquer código com 8+ letras e números ativa a conta.
 *
 * Na fase com Supabase este arquivo é o único a trocar: signIn → supabase.auth.signInWithPassword,
 * signUp → supabase.auth.signUp, activate → Edge Function que valida o código no servidor
 * (com limite de tentativas), reset → supabase.auth.resetPasswordForEmail / updateUser.
 * A sessão passa a ser a do Supabase Auth, que também persiste entre visitas.
 */
import { normalizeEmail, normalizeName } from '@/lib/validation'

export type Plan = 'professional' | 'mastermind'

export interface SessionUser {
  id: string
  email: string
  firstName: string
  lastName: string
  birthDate: string | null
  status: 'pending' | 'active'
  plan: Plan | null
  termsVersion: string | null
  termsAcceptedAt: string | null
  marketingOptIn: boolean
  createdAt: string
  activatedAt: string | null
}

export interface SignUpInput {
  email: string
  password: string
  firstName: string
  lastName: string
  birthDate: string
  acceptedTerms: boolean
  marketingOptIn: boolean
}

/** Versão dos Termos e da Política aceita no cadastro (guardada junto com a data, para prova do aceite). */
export const TERMS_VERSION = 'minuta-2026-11'

export const SESSION_KEY = 'apex.session.v1'
export const USERS_KEY = 'apex.mock-users.v1'

export class AuthError extends Error {
  override name = 'AuthError'
}

const LATENCY_MS = 650
const wait = (ms = LATENCY_MS) => new Promise<void>((resolve) => setTimeout(resolve, ms))

// ---------- Armazenamento local (pode falhar em janela anônima ou com dados bloqueados) ----------

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* sem armazenamento: a sessão dura só até recarregar a página */
  }
}

function isSessionUser(v: unknown): v is SessionUser {
  if (!v || typeof v !== 'object') return false
  const u = v as Record<string, unknown>
  return (
    typeof u.id === 'string' &&
    typeof u.email === 'string' &&
    typeof u.firstName === 'string' &&
    typeof u.lastName === 'string' &&
    (u.status === 'pending' || u.status === 'active')
  )
}

function readUsers(): Record<string, SessionUser> {
  const data = readJson(USERS_KEY)
  if (!data || typeof data !== 'object') return {}
  const out: Record<string, SessionUser> = {}
  for (const [email, user] of Object.entries(data as Record<string, unknown>)) {
    if (isSessionUser(user)) out[email] = user
  }
  return out
}

function saveUser(user: SessionUser): void {
  writeJson(USERS_KEY, { ...readUsers(), [user.email]: user })
}

/** Usuário da sessão atual, ou null. Lido na abertura da página: quem entrou continua logado. */
export function readSessionUser(): SessionUser | null {
  const session = readJson(SESSION_KEY)
  if (!session || typeof session !== 'object') return null
  const email = (session as Record<string, unknown>).email
  if (typeof email !== 'string') return null
  return readUsers()[email] ?? null
}

function startSession(user: SessionUser): void {
  writeJson(SESSION_KEY, { email: user.email, signedInAt: new Date().toISOString() })
}

export function endSession(): void {
  writeJson(SESSION_KEY, null)
}

// ---------- Operações ----------

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s
}

export async function signIn(rawEmail: string, _password: string): Promise<SessionUser> {
  await wait()
  const email = normalizeEmail(rawEmail)
  let user = readUsers()[email]
  if (!user) {
    // Protótipo: e-mail desconhecido entra como aluno já ativado, com o nome tirado do e-mail.
    const local = email.split('@')[0] ?? 'aluno'
    const [first = 'Aluno', ...rest] = local.split(/[._-]+/).filter(Boolean).map(capitalize)
    const now = new Date().toISOString()
    user = {
      id: crypto.randomUUID(),
      email,
      firstName: first,
      lastName: rest.join(' '),
      birthDate: null,
      status: 'active',
      plan: 'professional',
      termsVersion: TERMS_VERSION,
      termsAcceptedAt: now,
      marketingOptIn: false,
      createdAt: now,
      activatedAt: now,
    }
    saveUser(user)
  }
  startSession(user)
  return user
}

export async function signUp(input: SignUpInput): Promise<SessionUser> {
  await wait()
  if (!input.acceptedTerms) throw new AuthError('É preciso aceitar os Termos de Uso e a Política de Privacidade.')
  const email = normalizeEmail(input.email)
  const existing = readUsers()[email]
  if (existing?.status === 'active') {
    throw new AuthError('Já existe uma conta com este e-mail. Entre com sua senha ou recupere o acesso.')
  }
  const now = new Date().toISOString()
  const user: SessionUser = {
    id: existing?.id ?? crypto.randomUUID(),
    email,
    firstName: normalizeName(input.firstName),
    lastName: normalizeName(input.lastName),
    birthDate: input.birthDate,
    status: 'pending',
    plan: null,
    termsVersion: TERMS_VERSION,
    termsAcceptedAt: now,
    marketingOptIn: input.marketingOptIn,
    createdAt: existing?.createdAt ?? now,
    activatedAt: null,
  }
  saveUser(user)
  startSession(user)
  return user
}

export async function activate(email: string, rawCode: string): Promise<SessionUser> {
  await wait(900)
  const user = readUsers()[email]
  if (!user) throw new AuthError('Sua sessão expirou. Entre de novo para ativar a conta.')
  const code = rawCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  // Protótipo: códigos que começam com MM simulam o plano Mastermind; os demais, o Professional.
  const plan: Plan = code.startsWith('MM') ? 'mastermind' : 'professional'
  const activated: SessionUser = { ...user, status: 'active', plan, activatedAt: new Date().toISOString() }
  saveUser(activated)
  return activated
}

export async function requestPasswordReset(_email: string): Promise<void> {
  // A resposta é a mesma exista ou não a conta, para não revelar quais e-mails estão cadastrados.
  await wait()
}

export async function resetPassword(_password: string): Promise<void> {
  await wait()
}

export const PLAN_LABEL: Record<Plan, string> = {
  professional: 'Leilões Professional',
  mastermind: 'Leilões Mastermind',
}

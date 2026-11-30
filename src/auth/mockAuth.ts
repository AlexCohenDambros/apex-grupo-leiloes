/**
 * Autenticação SIMULADA, sem servidor. Usada quando o Supabase não está configurado
 * ou quando VITE_AUTH_MODE=mock (testes automáticos e demonstrações offline).
 *
 * - Nenhuma senha é guardada: o login aceita qualquer e-mail e senha válidos.
 * - Os dados de conta ficam só no localStorage deste navegador.
 * - Qualquer código com 8+ letras e números ativa a conta (MM… simula o Mastermind).
 */
import { normalizeEmail, normalizeName } from '@/lib/validation'
import { AuthError, TERMS_VERSION, type AuthBackend, type Plan, type SessionUser, type SignUpInput } from './types'

export const SESSION_KEY = 'apex.session.v1'
export const USERS_KEY = 'apex.mock-users.v1'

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
    (u.status === 'pending' || u.status === 'active' || u.status === 'suspended')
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

function readSessionUser(): SessionUser | null {
  const session = readJson(SESSION_KEY)
  if (!session || typeof session !== 'object') return null
  const email = (session as Record<string, unknown>).email
  if (typeof email !== 'string') return null
  return readUsers()[email] ?? null
}

function startSession(user: SessionUser): void {
  writeJson(SESSION_KEY, { email: user.email, signedInAt: new Date().toISOString() })
}

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s
}

export const mockBackend: AuthBackend = {
  mode: 'mock',

  initialUser: () => readSessionUser(),

  loadUser: async () => readSessionUser(),

  subscribe(onChange) {
    // Sair (ou entrar) em uma aba vale para as outras abas abertas.
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === SESSION_KEY || e.key === USERS_KEY) onChange(readSessionUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  },

  async signIn(rawEmail, _password) {
    await wait()
    const email = normalizeEmail(rawEmail)
    let user = readUsers()[email]
    if (!user) {
      // E-mail desconhecido entra como aluno já ativado, com o nome tirado do e-mail.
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
  },

  async signUp(input: SignUpInput) {
    await wait()
    if (!input.acceptedTerms) throw new AuthError('É preciso aceitar os Termos de Uso e a Política de Privacidade.', 'signup_rejected')
    const email = normalizeEmail(input.email)
    const existing = readUsers()[email]
    if (existing?.status === 'active') {
      throw new AuthError('Já existe uma conta com este e-mail. Entre com sua senha ou recupere o acesso.', 'email_taken')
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
    return { user, needsEmailConfirmation: false }
  },

  async activate(rawCode) {
    await wait(900)
    const user = readSessionUser()
    if (!user) throw new AuthError('Sua sessão expirou. Entre de novo para ativar a conta.', 'session_expired')
    const code = rawCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
    const plan: Plan = code.startsWith('MM') ? 'mastermind' : 'professional'
    const activated: SessionUser = { ...user, status: 'active', plan, activatedAt: new Date().toISOString() }
    saveUser(activated)
    return activated
  },

  resendConfirmation: () => wait(),

  // A resposta é a mesma exista ou não a conta, para não revelar quais e-mails estão cadastrados.
  requestPasswordReset: () => wait(),

  resetPassword: () => wait(),

  async signOut() {
    writeJson(SESSION_KEY, null)
  },
}

/**
 * Regras de validação dos formulários de conta. Funções puras, testadas em validation.test.ts.
 * Na fase com Supabase, as mesmas regras continuam no front (retorno imediato) e o servidor
 * valida de novo: nada aqui substitui a validação do backend.
 */

// ---------- E-mail ----------

const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase()
}

export function validateEmail(raw: string): string | null {
  const email = normalizeEmail(raw)
  if (!email) return 'Informe seu e-mail.'
  if (email.length > 254 || !EMAIL_RE.test(email)) return 'Digite um e-mail válido, como nome@exemplo.com.'
  return null
}

// ---------- Senha ----------

export const PASSWORD_MIN = 8
/** Limite do bcrypt usado pelo Supabase Auth: acima de 72 bytes o resto é ignorado. */
export const PASSWORD_MAX = 72

export interface PasswordRule {
  id: 'length' | 'lower' | 'upper' | 'number' | 'symbol'
  label: string
  test: (password: string) => boolean
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  { id: 'length', label: `Pelo menos ${PASSWORD_MIN} caracteres`, test: (p) => p.length >= PASSWORD_MIN },
  { id: 'upper', label: 'Uma letra maiúscula', test: (p) => /\p{Lu}/u.test(p) },
  { id: 'lower', label: 'Uma letra minúscula', test: (p) => /\p{Ll}/u.test(p) },
  { id: 'number', label: 'Um número', test: (p) => /\d/.test(p) },
  { id: 'symbol', label: 'Um símbolo, como ! @ # $ %', test: (p) => /[^\p{L}\d\s]/u.test(p) },
]

export type StrengthLevel = 'empty' | 'weak' | 'medium' | 'strong'

export interface PasswordStrength {
  /** Quantas regras a senha cumpre, de 0 a 5. */
  score: number
  /** Fração preenchida da barra, de 0 a 1. */
  ratio: number
  level: StrengthLevel
  passed: Record<PasswordRule['id'], boolean>
}

export function passwordStrength(password: string): PasswordStrength {
  const passed = Object.fromEntries(PASSWORD_RULES.map((r) => [r.id, r.test(password)])) as PasswordStrength['passed']
  const score = Object.values(passed).filter(Boolean).length
  let level: StrengthLevel
  if (password.length === 0) level = 'empty'
  else if (score === PASSWORD_RULES.length) level = 'strong'
  // Abaixo do tamanho mínimo a barra continua vermelha, mesmo com várias regras cumpridas.
  else if (score >= 3 && passed.length) level = 'medium'
  else level = 'weak'
  return { score, ratio: password.length === 0 ? 0 : score / PASSWORD_RULES.length, level, passed }
}

export function validateNewPassword(password: string): string | null {
  if (!password) return 'Crie uma senha.'
  if (password.length > PASSWORD_MAX) return `Use no máximo ${PASSWORD_MAX} caracteres.`
  if (passwordStrength(password).level !== 'strong') return 'A senha ainda não cumpre todas as regras abaixo.'
  return null
}

export function validatePasswordConfirmation(password: string, confirmation: string): string | null {
  if (!confirmation) return 'Repita a senha.'
  if (password !== confirmation) return 'As senhas não são iguais.'
  return null
}

// ---------- Nome e sobrenome ----------

const NAME_RE = /^\p{L}(?:[\p{L}'’ -]*\p{L})?$/u

export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ')
}

export function validateName(raw: string, field: 'nome' | 'sobrenome'): string | null {
  const name = normalizeName(raw)
  if (!name) return field === 'nome' ? 'Informe seu nome.' : 'Informe seu sobrenome.'
  if (name.length < 2) return 'Use pelo menos 2 letras.'
  if (name.length > 60) return 'Use no máximo 60 caracteres.'
  if (!NAME_RE.test(name)) return 'Use só letras, espaços, hífen ou apóstrofo.'
  return null
}

// ---------- Data de nascimento ----------

/** Idade mínima: arrematar exige capacidade civil plena (Código Civil, art. 5º). */
export const MIN_AGE = 18

export function ageOn(birthIso: string, now: Date): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthIso)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const birth = new Date(y, mo - 1, d)
  // Rejeita datas que o JS "corrige", como 31/02.
  if (birth.getFullYear() !== y || birth.getMonth() !== mo - 1 || birth.getDate() !== d) return null
  let age = now.getFullYear() - y
  const hadBirthday = now.getMonth() > mo - 1 || (now.getMonth() === mo - 1 && now.getDate() >= d)
  if (!hadBirthday) age -= 1
  return age
}

export function validateBirthDate(birthIso: string, now: Date): string | null {
  if (!birthIso) return 'Informe sua data de nascimento.'
  const age = ageOn(birthIso, now)
  if (age === null || age > 120) return 'Digite uma data válida.'
  if (age < 0) return 'A data não pode estar no futuro.'
  if (age < MIN_AGE) return `É preciso ter ${MIN_AGE} anos ou mais para criar uma conta.`
  return null
}

/** Máscara do campo de data no formato brasileiro: "20051990" → "20/05/1990". */
export function formatBirthDateInput(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8)
  if (d.length <= 2) return d
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`
}

/** "20/05/1990" → "1990-05-20". null se a data estiver incompleta. */
export function birthInputToIso(masked: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(masked)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null
}

export function validateBirthDateInput(masked: string, now: Date): string | null {
  if (!masked) return 'Informe sua data de nascimento.'
  const iso = birthInputToIso(masked)
  if (!iso) return 'Digite a data completa, como 20/05/1990.'
  return validateBirthDate(iso, now)
}

// ---------- Código de acesso ----------

export const CODE_MIN = 8
export const CODE_MAX = 24

/** Deixa só letras e números, em maiúsculas, agrupados de 4 em 4: "APX7-K2M9-QX4T". */
export function formatAccessCode(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_MAX)
  return clean.replace(/(.{4})(?=.)/g, '$1-')
}

export function validateAccessCode(raw: string): string | null {
  const clean = raw.replace(/[^A-Za-z0-9]/g, '')
  if (!clean) return 'Digite o código que você recebeu.'
  if (clean.length < CODE_MIN) return `O código tem pelo menos ${CODE_MIN} letras e números.`
  return null
}

// ---------- Redirecionamento depois do login ----------

const AUTH_PATHS = ['/entrar', '/cadastro', '/ativar', '/recuperar-senha', '/redefinir-senha']

/**
 * Aceita só caminhos internos (evita open redirect: "//site.com", "https://…", "/\\site.com").
 * Qualquer outra coisa volta para a página inicial.
 */
export function safeRedirect(raw: string | null | undefined, fallback = '/'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return fallback
  try {
    const base = 'http://apex.invalid'
    const url = new URL(raw, base)
    if (url.origin !== base) return fallback
    if (AUTH_PATHS.includes(url.pathname)) return fallback
    return url.pathname + url.search + url.hash
  } catch {
    return fallback
  }
}

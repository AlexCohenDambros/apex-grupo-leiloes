import { describe, expect, it } from 'vitest'
import {
  ageOn,
  birthInputToIso,
  formatBirthDateInput,
  validateBirthDateInput,
  formatAccessCode,
  passwordStrength,
  safeRedirect,
  validateAccessCode,
  validateBirthDate,
  validateEmail,
  validateName,
  validateNewPassword,
  validatePasswordConfirmation,
} from './validation'

const NOW = new Date(2026, 10, 28, 12) // 28/11/2026

describe('validateEmail', () => {
  it('aceita e-mails comuns', () => {
    expect(validateEmail('ana.souza@gmail.com')).toBeNull()
    expect(validateEmail('  Ana@Empresa.com.br ')).toBeNull()
  })
  it('recusa formatos inválidos', () => {
    for (const bad of ['', 'ana', 'ana@', 'ana@gmail', 'ana@.com', 'ana @gmail.com', 'ana@gmail.c', 'a@b..com']) {
      expect(validateEmail(bad), bad).not.toBeNull()
    }
  })
})

describe('passwordStrength', () => {
  it('fica vazia sem senha', () => {
    expect(passwordStrength('')).toMatchObject({ level: 'empty', ratio: 0 })
  })
  it('sobe de fraca para média e forte conforme as regras', () => {
    expect(passwordStrength('abc').level).toBe('weak')
    expect(passwordStrength('abcdefgh').level).toBe('weak')
    expect(passwordStrength('Abcdefgh').level).toBe('medium')
    expect(passwordStrength('Abcdefg1').level).toBe('medium')
    expect(passwordStrength('Abcdef1!').level).toBe('strong')
  })
  it('fica vermelha enquanto não chega a 8 caracteres', () => {
    expect(passwordStrength('Ab1!').level).toBe('weak')
    expect(passwordStrength('Abc1').level).toBe('weak')
  })
  it('reconhece letras acentuadas', () => {
    expect(passwordStrength('Ção').passed).toMatchObject({ upper: true, lower: true })
  })
  it('conta o score', () => {
    expect(passwordStrength('Abcdef1!')).toMatchObject({ score: 5, ratio: 1 })
  })
})

describe('validateNewPassword e confirmação', () => {
  it('exige todas as regras', () => {
    expect(validateNewPassword('Abcdefg1')).not.toBeNull()
    expect(validateNewPassword('Abcdef1!')).toBeNull()
  })
  it('limita a 72 caracteres', () => {
    expect(validateNewPassword('Aa1!' + 'x'.repeat(69))).not.toBeNull()
  })
  it('compara senha e confirmação', () => {
    expect(validatePasswordConfirmation('Abcdef1!', 'Abcdef1!')).toBeNull()
    expect(validatePasswordConfirmation('Abcdef1!', 'Abcdef1?')).toBe('As senhas não são iguais.')
    expect(validatePasswordConfirmation('Abcdef1!', '')).not.toBeNull()
  })
})

describe('validateName', () => {
  it('aceita nomes com acento, hífen e apóstrofo', () => {
    for (const ok of ['Ana', 'João Pedro', 'D’Ávila', 'Sant-Anna', "O'Neil"]) expect(validateName(ok, 'nome'), ok).toBeNull()
  })
  it('recusa números, símbolos e nomes curtos', () => {
    for (const bad of ['', 'A', 'Ana1', '<script>', 'Ana!']) expect(validateName(bad, 'nome'), bad).not.toBeNull()
  })
})

describe('data de nascimento', () => {
  it('calcula a idade considerando o aniversário', () => {
    expect(ageOn('2008-11-28', NOW)).toBe(18)
    expect(ageOn('2008-11-29', NOW)).toBe(17)
  })
  it('recusa datas impossíveis', () => {
    expect(ageOn('2000-02-31', NOW)).toBeNull()
    expect(validateBirthDate('2000-02-31', NOW)).toBe('Digite uma data válida.')
  })
  it('exige 18 anos', () => {
    expect(validateBirthDate('2008-11-28', NOW)).toBeNull()
    expect(validateBirthDate('2008-11-29', NOW)).toMatch(/18 anos/)
    expect(validateBirthDate('2030-01-01', NOW)).toMatch(/futuro/)
    expect(validateBirthDate('1890-01-01', NOW)).toBe('Digite uma data válida.')
  })
})

describe('campo de data DD/MM/AAAA', () => {
  it('insere as barras enquanto digita', () => {
    expect(formatBirthDateInput('2')).toBe('2')
    expect(formatBirthDateInput('2005')).toBe('20/05')
    expect(formatBirthDateInput('20051990')).toBe('20/05/1990')
    expect(formatBirthDateInput('20/05/1990999')).toBe('20/05/1990')
    expect(formatBirthDateInput('ab20c05')).toBe('20/05')
  })
  it('converte para aaaa-mm-dd e valida', () => {
    expect(birthInputToIso('20/05/1990')).toBe('1990-05-20')
    expect(birthInputToIso('20/05/19')).toBeNull()
    expect(validateBirthDateInput('20/05/1990', NOW)).toBeNull()
    expect(validateBirthDateInput('20/05', NOW)).toMatch(/completa/)
    expect(validateBirthDateInput('31/02/1990', NOW)).toBe('Digite uma data válida.')
    expect(validateBirthDateInput('29/11/2008', NOW)).toMatch(/18 anos/)
    expect(validateBirthDateInput('', NOW)).not.toBeNull()
  })
})

describe('código de acesso', () => {
  it('formata em grupos de 4, em maiúsculas', () => {
    expect(formatAccessCode('apx7k2m9qx4t')).toBe('APX7-K2M9-QX4T')
    expect(formatAccessCode('ab c-d!')).toBe('ABCD')
  })
  it('exige pelo menos 8 letras e números', () => {
    expect(validateAccessCode('APX7-K2M9')).toBeNull()
    expect(validateAccessCode('APX7-K2M')).not.toBeNull()
    expect(validateAccessCode('')).not.toBeNull()
  })
})

describe('safeRedirect', () => {
  it('mantém caminhos internos', () => {
    expect(safeRedirect('/imovel/cx-1?x=1#a')).toBe('/imovel/cx-1?x=1#a')
    expect(safeRedirect('/busca?cidade=Curitiba')).toBe('/busca?cidade=Curitiba')
  })
  it('bloqueia destinos externos e telas de login', () => {
    for (const bad of ['https://mal.com', '//mal.com', '/\\mal.com', 'javascript:alert(1)', '', null, '/entrar', '/cadastro?x=1']) {
      expect(safeRedirect(bad), String(bad)).toBe('/')
    }
  })
})

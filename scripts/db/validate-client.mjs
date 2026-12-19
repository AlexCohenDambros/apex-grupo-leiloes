// Valida src/data/supabaseRepository.ts contra o banco real (PGlite): nomes dos parâmetros das RPCs,
// O fuso precisa ser o de Brasília ANTES de carregar os dados: as datas fictícias usam a hora local.
process.env.TZ = 'America/Sao_Paulo'
// conversão do JSON e igualdade com a simulação (mockRepository).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
const { createSupabaseRepository, mockRepository, DEFAULT_FILTERS } = await import('../../node_modules/.cache/apex-db/entry.js')

const ROOT = fileURLToPath(new URL('../..', import.meta.url)).replace(/[\\/]+$/, '')
const read = (p) => readFileSync(`${ROOT}/${p}`, 'utf8')
const results = []
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  → ' + extra : ''}`) }

const db = await PGlite.create({ extensions: { pgcrypto, pg_trgm } })
await db.exec(`
  create schema if not exists extensions; create schema if not exists auth;
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb, email_confirmed_at timestamptz default now(), created_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth, extensions to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`)
await db.exec(read('supabase/migrations/20261129000000_profiles_access_codes.sql'))
await db.exec(read('supabase/migrations/20261211000000_lots.sql'))
await db.exec(read('supabase/migrations/20261218000000_lots_type_outro.sql'))
await db.exec(read('supabase/migrations/20261218120000_redeem_confirmed_email.sql'))
await db.exec(read('supabase/seed/demo_lots.sql'))
const uid = (await db.query(`insert into auth.users (email, raw_user_meta_data) values ('a@exemplo.com', '{"first_name":"Ana","last_name":"Souza","birth_date":"1990-01-01","terms_version":"v1"}') returning id`)).rows[0].id
await db.query(`update public.profiles set status = 'active', plan = 'professional' where id = $1`, [uid])

// Tipos dos parâmetros, como o PostgREST resolve pela assinatura da função.
const TYPES = { p_types: 'text[]', p_modalities: 'text[]', p_sources: 'text[]', p_price_min: 'numeric', p_price_max: 'numeric',
  p_min_discount: 'numeric', p_round_within_days: 'int', p_page: 'int', p_page_size: 'int', p_limit: 'int',
  p_financing: 'boolean', p_fgts: 'boolean' }
let lastRole = 'authenticated'
const calls = []
// Cliente falso com a mesma interface usada do supabase-js: rpc(fn, args).abortSignal(signal) → { data, error }.
const fakeClient = {
  rpc(fn, args = {}) {
    const run = async () => {
      calls.push(fn)
      const keys = Object.keys(args)
      const sql = `select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}::${TYPES[k] ?? 'text'}`).join(', ')}) as data`
      await db.exec(`set role ${lastRole}`)
      await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [lastRole === 'authenticated' ? uid : ''])
      try {
        const r = await db.query(sql, keys.map((k) => args[k]))
        return { data: r.rows[0].data, error: null }
      } catch (e) {
        return { data: null, error: { message: e.message, code: e.code ?? (e.message.includes('Acesso restrito') ? '42501' : undefined) } }
      } finally {
        await db.exec('reset role')
      }
    }
    const p = run()
    return Object.assign(p, { abortSignal: () => p })
  },
}

const repo = createSupabaseRepository(fakeClient)
const strip = (v) => ({
  id: v.lot.id, price: v.price.value, basis: v.price.basis, round: v.price.round?.number ?? null,
  discount: v.discount === null ? null : Math.round(v.discount * 1e9), m2: v.pricePerM2 === null ? null : Math.round(v.pricePerM2 * 100),
  next: v.nextRoundAt?.getTime() ?? null, state: v.roundState, source: v.source.name, rounds: v.lot.rounds.length,
  area: v.lot.privateAreaM2, beds: v.lot.bedrooms, flags: v.lot.riskFlags.join(','), city: v.lot.city,
})

const combos = [{}, { city: 'Curitiba', sort: 'desconto-desc' }, { types: ['casa'], priceMax: 400000 }, { roundWithinDays: 7, sort: 'praca-asc' },
  { sources: ['caixa'], fgts: true }, { modalities: ['judicial', 'extrajudicial'], minDiscount: 0.3, sort: 'm2-asc' }]
let diffs = []
for (const c of combos) {
  const f = { ...DEFAULT_FILTERS, ...c }
  for (const page of [1, 2]) {
    const a = await repo.searchLots(f, page)
    const b = await mockRepository.searchLots(f, page)
    if (a.total !== b.total || a.pageCount !== b.pageCount || JSON.stringify(a.items.map(strip)) !== JSON.stringify(b.items.map(strip))) {
      diffs.push(`${JSON.stringify(c)} p${page}: ${a.total}/${b.total}`)
      if (diffs.length === 1) {
        const ai = a.items.map(strip), bi = b.items.map(strip)
        const k = ai.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(bi[i]))
        diffs.push(`supabase ${JSON.stringify(ai[k])} x mock ${JSON.stringify(bi[k])}`)
      }
    }
  }
}
check(`searchLots (Supabase) = simulação, campo a campo, em ${combos.length * 2} páginas`, diffs.length === 0, diffs.slice(0, 2).join(' | '))

const lotA = await repo.getLot('mg-42015')
const lotB = await mockRepository.getLot('mg-42015')
check('getLot: documentos, outra fonte e link convertidos', lotA.lot.documents.length === 2 && lotA.lot.alsoListedOn[0].sourceName === 'Caixa'
  && lotA.lot.lotUrl === lotB.lot.lotUrl && lotA.source.baseUrl === lotB.source.baseUrl && JSON.stringify(strip(lotA)) === JSON.stringify(strip(lotB)))
const hist = await repo.getLot('nk-20931')
check('getLot: histórico com data e campos', hist.lot.history.length === 1 && hist.lot.history[0].field === 'preco' && !Number.isNaN(Date.parse(hist.lot.history[0].at)))
check('getLot: inexistente vira null', (await repo.getLot('zz-000')) === null)

const optsA = await repo.getFilterOptions()
const optsB = await mockRepository.getFilterOptions()
check('getFilterOptions igual', JSON.stringify([...optsA.cities].sort()) === JSON.stringify([...optsB.cities].sort()) && JSON.stringify(optsA.sources) === JSON.stringify(optsB.sources))

const statsA = await repo.getStats()
const statsB = await mockRepository.getStats()
check('getStats igual (lotes, fontes, cidades, menor preço)', statsA.activeLots === statsB.activeLots && statsA.activeSources === statsB.activeSources
  && JSON.stringify([...statsA.cities].sort((x, y) => x.city < y.city ? -1 : 1)) === JSON.stringify([...statsB.cities].sort((x, y) => x.city < y.city ? -1 : 1)))

const showA = await repo.getShowcase(3)
const showB = await mockRepository.getShowcase(3)
check('getShowcase igual', JSON.stringify(showA.map(strip)) === JSON.stringify(showB.map(strip)))

const healthA = await repo.getSourceHealth()
check('getSourceHealth convertido (taxa de falhas e cliques)', healthA.length === 4 && healthA.find((s) => s.id === 'mega').lastRun.parseErrorRate > 0.05
  && healthA.find((s) => s.id === 'caixa').clicks7d === 312 && typeof healthA[0].lastRun.read === 'number')

await repo.registerClick('mg-41872')
check('registerClick chama a função certa', calls.includes('register_click') && (await db.query('select count(*)::int n from public.clicks where user_id = $1', [uid])).rows[0].n === 1)

lastRole = 'anon'
const anonStats = await repo.getStats()
check('visitante: getStats funciona', anonStats.activeLots === statsB.activeLots)
let denied = null
try { await repo.searchLots(DEFAULT_FILTERS, 1) } catch (e) { denied = e }
check('visitante: searchLots recusado com erro tratado', denied?.name === 'DataError', denied?.message)

console.log(`\n${results.filter(Boolean).length}/${results.length} PASS`)
process.exit(results.every(Boolean) ? 0 : 1)

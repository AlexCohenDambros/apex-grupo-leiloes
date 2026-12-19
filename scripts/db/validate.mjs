// Valida as migrações e o seed num Postgres real (PGlite), simulando o ambiente do Supabase.
// O fuso precisa ser o de Brasília ANTES de carregar os dados: as datas fictícias usam a hora local.
process.env.TZ = 'America/Sao_Paulo'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
const { mockLots, filterAndSort, statsOf, toView, DEFAULT_FILTERS } = await import('../../node_modules/.cache/apex-db/entry.js')

const ROOT = fileURLToPath(new URL('../..', import.meta.url)).replace(/[\\/]+$/, '')
const read = (p) => readFileSync(`${ROOT}/${p}`, 'utf8')

const results = []
const check = (name, ok, extra = '') => {
  results.push(ok)
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  → ' + extra : ''}`)
}
const fails = async (fn) => {
  try { await fn(); return null } catch (e) { return e.message }
}

const db = await PGlite.create({ extensions: { pgcrypto, pg_trgm } })

// ---------- Ambiente equivalente ao do Supabase ----------
await db.exec(`
  create schema if not exists extensions;
  create schema if not exists auth;
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb,
    email_confirmed_at timestamptz default now(),
    created_at timestamptz default now()
  );
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth, extensions to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  -- Padrão do Supabase: tabelas e funções novas em public nascem liberadas para anon e authenticated.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`)

const asRole = async (role, uid, sql, params = []) => {
  await db.exec(`set role ${role}`)
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid ?? ''])
  try {
    return await db.query(sql, params)
  } finally {
    await db.exec('reset role')
    await db.query(`select set_config('request.jwt.claim.sub', '', false)`)
  }
}
const asUser = (uid, sql, params) => asRole('authenticated', uid, sql, params)
const asAnon = (sql, params) => asRole('anon', null, sql, params)

// ---------- Migrações e seed ----------
let err = await fails(() => db.exec(read('supabase/migrations/20261129000000_profiles_access_codes.sql')))
check('migração 1 (perfis e códigos) roda sem erro', !err, err ?? '')
err = await fails(() => db.exec(read('supabase/migrations/20261211000000_lots.sql')))
check('migração 2 (lotes) roda sem erro', !err, err ?? '')
err = await fails(() => db.exec(read('supabase/migrations/20261218000000_lots_type_outro.sql')))
check('migração 3 (tipo outro) roda sem erro', !err, err ?? '')
err = await fails(() => db.exec(read('supabase/migrations/20261218000000_lots_type_outro.sql')))
check('migração 3 pode rodar de novo', !err, err ?? '')
err = await fails(() => db.exec(read('supabase/migrations/20261218120000_redeem_confirmed_email.sql')))
check('migração 4 (código ligado ao e-mail exige confirmação) roda sem erro', !err, err ?? '')
err = await fails(() => db.exec(read('supabase/migrations/20261218120000_redeem_confirmed_email.sql')))
check('migração 4 pode rodar de novo', !err, err ?? '')
let t0 = Date.now()
err = await fails(() => db.exec(read('supabase/seed/demo_lots.sql')))
check('seed de demonstração roda sem erro', !err, err ? err : `${Date.now() - t0} ms`)
err = await fails(() => db.exec(read('supabase/seed/demo_lots.sql')))
const lotCount = (await db.query('select count(*)::int n from public.lots')).rows[0].n
check('seed pode rodar de novo sem duplicar', !err && lotCount === mockLots.length, `${lotCount} lotes`)

// ---------- Contas e códigos ----------
const signup = (email, meta) =>
  db.query(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [email, meta]).then((r) => r.rows[0].id)
const meta = (birth = '1990-05-20') => ({ first_name: 'Ana', last_name: 'Souza', birth_date: birth, terms_version: 'minuta-2026-11', marketing_opt_in: false })

const userA = await signup('ana@exemplo.com', meta())
const userB = await signup('bruno@exemplo.com', meta())
const profileA = (await db.query('select status, plan, terms_accepted_at from public.profiles where id = $1', [userA])).rows[0]
check('cadastro cria perfil pendente com aceite registrado', profileA?.status === 'pending' && !!profileA.terms_accepted_at)
check('cadastro de menor de 18 anos é recusado no servidor', !!(await fails(() => signup('menor@exemplo.com', meta('2012-01-01')))))
check('cadastro sem aceite dos termos é recusado no servidor', !!(await fails(() => signup('x@exemplo.com', { ...meta(), terms_version: '' }))))

const codes = (await db.query(`select access_code from public.generate_access_codes('professional', 3)`)).rows.map((r) => r.access_code)
check('gera códigos no formato XXXX-XXXX-XXXX', codes.every((c) => /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(c)), codes[0])
const stored = (await db.query('select code_hash, code_hint from public.access_codes limit 1')).rows[0]
check('código guardado só como hash', stored.code_hash.length === 64 && !codes.some((c) => stored.code_hash.includes(c.replace(/-/g, ''))))

check('aluno pendente não acessa a busca', !!(await fails(() => asUser(userA, 'select public.search_lots()'))))
let r = (await asUser(userA, 'select public.redeem_access_code($1) as r', [codes[0].toLowerCase()])).rows[0].r
check('ativação com código válido (minúsculas aceitas)', r.ok === true && r.plan === 'professional', JSON.stringify(r))
r = (await asUser(userB, 'select public.redeem_access_code($1) as r', [codes[0]])).rows[0].r
check('o mesmo código não ativa outra conta', r.ok === false && r.error === 'invalid_code', JSON.stringify(r))
r = (await asUser(userA, 'select public.redeem_access_code($1) as r', [codes[1]])).rows[0].r
const c1 = (await db.query(`select status from public.access_codes where code_hash = encode(extensions.digest($1, 'sha256'), 'hex')`, [codes[1].replace(/-/g, '')])).rows[0]
check('conta já ativa não gasta outro código do mesmo plano', r.error === 'already_active' && c1.status === 'issued')
for (let i = 0; i < 4; i++) await asUser(userB, 'select public.redeem_access_code($1)', ['ERRADO' + i + 'XXXX'])
r = (await asUser(userB, 'select public.redeem_access_code($1) as r', [codes[2]])).rows[0].r
check('5ª tentativa errada ainda é avaliada', r.ok === true || r.error === 'invalid_code' || r.error === 'too_many_attempts', JSON.stringify(r))
const userC = await signup('carla@exemplo.com', meta())
for (let i = 0; i < 5; i++) await asUser(userC, 'select public.redeem_access_code($1)', ['ERRADO' + i + 'YYYY'])
const freshCode = (await db.query(`select access_code from public.generate_access_codes('mastermind', 1)`)).rows[0].access_code
r = (await asUser(userC, 'select public.redeem_access_code($1) as r', [freshCode])).rows[0].r
check('depois de 5 erros em 15 min, bloqueia até código válido', r.error === 'too_many_attempts', JSON.stringify(r))
check('aluno não consegue se promover a ativo', !!(await fails(() => asUser(userC, `update public.profiles set status = 'active' where id = $1`, [userC]))))
const upd = await asUser(userA, `update public.profiles set first_name = 'Ana Maria' where id = $1`, [userB])
check('aluno não altera o perfil de outra pessoa', upd.affectedRows === 0)
check('navegador não lê a tabela de códigos', !!(await fails(() => asUser(userA, 'select * from public.access_codes'))))

// Código gerado com o e-mail do comprador: só a conta com esse e-mail, e com o e-mail confirmado.
const userD = (await db.query(`insert into auth.users (email, raw_user_meta_data, email_confirmed_at) values ($1, $2, null) returning id`,
  ['diego@exemplo.com', meta()])).rows[0].id
const userE = await signup('eva@exemplo.com', meta())
const bound = (await db.query(`select access_code from public.generate_access_codes('professional', 1, 'Diego@Exemplo.com')`)).rows[0].access_code
const boundStatus = async () => (await db.query(`select status from public.access_codes where code_hash = encode(extensions.digest($1, 'sha256'), 'hex')`, [bound.replace(/-/g, '')])).rows[0].status
r = (await asUser(userE, 'select public.redeem_access_code($1) as r', [bound])).rows[0].r
check('código com e-mail do comprador não ativa conta de outro e-mail', r.error === 'invalid_code', JSON.stringify(r))
r = (await asUser(userD, 'select public.redeem_access_code($1) as r', [bound])).rows[0].r
check('código com e-mail do comprador exige o e-mail confirmado (e não é gasto)', r.error === 'email_not_confirmed' && (await boundStatus()) === 'issued', JSON.stringify(r))
await db.query('update auth.users set email_confirmed_at = now() where id = $1', [userD])
r = (await asUser(userD, 'select public.redeem_access_code($1) as r', [bound])).rows[0].r
check('com o e-mail confirmado, o código do comprador ativa a conta', r.ok === true && (await boundStatus()) === 'redeemed', JSON.stringify(r))
check('visitante não chama a ativação', !!(await fails(() => asAnon('select public.redeem_access_code($1)', [codes[2]]))))

// ---------- Segurança dos lotes ----------
check('visitante não lê a tabela de lotes', !!(await fails(() => asAnon('select * from public.lots'))))
check('aluno também não lê a tabela de lotes direto', !!(await fails(() => asUser(userA, 'select * from public.lots'))))
check('visitante não chama a busca', !!(await fails(() => asAnon('select public.search_lots()'))))
check('visitante não chama a página do imóvel', !!(await fails(() => asAnon(`select public.get_lot('mg-41872')`))))
check('visitante não grava lotes', !!(await fails(() => asAnon(`select public.upsert_lot('{}'::jsonb)`))))
check('aluno não grava lotes', !!(await fails(() => asUser(userA, `select public.upsert_lot('{}'::jsonb)`))))

// Varredura de permissões: nada novo pode nascer liberado para o navegador sem querer.
const tablesFor = async (role, privs) => (await db.query(
  `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p') and has_table_privilege($1, c.oid, $2) order by 1`, [role, privs])).rows.map((x) => x.relname)
check('visitante (anon) não tem acesso a nenhuma tabela ou view', (await tablesFor('anon', 'select, insert, update, delete')).length === 0)
const authTables = await tablesFor('authenticated', 'select, insert, update, delete')
check('aluno logado só lê o próprio perfil (nenhuma outra tabela)', JSON.stringify(authTables) === '["profiles"]', authTables.join(','))
const fnsFor = async (role) => (await db.query(
  `select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and has_function_privilege($1, p.oid, 'execute') order by 1`, [role])).rows.map((x) => x.proname)
const anonFns = await fnsFor('anon')
check('visitante só chama get_lot_stats e get_showcase_lots', JSON.stringify(anonFns) === '["get_lot_stats","get_showcase_lots"]', anonFns.join(','))
const authFns = await fnsFor('authenticated')
const AUTH_FNS = ['get_lot', 'get_lot_filter_options', 'get_lot_stats', 'get_showcase_lots', 'get_source_health', 'redeem_access_code', 'register_click', 'search_lots']
check('aluno logado só chama as funções do site', JSON.stringify(authFns) === JSON.stringify(AUTH_FNS), authFns.join(','))
const unsafeFns = (await db.query(
  `select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f'
      and (not coalesce(p.proconfig::text[] && array['search_path=""', 'search_path='], false)
           or p.prosrc ~* '\\mexecute\\M')`)).rows.map((x) => x.proname)
check('toda função do site fixa o search_path e nenhuma usa SQL dinâmico (execute)', unsafeFns.length === 0, unsafeFns.join(','))

const stats = (await asAnon('select public.get_lot_stats() s')).rows[0].s
const tsStats = statsOf(new Date())
check('números agregados liberados para visitantes', stats.active_lots === tsStats.activeLots && stats.cities.length === tsStats.cities.length,
  `${stats.active_lots} lotes, ${stats.cities.length} cidades`)
const show = (await asAnon('select public.get_showcase_lots(3) s')).rows[0].s
check('vitrine de visitantes: 3 lotes sem link nem documentos', show.length === 3 && show.every((x) => !('lot_url' in x) && !('documents' in x)))
const tsShow = filterAndSort({ ...DEFAULT_FILTERS, sort: 'desconto-desc' }, new Date()).filter((v) => v.roundState !== 'encerrada').slice(0, 3)
check('vitrine igual nos dois lados', JSON.stringify(show.map((x) => x.id)) === JSON.stringify(tsShow.map((v) => v.lot.id)), show.map((x) => x.id).join(','))

// ---------- Regras de preço: banco x src/lib/pricing.ts ----------
const now = new Date()
const all = (await db.query(`select public.lot_card_json(l, s.name) j from public.lots l join public.sources s on s.id = l.source_id`)).rows.map((x) => x.j)
let mismatches = []
for (const j of all) {
  const lot = mockLots.find((l) => l.id === j.id)
  const v = toView(lot, now)
  const same =
    (v.price.value === null ? j.current_price === null : Math.abs(Number(j.current_price) - v.price.value) < 0.005) &&
    j.price_basis === v.price.basis &&
    (v.discount === null ? j.discount === null : Math.abs(Number(j.discount) - v.discount) < 1e-9) &&
    (v.nextRoundAt === null ? j.next_round_at === null : new Date(j.next_round_at).getTime() === v.nextRoundAt.getTime()) &&
    (j.round_state ?? null) === v.roundState &&
    (j.price_round ?? null) === (v.price.round?.number ?? null)
  if (!same) mismatches.push(`${j.id}: banco ${j.current_price}/${j.price_basis}/${j.round_state} x ts ${v.price.value}/${v.price.basis}/${v.roundState}`)
}
check(`preço, base, desconto, próxima praça e situação iguais nos ${all.length} lotes`, mismatches.length === 0, mismatches.slice(0, 3).join(' | '))
const states = Object.fromEntries(['agendada', 'em-andamento', 'encerrada', null].map((s) => [String(s), all.filter((j) => (j.round_state ?? null) === s).length]))
check('seed tem as situações de praça para demonstrar', states.agendada > 0 && states.encerrada > 0, JSON.stringify(states))

// ---------- Busca paginada: banco x simulação ----------
const ARGS = `p_city => $1, p_types => $2, p_price_min => $3, p_price_max => $4, p_modalities => $5, p_min_discount => $6,
  p_round_within_days => $7, p_financing => $8, p_fgts => $9, p_sources => $10, p_sort => $11, p_page => $12, p_page_size => $13`
const search = async (f, page, size = 12) =>
  (await asUser(userA, `select public.search_lots(${ARGS}) r`, [
    f.city, f.types.length ? f.types : null, f.priceMin, f.priceMax, f.modalities.length ? f.modalities : null, f.minDiscount,
    f.roundWithinDays, f.financing, f.fgts, f.sources.length ? f.sources : null, f.sort, page, size,
  ])).rows[0].r

const combos = [
  {},
  { sort: 'preco-desc' }, { sort: 'desconto-desc' }, { sort: 'praca-asc' }, { sort: 'area-desc' }, { sort: 'm2-asc' }, { sort: 'recentes' },
  { city: 'Curitiba' }, { city: 'Curitiba', sort: 'desconto-desc' },
  { types: ['apartamento', 'casa'] }, { priceMax: 300000 }, { priceMin: 300000, priceMax: 800000, sort: 'preco-desc' },
  { modalities: ['judicial'] }, { minDiscount: 0.3, sort: 'desconto-desc' }, { roundWithinDays: 7, sort: 'praca-asc' },
  { financing: true }, { fgts: true }, { sources: ['caixa'] }, { sources: ['mega', 'nakakogue'], sort: 'praca-asc' },
  { city: 'Cidade Inexistente' },
]
let paritiyFails = []
let pagesChecked = 0
for (const c of combos) {
  const f = { ...DEFAULT_FILTERS, ...c }
  const expected = filterAndSort(f, new Date())
  const pages = Math.max(1, Math.ceil(expected.length / 12))
  for (let p = 1; p <= pages + 1; p++) {
    const res = await search(f, p)
    pagesChecked++
    const exp = expected.slice((p - 1) * 12, p * 12).map((v) => v.lot.id)
    const got = res.items.map((x) => x.id)
    if (res.total !== expected.length || JSON.stringify(exp) !== JSON.stringify(got)) {
      paritiyFails.push(`${JSON.stringify(c)} p${p}: total ${res.total}/${expected.length} ${got.slice(0, 3)} x ${exp.slice(0, 3)}`)
    }
  }
}
check(`busca igual à simulação em ${combos.length} combinações (${pagesChecked} páginas, ordem e total)`, paritiyFails.length === 0, paritiyFails.slice(0, 2).join(' | '))

const p1 = await search({ ...DEFAULT_FILTERS }, 1)
check('página traz no máximo 12 imóveis e o total', p1.items.length === 12 && p1.total === statsOf(new Date()).activeLots, `${p1.items.length} de ${p1.total}`)
check('lista não carrega link, documentos nem histórico', p1.items.every((x) => !('lot_url' in x) && !('documents' in x) && !('history' in x)))
const lastPage = await search({ ...DEFAULT_FILTERS }, Math.ceil(p1.total / 12))
check('encerrados vêm por último', lastPage.items.at(-1).round_state === 'encerrada' && p1.items.every((x) => x.round_state !== 'encerrada'))
const big = await search({ ...DEFAULT_FILTERS }, 1, 1000)
check('tamanho de página limitado a 48', big.page_size === 48 && big.items.length <= 48)
const evil = await search({ ...DEFAULT_FILTERS, city: "Curitiba' or '1'='1", sort: 'drop table lots' }, 1)
check('texto malicioso na cidade não vaza nada e ordem inválida vira padrão', evil.total === 0)
const far = (await asUser(userA, `select public.search_lots(p_round_within_days => 999999, p_page => 999999) r`)).rows[0].r
check('valores extremos de página e prazo não quebram', far.page === 1000 && far.items.length === 0)

// ---------- Página do imóvel ----------
const lot = (await asUser(userA, `select public.get_lot('mg-42015') j`)).rows[0].j
check('página do imóvel traz link, documentos e outra fonte', lot.lot_url.startsWith('https://') && lot.documents.length === 2 && lot.also_listed[0]?.source_name === 'Caixa')
const hist = (await asUser(userA, `select public.get_lot('nk-20931') j`)).rows[0].j
check('histórico de preço vem na página do imóvel', hist.history.length === 1 && hist.history[0].field === 'preco')
const sold = (await asUser(userA, `select public.get_lot('mg-41755') j`)).rows[0].j
check('lote vendido abre pela página (link antigo), fora da busca', sold?.status === 'vendido' && !p1.items.some((x) => x.id === 'mg-41755'))
check('lote inexistente retorna vazio', (await asUser(userA, `select public.get_lot('xx-0') j`)).rows[0].j === null)

// ---------- Cliques e painel ----------
await asUser(userA, `select public.register_click('mg-41872')`)
await asUser(userA, `select public.register_click('mg-41872')`)
const clicks = (await db.query(`select count(*)::int n from public.clicks where user_id = $1`, [userA])).rows[0].n
check('clique registrado uma vez (repetição em 30 s ignorada)', clicks === 1)
const health = (await asUser(userA, 'select public.get_source_health() h')).rows[0].h
check('painel de fontes com última coleta e cliques', health.length === 4 && health.find((s) => s.id === 'caixa').clicks_7d === 312 && health.find((s) => s.id === 'mega').last_run.parse_error_rate > 0.05)

// ---------- Recalcular quando a praça passa ----------
// Simula um lote "parado no tempo": a 1ª praça passou, mas o preço gravado ainda é o dela.
await db.exec(`
  set session_replication_role = replica;
  update public.lot_rounds set starts_at = now() - interval '3 days'
   where lot_id = (select id from public.lots where slug = 'mg-41872') and number = 1;
  update public.lots set price_valid_until = now() - interval '1 hour', current_price = 1180000, price_basis = 'praca', price_round = 1
   where slug = 'mg-41872';
  set session_replication_role = origin;
`)
const before = (await db.query(`select current_price from public.lots where slug = 'mg-41872'`)).rows[0].current_price
await search({ ...DEFAULT_FILTERS }, 1)
const after = (await db.query(`select current_price, price_round from public.lots where slug = 'mg-41872'`)).rows[0]
check('a busca recalcula o lote cuja praça passou (1ª → 2ª praça)', Number(before) === 1180000 && Number(after.current_price) === 790000 && after.price_round === 2,
  `${before} → ${after.current_price}`)

// ---------- Escrita pelo sistema de coleta ----------
await db.exec(`create role apex_worker_login login in role apex_worker;`)
const payload = (over = {}) => JSON.stringify({
  source_id: 'caixa', external_id: '9990001', lot_url: 'https://venda-imoveis.caixa.gov.br/x', title: 'Casa de teste da coleta',
  type: 'casa', city: 'Curitiba', district: 'Centro', modality: 'extrajudicial', appraisal_value: 400000,
  rounds: [{ number: 1, starts_at: new Date(Date.now() + 5 * 86400000).toISOString(), minimum_value: 400000 },
           { number: 2, starts_at: new Date(Date.now() + 12 * 86400000).toISOString(), minimum_value: 240000 }],
  documents: [{ kind: 'edital', url: 'https://venda-imoveis.caixa.gov.br/edital.pdf' }],
  ...over,
})
const slug = (await asRole('apex_worker_login', null, 'select public.upsert_lot($1::jsonb) s', [payload()])).rows[0].s
check('sistema de coleta cria lote e recebe o endereço (slug)', slug === 'cx-9990001')
await asRole('apex_worker_login', null, 'select public.upsert_lot($1::jsonb)', [payload({ current_bid: 410000 })])
await asRole('apex_worker_login', null, 'select public.upsert_lot($1::jsonb)', [payload({ current_bid: 410000, status: 'vendido', rounds: [] })])
const wh = (await db.query(`select field, previous, next from public.lot_history h join public.lots l on l.id = h.lot_id where l.slug = 'cx-9990001' order by h.id`)).rows
const wl = (await db.query(`select status, current_price, price_basis, (select count(*)::int from public.lot_rounds r where r.lot_id = l.id) rounds from public.lots l where slug = 'cx-9990001'`)).rows[0]
check('atualização grava histórico de preço e de status', wh.length === 2 && wh[0].field === 'preco' && wh[0].next === 'R$ 410.000' && wh[1].next === 'vendido', JSON.stringify(wh))
check('praças que sumiram da fonte são apagadas e o preço segue o lance', wl.rounds === 0 && Number(wl.current_price) === 410000 && wl.price_basis === 'lance-atual')
check('papel de coleta não grava direto na tabela de lotes', !!(await fails(() => asRole('apex_worker_login', null, `delete from public.lots`))))
check('papel de coleta lê os lotes (para comparar o que mudou)', (await asRole('apex_worker_login', null, 'select count(*)::int n from public.lots')).rows[0].n > 0)
const outro = await fails(() => asRole('apex_worker_login', null, 'select public.upsert_lot($1::jsonb)', [payload({ external_id: '9990003', type: 'outro', title: 'Loja comercial de teste' })]))
check('lote do tipo outro é aceito', outro === null, outro ?? '')
check('tipo fora da lista continua recusado', !!(await fails(() => asRole('apex_worker_login', null, 'select public.upsert_lot($1::jsonb)', [payload({ external_id: '9990004', type: 'castelo' })]))))
check('upsert recusa URL sem https', !!(await fails(() => asRole('apex_worker_login', null, 'select public.upsert_lot($1::jsonb)', [payload({ external_id: '9990002', lot_url: 'javascript:alert(1)' })]))))

// ---------- Desempenho com volume ----------
await db.exec(`
  insert into public.lots (slug, source_id, external_id, lot_url, title, type, city, district, modality, appraisal_value, direct_sale_price, first_seen_at)
  select 'cx-' || (5000000 + g), 'caixa', (5000000 + g)::text, 'https://venda-imoveis.caixa.gov.br/' || g, 'Imóvel sintético ' || g,
         (array['apartamento','casa','terreno','sobrado'])[1 + g % 4],
         (array['Curitiba','Londrina','Maringá','Cascavel','Ponta Grossa','Colombo'])[1 + g % 6], 'Centro', 'venda-direta',
         100000 + (g % 900) * 1000, (100000 + (g % 900) * 1000) * (0.5 + (g % 40) / 100.0), now() - (g % 30) * interval '1 day'
    from generate_series(1, 20000) g;
  insert into public.lot_rounds (lot_id, number, starts_at, minimum_value)
  select id, 1, now() + ((row_number() over ()) % 40 - 5) * interval '1 day', 150000 from public.lots where slug like 'cx-50%' and external_id::int % 3 = 0;
  analyze public.lots;
`)
const time = async (label, f, page = 1) => {
  const t = performance.now()
  const res = await search({ ...DEFAULT_FILTERS, ...f }, page)
  return [label, Math.round(performance.now() - t), res.total]
}
const timings = [
  await time('padrão (menor preço)', {}),
  await time('Curitiba + apartamento', { city: 'Curitiba', types: ['apartamento'] }),
  await time('maior desconto', { sort: 'desconto-desc' }),
  await time('praça em 7 dias', { roundWithinDays: 7, sort: 'praca-asc' }),
  await time('página 500', {}, 500),
]
const worst = Math.max(...timings.map((t) => t[1]))
check(`busca com ~20 mil lotes responde rápido (PGlite/WASM, pior caso ${worst} ms)`, worst < 2000, timings.map((t) => `${t[0]}: ${t[1]} ms / ${t[2]}`).join(' · '))
const payloadSize = JSON.stringify(await search({ ...DEFAULT_FILTERS }, 1)).length
check('resposta de uma página é leve', payloadSize < 40_000, `${(payloadSize / 1024).toFixed(1)} KB por página de 12`)

console.log(`\n${results.filter(Boolean).length}/${results.length} PASS`)
process.exit(results.every(Boolean) ? 0 : 1)

// Gera supabase/seed/demo_lots.sql a partir dos MESMOS dados fictícios da simulação local.
// Uso: npm run db:seed
// O fuso precisa ser o de Brasília ANTES de carregar os dados: as datas fictícias usam a hora local.
process.env.TZ = 'America/Sao_Paulo'
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

const { mockLots, mockSources } = await import('../../node_modules/.cache/apex-db/entry.js')
const OUT = fileURLToPath(new URL('../../supabase/seed/demo_lots.sql', import.meta.url))

const SP = -3 * 3600_000
const DAY = 86_400_000
const spParts = (d) => {
  const t = new Date(d.getTime() + SP)
  return { day: Math.floor(t.getTime() / DAY), h: t.getUTCHours(), m: t.getUTCMinutes() }
}
const today = spParts(new Date()).day
/** Data fictícia → expressão SQL relativa ao dia em que o seed roda. */
const rel = (iso) => {
  const p = spParts(new Date(iso))
  return { __sql: `pg_temp.sp_at(${p.day - today}, ${p.h}, ${p.m})` }
}

const q = (s) => `'${String(s).replace(/'/g, "''")}'`
function sql(v) {
  if (v === null || v === undefined) return 'null::text'
  if (typeof v === 'object' && '__sql' in v) return v.__sql
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'null::text'
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (typeof v === 'string') return q(v)
  if (Array.isArray(v)) return v.length ? `jsonb_build_array(${v.map(sql).join(', ')})` : `'[]'::jsonb`
  return `jsonb_build_object(${Object.entries(v).map(([k, x]) => `${q(k)}, ${sql(x)}`).join(', ')})`
}

const prefix = { caixa: 'cx', nakakogue: 'nk', mega: 'mg', pgfn: 'pg' }
const lines = []
lines.push(`-- =====================================================================
-- Apex Leilões · DADOS FICTÍCIOS de demonstração (${mockLots.length} lotes, ${mockSources.length} fontes)
--
-- Gerado a partir de src/data/mock-lots.ts e mock-sources.ts (os mesmos da simulação local).
-- Nenhum destes imóveis existe: ruas e bairros são reais, sem número; valores e datas são inventados.
-- As datas são relativas ao dia em que este arquivo roda, e ele pode rodar de novo (atualiza).
--
-- Como aplicar: depois das migrações, Supabase → SQL Editor → cole este arquivo → Run.
-- Para apagar a demonstração: delete from public.lots where content_hash = 'demo';
-- =====================================================================

-- Dia/hora em Brasília, relativos a hoje (função temporária, some ao fim da sessão).
create or replace function pg_temp.sp_at(p_days int, p_hour int, p_minute int)
returns timestamptz language sql immutable as $$
  select (((now() at time zone 'America/Sao_Paulo')::date + p_days) + make_time(p_hour, p_minute, 0)) at time zone 'America/Sao_Paulo'
$$;
`)

lines.push('-- ---------- Fontes ----------')
for (const s of mockSources) {
  lines.push(`insert into public.sources (id, slug_prefix, name, base_url, platform, method, frequency_per_day, terms_status, robots_status, active, health, last_success_at)
values (${[s.id, prefix[s.id] ?? s.id.slice(0, 3), s.name, s.baseUrl, s.platform, s.method].map(q).join(', ')}, ${s.frequencyPerDay}, ${q(s.termsStatus)}, ${q(s.robotsStatus)}, ${s.active}, ${q(s.health)}, ${rel(s.lastSuccessAt).__sql})
on conflict (id) do update set slug_prefix = excluded.slug_prefix, name = excluded.name, base_url = excluded.base_url, platform = excluded.platform,
  method = excluded.method, frequency_per_day = excluded.frequency_per_day, terms_status = excluded.terms_status,
  robots_status = excluded.robots_status, active = excluded.active, health = excluded.health, last_success_at = excluded.last_success_at;`)
}

lines.push(`\n-- ---------- Última coleta e cliques de cada fonte (demonstração) ----------
delete from public.crawl_runs where parser_version = 'demo';
delete from public.clicks where lot_id is null and user_id is null;`)
for (const s of mockSources) {
  if (!s.active) continue
  const r = s.lastRun
  const errors = Math.round(r.read * r.parseErrorRate)
  lines.push(`insert into public.crawl_runs (source_id, started_at, finished_at, lots_read, lots_added, lots_changed, lots_removed, parse_errors, complete, parser_version)
values (${q(s.id)}, ${rel(s.lastSuccessAt).__sql} - interval '12 minutes', ${rel(s.lastSuccessAt).__sql}, ${r.read}, ${r.added}, ${r.changed}, ${r.removed}, ${errors}, true, 'demo');`)
  if (s.clicks7d > 0) {
    lines.push(`insert into public.clicks (source_id, created_at)
select ${q(s.id)}, now() - (g * interval '1 minute') * 29 from generate_series(1, ${s.clicks7d}) g;`)
  }
}

lines.push('\n-- ---------- Lotes (via upsert_lot, o mesmo caminho do sistema de coleta) ----------')
for (const l of mockLots) {
  const payload = {
    slug: l.id,
    source_id: l.sourceId,
    external_id: l.externalId,
    lot_url: l.lotUrl,
    title: l.title,
    type: l.type,
    uf: l.uf,
    city: l.city,
    district: l.district,
    street: l.street,
    private_area_m2: l.privateAreaM2,
    total_area_m2: l.totalAreaM2,
    bedrooms: l.bedrooms,
    parking_spots: l.parkingSpots,
    modality: l.modality,
    consignor: l.consignor,
    appraisal_value: l.appraisalValue,
    direct_sale_price: l.directSalePrice,
    current_bid: l.currentBid,
    status: l.status,
    accepts_financing: l.acceptsFinancing,
    accepts_fgts: l.acceptsFgts,
    occupancy: l.occupancy,
    risk_flags: l.riskFlags,
    content_hash: 'demo',
    first_seen_at: rel(l.firstSeenAt),
    last_seen_at: rel(l.lastSeenAt),
    rounds: l.rounds.map((r) => ({ number: r.number, starts_at: rel(r.startsAt), minimum_value: r.minimumValue })),
    documents: l.documents.map((d) => ({ kind: d.kind, url: d.url })),
    also_listed: l.alsoListedOn.map((a) => ({ source_id: a.sourceId, url: a.url })),
    history: l.history.map((h) => ({ at: rel(h.at), field: h.field, previous: h.previous, next: h.next })),
  }
  lines.push(`select public.upsert_lot(${sql(payload)});`)
}

mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, lines.join('\n') + '\n', 'utf8')
console.log(`seed: ${mockLots.length} lotes, ${mockSources.length} fontes → ${OUT}`)

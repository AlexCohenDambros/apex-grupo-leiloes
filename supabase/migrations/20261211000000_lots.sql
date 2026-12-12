-- =====================================================================
-- Apex Leilões · Imóveis (lotes), fontes e coleta
--
-- Como aplicar: depois de 20261129000000_profiles_access_codes.sql,
-- Supabase → SQL Editor → cole este arquivo inteiro → Run.
--
-- Leitura pelo site (só funções; o navegador não lê as tabelas):
--   search_lots(...)          busca filtrada, ordenada e paginada (alunos ativos)
--   get_lot(slug)             página do imóvel (alunos ativos)
--   get_lot_filter_options()  cidades e fontes para os filtros (alunos ativos)
--   get_source_health()       painel de fontes (alunos ativos)
--   register_click(slug)      registra o clique em "Ver no leiloeiro" (alunos ativos)
--   get_lot_stats()           números agregados da página inicial (todos)
--   get_showcase_lots(n)      3 exemplos para a página de visitantes (todos)
-- Escrita (sistema de coleta):
--   upsert_lot(jsonb)         cria ou atualiza um lote, com praças, documentos e histórico
--
-- Preço vigente, desconto e próxima praça ficam gravados no lote (com índices),
-- calculados por gatilho. Quando uma praça passa, o lote é recalculado:
-- na próxima busca (refresh_due_lot_pricing) e, se o pg_cron existir, de hora em hora.
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- Funções de apoio
-- ---------------------------------------------------------------------

-- Cada praça vale até a meia-noite (de Brasília) do dia em que acontece.
create or replace function public.round_valid_until(p_starts_at timestamptz)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select (((p_starts_at at time zone 'America/Sao_Paulo')::date + 1)::timestamp) at time zone 'America/Sao_Paulo'
$$;

-- Aluno com acesso liberado (perfil ativo). Usada por todas as funções de leitura dos lotes.
create or replace function public.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
     where id = (select auth.uid()) and status = 'active'
  )
$$;

create or replace function public.assert_active_member()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_active_member() then
    raise exception 'Acesso restrito a alunos com conta ativa' using errcode = '42501';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Fontes e coletas
-- ---------------------------------------------------------------------
create table public.sources (
  id                 text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  -- Prefixo do endereço público do lote: mg-41872, cx-8444401.
  slug_prefix        text not null unique check (slug_prefix ~ '^[a-z0-9]{2,6}$'),
  name               text not null,
  base_url           text not null check (base_url ~ '^https://'),
  platform           text,
  method             text,
  frequency_per_day  smallint not null default 1 check (frequency_per_day between 0 and 48),
  terms_status       text not null default 'pendente' check (terms_status in ('liberado', 'pendente', 'bloqueado')),
  robots_status      text not null default 'pendente' check (robots_status in ('liberado', 'pendente', 'bloqueado')),
  active             boolean not null default false,
  health             text not null default 'pausada' check (health in ('ok', 'atencao', 'pausada')),
  last_success_at    timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table public.crawl_runs (
  id              bigint generated always as identity primary key,
  source_id       text not null references public.sources (id) on delete cascade,
  started_at      timestamptz not null default now(),
  finished_at     timestamptz,
  lots_read       int not null default 0 check (lots_read >= 0),
  lots_added      int not null default 0 check (lots_added >= 0),
  lots_changed    int not null default 0 check (lots_changed >= 0),
  lots_removed    int not null default 0 check (lots_removed >= 0),
  parse_errors    int not null default 0 check (parse_errors >= 0),
  complete        boolean not null default false,
  parser_version  text
);
create index crawl_runs_source_started_idx on public.crawl_runs (source_id, started_at desc);

-- ---------------------------------------------------------------------
-- Lotes
-- ---------------------------------------------------------------------
create table public.lots (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)+$' and char_length(slug) <= 80),
  source_id          text not null references public.sources (id),
  external_id        text not null check (char_length(external_id) between 1 and 120),
  lot_url            text not null check (lot_url ~ '^https://'),
  title              text not null check (char_length(title) between 3 and 200),
  type               text not null check (type in ('apartamento', 'casa', 'sobrado', 'terreno', 'sala-comercial', 'galpao', 'area-rural')),
  uf                 char(2) not null default 'PR' check (uf in ('PR', 'SC', 'SP')),
  city               text not null,
  district           text not null default '',
  -- Rua sem número: o card não precisa de mais que isso.
  street             text not null default '',
  zip                text check (zip ~ '^[0-9]{8}$'),
  lat                numeric(9, 6),
  lon                numeric(9, 6),
  private_area_m2    numeric(12, 2) check (private_area_m2 > 0),
  total_area_m2      numeric(14, 2) check (total_area_m2 > 0),
  bedrooms           smallint check (bedrooms between 0 and 30),
  parking_spots      smallint check (parking_spots between 0 and 50),
  modality           text not null check (modality in ('judicial', 'extrajudicial', 'venda-direta', 'licitacao-aberta')),
  consignor          text not null default '',
  appraisal_value    numeric(14, 2) check (appraisal_value >= 0),
  direct_sale_price  numeric(14, 2) check (direct_sale_price >= 0),
  current_bid        numeric(14, 2) not null default 0 check (current_bid >= 0),
  status             text not null default 'aberto' check (status in ('aberto', 'suspenso', 'vendido', 'encerrado', 'removido')),
  accepts_financing  boolean not null default false,
  accepts_fgts       boolean not null default false,
  occupancy          text not null default 'nao-informado' check (occupancy in ('ocupado', 'desocupado', 'nao-informado')),
  risk_flags         text[] not null default '{}'
                     check (risk_flags <@ array['ocupado', 'parte-ideal', 'direitos', 'area-inedificavel']),
  content_hash       text,
  first_seen_at      timestamptz not null default now(),
  last_seen_at       timestamptz not null default now(),

  -- Calculados pelo gatilho lots_compute_pricing (nunca gravar direto).
  current_price      numeric(14, 2),
  price_basis        text not null default 'sem-preco'
                     check (price_basis in ('lance-atual', 'praca', 'praca-encerrada', 'venda-direta', 'sem-preco')),
  price_round        smallint,
  discount           numeric,
  price_per_m2       numeric,
  next_round_at      timestamptz,
  last_round_at      timestamptz,
  -- Quando o preço muda sozinho (fim do dia da praça vigente). null = não muda sem nova coleta.
  price_valid_until  timestamptz,

  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (source_id, external_id)
);

comment on table public.lots is 'Anúncio normalizado de uma fonte. Escrito pelo sistema de coleta via upsert_lot().';

-- Índices dos filtros e ordenações da busca (só lotes abertos e com preço).
create index lots_search_city_idx  on public.lots (city, type, current_price) where status = 'aberto' and current_price is not null;
create index lots_search_price_idx on public.lots (current_price) where status = 'aberto' and current_price is not null;
create index lots_search_round_idx on public.lots (next_round_at) where status = 'aberto' and current_price is not null;
create index lots_search_disc_idx  on public.lots (discount desc) where status = 'aberto' and current_price is not null;
create index lots_search_new_idx   on public.lots (first_seen_at desc) where status = 'aberto' and current_price is not null;
create index lots_price_due_idx    on public.lots (price_valid_until) where price_valid_until is not null;
create index lots_source_idx       on public.lots (source_id);
create index lots_title_trgm_idx   on public.lots using gin (title extensions.gin_trgm_ops);

create table public.lot_rounds (
  lot_id         uuid not null references public.lots (id) on delete cascade,
  number         smallint not null check (number between 1 and 3),
  starts_at      timestamptz not null,
  minimum_value  numeric(14, 2) not null check (minimum_value >= 0),
  primary key (lot_id, number)
);

create table public.lot_documents (
  id      bigint generated always as identity primary key,
  lot_id  uuid not null references public.lots (id) on delete cascade,
  kind    text not null check (kind in ('edital', 'matricula', 'laudo')),
  url     text not null check (url ~ '^https://'),
  unique (lot_id, kind, url)
);

-- Outras fontes onde o mesmo imóvel aparece (deduplicação).
create table public.lot_links (
  lot_id     uuid not null references public.lots (id) on delete cascade,
  source_id  text not null references public.sources (id),
  url        text not null check (url ~ '^https://'),
  primary key (lot_id, source_id)
);

create table public.lot_history (
  id          bigint generated always as identity primary key,
  lot_id      uuid not null references public.lots (id) on delete cascade,
  changed_at  timestamptz not null default now(),
  field       text not null check (field in ('preco', 'status')),
  previous    text not null,
  next        text not null
);
create index lot_history_lot_idx on public.lot_history (lot_id, changed_at desc);

-- Cliques em "Ver no leiloeiro". Sem IP.
create table public.clicks (
  id          bigint generated always as identity primary key,
  lot_id      uuid references public.lots (id) on delete set null,
  source_id   text not null references public.sources (id) on delete cascade,
  user_id     uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index clicks_source_time_idx on public.clicks (source_id, created_at desc);
create index clicks_user_lot_idx on public.clicks (user_id, lot_id, created_at desc);

-- RLS ligado e nenhuma política: o navegador não acessa estas tabelas diretamente.
alter table public.sources        enable row level security;
alter table public.crawl_runs     enable row level security;
alter table public.lots           enable row level security;
alter table public.lot_rounds     enable row level security;
alter table public.lot_documents  enable row level security;
alter table public.lot_links      enable row level security;
alter table public.lot_history    enable row level security;
alter table public.clicks         enable row level security;
revoke all on public.sources, public.crawl_runs, public.lots, public.lot_rounds, public.lot_documents,
              public.lot_links, public.lot_history, public.clicks
  from anon, authenticated;

create trigger sources_set_updated_at before update on public.sources
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Preço vigente (mesma regra de src/lib/pricing.ts)
-- ---------------------------------------------------------------------
create or replace function public.lots_compute_pricing()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_now        timestamptz := now();
  v_act_number smallint;
  v_act_start  timestamptz;
  v_act_min    numeric;
  v_last_num   smallint;
  v_last_start timestamptz;
  v_last_min   numeric;
  v_area       numeric := coalesce(new.private_area_m2, new.total_area_m2);
begin
  new.updated_at := v_now;

  -- Praça vigente: a primeira que ainda não passou do fim do seu dia.
  select number, starts_at, minimum_value
    into v_act_number, v_act_start, v_act_min
    from public.lot_rounds
   where lot_id = new.id and public.round_valid_until(starts_at) > v_now
   order by number
   limit 1;

  select number, starts_at, minimum_value
    into v_last_num, v_last_start, v_last_min
    from public.lot_rounds
   where lot_id = new.id
   order by number desc
   limit 1;

  if new.current_bid > 0 then
    new.current_price := new.current_bid;
    new.price_basis   := 'lance-atual';
    new.price_round   := v_act_number;
  elsif v_last_num is not null and v_act_number is not null then
    new.current_price := v_act_min;
    new.price_basis   := 'praca';
    new.price_round   := v_act_number;
  elsif v_last_num is not null then
    new.current_price := v_last_min;
    new.price_basis   := 'praca-encerrada';
    new.price_round   := v_last_num;
  elsif coalesce(new.direct_sale_price, 0) > 0 then
    new.current_price := new.direct_sale_price;
    new.price_basis   := 'venda-direta';
    new.price_round   := null;
  else
    new.current_price := null;
    new.price_basis   := 'sem-preco';
    new.price_round   := null;
  end if;

  new.discount := case
    when new.current_price > 0 and new.appraisal_value > 0
      then greatest(0, 1 - new.current_price / new.appraisal_value)
  end;
  new.price_per_m2 := case when new.current_price > 0 and v_area > 0 then new.current_price / v_area end;
  new.next_round_at := v_act_start;
  new.last_round_at := v_last_start;
  new.price_valid_until := case when v_act_start is not null then public.round_valid_until(v_act_start) end;
  return new;
end;
$$;

create trigger lots_compute_pricing
  before insert or update on public.lots
  for each row execute function public.lots_compute_pricing();

-- Mudou uma praça: recalcula o lote (o UPDATE dispara lots_compute_pricing).
create or replace function public.lot_rounds_touch_lot()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.lots set updated_at = now()
   where id = case when tg_op = 'DELETE' then old.lot_id else new.lot_id end;
  return null;
end;
$$;

create trigger lot_rounds_touch_lot
  after insert or update or delete on public.lot_rounds
  for each row execute function public.lot_rounds_touch_lot();

-- Recalcula só os lotes cuja praça vigente acabou de passar. Barato quando não há nada a fazer
-- (índice lots_price_due_idx) e seguro com várias buscas ao mesmo tempo (skip locked).
create or replace function public.refresh_due_lot_pricing()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  update public.lots set updated_at = now()
   where id in (
     select id from public.lots
      where price_valid_until is not null and price_valid_until <= now()
      for update skip locked
   );
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------
-- Formato JSON de um lote para o site
-- ---------------------------------------------------------------------
create or replace function public.lot_card_json(l public.lots, p_source_name text)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', l.slug,
    'source_id', l.source_id,
    'source_name', p_source_name,
    'external_id', l.external_id,
    'title', l.title,
    'type', l.type,
    'uf', l.uf,
    'city', l.city,
    'district', l.district,
    'street', l.street,
    'private_area_m2', l.private_area_m2,
    'total_area_m2', l.total_area_m2,
    'bedrooms', l.bedrooms,
    'parking_spots', l.parking_spots,
    'modality', l.modality,
    'consignor', l.consignor,
    'appraisal_value', l.appraisal_value,
    'direct_sale_price', l.direct_sale_price,
    'current_bid', l.current_bid,
    'status', l.status,
    'accepts_financing', l.accepts_financing,
    'accepts_fgts', l.accepts_fgts,
    'occupancy', l.occupancy,
    'risk_flags', to_jsonb(l.risk_flags),
    'current_price', l.current_price,
    'price_basis', l.price_basis,
    'price_round', l.price_round,
    'discount', l.discount,
    'price_per_m2', l.price_per_m2,
    'next_round_at', l.next_round_at,
    'round_state', case
      when l.next_round_at is not null then case when now() >= l.next_round_at then 'em-andamento' else 'agendada' end
      when l.last_round_at is not null then 'encerrada'
    end,
    'first_seen_at', l.first_seen_at,
    'last_seen_at', l.last_seen_at,
    'rounds', coalesce((
      select jsonb_agg(jsonb_build_object('number', r.number, 'starts_at', r.starts_at, 'minimum_value', r.minimum_value) order by r.number)
        from public.lot_rounds r where r.lot_id = l.id
    ), '[]'::jsonb)
  )
$$;

-- ---------------------------------------------------------------------
-- Busca paginada. Filtros e ordenação no banco; o site recebe só uma página.
-- Retorna {"total": n, "page": p, "page_size": s, "items": [...]}.
-- Lotes com praça encerrada (aguardando resultado) vêm sempre por último.
-- ---------------------------------------------------------------------
create or replace function public.search_lots(
  p_city               text    default null,
  p_types              text[]  default null,
  p_price_min          numeric default null,
  p_price_max          numeric default null,
  p_modalities         text[]  default null,
  p_min_discount       numeric default null,
  p_round_within_days  int     default null,
  p_financing          boolean default false,
  p_fgts               boolean default false,
  p_sources            text[]  default null,
  p_sort               text    default 'preco-asc',
  p_page               int     default 1,
  p_page_size          int     default 12
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_size   int := least(greatest(coalesce(p_page_size, 12), 1), 48);
  v_page   int := least(greatest(coalesce(p_page, 1), 1), 1000);
  v_sort   text := case when p_sort in ('preco-asc', 'preco-desc', 'desconto-desc', 'praca-asc', 'area-desc', 'm2-asc', 'recentes')
                        then p_sort else 'preco-asc' end;
  v_days   int := case when p_round_within_days is null then null else least(greatest(p_round_within_days, 0), 365) end;
  v_total  bigint;
  v_items  jsonb;
begin
  perform public.assert_active_member();
  perform public.refresh_due_lot_pricing();

  with filtered as (
    select l as lot, s.name as source_name,
           (l.next_round_at is null and l.last_round_at is not null) as is_closed,
           l.slug, l.current_price, l.discount, l.next_round_at, l.price_per_m2, l.first_seen_at,
           coalesce(l.private_area_m2, l.total_area_m2) as area
      from public.lots l
      join public.sources s on s.id = l.source_id
     where l.status = 'aberto'
       and l.current_price is not null
       and (p_city is null or l.city = p_city)
       and (coalesce(cardinality(p_types), 0) = 0 or l.type = any (p_types))
       and (p_price_min is null or l.current_price >= p_price_min)
       and (p_price_max is null or l.current_price <= p_price_max)
       and (coalesce(cardinality(p_modalities), 0) = 0 or l.modality = any (p_modalities))
       and (p_min_discount is null or l.discount >= p_min_discount)
       and (v_days is null
            or (l.next_round_at is not null and l.next_round_at <= now() + make_interval(days => v_days)))
       and (not coalesce(p_financing, false) or l.accepts_financing)
       and (not coalesce(p_fgts, false) or l.accepts_fgts)
       and (coalesce(cardinality(p_sources), 0) = 0 or l.source_id = any (p_sources))
  ),
  ranked as (
    select f.lot, f.source_name,
           row_number() over (
             order by
               f.is_closed,
               case when v_sort = 'preco-asc'     then f.current_price end asc  nulls last,
               case when v_sort = 'preco-desc'    then f.current_price end desc nulls last,
               case when v_sort = 'desconto-desc' then f.discount end desc nulls last,
               case when v_sort = 'praca-asc'     then f.next_round_at end asc nulls last,
               case when v_sort = 'area-desc'     then f.area end desc nulls last,
               case when v_sort = 'm2-asc'        then f.price_per_m2 end asc nulls last,
               case when v_sort = 'recentes'      then f.first_seen_at end desc nulls last,
               f.slug collate "C"
           ) as pos,
           count(*) over () as total
      from filtered f
  )
  -- O JSON só é montado para os lotes da página pedida.
  select (select max(total) from ranked),
         (select jsonb_agg(public.lot_card_json(r.lot, r.source_name) order by r.pos)
            from ranked r
           where r.pos > (v_page - 1) * v_size and r.pos <= v_page * v_size)
    into v_total, v_items;

  return jsonb_build_object(
    'total', coalesce(v_total, 0),
    'page', v_page,
    'page_size', v_size,
    'items', coalesce(v_items, '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------
-- Página do imóvel: lote completo, com documentos, histórico e outras fontes.
-- Qualquer status (vendido, suspenso…), para quem chega por um link antigo.
-- ---------------------------------------------------------------------
create or replace function public.get_lot(p_slug text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_lot     public.lots%rowtype;
  v_source  public.sources%rowtype;
begin
  perform public.assert_active_member();

  select * into v_lot from public.lots where slug = p_slug;
  if not found then
    return null;
  end if;
  if v_lot.price_valid_until is not null and v_lot.price_valid_until <= now() then
    update public.lots set updated_at = now() where id = v_lot.id returning * into v_lot;
  end if;
  select * into v_source from public.sources where id = v_lot.source_id;

  return public.lot_card_json(v_lot, v_source.name) || jsonb_build_object(
    'lot_url', v_lot.lot_url,
    'source_base_url', v_source.base_url,
    'documents', coalesce((
      select jsonb_agg(jsonb_build_object('kind', d.kind, 'url', d.url) order by d.kind, d.id)
        from public.lot_documents d where d.lot_id = v_lot.id
    ), '[]'::jsonb),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('at', h.changed_at, 'field', h.field, 'previous', h.previous, 'next', h.next)
                       order by h.changed_at desc, h.id desc)
        from public.lot_history h where h.lot_id = v_lot.id
    ), '[]'::jsonb),
    'also_listed', coalesce((
      select jsonb_agg(jsonb_build_object('source_id', k.source_id, 'source_name', s.name, 'url', k.url) order by s.name)
        from public.lot_links k join public.sources s on s.id = k.source_id
       where k.lot_id = v_lot.id
    ), '[]'::jsonb)
  );
end;
$$;

-- Cidades com lotes abertos e fontes ativas, para os filtros.
create or replace function public.get_lot_filter_options()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_active_member();
  return jsonb_build_object(
    'cities', coalesce((
      select jsonb_agg(c.city order by c.city)
        from (select distinct city from public.lots where status = 'aberto' and current_price is not null) c
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.name)
        from public.sources s where s.active
    ), '[]'::jsonb)
  );
end;
$$;

-- Números agregados (sem dados de lote): liberado também para visitantes.
create or replace function public.get_lot_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'active_lots', (select count(*) from public.lots where status = 'aberto' and current_price is not null),
    'active_sources', (select count(*) from public.sources where active),
    'last_update_at', (select max(last_success_at) from public.sources where active),
    'cities', coalesce((
      select jsonb_agg(jsonb_build_object('city', c.city, 'count', c.n, 'min_price', c.min_price)
                       order by c.n desc, c.city)
        from (
          select city, count(*) as n, min(current_price) as min_price
            from public.lots
           where status = 'aberto' and current_price is not null
           group by city
        ) c
    ), '[]'::jsonb)
  )
$$;

-- Exemplos para a página de visitantes: os maiores descontos com praça futura ou venda direta.
-- Sem link do lote, documentos ou histórico.
create or replace function public.get_showcase_lots(p_limit int default 3)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(public.lot_card_json(x.lot, s.name) order by x.pos), '[]'::jsonb)
    from (
      select l as lot, l.source_id, row_number() over (order by l.discount desc nulls last, l.slug collate "C") as pos
        from public.lots l
       where l.status = 'aberto' and l.current_price is not null
         and (l.next_round_at is not null or l.last_round_at is null)
       order by pos
       limit least(greatest(coalesce(p_limit, 3), 1), 6)
    ) x
    join public.sources s on s.id = x.source_id
$$;

-- Painel de fontes: situação, última coleta e cliques dos últimos 7 dias.
create or replace function public.get_source_health()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_active_member();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', s.id, 'name', s.name, 'base_url', s.base_url, 'platform', s.platform, 'method', s.method,
             'frequency_per_day', s.frequency_per_day, 'terms_status', s.terms_status, 'robots_status', s.robots_status,
             'active', s.active, 'health', s.health, 'last_success_at', s.last_success_at,
             'last_run', jsonb_build_object(
               'read', coalesce(r.lots_read, 0), 'added', coalesce(r.lots_added, 0),
               'changed', coalesce(r.lots_changed, 0), 'removed', coalesce(r.lots_removed, 0),
               'parse_error_rate', case when coalesce(r.lots_read, 0) > 0 then r.parse_errors::numeric / r.lots_read else 0 end),
             'clicks_7d', (select count(*) from public.clicks c where c.source_id = s.id and c.created_at > now() - interval '7 days')
           ) order by s.active desc, s.name)
      from public.sources s
      left join lateral (
        select * from public.crawl_runs cr where cr.source_id = s.id order by cr.started_at desc limit 1
      ) r on true
  ), '[]'::jsonb);
end;
$$;

-- Clique em "Ver no leiloeiro". Ignora repetições do mesmo aluno no mesmo lote em 30 segundos.
create or replace function public.register_click(p_slug text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_lot  public.lots%rowtype;
begin
  perform public.assert_active_member();
  select * into v_lot from public.lots where slug = p_slug;
  if not found then
    return;
  end if;
  if exists (select 1 from public.clicks
              where user_id = v_uid and lot_id = v_lot.id and created_at > now() - interval '30 seconds') then
    return;
  end if;
  insert into public.clicks (lot_id, source_id, user_id) values (v_lot.id, v_lot.source_id, v_uid);
end;
$$;

-- ---------------------------------------------------------------------
-- Escrita pelo sistema de coleta: cria ou atualiza um lote pela chave (fonte, id externo).
-- Substitui praças, documentos e outras fontes pelo que vier no JSON e grava no
-- histórico as mudanças de preço vigente e de status. Retorna o slug.
--
-- Exemplo:
--   select public.upsert_lot('{"source_id":"caixa","external_id":"8444401","lot_url":"https://...",
--     "title":"Apartamento com 2 quartos","type":"apartamento","city":"Curitiba","modality":"venda-direta",
--     "appraisal_value":198000,"direct_sale_price":121500,"rounds":[],"documents":[]}');
-- ---------------------------------------------------------------------
create or replace function public.upsert_lot(p_lot jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source       public.sources%rowtype;
  v_external     text := nullif(btrim(p_lot ->> 'external_id'), '');
  v_slug         text;
  v_id           uuid;
  v_old_price    numeric;
  v_old_basis    text;
  v_old_status   text;
  v_is_new       boolean;
  v_new          public.lots%rowtype;
  v_round        jsonb;
  v_numbers      smallint[] := '{}';
begin
  select * into v_source from public.sources where id = p_lot ->> 'source_id';
  if not found then
    raise exception 'Fonte desconhecida: %', p_lot ->> 'source_id';
  end if;
  if v_external is null then
    raise exception 'external_id obrigatório';
  end if;

  v_slug := coalesce(
    nullif(p_lot ->> 'slug', ''),
    v_source.slug_prefix || '-' || trim(both '-' from lower(regexp_replace(v_external, '[^a-zA-Z0-9]+', '-', 'g')))
  );

  select id, current_price, price_basis, status into v_id, v_old_price, v_old_basis, v_old_status
    from public.lots where source_id = v_source.id and external_id = v_external
     for update;
  v_is_new := not found;

  insert into public.lots as l (
    slug, source_id, external_id, lot_url, title, type, uf, city, district, street, zip, lat, lon,
    private_area_m2, total_area_m2, bedrooms, parking_spots, modality, consignor, appraisal_value,
    direct_sale_price, current_bid, status, accepts_financing, accepts_fgts, occupancy, risk_flags,
    content_hash, first_seen_at, last_seen_at
  ) values (
    v_slug, v_source.id, v_external, p_lot ->> 'lot_url', p_lot ->> 'title', p_lot ->> 'type',
    coalesce(p_lot ->> 'uf', 'PR'), p_lot ->> 'city', coalesce(p_lot ->> 'district', ''), coalesce(p_lot ->> 'street', ''),
    p_lot ->> 'zip', (p_lot ->> 'lat')::numeric, (p_lot ->> 'lon')::numeric,
    (p_lot ->> 'private_area_m2')::numeric, (p_lot ->> 'total_area_m2')::numeric,
    (p_lot ->> 'bedrooms')::smallint, (p_lot ->> 'parking_spots')::smallint,
    p_lot ->> 'modality', coalesce(p_lot ->> 'consignor', ''), (p_lot ->> 'appraisal_value')::numeric,
    (p_lot ->> 'direct_sale_price')::numeric, coalesce((p_lot ->> 'current_bid')::numeric, 0),
    coalesce(p_lot ->> 'status', 'aberto'), coalesce((p_lot ->> 'accepts_financing')::boolean, false),
    coalesce((p_lot ->> 'accepts_fgts')::boolean, false), coalesce(p_lot ->> 'occupancy', 'nao-informado'),
    coalesce(array(select jsonb_array_elements_text(p_lot -> 'risk_flags')), '{}'),
    p_lot ->> 'content_hash',
    coalesce((p_lot ->> 'first_seen_at')::timestamptz, now()),
    coalesce((p_lot ->> 'last_seen_at')::timestamptz, now())
  )
  on conflict (source_id, external_id) do update set
    lot_url = excluded.lot_url, title = excluded.title, type = excluded.type, uf = excluded.uf,
    city = excluded.city, district = excluded.district, street = excluded.street, zip = excluded.zip,
    lat = excluded.lat, lon = excluded.lon, private_area_m2 = excluded.private_area_m2,
    total_area_m2 = excluded.total_area_m2, bedrooms = excluded.bedrooms, parking_spots = excluded.parking_spots,
    modality = excluded.modality, consignor = excluded.consignor, appraisal_value = excluded.appraisal_value,
    direct_sale_price = excluded.direct_sale_price, current_bid = excluded.current_bid, status = excluded.status,
    accepts_financing = excluded.accepts_financing, accepts_fgts = excluded.accepts_fgts,
    occupancy = excluded.occupancy, risk_flags = excluded.risk_flags, content_hash = excluded.content_hash,
    last_seen_at = excluded.last_seen_at
  returning l.id into v_id;

  -- Praças: grava as recebidas e apaga as que sumiram.
  for v_round in select * from jsonb_array_elements(coalesce(p_lot -> 'rounds', '[]'::jsonb)) loop
    insert into public.lot_rounds (lot_id, number, starts_at, minimum_value)
    values (v_id, (v_round ->> 'number')::smallint, (v_round ->> 'starts_at')::timestamptz, (v_round ->> 'minimum_value')::numeric)
    on conflict (lot_id, number) do update set starts_at = excluded.starts_at, minimum_value = excluded.minimum_value
    where public.lot_rounds.starts_at is distinct from excluded.starts_at
       or public.lot_rounds.minimum_value is distinct from excluded.minimum_value;
    v_numbers := v_numbers || (v_round ->> 'number')::smallint;
  end loop;
  delete from public.lot_rounds where lot_id = v_id and not (number = any (v_numbers));

  delete from public.lot_documents where lot_id = v_id;
  insert into public.lot_documents (lot_id, kind, url)
  select v_id, d ->> 'kind', d ->> 'url' from jsonb_array_elements(coalesce(p_lot -> 'documents', '[]'::jsonb)) d
  on conflict do nothing;

  delete from public.lot_links where lot_id = v_id;
  insert into public.lot_links (lot_id, source_id, url)
  select v_id, k ->> 'source_id', k ->> 'url' from jsonb_array_elements(coalesce(p_lot -> 'also_listed', '[]'::jsonb)) k
  on conflict do nothing;

  -- Histórico: mudanças de preço vigente e de status. Na carga inicial, o JSON pode trazer o histórico.
  select * into v_new from public.lots where id = v_id;
  if v_is_new then
    insert into public.lot_history (lot_id, changed_at, field, previous, next)
    select v_id, (h ->> 'at')::timestamptz, h ->> 'field', h ->> 'previous', h ->> 'next'
      from jsonb_array_elements(coalesce(p_lot -> 'history', '[]'::jsonb)) h;
  else
    if v_old_status is distinct from v_new.status then
      insert into public.lot_history (lot_id, field, previous, next) values (v_id, 'status', v_old_status, v_new.status);
    end if;
    if v_old_price is distinct from v_new.current_price and v_old_price is not null and v_new.current_price is not null then
      insert into public.lot_history (lot_id, field, previous, next)
      values (v_id, 'preco',
              'R$ ' || replace(to_char(v_old_price, 'FM999G999G999G990'), ',', '.'),
              'R$ ' || replace(to_char(v_new.current_price, 'FM999G999G999G990'), ',', '.'));
    end if;
  end if;

  return v_new.slug;
end;
$$;

-- ---------------------------------------------------------------------
-- Papel do sistema de coleta. Sem login: crie um usuário que herde dele, só no servidor:
--   create role apex_worker_login login password '<senha forte>' in role apex_worker;
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'apex_worker') then
    create role apex_worker nologin;
  end if;
end;
$$;

grant usage on schema public to apex_worker;
grant select, insert, update on public.sources, public.crawl_runs to apex_worker;
grant select on public.lots, public.lot_rounds, public.lot_documents, public.lot_links, public.lot_history to apex_worker;

-- O RLS vale também para o papel de coleta: só ele recebe estas políticas.
create policy "worker_sources" on public.sources for all to apex_worker using (true) with check (true);
create policy "worker_crawl_runs" on public.crawl_runs for all to apex_worker using (true) with check (true);
create policy "worker_read_lots" on public.lots for select to apex_worker using (true);
create policy "worker_read_rounds" on public.lot_rounds for select to apex_worker using (true);
create policy "worker_read_documents" on public.lot_documents for select to apex_worker using (true);
create policy "worker_read_links" on public.lot_links for select to apex_worker using (true);
create policy "worker_read_history" on public.lot_history for select to apex_worker using (true);

-- ---------------------------------------------------------------------
-- Permissões das funções
-- ---------------------------------------------------------------------
revoke all on function public.round_valid_until(timestamptz) from public, anon, authenticated;
revoke all on function public.is_active_member() from public, anon, authenticated;
revoke all on function public.assert_active_member() from public, anon, authenticated;
revoke all on function public.lots_compute_pricing() from public, anon, authenticated;
revoke all on function public.lot_rounds_touch_lot() from public, anon, authenticated;
revoke all on function public.refresh_due_lot_pricing() from public, anon, authenticated;
revoke all on function public.lot_card_json(public.lots, text) from public, anon, authenticated;
revoke all on function public.search_lots(text, text[], numeric, numeric, text[], numeric, int, boolean, boolean, text[], text, int, int) from public, anon, authenticated;
revoke all on function public.get_lot(text) from public, anon, authenticated;
revoke all on function public.get_lot_filter_options() from public, anon, authenticated;
revoke all on function public.get_lot_stats() from public, anon, authenticated;
revoke all on function public.get_showcase_lots(int) from public, anon, authenticated;
revoke all on function public.get_source_health() from public, anon, authenticated;
revoke all on function public.register_click(text) from public, anon, authenticated;
revoke all on function public.upsert_lot(jsonb) from public, anon, authenticated;

grant execute on function public.search_lots(text, text[], numeric, numeric, text[], numeric, int, boolean, boolean, text[], text, int, int) to authenticated;
grant execute on function public.get_lot(text) to authenticated;
grant execute on function public.get_lot_filter_options() to authenticated;
grant execute on function public.get_source_health() to authenticated;
grant execute on function public.register_click(text) to authenticated;
grant execute on function public.get_lot_stats() to anon, authenticated;
grant execute on function public.get_showcase_lots(int) to anon, authenticated;
grant execute on function public.upsert_lot(jsonb) to apex_worker;
grant execute on function public.refresh_due_lot_pricing() to apex_worker;

-- Servidor que use a chave secreta do Supabase (papel service_role), nunca o navegador.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.upsert_lot(jsonb) to service_role;
    grant execute on function public.refresh_due_lot_pricing() to service_role;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Recálculo de hora em hora com pg_cron, se a extensão estiver disponível no projeto
-- (Supabase: Database → Extensions → pg_cron). Sem ela, a busca recalcula sozinha.
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('apex-refresh-lot-pricing', '5 * * * *', 'select public.refresh_due_lot_pricing()');
  end if;
exception when others then
  raise notice 'pg_cron não foi configurado (%). A busca continua recalculando os preços.', sqlerrm;
end;
$$;

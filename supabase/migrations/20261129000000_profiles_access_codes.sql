-- =====================================================================
-- Apex Leilões · Perfis de usuário e códigos de acesso
--
-- Como aplicar: Supabase → SQL Editor → cole este arquivo inteiro → Run.
-- Rode uma vez só, num projeto novo.
--
-- O que cria:
--   profiles              dados do aluno (1 linha por usuário do Supabase Auth)
--   access_codes          códigos de acesso (guardados como hash, uso único)
--   access_code_attempts  tentativas de ativação (limite contra adivinhação)
--   redeem_access_code()  ativação da conta, chamada pelo site
--   generate_access_codes()       gera códigos (só SQL Editor / servidor)
--   revoke_access_by_transaction() revoga em reembolso ou estorno (idem)
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Perfis
-- ---------------------------------------------------------------------
create table public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  first_name         text not null check (char_length(first_name) between 2 and 60),
  last_name          text not null check (char_length(last_name) between 2 and 60),
  birth_date         date not null,
  -- pending: cadastrou e ainda não ativou · active: código válido · suspended: reembolso/estorno
  status             text not null default 'pending' check (status in ('pending', 'active', 'suspended')),
  plan               text check (plan in ('professional', 'mastermind')),
  terms_version      text not null,
  terms_accepted_at  timestamptz not null default now(),
  marketing_opt_in   boolean not null default false,
  activated_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint profiles_active_has_plan check (status <> 'active' or plan is not null)
);

comment on table public.profiles is 'Aluno da Apex Academy. Criado pelo gatilho on_auth_user_created no cadastro.';

alter table public.profiles enable row level security;

-- O aluno só enxerga o próprio perfil.
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- O aluno só altera os próprios dados pessoais (as colunas liberadas pelo GRANT abaixo).
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Status, plano e datas nunca são alterados pelo navegador: só pelas funções abaixo.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (first_name, last_name, marketing_opt_in) on public.profiles to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Cadastro: cria o perfil a partir dos dados enviados no signUp.
-- Valida no servidor o que o site já valida (idade, termos, nomes):
-- se algo vier errado, o cadastro inteiro é recusado.
-- Atenção: por isso, usuários criados pelo painel do Supabase sem esses
-- dados são recusados. Crie as contas pelo site.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta     jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_first  text  := btrim(regexp_replace(coalesce(meta ->> 'first_name', ''), '\s+', ' ', 'g'));
  v_last   text  := btrim(regexp_replace(coalesce(meta ->> 'last_name', ''), '\s+', ' ', 'g'));
  v_terms  text  := nullif(btrim(coalesce(meta ->> 'terms_version', '')), '');
  v_birth  date;
begin
  if v_terms is null then
    raise exception 'terms_not_accepted';
  end if;

  begin
    v_birth := (meta ->> 'birth_date')::date;
  exception when others then
    raise exception 'invalid_birth_date';
  end;

  if v_birth is null
     or v_birth > (current_date - interval '18 years')::date
     or v_birth < (current_date - interval '120 years')::date then
    raise exception 'invalid_birth_date';
  end if;

  insert into public.profiles (id, first_name, last_name, birth_date, terms_version, marketing_opt_in)
  values (
    new.id,
    v_first,
    v_last,
    v_birth,
    v_terms,
    coalesce((meta ->> 'marketing_opt_in')::boolean, false)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Códigos de acesso
-- O código em si nunca é guardado: só o hash SHA-256. Quem ler a tabela
-- não consegue usar os códigos. Os 4 últimos caracteres ficam visíveis
-- para o suporte identificar um código.
-- ---------------------------------------------------------------------
create table public.access_codes (
  id              uuid primary key default gen_random_uuid(),
  code_hash       text not null unique,
  code_hint       text not null,
  plan            text not null check (plan in ('professional', 'mastermind')),
  -- issued: disponível · redeemed: já usado (para sempre) · revoked: cancelado
  status          text not null default 'issued' check (status in ('issued', 'redeemed', 'revoked')),
  buyer_email     text,
  transaction_id  text unique,
  -- Se a conta for apagada, o código continua marcado como usado.
  redeemed_by     uuid references auth.users (id) on delete set null,
  redeemed_at     timestamptz,
  revoked_at      timestamptz,
  created_at      timestamptz not null default now(),
  constraint access_codes_redeemed_has_date check (status <> 'redeemed' or redeemed_at is not null),
  constraint access_codes_revoked_has_date check (status <> 'revoked' or revoked_at is not null)
);

comment on table public.access_codes is 'Códigos de uso único entregues na compra do Professional ou do Mastermind.';

create index access_codes_redeemed_by_idx on public.access_codes (redeemed_by);

-- RLS ligado e nenhuma política: o navegador não lê nem altera códigos.
alter table public.access_codes enable row level security;
revoke all on public.access_codes from anon, authenticated;

create table public.access_code_attempts (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references auth.users (id) on delete cascade,
  succeeded     boolean not null,
  attempted_at  timestamptz not null default now()
);

create index access_code_attempts_user_time_idx on public.access_code_attempts (user_id, attempted_at desc);

alter table public.access_code_attempts enable row level security;
revoke all on public.access_code_attempts from anon, authenticated;

create or replace function public.normalize_access_code(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'))
$$;

-- ---------------------------------------------------------------------
-- Ativação. Chamada pelo site com o usuário logado.
-- Retorna {"ok": true, "plan": "..."} ou {"ok": false, "error": "..."}.
-- Erros: not_authenticated, profile_not_found, account_suspended,
--        too_many_attempts, invalid_code, already_active.
-- ---------------------------------------------------------------------
create or replace function public.redeem_access_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_email    text;
  v_hash     text := encode(extensions.digest(public.normalize_access_code(p_code), 'sha256'), 'hex');
  v_failed   int;
  v_profile  public.profiles%rowtype;
  v_code     public.access_codes%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  -- Trava o perfil: duas ativações simultâneas da mesma pessoa viram uma fila.
  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'profile_not_found');
  end if;
  if v_profile.status = 'suspended' then
    return jsonb_build_object('ok', false, 'error', 'account_suspended');
  end if;

  -- No máximo 5 tentativas erradas a cada 15 minutos por usuário.
  select count(*) into v_failed
    from public.access_code_attempts
   where user_id = v_uid
     and not succeeded
     and attempted_at > now() - interval '15 minutes';
  if v_failed >= 5 then
    return jsonb_build_object('ok', false, 'error', 'too_many_attempts');
  end if;

  select lower(email) into v_email from auth.users where id = v_uid;

  -- Trava o código: se duas contas tentarem o mesmo código ao mesmo tempo,
  -- a segunda espera e encontra o código já usado.
  select * into v_code from public.access_codes where code_hash = v_hash for update;

  if not found
     or v_code.status <> 'issued'
     or (v_code.buyer_email is not null and v_code.buyer_email <> v_email) then
    insert into public.access_code_attempts (user_id, succeeded) values (v_uid, false);
    return jsonb_build_object('ok', false, 'error', 'invalid_code');
  end if;

  -- Já tem este plano (ou um maior): não gasta o código.
  if v_profile.status = 'active'
     and (v_profile.plan = 'mastermind' or v_profile.plan = v_code.plan) then
    return jsonb_build_object('ok', false, 'error', 'already_active');
  end if;

  update public.access_codes
     set status = 'redeemed', redeemed_by = v_uid, redeemed_at = now()
   where id = v_code.id;

  update public.profiles
     set status = 'active',
         plan = v_code.plan,
         activated_at = coalesce(activated_at, now())
   where id = v_uid;

  insert into public.access_code_attempts (user_id, succeeded) values (v_uid, true);

  return jsonb_build_object('ok', true, 'plan', v_code.plan);
end;
$$;

-- ---------------------------------------------------------------------
-- Geração de códigos (só SQL Editor ou servidor com a chave secreta).
-- Exemplo:  select * from public.generate_access_codes('professional', 3);
--           select * from public.generate_access_codes('mastermind', 1, 'aluno@exemplo.com', 'HOTMART-123');
-- Com buyer_email, o código só ativa a conta criada com esse e-mail.
-- O código aparece só nesta resposta: copie e entregue ao aluno.
-- ---------------------------------------------------------------------
create or replace function public.generate_access_codes(
  p_plan            text,
  p_quantity        int  default 1,
  p_buyer_email     text default null,
  p_transaction_id  text default null
)
returns table (access_code text, access_plan text, access_buyer_email text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- 32 símbolos sem 0/O e 1/I (evita confusão ao digitar); 32 divide 256, então não há viés.
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_email  text := nullif(lower(btrim(coalesce(p_buyer_email, ''))), '');
  v_bytes  bytea;
  v_code   text;
  i        int;
  j        int;
begin
  if p_plan not in ('professional', 'mastermind') then
    raise exception 'Plano inválido: use professional ou mastermind';
  end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 500 then
    raise exception 'Quantidade entre 1 e 500';
  end if;
  if p_transaction_id is not null and p_quantity <> 1 then
    raise exception 'Com transaction_id, gere 1 código por vez';
  end if;
  if p_transaction_id is not null
     and exists (select 1 from public.access_codes where transaction_id = p_transaction_id) then
    raise exception 'Esta transação já tem um código';
  end if;

  for i in 1..p_quantity loop
    loop
      v_bytes := extensions.gen_random_bytes(12);
      v_code := '';
      for j in 0..11 loop
        v_code := v_code || substr(alphabet, (get_byte(v_bytes, j) % 32) + 1, 1);
      end loop;
      begin
        insert into public.access_codes (code_hash, code_hint, plan, buyer_email, transaction_id)
        values (encode(extensions.digest(v_code, 'sha256'), 'hex'), right(v_code, 4), p_plan, v_email, p_transaction_id);
        exit;
      exception when unique_violation then
        -- Colisão de código (praticamente impossível): sorteia outro.
        null;
      end;
    end loop;

    access_code := substr(v_code, 1, 4) || '-' || substr(v_code, 5, 4) || '-' || substr(v_code, 9, 4);
    access_plan := p_plan;
    access_buyer_email := v_email;
    return next;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- Reembolso ou estorno: revoga o código e suspende a conta que o usou.
-- Exemplo: select public.revoke_access_by_transaction('HOTMART-123');
-- ---------------------------------------------------------------------
create or replace function public.revoke_access_by_transaction(p_transaction_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code public.access_codes%rowtype;
begin
  select * into v_code from public.access_codes where transaction_id = p_transaction_id for update;
  if not found then
    raise exception 'Transação sem código: %', p_transaction_id;
  end if;

  update public.access_codes
     set status = 'revoked', revoked_at = now()
   where id = v_code.id;

  if v_code.redeemed_by is not null then
    update public.profiles set status = 'suspended' where id = v_code.redeemed_by;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Permissões das funções. O Supabase libera EXECUTE para todos por
-- padrão; aqui só a ativação fica disponível para usuários logados.
-- ---------------------------------------------------------------------
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.normalize_access_code(text) from public, anon, authenticated;
revoke all on function public.redeem_access_code(text) from public, anon, authenticated;
revoke all on function public.generate_access_codes(text, int, text, text) from public, anon, authenticated;
revoke all on function public.revoke_access_by_transaction(text) from public, anon, authenticated;

grant execute on function public.redeem_access_code(text) to authenticated;

-- =====================================================================
-- Apex Leilões · Código de acesso ligado ao e-mail exige e-mail confirmado
--
-- Como aplicar: depois de 20261129000000_profiles_access_codes.sql,
-- Supabase → SQL Editor → cole este arquivo inteiro → Run.
-- Pode rodar mais de uma vez.
--
-- O que muda:
--   redeem_access_code(código) — um código gerado com e-mail do comprador
--   (generate_access_codes(..., 'aluno@exemplo.com')) só ativa a conta com esse e-mail
--   E com o e-mail já confirmado pelo link do Supabase. Sem isso, se a confirmação de
--   e-mail fosse desligada no painel, qualquer um poderia criar a conta com o e-mail do
--   comprador e usar o código dele. Novo erro: email_not_confirmed (o site explica o que fazer).
--   Códigos sem e-mail continuam como antes. O resto da função não muda.
-- =====================================================================

create or replace function public.redeem_access_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_email      text;
  v_confirmed  boolean;
  v_hash       text := encode(extensions.digest(public.normalize_access_code(p_code), 'sha256'), 'hex');
  v_failed     int;
  v_profile    public.profiles%rowtype;
  v_code       public.access_codes%rowtype;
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

  select lower(u.email), u.email_confirmed_at is not null
    into v_email, v_confirmed
    from auth.users u
   where u.id = v_uid;

  -- Trava o código: se duas contas tentarem o mesmo código ao mesmo tempo,
  -- a segunda espera e encontra o código já usado.
  select * into v_code from public.access_codes where code_hash = v_hash for update;

  if not found
     or v_code.status <> 'issued'
     or (v_code.buyer_email is not null and v_code.buyer_email <> v_email) then
    insert into public.access_code_attempts (user_id, succeeded) values (v_uid, false);
    return jsonb_build_object('ok', false, 'error', 'invalid_code');
  end if;

  -- Código ligado ao e-mail da compra: o e-mail precisa estar confirmado (prova de que é do comprador).
  -- Não conta como tentativa errada e não gasta o código.
  if v_code.buyer_email is not null and not coalesce(v_confirmed, false) then
    return jsonb_build_object('ok', false, 'error', 'email_not_confirmed');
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

-- Mesmas permissões de antes: só usuários logados chamam a ativação.
revoke all on function public.redeem_access_code(text) from public, anon, authenticated;
grant execute on function public.redeem_access_code(text) to authenticated;

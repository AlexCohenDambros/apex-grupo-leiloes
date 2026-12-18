-- =====================================================================
-- Apex Leilões · Tipo de imóvel "outro"
--
-- Como aplicar: depois de 20261211000000_lots.sql,
-- Supabase → SQL Editor → cole este arquivo inteiro → Run.
-- Pode rodar mais de uma vez.
--
-- O que faz:
--   lots.type passa a aceitar 'outro', para imóveis fora dos 7 tipos (lojas, prédios,
--   vagas de garagem, salas que não são "sala comercial"...). Decisão do dono do produto
--   em 18/12/2026: o crawler grava esses lotes como 'outro' em vez de mandá-los para revisão.
--
-- As funções de leitura (search_lots, get_lot_filter_options, get_lot_stats) não listam
-- tipos fixos (o filtro recebe p_types do site), então não mudam. A interface do site
-- precisa de um rótulo e de um ícone para 'outro' (src/lib/format.ts, src/lib/filters.ts,
-- src/data/types.ts e src/components/lot/typeIcon.ts).
-- =====================================================================

alter table public.lots drop constraint if exists lots_type_check;
alter table public.lots
  add constraint lots_type_check
  check (type in ('apartamento', 'casa', 'sobrado', 'terreno', 'sala-comercial', 'galpao', 'area-rural', 'outro'));

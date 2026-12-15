-- Rode este arquivo uma vez no Supabase: SQL Editor > New query > colar > Run.

create table if not exists public.atleticas (
  id               bigint generated always as identity primary key,
  numero           int,
  nome             text not null,
  instagram        text,
  status           text,
  faculdade        text,
  cidade           text,
  estado           text,
  responsavel      text,
  telefone         text,
  tipo             text,                 -- Premium / Elite
  inicio_contrato  date,
  fim_contrato     date,
  reels_postados   int,
  reels_previstos  int,
  reels_por_ano    int,                  -- só quando o contrato tem regra própria (ex.: 4 ou 8 por ano)
  reels_obs        text,
  stories          text,                 -- '100%', '>50%', '<50%' ou vazio
  pendencia_reels  text,
  pendencia_stories text,
  integrantes      text,                 -- um por linha: Nome - Cargo
  entregaveis      text,
  contrato_url     text,
  pendencias      text,
  atualizado_em    timestamptz default now()
);

create table if not exists public.reunioes (
  id           bigint generated always as identity primary key,
  atletica_id  bigint not null references public.atleticas(id) on delete cascade,
  tipo         text not null check (tipo in ('a_pedido','6_meses','3_meses','troca_gestao','apresentacao')),
  data         timestamptz,
  status       text not null default 'agendada' check (status in ('agendada','realizada','cancelada')),
  pauta        text,
  criado_em    timestamptz default now()
);

-- Segurança: só quem fez login lê e altera. Visitantes sem login não veem nada.
alter table public.atleticas enable row level security;
alter table public.reunioes  enable row level security;

drop policy if exists "logados leem atleticas" on public.atleticas;
drop policy if exists "logados editam atleticas" on public.atleticas;
drop policy if exists "logados leem reunioes" on public.reunioes;
drop policy if exists "logados editam reunioes" on public.reunioes;

create policy "logados leem atleticas"  on public.atleticas for select to authenticated using (true);
create policy "logados editam atleticas" on public.atleticas for all    to authenticated using (true) with check (true);
create policy "logados leem reunioes"   on public.reunioes  for select to authenticated using (true);
create policy "logados editam reunioes" on public.reunioes  for all    to authenticated using (true) with check (true);

-- Libera as tabelas para o site (só para quem fez login; as regras acima continuam valendo).
grant select, insert, update, delete on public.atleticas to authenticated;
grant select, insert, update, delete on public.reunioes  to authenticated;

-- Mensagens prontas para os grupos das atléticas
create table if not exists public.mensagens (
  id bigint generated always as identity primary key,
  categoria text not null, titulo text not null, texto text not null,
  ordem int default 0, criado_em timestamptz default now()
);
alter table public.mensagens enable row level security;
drop policy if exists "logados usam mensagens" on public.mensagens;
create policy "logados usam mensagens" on public.mensagens for all to authenticated using (true) with check (true);
grant select, insert, update, delete on public.mensagens to authenticated;

-- Campos adicionados depois
alter table public.atleticas add column if not exists grupo_whatsapp text;
-- pendencias = bloco de pendências (bolinha amarela no painel)

-- Multiusuário: cada atlética/reunião tem um dono (auth.uid()). Ver migração "multiusuario_dono" no Supabase.
alter table public.atleticas add column if not exists resultado text;        -- Cumpriu / Cumpriu parcialmente / Não cumpriu (manual)
alter table public.atleticas add column if not exists entrar_contato boolean; -- Entrar em contato? (manual)

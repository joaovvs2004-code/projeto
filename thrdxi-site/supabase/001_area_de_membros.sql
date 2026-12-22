-- Área de membros da THRDXI: cursos, aulas, acessos e pagamentos.
-- O conteúdo das aulas fica só no banco e só aparece para quem tem acesso (RLS).

create table if not exists public.cursos (
  id text primary key,
  titulo text not null,
  descricao text,
  ordem int not null default 0
);

create table if not exists public.modulos (
  id uuid primary key default gen_random_uuid(),
  curso_id text not null references public.cursos(id) on delete cascade,
  titulo text not null,
  ordem int not null default 0
);

create table if not exists public.aulas (
  id uuid primary key default gen_random_uuid(),
  curso_id text not null references public.cursos(id) on delete cascade,
  modulo_id uuid not null references public.modulos(id) on delete cascade,
  titulo text not null,
  conteudo_html text not null default '',
  ordem int not null default 0
);

create table if not exists public.acessos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  curso_id text not null references public.cursos(id) on delete cascade,
  expira_em timestamptz,
  pagamento_id text,
  criado_em timestamptz not null default now(),
  unique (user_id, curso_id)
);

create table if not exists public.pagamentos (
  id text primary key,                -- id do pagamento no Mercado Pago
  user_id uuid references auth.users(id) on delete set null,
  produto_id text not null,
  status text not null,
  valor numeric(10,2) not null,
  atualizado_em timestamptz not null default now()
);

alter table public.cursos enable row level security;
alter table public.modulos enable row level security;
alter table public.aulas enable row level security;
alter table public.acessos enable row level security;
alter table public.pagamentos enable row level security;

-- Títulos de cursos e módulos são a ementa: qualquer um pode ler.
create policy "cursos: leitura publica" on public.cursos for select using (true);
create policy "modulos: leitura publica" on public.modulos for select using (true);

-- Cada aluno vê só os próprios acessos.
create policy "acessos: o proprio aluno" on public.acessos for select to authenticated
  using (user_id = (select auth.uid()));

-- Aulas: só quem tem acesso válido ao curso.
create policy "aulas: so com acesso" on public.aulas for select to authenticated
  using (exists (
    select 1 from public.acessos a
    where a.user_id = (select auth.uid())
      and a.curso_id = aulas.curso_id
      and (a.expira_em is null or a.expira_em > now())
  ));

-- pagamentos: sem política; só o servidor (chave secreta) lê e grava.

create index if not exists aulas_curso_idx on public.aulas(curso_id, ordem);
create index if not exists modulos_curso_idx on public.modulos(curso_id, ordem);
create index if not exists acessos_user_idx on public.acessos(user_id);

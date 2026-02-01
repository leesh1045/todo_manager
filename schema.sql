-- AI 할일 관리 웹서비스 Supabase 스키마
-- PRD 기반 public.users / public.todos 정의 및 RLS 정책

-- 확장: uuid 및 기타 유틸 함수 사용을 위한 pgcrypto (Supabase 기본 활성화일 수 있으나 안전하게 처리)
create extension if not exists "pgcrypto";

--
-- 1. public.users : auth.users(id)와 1:1로 매핑되는 사용자 프로필 테이블
--

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamp with time zone not null default now()
);

comment on table public.users is 'Supabase auth.users(id)와 1:1 연결되는 사용자 프로필 테이블';
comment on column public.users.id is 'auth.users.id와 동일한 UUID';
comment on column public.users.email is '사용자 이메일 (중복 가능, auth.users.email과 동기화 용도)';

-- RLS 활성화
alter table public.users enable row level security;

-- 소유자(자신)만 읽기/쓰기 가능 정책
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
    and tablename = 'users'
    and policyname = 'Users can select their own profile'
  ) then
    create policy "Users can select their own profile"
      on public.users
      for select
      using (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
    and tablename = 'users'
    and policyname = 'Users can insert their own profile'
  ) then
    create policy "Users can insert their own profile"
      on public.users
      for insert
      with check (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
    and tablename = 'users'
    and policyname = 'Users can update their own profile'
  ) then
    create policy "Users can update their own profile"
      on public.users
      for update
      using (auth.uid() = id)
      with check (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
    and tablename = 'users'
    and policyname = 'Users can delete their own profile'
  ) then
    create policy "Users can delete their own profile"
      on public.users
      for delete
      using (auth.uid() = id);
  end if;
end
$$;

--
-- 2. public.todos : 각 사용자별 할 일 관리 테이블
--    PRD 데이터 구조(6.2 todos 테이블)를 기반으로 정의
--

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  description text,
  created_date timestamp with time zone not null default now(),
  due_date timestamp with time zone,
  priority text,
  category text[],
  completed boolean not null default false
);

comment on table public.todos is '사용자별 할 일 관리 테이블';
comment on column public.todos.user_id is 'public.users.id를 참조하는 FK';
comment on column public.todos.priority is '우선순위: high / medium / low';

-- priority 값은 enum이 아닌 text지만, 기본적인 유효성 검사를 위해 체크 제약 추가
alter table public.todos
  add constraint todos_priority_check
  check (
    priority is null
    or priority in ('high', 'medium', 'low')
  );

-- RLS 활성화
alter table public.todos enable row level security;

-- 소유자(자신)만 읽기/쓰기 가능 정책
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
    and tablename = 'todos'
    and policyname = 'Users can select their own todos'
  ) then
    create policy "Users can select their own todos"
      on public.todos
      for select
      using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
    and tablename = 'todos'
    and policyname = 'Users can insert their own todos'
  ) then
    create policy "Users can insert their own todos"
      on public.todos
      for insert
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
    and tablename = 'todos'
    and policyname = 'Users can update their own todos'
  ) then
    create policy "Users can update their own todos"
      on public.todos
      for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
    and tablename = 'todos'
    and policyname = 'Users can delete their own todos'
  ) then
    create policy "Users can delete their own todos"
      on public.todos
      for delete
      using (auth.uid() = user_id);
  end if;
end
$$;


-- 3. Soft Delete 지원을 위한 컬럼 추가
alter table public.todos add column if not exists deleted_at timestamp with time zone;

comment on column public.todos.deleted_at is '삭제된 시간 (NULL이면 활성 상태)';


--
-- 4. Auth 연동 트리거 (NEW!)
--    auth.users 생성 시 public.users에도 자동으로 레코드를 생성해줍니다.
--

-- Function to handle new user creation
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to call the function
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute procedure public.handle_new_user();

-- Backfill existing users (SAFE TO RUN)
-- 이 부분은 스키마 파일에 포함해 두어, 나중에 다시 실행해도 안전하도록 처리
insert into public.users (id, email)
select id, email from auth.users
on conflict (id) do nothing;

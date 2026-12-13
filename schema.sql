-- 3D 지구본 발자취 일기장 · Supabase 설정 (Phase 2)
-- 사용법: Supabase 대시보드 > SQL Editor에 전체 복사-붙여넣기 후 Run
-- 개인 취미용이라 회원가입/RLS 정책은 만들지 않습니다.

create table if not exists public.visits (
  id          uuid primary key default gen_random_uuid(),
  city        text not null,
  country     text not null,
  iso         text not null,            -- ISO 3166-1 alpha-3 (예: KOR)
  lat         double precision not null,
  lng         double precision not null,
  arrive      timestamptz not null,
  depart      timestamptz not null,
  title       text default '',
  memo        text default '',
  photos      text[] default '{}',      -- Storage 공개 URL 최대 3장
  created_at  timestamptz default now()
);

create table if not exists public.settings (
  key   text primary key,
  value jsonb not null
);
-- 예: 기본 거주지
-- insert into public.settings values ('home_base',
--   '{"city":"서울","country":"대한민국","iso":"KOR","lat":37.5665,"lng":126.978}')
-- on conflict (key) do update set value = excluded.value;

-- 사진 버킷 (공개 읽기)
insert into storage.buckets (id, name, public)
values ('visit-photos', 'visit-photos', true)
on conflict (id) do nothing;

-- RHYTHM survey v2 (phases 1-2) - sandbox only
create table if not exists public.survey_visits (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete cascade,
  zone_id uuid references public.zones(id) on delete set null,
  tour_name text,
  phase text not null default 'existing',
  visited_at date not null default current_date,
  visited_by uuid references public.profiles(id) on delete set null,
  visitor_name text,
  status text not null default 'open',
  notes text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists survey_visits_hotel_idx on public.survey_visits(hotel_id, visited_at desc);
grant select, insert, update, delete on public.survey_visits to authenticated;
alter table public.survey_visits enable row level security;
drop policy if exists survey_visits_read on public.survey_visits;
create policy survey_visits_read on public.survey_visits for select to authenticated using (rh_can_read_hotel(hotel_id));
drop policy if exists survey_visits_write on public.survey_visits;
create policy survey_visits_write on public.survey_visits for all to public using (is_operator() or hotel_id = current_hotel()) with check (is_operator() or (hotel_id = current_hotel() and can_write()));

alter table public.assets
  add column if not exists width_cm numeric(8,2),
  add column if not exists height_cm numeric(8,2),
  add column if not exists material text,
  add column if not exists priority text,
  add column if not exists request_type text not null default 'existing',
  add column if not exists survey_visit_id uuid references public.survey_visits(id) on delete set null,
  add column if not exists condition_note text;
alter table public.assets drop constraint if exists assets_request_type_chk;
alter table public.assets add constraint assets_request_type_chk check (request_type in ('new','existing'));
update public.assets set priority = case
    when notes like '%عالية%' then 'high'
    when notes like '%منخفضة%' then 'low'
    when notes like '%عاجلة%' then 'urgent'
    else 'normal' end
  where priority is null;

alter table public.reports
  add column if not exists report_type text,
  add column if not exists title text,
  add column if not exists payload jsonb,
  add column if not exists status text default 'draft',
  add column if not exists quote_number text,
  add column if not exists supplier_name text,
  add column if not exists period_from date,
  add column if not exists period_to date,
  add column if not exists survey_visit_id uuid references public.survey_visits(id) on delete set null,
  add column if not exists sign_count integer,
  add column if not exists total_qty integer;
select 'mig1 ok' as status;

-- draft reports reuse the reports table: give the share token a default so drafts can be saved without a link
alter table public.reports alter column token set default encode(gen_random_bytes(16),'hex');

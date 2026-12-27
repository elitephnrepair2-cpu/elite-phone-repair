create table public.technician_notes (
 id uuid primary key default gen_random_uuid(),
 ticket_id uuid not null references public.tickets(id) on delete cascade,
 author_id uuid not null default auth.uid(),
 author_name text not null,
 body text not null check (length(body) between 1 and 4000 and body ~ '[^[:space:]]'),
 created_at timestamptz not null default now()
);
create index technician_notes_ticket_date on public.technician_notes(ticket_id,created_at desc);
alter table public.technician_notes enable row level security;
revoke all on public.technician_notes from public,anon,authenticated;
grant select, insert(ticket_id,author_name,body) on public.technician_notes to authenticated;
create policy staff_read_notes on public.technician_notes for select to authenticated
 using ((select crm_private.crm_is_staff()) and exists(select 1 from public.tickets t where t.id=ticket_id));
create policy staff_write_notes on public.technician_notes for insert to authenticated
 with check ((select crm_private.crm_is_staff()) and author_id=(select auth.uid())
 and exists(select 1 from public.staff_members s where s.user_id=(select auth.uid()) and s.active and s.name=author_name)
 and exists(select 1 from public.tickets t where t.id=ticket_id));

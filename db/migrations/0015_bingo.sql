-- Bingo des objectifs de l'année : une ligne par case, 24 par carte (la case centrale est offerte).
-- Une carte = les lignes d'une année. La clé (user_id, year, position) permet à l'import de
-- remplacer une carte entière en un seul upsert.

create table synapse.bingo_goals (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  year smallint not null check (year between 2000 and 2100),
  position smallint not null check (position between 0 and 24 and position <> 12),
  theme text not null check (theme in ('health', 'work', 'personal')),
  icon text not null check (icon ~ '^[a-z0-9-]{1,40}$'),
  label text not null check (length(btrim(label)) between 1 and 45),
  short_label text not null check (length(btrim(short_label)) between 1 and 8),
  details text not null default '' check (length(details) <= 400),
  is_private boolean not null default false,
  done_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, year, position)
);

create trigger bingo_goals_touch_updated_at
before update on synapse.bingo_goals
for each row execute function synapse.touch_updated_at();

alter table synapse.bingo_goals enable row level security;

create policy "bingo_goals: lecture par le propriétaire" on synapse.bingo_goals
  for select to authenticated using (user_id = (select auth.uid()));
create policy "bingo_goals: création par le propriétaire" on synapse.bingo_goals
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "bingo_goals: modification par le propriétaire" on synapse.bingo_goals
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "bingo_goals: suppression par le propriétaire" on synapse.bingo_goals
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on synapse.bingo_goals to authenticated;
grant all on synapse.bingo_goals to service_role;

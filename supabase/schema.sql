create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  login_name text unique not null,
  display_name text not null,
  role text check (role in ('user', 'admin')) default 'user',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists participants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references profiles(id) on delete cascade,
  followed_team text not null,
  champion_prediction text not null,
  norway_stage_prediction text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists matches (
  id uuid primary key default gen_random_uuid(),
  home_team text not null,
  away_team text not null,
  kickoff_at timestamptz not null,
  stage text not null,
  group_name text,
  status text check (status in ('scheduled', 'locked', 'live', 'finished', 'cancelled')) default 'scheduled',
  home_score int,
  away_score int,
  advancing_team text,
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists match_participants (
  id uuid primary key default gen_random_uuid(),
  match_id uuid references matches(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  reason text check (reason in ('norway', 'follow_team', 'manual')) not null,
  unique(match_id, user_id)
);

create table if not exists predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  match_id uuid references matches(id) on delete cascade,
  predicted_home_score int not null,
  predicted_away_score int not null,
  predicted_outcome text check (predicted_outcome in ('H', 'U', 'B')),
  predicted_advancing_team text,
  submitted_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, match_id)
);

create table if not exists prediction_scores (
  id uuid primary key default gen_random_uuid(),
  prediction_id uuid unique references predictions(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  match_id uuid references matches(id) on delete cascade,
  points int default 0,
  is_exact_score boolean default false,
  is_correct_outcome boolean default false,
  is_norway_match boolean default false,
  explanation text,
  calculated_at timestamptz default now()
);

create table if not exists bonus_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  bonus_type text check (bonus_type in ('norway_stage', 'champion')),
  points int default 0,
  explanation text,
  calculated_at timestamptz default now(),
  unique(user_id, bonus_type)
);

create table if not exists settings (
  id uuid primary key default gen_random_uuid(),
  prediction_lock_minutes_before_kickoff int default 60,
  global_bonus_lock_at timestamptz,
  actual_norway_stage text,
  actual_champion_team text,
  allow_norway_as_follow_team boolean default false,
  allow_follow_team_changes boolean default false,
  updated_at timestamptz default now()
);

create or replace function touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_profiles_updated_at on profiles;
create trigger touch_profiles_updated_at
before update on profiles
for each row execute function touch_updated_at();

drop trigger if exists touch_participants_updated_at on participants;
create trigger touch_participants_updated_at
before update on participants
for each row execute function touch_updated_at();

drop trigger if exists touch_matches_updated_at on matches;
create trigger touch_matches_updated_at
before update on matches
for each row execute function touch_updated_at();

drop trigger if exists touch_predictions_updated_at on predictions;
create trigger touch_predictions_updated_at
before update on predictions
for each row execute function touch_updated_at();

drop trigger if exists touch_settings_updated_at on settings;
create trigger touch_settings_updated_at
before update on settings
for each row execute function touch_updated_at();

create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function latest_settings_lock_minutes()
returns int
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select prediction_lock_minutes_before_kickoff
      from settings
      order by updated_at desc
      limit 1
    ),
    60
  );
$$;

create or replace function match_is_editable(target_match_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from matches
    where id = target_match_id
      and status = 'scheduled'
      and now() < kickoff_at - make_interval(mins => latest_settings_lock_minutes())
  );
$$;

create or replace function user_can_predict_match(target_match_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from match_participants
    where match_id = target_match_id
      and user_id = target_user_id
  );
$$;

create or replace function predictions_are_public(target_match_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from matches
    where id = target_match_id
      and (
        kickoff_at <= now()
        or status in ('live', 'finished', 'cancelled')
      )
  );
$$;

create or replace function derive_prediction_outcome()
returns trigger
language plpgsql
as $$
begin
  new.predicted_outcome =
    case
      when new.predicted_home_score > new.predicted_away_score then 'H'
      when new.predicted_home_score < new.predicted_away_score then 'B'
      else 'U'
    end;

  return new;
end;
$$;

drop trigger if exists derive_prediction_outcome_trigger on predictions;
create trigger derive_prediction_outcome_trigger
before insert or update on predictions
for each row execute function derive_prediction_outcome();

create or replace function sync_match_participants_for_match(target_match_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_match matches%rowtype;
begin
  select * into current_match
  from matches
  where id = target_match_id;

  if not found then
    return;
  end if;

  delete from match_participants
  where match_id = target_match_id
    and reason in ('norway', 'follow_team');

  if lower(current_match.home_team) = lower('Norge')
    or lower(current_match.away_team) = lower('Norge') then
    insert into match_participants (match_id, user_id, reason)
    select target_match_id, p.user_id, 'norway'
    from participants p
    on conflict (match_id, user_id) do nothing;
  end if;

  insert into match_participants (match_id, user_id, reason)
  select target_match_id, p.user_id, 'follow_team'
  from participants p
  where lower(p.followed_team) = lower(current_match.home_team)
     or lower(p.followed_team) = lower(current_match.away_team)
  on conflict (match_id, user_id) do nothing;
end;
$$;

create or replace function sync_match_participants_trigger()
returns trigger
language plpgsql
as $$
begin
  perform sync_match_participants_for_match(new.id);
  return new;
end;
$$;

drop trigger if exists sync_match_participants_after_write on matches;
create trigger sync_match_participants_after_write
after insert or update of home_team, away_team on matches
for each row execute function sync_match_participants_trigger();

create or replace function set_norway_stage_prediction(new_stage text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  bonus_lock timestamptz;
begin
  select global_bonus_lock_at
  into bonus_lock
  from settings
  order by updated_at desc
  limit 1;

  if bonus_lock is not null and now() >= bonus_lock then
    raise exception 'Bonusvalget er låst';
  end if;

  update participants
  set norway_stage_prediction = new_stage
  where user_id = auth.uid();
end;
$$;

create or replace function recalculate_scores()
returns void
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
begin
  if not is_admin() then
    raise exception 'Kun admin kan reberegne poeng';
  end if;

  delete from prediction_scores;

  insert into prediction_scores (
    prediction_id,
    user_id,
    match_id,
    points,
    is_exact_score,
    is_correct_outcome,
    is_norway_match,
    explanation
  )
  select
    p.id,
    p.user_id,
    p.match_id,
    (
    case
      when m.advancing_team is not null then
        (
          case
            when p.predicted_home_score = m.home_score
              and p.predicted_away_score = m.away_score then 3
            when p.predicted_outcome =
              case
                when m.home_score > m.away_score then 'H'
                when m.home_score < m.away_score then 'B'
                else 'U'
              end then 1
            else 0
          end
          +
          case
            when p.predicted_advancing_team is not null
              and lower(p.predicted_advancing_team) = lower(m.advancing_team) then 2
            else 0
          end
        )
      when p.predicted_home_score = m.home_score
        and p.predicted_away_score = m.away_score then 3
      when p.predicted_outcome =
        case
          when m.home_score > m.away_score then 'H'
          when m.home_score < m.away_score then 'B'
          else 'U'
        end then 1
      else 0
    end
    ) *
    case
      when lower(trim(m.home_team)) = lower('Norge')
        and lower(trim(m.away_team)) = lower(trim(pa.followed_team)) then 2
      when lower(trim(m.away_team)) = lower('Norge')
        and lower(trim(m.home_team)) = lower(trim(pa.followed_team)) then 2
      else 1
    end as points,
    p.predicted_home_score = m.home_score
      and p.predicted_away_score = m.away_score as is_exact_score,
    p.predicted_outcome =
      case
        when m.home_score > m.away_score then 'H'
        when m.home_score < m.away_score then 'B'
        else 'U'
      end as is_correct_outcome,
    lower(m.home_team) = lower('Norge')
      or lower(m.away_team) = lower('Norge') as is_norway_match,
    (
    case
      when m.advancing_team is not null then
        (
          case
            when p.predicted_home_score = m.home_score
              and p.predicted_away_score = m.away_score then 'Eksakt resultat'
            when p.predicted_outcome =
              case
                when m.home_score > m.away_score then 'H'
                when m.home_score < m.away_score then 'B'
                else 'U'
              end then 'Riktig utfall'
            else 'Feil resultat'
          end
          ||
          case
            when p.predicted_advancing_team is not null
              and lower(p.predicted_advancing_team) = lower(m.advancing_team) then ', riktig lag videre'
            else ', feil lag videre'
          end
        )
      when p.predicted_home_score = m.home_score
        and p.predicted_away_score = m.away_score then 'Eksakt resultat'
      when p.predicted_outcome =
        case
          when m.home_score > m.away_score then 'H'
          when m.home_score < m.away_score then 'B'
          else 'U'
        end then 'Riktig utfall'
      else 'Feil tips'
    end
    ||
    case
      when lower(trim(m.home_team)) = lower('Norge')
        and lower(trim(m.away_team)) = lower(trim(pa.followed_team))
        then ', doble poeng (Norge mot følgelag)'
      when lower(trim(m.away_team)) = lower('Norge')
        and lower(trim(m.home_team)) = lower(trim(pa.followed_team))
        then ', doble poeng (Norge mot følgelag)'
      else ''
    end
    ) as explanation
  from predictions p
  join matches m on m.id = p.match_id
  left join participants pa on pa.user_id = p.user_id
  where m.status = 'finished'
    and m.home_score is not null
    and m.away_score is not null;

  delete from bonus_scores;

  insert into bonus_scores (user_id, bonus_type, points, explanation)
  select
    p.user_id,
    'norway_stage',
    case
      when s.actual_norway_stage is not null
        and p.norway_stage_prediction is not null
        and lower(p.norway_stage_prediction) = lower(s.actual_norway_stage) then 3
      else 0
    end,
    'Hvor langt Norge kommer'
  from participants p
  cross join lateral (
    select *
    from settings
    order by updated_at desc
    limit 1
  ) s
  where s.actual_norway_stage is not null;

  insert into bonus_scores (user_id, bonus_type, points, explanation)
  select
    p.user_id,
    'champion',
    case
      when s.actual_champion_team is not null
        and lower(p.champion_prediction) = lower(s.actual_champion_team) then 5
      else 0
    end,
    'VM-vinner'
  from participants p
  cross join lateral (
    select *
    from settings
    order by updated_at desc
    limit 1
  ) s
  where s.actual_champion_team is not null;
end;
$$;

create or replace function get_leaderboard()
returns table (
  placement bigint,
  user_id uuid,
  display_name text,
  total_points bigint,
  match_points bigint,
  bonus_points bigint,
  exact_scores bigint,
  correct_outcomes bigint,
  correct_norway_predictions bigint,
  followed_team text,
  champion_prediction text
)
language sql
stable
security definer
set search_path = public
as $$
  with match_totals as (
    select
      ps.user_id,
      coalesce(sum(ps.points), 0)::bigint as match_points,
      count(*) filter (where ps.is_exact_score)::bigint as exact_scores,
      count(*) filter (where ps.is_correct_outcome)::bigint as correct_outcomes,
      count(*) filter (where ps.is_norway_match and ps.is_correct_outcome)::bigint as correct_norway_predictions
    from prediction_scores ps
    group by ps.user_id
  ),
  bonus_totals as (
    select
      bs.user_id,
      coalesce(sum(bs.points), 0)::bigint as bonus_points
    from bonus_scores bs
    group by bs.user_id
  ),
  rows as (
    select
      pr.id as user_id,
      pr.display_name,
      coalesce(mt.match_points, 0) as match_points,
      coalesce(bt.bonus_points, 0) as bonus_points,
      coalesce(mt.exact_scores, 0) as exact_scores,
      coalesce(mt.correct_outcomes, 0) as correct_outcomes,
      coalesce(mt.correct_norway_predictions, 0) as correct_norway_predictions,
      pa.followed_team,
      pa.champion_prediction
    from profiles pr
    join participants pa on pa.user_id = pr.id
    left join match_totals mt on mt.user_id = pr.id
    left join bonus_totals bt on bt.user_id = pr.id
    where pr.role = 'user'
  )
  select
    rank() over (
      order by (match_points + bonus_points) desc, correct_norway_predictions desc
    ) as placement,
    user_id,
    display_name,
    (match_points + bonus_points) as total_points,
    match_points,
    bonus_points,
    exact_scores,
    correct_outcomes,
    correct_norway_predictions,
    followed_team,
    champion_prediction
  from rows
  order by placement asc, display_name asc;
$$;

create or replace function get_match_prediction_status(target_match_id uuid)
returns table (
  user_id uuid,
  display_name text,
  has_predicted boolean,
  prediction_visible boolean,
  predicted_home_score int,
  predicted_away_score int,
  predicted_advancing_team text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    pr.id as user_id,
    pr.display_name,
    p.id is not null as has_predicted,
    (
      p.id is not null
      and (
        predictions_are_public(target_match_id)
        or p.user_id = auth.uid()
        or is_admin()
      )
    ) as prediction_visible,
    case
      when p.id is not null
        and (
          predictions_are_public(target_match_id)
          or p.user_id = auth.uid()
          or is_admin()
        ) then p.predicted_home_score
      else null
    end as predicted_home_score,
    case
      when p.id is not null
        and (
          predictions_are_public(target_match_id)
          or p.user_id = auth.uid()
          or is_admin()
        ) then p.predicted_away_score
      else null
    end as predicted_away_score,
    case
      when p.id is not null
        and (
          predictions_are_public(target_match_id)
          or p.user_id = auth.uid()
          or is_admin()
        ) then p.predicted_advancing_team
      else null
    end as predicted_advancing_team
  from match_participants mp
  join profiles pr on pr.id = mp.user_id
  left join predictions p on p.match_id = mp.match_id and p.user_id = mp.user_id
  where mp.match_id = target_match_id
  order by pr.display_name asc;
$$;

alter table profiles enable row level security;
alter table participants enable row level security;
alter table matches enable row level security;
alter table match_participants enable row level security;
alter table predictions enable row level security;
alter table prediction_scores enable row level security;
alter table bonus_scores enable row level security;
alter table settings enable row level security;

drop policy if exists "profiles_select_authenticated" on profiles;
create policy "profiles_select_authenticated"
on profiles for select
to authenticated
using (true);

drop policy if exists "profiles_admin_all" on profiles;
create policy "profiles_admin_all"
on profiles for all
to authenticated
using (is_admin())
with check (is_admin());

drop policy if exists "participants_select_authenticated" on participants;
create policy "participants_select_authenticated"
on participants for select
to authenticated
using (true);

drop policy if exists "participants_admin_all" on participants;
create policy "participants_admin_all"
on participants for all
to authenticated
using (is_admin())
with check (is_admin());

drop policy if exists "matches_select_authenticated" on matches;
create policy "matches_select_authenticated"
on matches for select
to authenticated
using (true);

drop policy if exists "matches_admin_all" on matches;
create policy "matches_admin_all"
on matches for all
to authenticated
using (is_admin())
with check (is_admin());

drop policy if exists "match_participants_select_authenticated" on match_participants;
create policy "match_participants_select_authenticated"
on match_participants for select
to authenticated
using (true);

drop policy if exists "match_participants_admin_all" on match_participants;
create policy "match_participants_admin_all"
on match_participants for all
to authenticated
using (is_admin())
with check (is_admin());

drop policy if exists "predictions_select_own" on predictions;
create policy "predictions_select_own"
on predictions for select
to authenticated
using (user_id = auth.uid() or is_admin());

drop policy if exists "predictions_insert_own_linked_unlocked" on predictions;
create policy "predictions_insert_own_linked_unlocked"
on predictions for insert
to authenticated
with check (
  user_id = auth.uid()
  and user_can_predict_match(match_id, auth.uid())
  and match_is_editable(match_id)
);

drop policy if exists "predictions_update_own_linked_unlocked" on predictions;
create policy "predictions_update_own_linked_unlocked"
on predictions for update
to authenticated
using (
  user_id = auth.uid()
  and user_can_predict_match(match_id, auth.uid())
  and match_is_editable(match_id)
)
with check (
  user_id = auth.uid()
  and user_can_predict_match(match_id, auth.uid())
  and match_is_editable(match_id)
);

drop policy if exists "predictions_delete_own_unlocked" on predictions;
create policy "predictions_delete_own_unlocked"
on predictions for delete
to authenticated
using (
  user_id = auth.uid()
  and match_is_editable(match_id)
);

drop policy if exists "predictions_admin_all" on predictions;
create policy "predictions_admin_all"
on predictions for all
to authenticated
using (is_admin())
with check (is_admin());

drop policy if exists "prediction_scores_select_authenticated" on prediction_scores;
create policy "prediction_scores_select_authenticated"
on prediction_scores for select
to authenticated
using (true);

drop policy if exists "prediction_scores_admin_all" on prediction_scores;
create policy "prediction_scores_admin_all"
on prediction_scores for all
to authenticated
using (is_admin())
with check (is_admin());

drop policy if exists "bonus_scores_select_authenticated" on bonus_scores;
create policy "bonus_scores_select_authenticated"
on bonus_scores for select
to authenticated
using (true);

drop policy if exists "bonus_scores_admin_all" on bonus_scores;
create policy "bonus_scores_admin_all"
on bonus_scores for all
to authenticated
using (is_admin())
with check (is_admin());

drop policy if exists "settings_select_authenticated" on settings;
create policy "settings_select_authenticated"
on settings for select
to authenticated
using (true);

drop policy if exists "settings_admin_all" on settings;
create policy "settings_admin_all"
on settings for all
to authenticated
using (is_admin())
with check (is_admin());

grant execute on function is_admin() to authenticated;
grant execute on function match_is_editable(uuid) to authenticated;
grant execute on function user_can_predict_match(uuid, uuid) to authenticated;
grant execute on function predictions_are_public(uuid) to authenticated;
grant execute on function recalculate_scores() to authenticated;
grant execute on function get_leaderboard() to authenticated;
grant execute on function get_match_prediction_status(uuid) to authenticated;
grant execute on function set_norway_stage_prediction(text) to authenticated;

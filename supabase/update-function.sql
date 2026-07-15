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
    'Korrekt mestertipp'
  from participants p
  cross join lateral (
    select *
    from settings
    order by updated_at desc
    limit 1
  ) s
  where s.actual_champion_team is not null
    and not exists (
      select 1
      from bonus_scores
      where user_id = p.user_id
        and bonus_type = 'champion'
    );
end
$$;

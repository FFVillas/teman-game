-- Notifications and lobby system chat: store a kind plus parameters, not an
-- English sentence.
--
-- Until now the triggers wrote the finished sentence ("demo_reyna wants to
-- join Diamond Discipline") into `notifications.title`, and the lobby chat's
-- system lines the same way. A language picker cannot reach text that is
-- already stored, so every one of those rows was English whatever the reader
-- had chosen — and `titleSegments` in the frontend had to parse that English
-- wording back out to find the lobby's name to bold.
--
-- After this migration the row carries `params`: the lobby's name, the
-- actor's, the role, the rank. The frontend holds the sentence (one template
-- per kind, in both languages) and composes it where the reader's language is
-- known, which also gets the bolded names right without a regular expression.
--
-- `title` and `body` are still written, in English, and are still NOT NULL.
-- They are a fallback, not the source of truth: rows written before this
-- migration have no params, and the UI falls back to them so old
-- notifications keep reading sensibly. Nothing displays them when params are
-- present.

-- ── notifications.params ────────────────────────────────────────────────
alter table public.notifications
  add column if not exists params jsonb not null default '{}'::jsonb;

comment on column public.notifications.params is
  'Values the frontend drops into the sentence for this kind: lobby, actor, '
  'role, rank, message, game, mode. Empty for rows written before '
  '20261209000000, which fall back to title/body.';

-- ── lobby_messages: which system event, and its values ───────────────────
alter table public.lobby_messages
  add column if not exists event text,
  add column if not exists params jsonb not null default '{}'::jsonb;

-- A system line is one of a closed set of events; a player's message has none.
alter table public.lobby_messages
  drop constraint if exists lobby_messages_event_check;
alter table public.lobby_messages
  add constraint lobby_messages_event_check check (
    (kind = 'system' and (event is null or event in ('joined', 'left', 'started', 'reopened')))
    or (kind <> 'system' and event is null)
  );

comment on column public.lobby_messages.event is
  'The system event this line reports, for the frontend to word. Null on a '
  'player message, and on system lines written before 20261209000000.';

-- ── Applications: join request, accepted, declined, removed ─────────────
create or replace function public.notify_on_application()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  l record;
  v_href text;
  v_applicant text;
  v_leader text;
  v_role text;
  v_rank text;
  v_detail text;
  v_became_pending boolean;
begin
  select lb.id, lb.name, lb.leader_id, lb.game_id, g.slug
    into l
  from public.lobbies lb
  join public.games g on g.id = lb.game_id
  where lb.id = new.lobby_id;

  v_href := '/lfg/' || l.slug || '/lobby/' || l.id;

  -- (OLD does not exist on an insert, so it is only read on updates.)
  if tg_op = 'INSERT' then
    v_became_pending := new.status = 'pending';
  else
    v_became_pending := new.status = 'pending' and old.status <> 'pending';
  end if;

  -- A new application, or a player who left applying again.
  if v_became_pending then
    select username into v_applicant from public.profiles where id = new.applicant_id;
    select name into v_role from public.game_roles where id = new.role_id;
    select r.name into v_rank
    from public.user_game_mapping ugm
    join public.game_ranks r on r.id = ugm.rank_id
    where ugm.user_id = new.applicant_id and ugm.game_id = l.game_id;

    v_detail := concat_ws(' · ', v_role, v_rank);
    if new.message is not null then
      v_detail := concat_ws(': ', nullif(v_detail, ''), '"' || left(new.message, 160) || '"');
    end if;

    -- One live request per person per lobby.
    delete from public.notifications
    where user_id = l.leader_id and kind = 'join_request'
      and actor_id = new.applicant_id and href = v_href and resolution is null;

    insert into public.notifications (user_id, kind, title, body, actor_id, href, ref_id, params)
    values (
      l.leader_id,
      'join_request',
      coalesce(v_applicant, 'Someone') || ' wants to join ' || l.name,
      nullif(v_detail, ''),
      new.applicant_id,
      v_href,
      new.id,
      jsonb_strip_nulls(jsonb_build_object(
        'lobby', l.name,
        'actor', v_applicant,
        'role', v_role,
        'rank', v_rank,
        'message', left(new.message, 160)
      ))
    );

  elsif tg_op = 'UPDATE' then
    if old.status = new.status then
      return null;
    end if;

    if new.status = 'accepted' then
      update public.notifications
      set resolution = 'accepted', read_at = coalesce(read_at, now())
      where ref_id = new.id and kind = 'join_request' and resolution is null;

      -- They are in now, so an invite still waiting for them is moot.
      update public.lobby_invites
      set status = 'cancelled', decided_at = now()
      where lobby_id = new.lobby_id and invitee_id = new.applicant_id
        and status = 'pending';

      if not exists (
        select 1 from public.lobby_invites
        where lobby_id = new.lobby_id and invitee_id = new.applicant_id
          and status = 'accepted' and decided_at = now()
      ) then
        insert into public.notifications (user_id, kind, title, body, actor_id, href, params)
        values (new.applicant_id, 'application_accepted',
                'You''re in ' || l.name, 'The leader accepted your application.',
                l.leader_id, v_href,
                jsonb_build_object('lobby', l.name));
      end if;

    elsif new.status = 'declined' then
      update public.notifications
      set resolution = 'declined', read_at = coalesce(read_at, now())
      where ref_id = new.id and kind = 'join_request' and resolution is null;

      select username into v_leader from public.profiles where id = l.leader_id;
      insert into public.notifications (user_id, kind, title, actor_id, href, params)
      values (new.applicant_id, 'application_declined',
              coalesce(v_leader, 'The leader') || ' declined your application to ' || l.name,
              l.leader_id, v_href,
              jsonb_strip_nulls(jsonb_build_object('lobby', l.name, 'actor', v_leader)));

    elsif new.status = 'left' and old.status = 'pending' then
      -- Withdrawn: the request on the leader's screen is no longer real.
      delete from public.notifications
      where ref_id = new.id and kind = 'join_request' and resolution is null;

    elsif new.status = 'left' and old.status = 'accepted'
          and auth.uid() is not null and auth.uid() <> new.applicant_id then
      -- Someone else ended their place: the leader removed them. (A player
      -- leaving is the applicant themselves and tells nobody.)
      insert into public.notifications (user_id, kind, title, body, actor_id, href, params)
      values (new.applicant_id, 'removed_from_lobby',
              'You were removed from ' || l.name,
              'The leader removed you from the lobby.',
              l.leader_id, v_href,
              jsonb_build_object('lobby', l.name));
    end if;
  end if;

  return null;
end;
$$;

-- ── Lobby started ───────────────────────────────────────────────────────
create or replace function public.notify_on_lobby_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
begin
  if new.status = old.status then
    return null;
  end if;

  select slug into v_slug from public.games where id = new.game_id;

  if new.status in ('started', 'completed', 'closed') then
    delete from public.notifications n
    using public.applications a
    where n.ref_id = a.id and a.lobby_id = new.id
      and n.kind = 'join_request' and n.resolution is null;
  end if;

  if new.status = 'started' and old.status in ('live', 'scheduled') then
    insert into public.notifications (user_id, kind, title, body, actor_id, href, params)
    select a.applicant_id, 'lobby_started',
           new.name || ' has started', 'Head over and join your teammates.',
           new.leader_id, '/lfg/' || v_slug || '/lobby/' || new.id,
           jsonb_build_object('lobby', new.name)
    from public.applications a
    where a.lobby_id = new.id and a.status = 'accepted';
  end if;

  return null;
end;
$$;

-- ── Lobby invite ────────────────────────────────────────────────────────
create or replace function public.notify_on_invite()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  l record;
  v_href text;
  v_inviter text;
  v_became_pending boolean;
begin
  if tg_op = 'INSERT' then
    v_became_pending := new.status = 'pending';
  else
    if old.status = new.status then
      return null;
    end if;
    v_became_pending := new.status = 'pending';
  end if;

  select lb.id, lb.name, g.slug, g.name as game_name, gm.label as mode_label
    into l
  from public.lobbies lb
  join public.games g on g.id = lb.game_id
  join public.game_modes gm on gm.id = lb.mode_id
  where lb.id = new.lobby_id;

  v_href := '/lfg/' || l.slug || '/lobby/' || l.id;

  if v_became_pending then
    select username into v_inviter from public.profiles where id = new.inviter_id;

    delete from public.notifications
    where user_id = new.invitee_id and kind = 'lobby_invite'
      and href = v_href and resolution is null;

    insert into public.notifications (user_id, kind, title, body, actor_id, href, ref_id, params)
    values (
      new.invitee_id,
      'lobby_invite',
      coalesce(v_inviter, 'A leader') || ' invited you to ' || l.name,
      l.game_name || ' · ' || l.mode_label,
      new.inviter_id,
      v_href,
      new.id,
      jsonb_strip_nulls(jsonb_build_object(
        'lobby', l.name,
        'actor', v_inviter,
        'game', l.game_name,
        'mode', l.mode_label
      ))
    );

  elsif new.status in ('accepted', 'declined') then
    update public.notifications
    set resolution = new.status, read_at = coalesce(read_at, now())
    where ref_id = new.id and kind = 'lobby_invite' and resolution is null;

  else
    delete from public.notifications
    where ref_id = new.id and kind = 'lobby_invite' and resolution is null;
  end if;

  return null;
end;
$$;

-- ── System chat lines ───────────────────────────────────────────────────
-- Same bodies as 20261011000000_lobby_messages.sql, plus `event` and `params`.
create or replace function public.chat_on_application()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  if tg_op <> 'UPDATE' or old.status = new.status then
    return null;
  end if;

  select username into v_name from public.profiles where id = new.applicant_id;

  if new.status = 'accepted' then
    insert into public.lobby_messages (lobby_id, kind, body, event, params)
    values (new.lobby_id, 'system',
            coalesce(v_name, 'Someone') || ' joined the lobby',
            'joined', jsonb_strip_nulls(jsonb_build_object('name', v_name)));
  elsif new.status = 'left' and old.status = 'accepted' then
    -- Leaving and being removed are recorded the same way, so both read this.
    insert into public.lobby_messages (lobby_id, kind, body, event, params)
    values (new.lobby_id, 'system',
            coalesce(v_name, 'Someone') || ' left the lobby',
            'left', jsonb_strip_nulls(jsonb_build_object('name', v_name)));
  end if;

  return null;
end;
$$;

create or replace function public.chat_on_lobby_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = old.status then
    return null;
  end if;

  if new.status = 'started' then
    insert into public.lobby_messages (lobby_id, kind, body, event)
    values (new.id, 'system', 'The lobby has started. Good luck!', 'started');
  elsif new.status = 'live' and old.status = 'started' then
    insert into public.lobby_messages (lobby_id, kind, body, event)
    values (new.id, 'system', 'Recruiting is open again', 'reopened');
  end if;

  return null;
end;
$$;

-- ── notify_user: friend requests carry their actor's name ───────────────
-- The only cross-player notification a browser still writes. Its sentence is
-- now composed in the reader's language too, so the caller passes the name as
-- a parameter rather than a finished English title. `p_title` stays, and is
-- still stored: it is the fallback for rows written before this migration.
--
-- Dropped and recreated rather than `create or replace`: adding a defaulted
-- argument makes a second overload, and the call would be ambiguous.
--
-- The accepted kinds are unchanged: 20261012000000_lobby_invites.sql already
-- narrowed this to `friend_request`, because the lobby triggers took over
-- invites and join requests. Those two kinds are still sent — by
-- `notify_on_invite` and `notify_on_application` above, not from a browser.
drop function if exists public.notify_user(uuid, text, text, text, text);

create function public.notify_user(
  p_user_id uuid,
  p_kind text,
  p_title text,
  p_body text default null,
  p_href text default null,
  p_params jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_recent_count integer;
begin
  if p_kind not in ('friend_request') then
    raise exception 'notify_user: % is not a cross-player notification kind', p_kind;
  end if;

  if auth.uid() is null then
    raise exception 'notify_user: must be called by an authenticated user';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'notify_user: use a direct insert to notify yourself';
  end if;

  select count(*) into v_recent_count
  from public.notifications
  where actor_id = auth.uid()
    and created_at > now() - interval '1 minute';

  if v_recent_count >= 20 then
    raise exception 'notify_user: rate limit exceeded, try again shortly';
  end if;

  -- The caller chooses neither the actor nor the parameters' meaning: the
  -- actor is always themselves, and only the keys the sentence uses are read.
  insert into public.notifications (user_id, kind, title, body, href, actor_id, params)
  values (
    p_user_id, p_kind, p_title, p_body, p_href, auth.uid(),
    jsonb_strip_nulls(jsonb_build_object('actor', p_params ->> 'actor'))
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.notify_user(uuid, text, text, text, text, jsonb)
  from public, anon;
grant execute on function public.notify_user(uuid, text, text, text, text, jsonb)
  to authenticated;

-- ── Push: the device remembers which language it asked in ───────────────
-- A push is drawn by the service worker from the payload, so its words are
-- decided here, not on the screen that receives it. The locale is a cookie,
-- not a column on `profiles`, and it is per device anyway — the same person
-- may read the app in Indonesian on their phone and English on a laptop — so
-- the device records it when it registers its token.
alter table public.push_tokens
  add column if not exists locale text not null default 'id'
    check (locale in ('id', 'en'));

-- The two-argument version goes, rather than being left as an overload: it
-- would register a device with no language and silently keep pushing in the
-- default one.
drop function if exists public.register_push_token(text, text);

create function public.register_push_token(
  p_token text,
  p_device text default null,
  p_locale text default 'id'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_signed_in';
  end if;

  insert into public.push_tokens (token, user_id, device, locale)
  values (p_token, v_uid, left(p_device, 120),
          case when p_locale in ('id', 'en') then p_locale else 'id' end)
  on conflict (token) do update
    set user_id = excluded.user_id,
        device = excluded.device,
        locale = excluded.locale,
        last_seen_at = now();
end;
$$;

revoke all on function public.register_push_token(text, text, text) from public, anon;
grant execute on function public.register_push_token(text, text, text) to authenticated;

-- The payload carries the kind and its parameters, and the tokens grouped by
-- the language each device asked for; /api/push composes one message per
-- group. `title`/`body` stay for rows with no params.
create or replace function public.send_push_on_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url text;
  v_secret text;
  v_groups jsonb;
begin
  select jsonb_agg(jsonb_build_object('locale', locale, 'tokens', tokens))
    into v_groups
  from (
    select locale, array_agg(token) as tokens
    from public.push_tokens
    where user_id = new.user_id
    group by locale
  ) g;

  if v_groups is null then
    return null; -- push is off on every device of this player
  end if;

  select decrypted_secret into v_url
  from vault.decrypted_secrets where name = 'push_webhook_url';
  select decrypted_secret into v_secret
  from vault.decrypted_secrets where name = 'push_webhook_secret';
  if v_url is null or v_secret is null then
    return null; -- not configured yet
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-push-secret', v_secret
    ),
    body := jsonb_build_object(
      'id', new.id,
      'kind', new.kind,
      'title', new.title,
      'body', new.body,
      'params', new.params,
      'href', coalesce(new.href, '/notifications'),
      'groups', v_groups
    ),
    timeout_milliseconds := 5000
  );
  return null;
end;
$$;

revoke all on function public.send_push_on_notification() from public, anon, authenticated;

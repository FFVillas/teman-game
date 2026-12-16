-- Memperbaiki 20261209000000_notification_params.sql: empat fungsi trigger di
-- sana ditulis dengan nama tabel DAN nilai status LAMA, dari sebelum
-- 20261115000100_thesis_naming.sql mengganti namanya.
--
-- Kenapa migrasi itu tetap bilang "Success. No rows returned": badan fungsi
-- plpgsql disimpan sebagai TEKS dan baru diurai saat DIPANGGIL. Jadi
-- `create or replace function` menerima nama tabel yang sudah tidak ada, dan
-- kesalahannya baru muncul saat seseorang memakai aplikasinya:
--
--   ERROR: 42P01: relation "public.games" does not exist
--
-- Akibatnya di layar: membuat lobi dan meminta gabung dua-duanya gagal dengan
-- "Terjadi kesalahan. Coba lagi." Trigger ikut dalam transaksi yang sama,
-- jadi kegagalannya membatalkan seluruh create_lobby / apply_to_lobby.
-- Ini persis jebakan yang sudah diperingatkan di kepala migrasi penamaan itu.
--
-- Pemetaannya (lihat 20261115000100 langkah 1 dan 3):
--   public.games       -> public.game        'live'    -> 'open'
--   public.lobbies     -> public.lobby       'started' -> 'in_progress'
--   public.game_roles  -> public.game_role   'closed'  -> 'cancelled'
--   public.game_ranks  -> public.rank_tier
--
-- PENTING, dan ini sebabnya penggantian status dilakukan per baris, bukan
-- borongan: pada chat_on_lobby_status(), 'started' muncul DUA KALI dengan
-- arti berbeda. Yang dibandingkan dengan new.status adalah status lobi dan
-- harus jadi 'in_progress'; yang disisipkan ke kolom lobby_messages.event
-- adalah NAMA EVENT dan harus tetap 'started' — nilainya dikunci oleh
-- lobby_messages_event_check dan dibaca systemMessageText() di
-- src/data/lfg-lobby.ts.
--
-- chat_on_application() tidak ikut di sini: ia hanya menyentuh profiles dan
-- lobby_messages, yang tidak pernah berganti nama.
--
-- Aman dijalankan ulang: semuanya create or replace, tidak ada DML.
-- Hak akses ikut terbawa (create or replace tidak menghapus grant).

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
  from public.lobby lb
  join public.game g on g.id = lb.game_id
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
    select name into v_role from public.game_role where id = new.role_id;
    select r.name into v_rank
    from public.user_game_mapping ugm
    join public.rank_tier r on r.id = ugm.rank_id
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

  select slug into v_slug from public.game where id = new.game_id;

  if new.status in ('in_progress', 'completed', 'cancelled') then
    delete from public.notifications n
    using public.applications a
    where n.ref_id = a.id and a.lobby_id = new.id
      and n.kind = 'join_request' and n.resolution is null;
  end if;

  if new.status = 'in_progress' and old.status in ('open', 'scheduled') then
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
  from public.lobby lb
  join public.game g on g.id = lb.game_id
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

  if new.status = 'in_progress' then
    insert into public.lobby_messages (lobby_id, kind, body, event)
    values (new.id, 'system', 'The lobby has started. Good luck!', 'started');
  elsif new.status = 'open' and old.status = 'in_progress' then
    insert into public.lobby_messages (lobby_id, kind, body, event)
    values (new.id, 'system', 'Recruiting is open again', 'reopened');
  end if;

  return null;
end;
$$;

-- ── Periksa sendiri ─────────────────────────────────────────────────────
-- Melempar exception kalau masih ada fungsi yang menyebut nama lama, meniru
-- langkah 5 pada 20261115000100. Lebih baik gagal di sini daripada gagal
-- diam-diam lalu muncul sebagai "Terjadi kesalahan. Coba lagi." di layar.
do $check$
declare
  stale text;
begin
  select string_agg(p.proname, ', ' order by p.proname) into stale
  from pg_proc p
  where p.pronamespace = 'public'::regnamespace
    and p.prokind = 'f'
    and pg_get_functiondef(p.oid) ~ 'public\.(games|lobbies|game_ranks|game_roles|lobby_roles|lobby_members)\M';

  if stale is not null then
    raise exception 'masih memakai nama tabel lama: %', stale;
  end if;

  raise notice 'OK: tidak ada fungsi yang menyebut nama tabel lama';
end
$check$;

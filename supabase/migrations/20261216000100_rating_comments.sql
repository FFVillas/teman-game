-- Komentar pada rating, dan riwayat rating anonim di profil pemain.
--
-- Sebelum ini yang terlihat orang lain hanya rata-rata bintangnya. Sekarang
-- penilai boleh menulis komentar (opsional, untuk bintang berapa pun), dan
-- halaman /profile/<username>/ratings menampilkan setiap rating: bintang dan
-- komentarnya saja.
--
-- Tetap anonim:
--   * `reviews` tetap tidak punya kebijakan baca. Satu-satunya jalan adalah
--     player_ratings(), yang tidak mengembalikan penilai, lobi, gim, maupun
--     tanggal.
--   * Hanya rating yang sudah dirilis (semua anggota sudah menilai, atau 48
--     jam lewat) yang ikut, jadi orang yang dinilai tidak bisa menebak dari
--     rating yang baru masuk.
--   * Rating dari satu lobi diurutkan acak (menurut id-nya), bukan menurut
--     siapa yang mengirim lebih dulu.
--   * Alasan rating 1-2 bintang tidak ikut: itu catatan untuk moderator.
--
-- Komentar tidak memengaruhi skor sama sekali.
--
-- Aplikasi versi lama tetap jalan setelah migrasi ini: p_comment punya nilai
-- bawaan, jadi panggilan submit_review tanpa komentar tidak berubah.

begin;

-- ── 1. Kolom ────────────────────────────────────────────────────────────
alter table public.reviews
  add column if not exists comment text;

alter table public.reviews
  drop constraint if exists reviews_comment_length;
alter table public.reviews
  add constraint reviews_comment_length
  check (comment is null or char_length(btrim(comment)) between 1 and 300);

comment on column public.reviews.comment is
  'Komentar penilai, opsional, tampil anonim lewat player_ratings(). '
  'Tidak masuk perhitungan skor.';

-- ── 2. submit_review menerima komentar ──────────────────────────────────
-- Di-drop dulu, bukan create or replace: menambah parameter membuat fungsi
-- KEDUA, dan panggilan tanpa p_comment jadi ambigu di antara keduanya.
drop function if exists public.submit_review(uuid, uuid, smallint, text, smallint[]);

create or replace function public.submit_review(
  p_lobby uuid,
  p_ratee uuid,
  p_stars smallint,
  p_reason text default null,
  p_tag_ids smallint[] default null,
  p_comment text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rater uuid := auth.uid();
  v_review uuid;
  v_tag smallint;
  v_bias numeric;
  v_corrected numeric;
begin
  if v_rater is null then
    raise exception 'not_signed_in';
  end if;

  if not public.can_review(p_lobby, v_rater, p_ratee) then
    raise exception 'cannot_review';
  end if;

  -- Persamaan 3.6 lalu 3.7, dibatasi tetap di rentang 1-5.
  v_bias := public.rater_bias(v_rater, now());
  v_corrected := least(5, greatest(1, p_stars - v_bias));

  insert into public.reviews (
    lobby_id, rater_id, ratee_id, stars, low_rating_reason,
    rater_bias, corrected_rating, reviewer_weight, comment
  )
  values (
    p_lobby, v_rater, p_ratee, p_stars, p_reason,
    v_bias, v_corrected, 1,
    -- Isian yang hanya spasi dianggap tidak berkomentar.
    nullif(btrim(p_comment, E' \t\r\n'), '')
  )
  returning id into v_review;

  if p_tag_ids is not null then
    foreach v_tag in array p_tag_ids loop
      insert into public.review_tag (review_id, tag_id)
      values (v_review, v_tag)
      on conflict do nothing;
    end loop;
  end if;

  -- Mungkin ulasan terakhir yang ditunggu lobi ini.
  perform public.release_due_reviews();

  return v_review;
end;
$$;

revoke all on function public.submit_review(uuid, uuid, smallint, text, smallint[], text)
  from public, anon;
grant execute on function public.submit_review(uuid, uuid, smallint, text, smallint[], text)
  to authenticated;

-- ── 3. Riwayat rating seorang pemain ────────────────────────────────────
create or replace function public.player_ratings(p_player uuid)
returns table (
  stars smallint,
  comment text
)
language sql
stable
security definer
set search_path = public
as $$
  select r.stars, r.comment
  from public.reviews r
  where r.ratee_id = p_player
    and r.effective_at is not null
    and r.effective_at <= now()
  order by r.effective_at desc, r.id
  limit 200;
$$;

-- Profil bisa dibuka tanpa login, begitu juga riwayat ratingnya.
revoke all on function public.player_ratings(uuid) from public;
grant execute on function public.player_ratings(uuid) to anon, authenticated;

-- ── Periksa sendiri ─────────────────────────────────────────────────────
do $verify$
begin
  if (select count(*) from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = 'submit_review') <> 1 then
    raise exception 'submit_review harus ada tepat satu';
  end if;
  -- Badan fungsi baru diurai saat dipanggil; ini memanggilnya sekali.
  perform * from public.player_ratings(
    (select ratee_id from public.reviews order by created_at desc limit 1)
  );
end;
$verify$;

commit;

-- Supaya API langsung mengenal fungsi yang baru.
notify pgrst, 'reload schema';

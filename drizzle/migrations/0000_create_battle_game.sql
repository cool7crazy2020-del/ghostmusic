CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  xp integer NOT NULL DEFAULT 0,
  wins integer NOT NULL DEFAULT 0,
  battles integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.artists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  genre text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  host_id uuid NOT NULL,
  mode text NOT NULL,
  visibility text NOT NULL DEFAULT 'public',
  topic text NOT NULL DEFAULT 'Best song',
  max_seats integer NOT NULL DEFAULT 4,
  timer_seconds integer NOT NULL DEFAULT 90,
  tie_break text NOT NULL DEFAULT 'random',
  status text NOT NULL DEFAULT 'lobby',
  current_round integer NOT NULL DEFAULT 0,
  total_rounds integer NOT NULL DEFAULT 3,
  current_turn uuid,
  champion_id uuid,
  winner_id uuid,
  round_ends_at timestamptz,
  preview_submission_id uuid,
  preview_started_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.room_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  display_name text NOT NULL,
  seat integer NOT NULL,
  ready boolean NOT NULL DEFAULT false,
  is_present boolean NOT NULL DEFAULT true,
  artist_name text,
  score integer NOT NULL DEFAULT 0,
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now(),
  UNIQUE(room_id, user_id),
  UNIQUE(room_id, seat)
);
CREATE TABLE public.rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  round_number integer NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  artist_options text[],
  winner_id uuid,
  winner_submission_id uuid,
  vote_counts jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(room_id, round_number)
);
CREATE TABLE public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  round_id uuid NOT NULL REFERENCES public.rounds(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  artist_name text NOT NULL,
  song_title text NOT NULL,
  source_url text NOT NULL,
  youtube_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(round_id, user_id)
);
CREATE TABLE public.votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  round_id uuid NOT NULL REFERENCES public.rounds(id) ON DELETE CASCADE,
  voter_id uuid NOT NULL,
  submission_id uuid NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(round_id, voter_id)
);

CREATE INDEX room_players_room_id_idx ON public.room_players(room_id);
CREATE INDEX room_players_user_id_idx ON public.room_players(user_id, joined_at DESC);
CREATE INDEX rounds_room_id_idx ON public.rounds(room_id, round_number);
CREATE INDEX submissions_room_id_idx ON public.submissions(room_id, created_at DESC);
CREATE INDEX submissions_round_id_idx ON public.submissions(round_id);
CREATE INDEX submissions_artist_name_idx ON public.submissions(artist_name);
CREATE INDEX votes_room_id_idx ON public.votes(room_id);
CREATE INDEX votes_round_id_idx ON public.votes(round_id);
CREATE INDEX votes_submission_id_idx ON public.votes(submission_id);
CREATE INDEX rooms_public_status_idx ON public.rooms(visibility, status, updated_at DESC);

GRANT SELECT ON public.profiles, public.artists TO anon, authenticated;
GRANT SELECT ON public.rooms, public.room_players, public.rounds, public.submissions, public.votes TO anon, authenticated;
GRANT UPDATE (display_name) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles, public.artists, public.rooms, public.room_players, public.rounds, public.submissions, public.votes TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_room_member(p_room_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.room_players WHERE room_id = p_room_id AND user_id = (select auth.uid()));
$$;
REVOKE EXECUTE ON FUNCTION public.is_room_member(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_room_member(uuid) TO authenticated, service_role;

CREATE POLICY "Public profiles are readable" ON public.profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Players can edit their display name" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Artist catalog is readable" ON public.artists FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public rooms are readable" ON public.rooms FOR SELECT TO anon USING (visibility = 'public');
CREATE POLICY "Members and visitors can read rooms" ON public.rooms FOR SELECT TO authenticated USING (visibility = 'public' OR public.is_room_member(id));
CREATE POLICY "Public room players are readable" ON public.room_players FOR SELECT TO anon USING (EXISTS (SELECT 1 FROM public.rooms r WHERE r.id = room_id AND r.visibility = 'public'));
CREATE POLICY "Room players are readable with the room" ON public.room_players FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.rooms r WHERE r.id = room_id AND (r.visibility = 'public' OR public.is_room_member(r.id))));
CREATE POLICY "Public rounds are readable" ON public.rounds FOR SELECT TO anon USING (EXISTS (SELECT 1 FROM public.rooms r WHERE r.id = room_id AND r.visibility = 'public'));
CREATE POLICY "Rounds are readable with the room" ON public.rounds FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.rooms r WHERE r.id = room_id AND (r.visibility = 'public' OR public.is_room_member(r.id))));
CREATE POLICY "Public submissions are readable" ON public.submissions FOR SELECT TO anon USING (EXISTS (SELECT 1 FROM public.rooms r WHERE r.id = room_id AND r.visibility = 'public'));
CREATE POLICY "Submissions are readable with the room" ON public.submissions FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.rooms r WHERE r.id = room_id AND (r.visibility = 'public' OR public.is_room_member(r.id))));
CREATE POLICY "Public votes are readable" ON public.votes FOR SELECT TO anon USING (EXISTS (SELECT 1 FROM public.rooms r WHERE r.id = room_id AND r.visibility = 'public'));
CREATE POLICY "Votes are readable with the room" ON public.votes FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.rooms r WHERE r.id = room_id AND (r.visibility = 'public' OR public.is_room_member(r.id))));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NULLIF(NEW.raw_user_meta_data->>'display_name', ''), split_part(COALESCE(NEW.email, 'Player'), '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.initialize_round(p_room_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_round_id uuid;
  v_artists text[];
  v_players integer;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Room not found'; END IF;
  UPDATE public.rounds SET status = 'complete' WHERE room_id = p_room_id AND round_number = v_room.current_round;
  INSERT INTO public.rounds (room_id, round_number, status)
  VALUES (p_room_id, v_room.current_round, 'active')
  RETURNING id INTO v_round_id;
  SELECT count(*) INTO v_players FROM public.room_players WHERE room_id = p_room_id AND is_present;
  UPDATE public.room_players SET artist_name = NULL WHERE room_id = p_room_id;
  IF v_room.mode IN ('battle', 'draft') THEN
    SELECT array_agg(name ORDER BY random()) INTO v_artists FROM public.artists;
  END IF;
  IF v_room.mode = 'battle' THEN
    UPDATE public.room_players SET artist_name = v_artists[1 + ((seat - 1) % GREATEST(array_length(v_artists, 1), 1))] WHERE room_id = p_room_id;
    UPDATE public.rooms SET status = 'submitting', current_turn = NULL, round_ends_at = now() + make_interval(secs => timer_seconds), preview_submission_id = NULL, preview_started_at = NULL, updated_at = now() WHERE id = p_room_id;
  ELSIF v_room.mode = 'draft' THEN
    UPDATE public.rounds SET artist_options = v_artists[1:GREATEST(v_players * 3, 12)] WHERE id = v_round_id;
    UPDATE public.rooms SET status = 'draft', current_turn = (SELECT user_id FROM public.room_players WHERE room_id = p_room_id AND seat = 1), round_ends_at = NULL, updated_at = now() WHERE id = p_room_id;
  ELSE
    UPDATE public.rooms SET status = 'submitting', current_turn = NULL, round_ends_at = now() + make_interval(secs => timer_seconds), preview_submission_id = NULL, preview_started_at = NULL, updated_at = now() WHERE id = p_room_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_room(p_mode text, p_visibility text, p_topic text, p_max_seats integer, p_timer_seconds integer, p_tie_break text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := (select auth.uid());
  v_code text;
  v_room_id uuid;
  v_profile public.profiles%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign in to create a room'; END IF;
  IF p_mode NOT IN ('battle','draft','koth','freestyle') THEN RAISE EXCEPTION 'Choose a valid game mode'; END IF;
  IF p_visibility NOT IN ('public','private') THEN RAISE EXCEPTION 'Choose a valid room visibility'; END IF;
  IF p_max_seats NOT IN (2,3,4,6,8) OR (p_visibility = 'private' AND p_max_seats NOT IN (3,4,6,8)) THEN RAISE EXCEPTION 'Private rooms support 3, 4, 6 or 8 seats'; END IF;
  IF p_timer_seconds < 30 OR p_timer_seconds > 300 THEN RAISE EXCEPTION 'Timer must be between 30 and 300 seconds'; END IF;
  IF p_tie_break NOT IN ('random','host','rematch') THEN RAISE EXCEPTION 'Choose a valid tie-break rule'; END IF;
  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'Player profile is not ready yet'; END IF;
  LOOP
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.rooms WHERE code = v_code);
  END LOOP;
  INSERT INTO public.rooms (code, host_id, mode, visibility, topic, max_seats, timer_seconds, tie_break)
  VALUES (v_code, v_uid, p_mode, p_visibility, left(trim(p_topic), 80), p_max_seats, p_timer_seconds, p_tie_break)
  RETURNING id INTO v_room_id;
  INSERT INTO public.room_players (room_id, user_id, display_name, seat, ready)
  VALUES (v_room_id, v_uid, v_profile.display_name, 1, true);
  RETURN v_room_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.join_room(p_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := (select auth.uid());
  v_room public.rooms%ROWTYPE;
  v_seat integer;
  v_name text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign in to join a room'; END IF;
  SELECT * INTO v_room FROM public.rooms WHERE code = upper(trim(p_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'No room found with that code'; END IF;
  IF EXISTS (SELECT 1 FROM public.room_players WHERE room_id = v_room.id AND user_id = v_uid) THEN
    UPDATE public.room_players SET is_present = true, last_seen = now() WHERE room_id = v_room.id AND user_id = v_uid;
    RETURN v_room.id;
  END IF;
  IF v_room.status <> 'lobby' THEN RAISE EXCEPTION 'This battle has already started'; END IF;
  SELECT count(*) INTO v_seat FROM public.room_players WHERE room_id = v_room.id;
  IF v_seat >= v_room.max_seats THEN RAISE EXCEPTION 'This room is full'; END IF;
  SELECT display_name INTO v_name FROM public.profiles WHERE id = v_uid;
  IF v_name IS NULL THEN RAISE EXCEPTION 'Player profile is not ready yet'; END IF;
  SELECT MIN(s.seat) INTO v_seat FROM generate_series(1, v_room.max_seats) AS s(seat) WHERE NOT EXISTS (SELECT 1 FROM public.room_players rp WHERE rp.room_id = v_room.id AND rp.seat = s.seat);
  INSERT INTO public.room_players (room_id, user_id, display_name, seat) VALUES (v_room.id, v_uid, v_name, v_seat);
  RETURN v_room.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_ready(p_room_id uuid, p_ready boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.room_players SET ready = p_ready, is_present = true, last_seen = now()
  WHERE room_id = p_room_id AND user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.rooms WHERE id = p_room_id AND status = 'lobby');
  IF NOT FOUND THEN RAISE EXCEPTION 'Ready state can only change in the lobby'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.start_room(p_room_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_count integer;
  v_ready integer;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND OR v_room.host_id <> (select auth.uid()) THEN RAISE EXCEPTION 'Only the host can start this battle'; END IF;
  IF v_room.status <> 'lobby' THEN RAISE EXCEPTION 'This battle has already started'; END IF;
  SELECT count(*), count(*) FILTER (WHERE ready) INTO v_count, v_ready FROM public.room_players WHERE room_id = p_room_id AND is_present;
  IF v_count < 2 THEN RAISE EXCEPTION 'At least two players are needed'; END IF;
  IF v_ready < v_count THEN RAISE EXCEPTION 'Every player must be ready'; END IF;
  UPDATE public.rooms SET current_round = 1, winner_id = NULL, updated_at = now() WHERE id = p_room_id;
  PERFORM public.initialize_round(p_room_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_artist(p_room_id uuid, p_artist_name text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_next uuid;
  v_unclaimed integer;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND OR v_room.status <> 'draft' THEN RAISE EXCEPTION 'Artist drafting is not active'; END IF;
  IF v_room.current_turn <> (select auth.uid()) THEN RAISE EXCEPTION 'Wait for your turn'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.rounds WHERE room_id = p_room_id AND round_number = v_room.current_round AND p_artist_name = ANY(artist_options)) THEN RAISE EXCEPTION 'Choose an artist from this draft board'; END IF;
  IF EXISTS (SELECT 1 FROM public.room_players WHERE room_id = p_room_id AND artist_name = p_artist_name) THEN RAISE EXCEPTION 'That artist has already been claimed'; END IF;
  UPDATE public.room_players SET artist_name = p_artist_name WHERE room_id = p_room_id AND user_id = (select auth.uid());
  SELECT count(*) INTO v_unclaimed FROM public.room_players WHERE room_id = p_room_id AND is_present AND artist_name IS NULL;
  IF v_unclaimed = 0 THEN
    UPDATE public.rooms SET status = 'submitting', current_turn = NULL, round_ends_at = now() + make_interval(secs => timer_seconds), updated_at = now() WHERE id = p_room_id;
  ELSE
    SELECT user_id INTO v_next FROM public.room_players WHERE room_id = p_room_id AND is_present AND artist_name IS NULL AND seat > (SELECT seat FROM public.room_players WHERE room_id = p_room_id AND user_id = (select auth.uid())) ORDER BY seat LIMIT 1;
    IF v_next IS NULL THEN SELECT user_id INTO v_next FROM public.room_players WHERE room_id = p_room_id AND is_present AND artist_name IS NULL ORDER BY seat LIMIT 1; END IF;
    UPDATE public.rooms SET current_turn = v_next, updated_at = now() WHERE id = p_room_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_song(p_room_id uuid, p_artist_name text, p_song_title text, p_source_url text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := (select auth.uid());
  v_room public.rooms%ROWTYPE;
  v_player public.room_players%ROWTYPE;
  v_round_id uuid;
  v_match text[];
  v_youtube_id text;
  v_artist text;
  v_submission_id uuid;
  v_missing integer;
  v_submissions integer;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  SELECT * INTO v_player FROM public.room_players WHERE room_id = p_room_id AND user_id = v_uid;
  IF NOT FOUND OR v_room.status <> 'submitting' THEN RAISE EXCEPTION 'Song submissions are not open'; END IF;
  SELECT id INTO v_round_id FROM public.rounds WHERE room_id = p_room_id AND round_number = v_room.current_round;
  v_match := regexp_match(p_source_url, '(?:youtube\.com/(?:watch\?.*v=|embed/|shorts/|live/)|youtu\.be/)([A-Za-z0-9_-]{11})');
  v_youtube_id := v_match[1];
  IF v_youtube_id IS NULL THEN RAISE EXCEPTION 'Add a valid YouTube video link so everyone can use the official player'; END IF;
  IF length(trim(p_song_title)) < 1 THEN RAISE EXCEPTION 'Add a song title'; END IF;
  IF v_room.mode IN ('battle','draft') THEN
    v_artist := v_player.artist_name;
    IF v_artist IS NULL THEN RAISE EXCEPTION 'Your artist has not been assigned yet'; END IF;
  ELSE
    v_artist := left(trim(p_artist_name), 100);
    IF v_artist = '' THEN RAISE EXCEPTION 'Add the artist name'; END IF;
    UPDATE public.room_players SET artist_name = v_artist WHERE id = v_player.id;
  END IF;
  INSERT INTO public.submissions (room_id, round_id, user_id, artist_name, song_title, source_url, youtube_id)
  VALUES (p_room_id, v_round_id, v_uid, v_artist, left(trim(p_song_title), 140), p_source_url, v_youtube_id)
  ON CONFLICT (round_id, user_id) DO UPDATE SET artist_name = EXCLUDED.artist_name, song_title = EXCLUDED.song_title, source_url = EXCLUDED.source_url, youtube_id = EXCLUDED.youtube_id, created_at = now()
  RETURNING id INTO v_submission_id;
  SELECT count(*) INTO v_missing FROM public.room_players rp WHERE rp.room_id = p_room_id AND rp.is_present AND NOT EXISTS (SELECT 1 FROM public.submissions s WHERE s.round_id = v_round_id AND s.user_id = rp.user_id);
  IF v_missing = 0 THEN
    SELECT count(*) INTO v_submissions FROM public.submissions WHERE round_id = v_round_id;
    UPDATE public.rooms SET status = 'listening', round_ends_at = now() + make_interval(secs => GREATEST(60, v_submissions * 30)), updated_at = now() WHERE id = p_room_id;
  END IF;
  RETURN v_submission_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.start_preview(p_room_id uuid, p_submission_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_room_member(p_room_id) THEN RAISE EXCEPTION 'Join this room first'; END IF;
  UPDATE public.rooms SET preview_submission_id = p_submission_id, preview_started_at = now(), updated_at = now()
  WHERE id = p_room_id AND status IN ('listening','voting') AND EXISTS (SELECT 1 FROM public.submissions WHERE id = p_submission_id AND room_id = p_room_id AND round_id IN (SELECT id FROM public.rounds WHERE room_id = p_room_id AND round_number = rooms.current_round));
  IF NOT FOUND THEN RAISE EXCEPTION 'This song cannot be previewed now'; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.open_voting(p_room_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_count integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.rooms WHERE id = p_room_id AND (host_id = (select auth.uid()) OR round_ends_at <= now()) AND status = 'listening') THEN RAISE EXCEPTION 'Voting cannot open yet'; END IF;
  SELECT count(*) INTO v_count FROM public.submissions s JOIN public.rounds r ON r.id = s.round_id JOIN public.rooms rm ON rm.id = r.room_id WHERE rm.id = p_room_id AND r.round_number = rm.current_round;
  IF v_count < 1 THEN RAISE EXCEPTION 'At least one song must be submitted'; END IF;
  UPDATE public.rooms SET status = 'voting', round_ends_at = now() + make_interval(secs => timer_seconds), preview_submission_id = NULL, preview_started_at = NULL, updated_at = now() WHERE id = p_room_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_round(p_room_id uuid, p_winner_submission_id uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_round public.rounds%ROWTYPE;
  v_max integer;
  v_tied uuid[];
  v_winner_submission uuid;
  v_winner_user uuid;
  v_counts jsonb;
  v_votes integer;
  v_players integer;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND OR v_room.status NOT IN ('voting','tiebreak') THEN RAISE EXCEPTION 'Voting is not ready to close'; END IF;
  SELECT * INTO v_round FROM public.rounds WHERE room_id = p_room_id AND round_number = v_room.current_round;
  SELECT count(*) INTO v_votes FROM public.votes WHERE round_id = v_round.id;
  SELECT count(*) INTO v_players FROM public.room_players WHERE room_id = p_room_id AND is_present;
  IF v_room.status = 'voting' AND v_room.host_id <> (select auth.uid()) AND v_room.round_ends_at > now() AND v_votes < v_players THEN RAISE EXCEPTION 'Wait for more votes or the voting timer'; END IF;
  SELECT COALESCE(jsonb_object_agg(s.id::text, COALESCE(vc.count, 0)), '{}'::jsonb) INTO v_counts
  FROM public.submissions s LEFT JOIN (SELECT submission_id, count(*) FROM public.votes WHERE round_id = v_round.id GROUP BY submission_id) vc ON vc.submission_id = s.id WHERE s.round_id = v_round.id;
  SELECT COALESCE(MAX((v_counts->>s.id::text)::integer), 0) INTO v_max FROM public.submissions s WHERE s.round_id = v_round.id;
  SELECT array_agg(s.id) INTO v_tied FROM public.submissions s WHERE s.round_id = v_round.id AND (v_counts->>s.id::text)::integer = v_max;
  IF v_tied IS NULL OR array_length(v_tied, 1) IS NULL THEN RAISE EXCEPTION 'No songs were submitted'; END IF;
  IF array_length(v_tied, 1) > 1 AND v_room.tie_break = 'host' AND p_winner_submission_id IS NULL THEN
    UPDATE public.rooms SET status = 'tiebreak', round_ends_at = NULL, updated_at = now() WHERE id = p_room_id;
    UPDATE public.rounds SET vote_counts = v_counts WHERE id = v_round.id;
    RETURN;
  END IF;
  IF p_winner_submission_id IS NOT NULL THEN
    IF v_room.host_id <> (select auth.uid()) OR NOT (p_winner_submission_id = ANY(v_tied)) THEN RAISE EXCEPTION 'The host must choose one of the tied songs'; END IF;
    v_winner_submission := p_winner_submission_id;
  ELSIF array_length(v_tied, 1) > 1 AND v_room.tie_break = 'rematch' THEN
    v_winner_submission := NULL;
  ELSE
    SELECT id INTO v_winner_submission FROM public.submissions WHERE id = ANY(v_tied) ORDER BY random() LIMIT 1;
  END IF;
  IF v_winner_submission IS NOT NULL THEN
    SELECT user_id INTO v_winner_user FROM public.submissions WHERE id = v_winner_submission;
    UPDATE public.room_players SET score = score + 1 WHERE room_id = p_room_id AND user_id = v_winner_user;
    UPDATE public.profiles SET xp = xp + 5 WHERE id IN (SELECT user_id FROM public.submissions WHERE round_id = v_round.id);
    UPDATE public.profiles SET xp = xp + 20 WHERE id = v_winner_user;
  END IF;
  UPDATE public.rounds SET status = 'complete', winner_id = v_winner_user, winner_submission_id = v_winner_submission, vote_counts = v_counts WHERE id = v_round.id;
  UPDATE public.rooms SET status = 'results', champion_id = CASE WHEN mode = 'koth' THEN COALESCE(v_winner_user, champion_id) ELSE champion_id END, round_ends_at = now() + interval '20 seconds', preview_submission_id = NULL, preview_started_at = NULL, updated_at = now() WHERE id = p_room_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.cast_vote(p_room_id uuid, p_submission_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_round_id uuid; v_owner uuid; v_players integer; v_votes integer;
BEGIN
  SELECT r.id INTO v_round_id FROM public.rounds r JOIN public.rooms rm ON rm.id = r.room_id WHERE rm.id = p_room_id AND r.round_number = rm.current_round AND rm.status = 'voting';
  IF v_round_id IS NULL THEN RAISE EXCEPTION 'Voting is not open'; END IF;
  IF NOT public.is_room_member(p_room_id) THEN RAISE EXCEPTION 'Join this room to vote'; END IF;
  SELECT user_id INTO v_owner FROM public.submissions WHERE id = p_submission_id AND round_id = v_round_id;
  IF v_owner IS NULL THEN RAISE EXCEPTION 'Choose a song from this round'; END IF;
  IF v_owner = (select auth.uid()) THEN RAISE EXCEPTION 'You cannot vote for your own song'; END IF;
  INSERT INTO public.votes (room_id, round_id, voter_id, submission_id) VALUES (p_room_id, v_round_id, (select auth.uid()), p_submission_id)
  ON CONFLICT (round_id, voter_id) DO UPDATE SET submission_id = EXCLUDED.submission_id, created_at = now();
  SELECT count(*) INTO v_votes FROM public.votes WHERE round_id = v_round_id;
  SELECT count(*) INTO v_players FROM public.room_players WHERE room_id = p_room_id AND is_present;
  IF v_votes >= v_players THEN PERFORM public.resolve_round(p_room_id); END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.next_round(p_room_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_room public.rooms%ROWTYPE; v_winner uuid;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND OR v_room.host_id <> (select auth.uid()) OR v_room.status <> 'results' THEN RAISE EXCEPTION 'Only the host can advance from the results'; END IF;
  IF v_room.current_round >= v_room.total_rounds THEN
    SELECT user_id INTO v_winner FROM public.room_players WHERE room_id = p_room_id ORDER BY score DESC, seat LIMIT 1;
    UPDATE public.rooms SET status = 'finished', winner_id = v_winner, round_ends_at = NULL, updated_at = now() WHERE id = p_room_id;
    UPDATE public.profiles SET battles = battles + 1, xp = xp + 10 WHERE id IN (SELECT user_id FROM public.room_players WHERE room_id = p_room_id);
    UPDATE public.profiles SET wins = wins + 1, xp = xp + 50 WHERE id = v_winner;
  ELSE
    UPDATE public.rooms SET current_round = current_round + 1, updated_at = now() WHERE id = p_room_id;
    PERFORM public.initialize_round(p_room_id);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.advance_room(p_room_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_room public.rooms%ROWTYPE;
BEGIN
  IF NOT public.is_room_member(p_room_id) THEN RAISE EXCEPTION 'Join this room first'; END IF;
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id;
  IF v_room.round_ends_at IS NULL OR v_room.round_ends_at > now() THEN RETURN; END IF;
  IF v_room.status = 'submitting' THEN
    UPDATE public.rooms SET status = 'listening', round_ends_at = now() + make_interval(secs => GREATEST(60, (SELECT count(*) FROM public.submissions s JOIN public.rounds r ON r.id = s.round_id WHERE r.room_id = p_room_id AND r.round_number = v_room.current_round) * 30)), updated_at = now() WHERE id = p_room_id;
  ELSIF v_room.status = 'listening' THEN
    PERFORM public.open_voting(p_room_id);
  ELSIF v_room.status = 'voting' THEN
    PERFORM public.resolve_round(p_room_id);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.touch_presence(p_room_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.room_players SET last_seen = now(), is_present = true WHERE room_id = p_room_id AND user_id = (select auth.uid());
END;
$$;

REVOKE EXECUTE ON FUNCTION public.initialize_round(uuid), public.create_room(text,text,text,integer,integer,text), public.join_room(text), public.set_ready(uuid,boolean), public.start_room(uuid), public.claim_artist(uuid,text), public.submit_song(uuid,text,text,text), public.start_preview(uuid,uuid), public.open_voting(uuid), public.resolve_round(uuid,uuid), public.cast_vote(uuid,uuid), public.next_round(uuid), public.advance_room(uuid), public.touch_presence(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_room(text,text,text,integer,integer,text), public.join_room(text), public.set_ready(uuid,boolean), public.start_room(uuid), public.claim_artist(uuid,text), public.submit_song(uuid,text,text,text), public.start_preview(uuid,uuid), public.open_voting(uuid), public.resolve_round(uuid,uuid), public.cast_vote(uuid,uuid), public.next_round(uuid), public.advance_room(uuid), public.touch_presence(uuid) TO authenticated, service_role;

INSERT INTO public.artists (name, genre) VALUES
('Aretha Franklin','Soul'),('Stevie Wonder','Soul'),('Nina Simone','Jazz'),('Miles Davis','Jazz'),
('David Bowie','Rock'),('Fleetwood Mac','Rock'),('The Cure','Alternative'),('Radiohead','Alternative'),
('Björk','Electronic'),('Daft Punk','Electronic'),('Kraftwerk','Electronic'),('Aphex Twin','Electronic'),
('Kendrick Lamar','Hip-hop'),('OutKast','Hip-hop'),('Missy Elliott','Hip-hop'),('A Tribe Called Quest','Hip-hop'),
('Beyoncé','Pop'),('Prince','Pop'),('Michael Jackson','Pop'),('Kate Bush','Pop'),
('Bob Marley','Reggae'),('Fela Kuti','Afrobeat'),('Celia Cruz','Salsa'),('Ravi Shankar','Classical');

ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.room_players;
ALTER PUBLICATION supabase_realtime ADD TABLE public.rounds;
ALTER PUBLICATION supabase_realtime ADD TABLE public.submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.votes;

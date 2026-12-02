INSERT INTO game_types(id,config)
VALUES ('genre-detective','{"defaultRounds":5,"rounds":[3,5,8],"maxPlayers":10}')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS genre_reports (
  id uuid PRIMARY KEY,
  card_id text NOT NULL,
  subject text NOT NULL,
  reporter_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 5 AND 500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (card_id, reporter_id)
);
CREATE INDEX IF NOT EXISTS genre_reports_open ON genre_reports(created_at) WHERE status='open';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='music_worlds_app') THEN
    GRANT SELECT, INSERT, UPDATE(status) ON public.genre_reports TO music_worlds_app;
  END IF;
END $$;

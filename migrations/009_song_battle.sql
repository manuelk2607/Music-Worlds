ALTER TABLE results ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'guess-song';
INSERT INTO game_types(id,config)
VALUES ('song-battle','{"formats":["duel","tournament"],"maxPlayers":10}')
ON CONFLICT DO NOTHING;

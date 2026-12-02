INSERT INTO game_types(id,config)
VALUES ('music-timeline','{"defaultRounds":5,"rounds":[3,5],"maxPlayers":10}')
ON CONFLICT DO NOTHING;

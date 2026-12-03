INSERT INTO game_types(id,config)
VALUES ('music-connections','{"variants":["link","groups"],"difficulty":["standard","expert"],"maxPlayers":10}')
ON CONFLICT DO NOTHING;

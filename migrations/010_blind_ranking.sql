INSERT INTO game_types(id,config)
VALUES ('blind-ranking','{"defaultCount":5,"minCount":3,"maxCount":8,"maxPlayers":10}')
ON CONFLICT DO NOTHING;

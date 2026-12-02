INSERT INTO game_types(id,config)
VALUES ('higher-or-lower','{"defaultRounds":5,"rounds":[3,5,8],"maxPlayers":10}')
ON CONFLICT DO NOTHING;

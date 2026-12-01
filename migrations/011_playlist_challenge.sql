INSERT INTO game_types(id,config)
VALUES ('playlist-challenge','{"minPlayers":2,"maxPlayers":10,"ballots":["favorite","ranked"]}')
ON CONFLICT DO NOTHING;

INSERT INTO game_types(id,config)
VALUES ('music-jeopardy','{"defaultCategories":4,"categories":[2,4,6],"timers":[0,30,60],"maxPlayers":10}')
ON CONFLICT DO NOTHING;

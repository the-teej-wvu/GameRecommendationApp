from API.execute_procedure import execute_procedure


def add_game_genre(game_id: int, genre_id: int):
    return execute_procedure("AddGameGenre", (game_id, genre_id), commit=True)

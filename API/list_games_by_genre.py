from API.execute_procedure import execute_procedure


def list_games_by_genre(genre_id: int):
    return execute_procedure("ListGamesByGenre", (genre_id,))

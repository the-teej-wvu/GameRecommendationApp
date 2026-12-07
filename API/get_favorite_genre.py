from API.execute_procedure import execute_procedure


def get_favorite_genre(user_id: int):
    return execute_procedure("GetFavoriteGenre", (user_id,), one=True)

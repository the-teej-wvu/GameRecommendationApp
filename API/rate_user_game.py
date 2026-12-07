from API.execute_procedure import execute_procedure


def rate_user_game(user_id: int, game_id: int, rating: int):
    return execute_procedure("RateUserGame", (user_id, game_id, rating), one=True, commit=True)

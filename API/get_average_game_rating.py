from API.execute_procedure import execute_procedure


def get_average_game_rating(game_id: int):
    return execute_procedure("GetAverageGameRating", (game_id,), one=True)

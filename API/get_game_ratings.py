from API.execute_procedure import execute_procedure


def get_game_ratings(game_id: int):
    return execute_procedure("GetGameRatings", (game_id,))

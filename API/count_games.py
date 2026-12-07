from API.execute_procedure import execute_procedure


def count_games(platform_id: int):
    return execute_procedure("CountGames", (platform_id,), one=True)

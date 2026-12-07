from API.execute_procedure import execute_procedure


def add_game_platform(game_id: int, platform_id: int):
    return execute_procedure("AddGamePlatform", (game_id, platform_id), commit=True)

from API.execute_procedure import execute_procedure


def get_game_library(user_id: int):
    return execute_procedure("GetGameLibrary", (user_id,))

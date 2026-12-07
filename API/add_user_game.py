from API.execute_procedure import execute_procedure


def add_user_game(user_id: int, game_id: int, game_status: str):
    return execute_procedure("AddUserGame", (user_id, game_id, game_status), commit=True)

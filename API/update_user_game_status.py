from API.execute_procedure import execute_procedure


def update_user_game_status(user_id: int, game_id: int, game_status: str):
    return execute_procedure("UpdateUserGameStatus", (user_id, game_id, game_status), one=True, commit=True)

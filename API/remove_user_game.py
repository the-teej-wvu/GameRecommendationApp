from API.execute_procedure import execute_procedure


def remove_user_game(user_id: int, game_id: int):
    return execute_procedure("RemoveUserGame", (user_id, game_id), one=True, commit=True)

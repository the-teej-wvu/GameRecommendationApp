from API.execute_procedure import execute_procedure


def log_playtime(user_id: int, game_id: int, hours: int):
    return execute_procedure("LogPlaytime", (user_id, game_id, hours), one=True, commit=True)

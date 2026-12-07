from API.execute_procedure import execute_procedure


def list_games_by_developer(developer_id: int):
    return execute_procedure("ListGamesByDeveloper", (developer_id,))

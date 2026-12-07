from API.execute_procedure import execute_procedure


def search_games(search: str | None = None, limit: int = 50):
    return execute_procedure("SearchGames", (search, limit))

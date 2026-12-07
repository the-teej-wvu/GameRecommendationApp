from API.execute_procedure import execute_procedure


def add_game(title: str, release_year: int | None, publisher: str | None,
             developer_id: int, platform_id: int, genre_id: int):
    return execute_procedure(
        "AddGame", (title, release_year, publisher, developer_id, platform_id, genre_id),
        one=True, commit=True,
    )

from API.execute_procedure import execute_procedure


def add_genre(genre_name: str):
    return execute_procedure("AddGenre", (genre_name,), one=True, commit=True)

from API.execute_procedure import execute_procedure


def add_developer(developer_name: str):
    return execute_procedure("AddDeveloper", (developer_name,), one=True, commit=True)

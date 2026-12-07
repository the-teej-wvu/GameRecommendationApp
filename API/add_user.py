from API.execute_procedure import execute_procedure


def add_user(username: str, email: str, password_hash: str, role: str = "user"):
    return execute_procedure("AddUser", (username, email, password_hash, role), one=True, commit=True)

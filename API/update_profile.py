from API.execute_procedure import execute_procedure


def update_profile(user_id: int, username: str, email: str, password_hash: str | None = None):
    return execute_procedure("UpdateProfile", (user_id, username, email, password_hash), one=True, commit=True)

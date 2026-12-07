from API.execute_procedure import execute_procedure


def remove_user(user_id: int):
    return execute_procedure("RemoveUser", (user_id,), one=True, commit=True)

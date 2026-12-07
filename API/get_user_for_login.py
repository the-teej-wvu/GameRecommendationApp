from API.execute_procedure import execute_procedure


def get_user_for_login(email: str):
    return execute_procedure("GetUserForLogin", (email,), one=True)

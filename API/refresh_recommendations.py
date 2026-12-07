from API.execute_procedure import execute_procedure


def refresh_recommendations(user_id: int):
    return execute_procedure("RefreshRecommendations", (user_id,), commit=True)

from API.execute_procedure import execute_procedure


def refresh_all_recommendations():
    return execute_procedure("RefreshAllRecommendations", commit=True)

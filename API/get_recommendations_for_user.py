from API.execute_procedure import execute_procedure


def get_recommendations_for_user(user_id: int):
    return execute_procedure("GetRecommendationsForUser", (user_id,))

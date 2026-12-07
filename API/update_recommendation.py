from API.execute_procedure import execute_procedure


def update_recommendation(user_id: int, recommendation_id: int, accepted: bool):
    return execute_procedure(
        "UpdateRecommendation", (user_id, recommendation_id, accepted),
        one=True, commit=True,
    )

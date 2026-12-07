from API.get_db_connection import get_db_connection


def get_user_by_id(user_id: int):
    connection = get_db_connection()
    cursor = connection.cursor()
    try:
        cursor.execute(
            "SELECT UserID, Username, Email, UserRole FROM dbo.Users WHERE UserID=?",
            user_id,
        )
        row = cursor.fetchone()
        if row is None:
            return None
        return dict(zip((column[0] for column in cursor.description), row))
    finally:
        cursor.close()
        connection.close()

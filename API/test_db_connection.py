"""Check the configured SQL Server connection and print the result."""

try:
    from API.get_db_connection import get_db_connection
except ModuleNotFoundError:
    from get_db_connection import get_db_connection


def test_db_connection() -> bool:
    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        cursor.execute("SELECT @@SERVERNAME AS ServerName, DB_NAME() AS DatabaseName")
        row = cursor.fetchone()
        print("Database connection successful.")
        print(f"Server: {row.ServerName}")
        print(f"Database: {row.DatabaseName}")
        return True
    except Exception as exc:
        print("Database connection failed.")
        print(f"Reason: {exc}")
        return False
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


if __name__ == "__main__":
    test_db_connection()

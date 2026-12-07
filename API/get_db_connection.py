import os
import struct

import pyodbc
from dotenv import load_dotenv
from fastapi import HTTPException
from azure.identity import DefaultAzureCredential

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
SQL_COPT_SS_ACCESS_TOKEN = 1256
_entra_credential = DefaultAzureCredential()


def get_db_connection():
    driver = os.getenv("DB_DRIVER", "ODBC Driver 18 for SQL Server")
    server = os.getenv("DB_SERVER")
    database = os.getenv("DB_NAME")
    if not server or not database:
        raise HTTPException(status_code=503, detail="Set DB_SERVER and DB_NAME in API/.env")

    connection_string = (
        f"DRIVER={{{driver}}};SERVER={server};DATABASE={database};"
        f"Encrypt={os.getenv('DB_ENCRYPT', 'yes')};"
        f"TrustServerCertificate={os.getenv('DB_TRUST_SERVER_CERTIFICATE', 'no')}"
    )
    auth_mode = os.getenv("DB_AUTH_MODE", "entra").strip().lower()
    if auth_mode == "entra":
        try:
            access_token = _entra_credential.get_token(
                "https://database.windows.net/.default"
            ).token
        except Exception as exc:
            raise HTTPException(
                status_code=503,
                detail="Could not authenticate with Microsoft Entra ID; sign in with 'az login' and try again",
            ) from exc
        packed_token = access_token.encode("utf-16-le")
        token_struct = struct.pack(f"<I{len(packed_token)}s", len(packed_token), packed_token)
        try:
            return pyodbc.connect(
                connection_string,
                attrs_before={SQL_COPT_SS_ACCESS_TOKEN: token_struct},
                timeout=10,
                autocommit=False,
            )
        except pyodbc.Error as exc:
            raise HTTPException(status_code=503, detail="Could not connect to SQL Server") from exc

    if auth_mode == "sql":
        user = os.getenv("DB_USER")
        password = os.getenv("DB_PASSWORD")
        if not user or not password:
            raise HTTPException(503, "DB_USER and DB_PASSWORD are required when DB_AUTH_MODE=sql")
        try:
            sql_connection_string = connection_string + f";UID={user};PWD={password}"
            return pyodbc.connect(sql_connection_string, timeout=10, autocommit=False)
        except pyodbc.Error as exc:
            raise HTTPException(status_code=503, detail="Could not connect to SQL Server") from exc

    raise HTTPException(status_code=503, detail="DB_AUTH_MODE must be 'entra' or 'sql'")

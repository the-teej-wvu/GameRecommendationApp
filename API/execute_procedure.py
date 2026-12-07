from datetime import date, datetime
import logging

import pyodbc
from fastapi import HTTPException

from API.get_db_connection import get_db_connection

logger = logging.getLogger(__name__)


def _json_value(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return value


def execute_procedure(procedure_name: str, parameters: tuple = (), *, one: bool = False,
                      commit: bool = False):
    """Execute one project procedure and return rows as dictionaries."""
    connection = get_db_connection()
    cursor = connection.cursor()
    try:
        placeholders = ",".join("?" for _ in parameters)
        sql = f"EXEC dbo.{procedure_name} {placeholders}" if placeholders else f"EXEC dbo.{procedure_name}"
        cursor.execute(sql, parameters)
        while cursor.description is None and cursor.nextset():
            pass

        rows = []
        if cursor.description is not None:
            columns = [column[0] for column in cursor.description]
            rows = [
                {column: _json_value(value) for column, value in zip(columns, row)}
                for row in cursor.fetchall()
            ]
        if commit:
            connection.commit()
        return (rows[0] if rows else None) if one else rows
    except pyodbc.Error as exc:
        connection.rollback()
        message = str(exc)
        logger.exception("SQL Server rejected procedure dbo.%s", procedure_name)
        if "2627" in message or "2601" in message:
            raise HTTPException(status_code=409, detail="A record with that value already exists") from exc
        if "547" in message:
            raise HTTPException(status_code=404, detail="A referenced record was not found") from exc
        if "515" in message:
            raise HTTPException(status_code=422, detail="A required value is missing") from exc
        raise HTTPException(status_code=400, detail="The database rejected the request") from exc
    except Exception:
        connection.rollback()
        raise
    finally:
        cursor.close()
        connection.close()

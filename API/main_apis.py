"""FastAPI routes for the SQL Server game catalog procedures.

Copy API/.env.example to API/.env and set the SQL Server connection values.
Passwords are stored as salted scrypt hashes; SQL Server stores no raw passwords.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import time
from pathlib import Path
from typing import Any, Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr, Field

from API.add_developer import add_developer as add_developer_record
from API.add_game import add_game as add_game_record
from API.add_game_genre import add_game_genre
from API.add_game_platform import add_game_platform
from API.add_genre import add_genre as add_genre_record
from API.add_platform import add_platform as add_platform_record
from API.add_user import add_user
from API.add_user_game import add_user_game
from API.count_games import count_games
from API.get_average_game_rating import get_average_game_rating
from API.get_favorite_genre import get_favorite_genre
from API.get_game_library import get_game_library
from API.get_game_ratings import get_game_ratings
from API.get_recommendations_for_user import get_recommendations_for_user
from API.get_user_by_id import get_user_by_id
from API.get_user_for_login import get_user_for_login
from API.list_games_by_developer import list_games_by_developer
from API.list_games_by_genre import list_games_by_genre
from API.log_playtime import log_playtime
from API.refresh_all_recommendations import refresh_all_recommendations
from API.refresh_recommendations import refresh_recommendations as refresh_recommendations_for_user
from API.rate_user_game import rate_user_game
from API.remove_user import remove_user
from API.remove_user_game import remove_user_game
from API.search_games import search_games as search_games_in_catalog
from API.update_profile import update_profile as update_profile_record
from API.update_recommendation import update_recommendation
from API.update_user_game_status import update_user_game_status


def require_affected(result: dict[str, Any] | None) -> None:
    if not result or not result.get("RowsAffected"):
        raise HTTPException(404, "The requested record was not found")


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return "scrypt$" + base64.urlsafe_b64encode(salt + digest).decode()


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, encoded = stored.split("$", 1)
        raw = base64.urlsafe_b64decode(encoded.encode())
        salt, expected = raw[:16], raw[16:]
        actual = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
        return scheme == "scrypt" and hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def token_secret() -> bytes:
    secret = os.getenv("APP_SECRET")
    if not secret:
        raise HTTPException(503, "Set APP_SECRET in API/.env")
    return secret.encode()


def issue_token(user: dict[str, Any]) -> str:
    payload = json.dumps({"sub": user["UserID"], "exp": int(time.time()) + 43200,
                          "role": user["UserRole"]}, separators=(",", ":")).encode()
    body = base64.urlsafe_b64encode(payload).rstrip(b"=")
    sig = hmac.new(token_secret(), body, hashlib.sha256).digest()
    return body.decode() + "." + base64.urlsafe_b64encode(sig).rstrip(b"=").decode()


def current_user(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Sign in required")
    try:
        body_text, signature = authorization[7:].split(".", 1)
        body = body_text.encode()
        supplied = base64.urlsafe_b64decode(signature + "=" * (-len(signature) % 4))
        expected = hmac.new(token_secret(), body, hashlib.sha256).digest()
        claims = json.loads(base64.urlsafe_b64decode(body_text + "=" * (-len(body_text) % 4)))
        if not hmac.compare_digest(supplied, expected) or claims["exp"] < time.time():
            raise ValueError
        # Re-read the account so deleted users and updated roles take effect immediately.
        user = get_user_by_id(claims["sub"])
        if user is None:
            raise HTTPException(401, "Account no longer exists")
        return user
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(401, "Invalid or expired sign-in token") from exc


def require_admin(user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    if user["UserRole"].lower() != "admin":
        raise HTTPException(403, "Administrator access required")
    return user


app = FastAPI(title="Game Recommendation API", version="1.0.0")
app.add_middleware(CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000").split(","),
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# Azure builds the Vite app into UI/dist; serving it here keeps the UI and API
# on one origin, so production requests need no separate API URL or CORS rule.
UI_DIST = Path(__file__).resolve().parent.parent / "UI" / "dist"


class RegisterBody(BaseModel):
    username: str = Field(min_length=1, max_length=50)
    email: EmailStr = Field(max_length=100)
    password: str = Field(min_length=8, max_length=128)
    role: Literal["user", "admin"] = "user"

class LoginBody(BaseModel):
    email: EmailStr
    password: str

class ProfileBody(BaseModel):
    username: str = Field(min_length=1, max_length=50)
    email: EmailStr
    password: str | None = Field(default=None, min_length=8, max_length=128)

class LibraryBody(BaseModel):
    game_id: int
    status: str = Field(pattern="^(Wishlist|Playing|Completed|On Hold|Dropped)$")

class NumberBody(BaseModel):
    value: int = Field(ge=0)

class RatingBody(BaseModel):
    rating: int = Field(ge=1, le=10)

class StatusBody(BaseModel):
    status: str = Field(pattern="^(Wishlist|Playing|Completed|On Hold|Dropped)$")

class RecommendationBody(BaseModel):
    accepted: bool

class PlatformBody(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    manufacturer: str | None = Field(default=None, max_length=100)

class DeveloperBody(BaseModel):
    name: str = Field(min_length=1, max_length=100)

class GenreBody(BaseModel):
    name: str = Field(min_length=1, max_length=50)

class GameBody(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    release_year: int | None = Field(default=None, ge=1950, le=2100)
    publisher: str | None = Field(default=None, max_length=100)
    developer_id: int
    platform_id: int
    genre_id: int


@app.post("/users", status_code=201)
def register(body: RegisterBody) -> dict[str, Any]:
    user = add_user(body.username, body.email, hash_password(body.password), body.role)
    return user or {}

@app.post("/auth/login")
def login(body: LoginBody) -> dict[str, Any]:
    user = get_user_for_login(body.email)
    if user is None or not verify_password(body.password, user.pop("PW")):
        raise HTTPException(401, "Email or password is incorrect")
    return {"access_token": issue_token(user), "token_type": "bearer", "user": user}

@app.post("/auth/logout")
def logout(_: dict[str, Any] = Depends(current_user)) -> dict[str, str]:
    # Tokens are short-lived and stateless; React discards the token on logout.
    return {"message": "Signed out"}

@app.get("/users/me")
def profile(user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    return user

@app.patch("/users/me")
def update_profile(body: ProfileBody, user: dict[str, Any] = Depends(current_user)) -> Any:
    pw = hash_password(body.password) if body.password else None
    return update_profile_record(user["UserID"], body.username, body.email, pw)

@app.delete("/users/me", status_code=status.HTTP_204_NO_CONTENT)
def remove_account(user: dict[str, Any] = Depends(current_user)) -> None:
    remove_user(user["UserID"])

@app.get("/users/me/library")
def library(user: dict[str, Any] = Depends(current_user)) -> list[dict[str, Any]]:
    return get_game_library(user["UserID"])

@app.post("/users/me/library", status_code=201)
def add_to_library(body: LibraryBody, user: dict[str, Any] = Depends(current_user)) -> dict[str, str]:
    add_user_game(user["UserID"], body.game_id, body.status)
    return {"message": "Game added"}

@app.patch("/users/me/library/{game_id}/rating")
def rate_game(game_id: int, body: RatingBody, user: dict[str, Any] = Depends(current_user)) -> dict[str, str]:
    require_affected(rate_user_game(user["UserID"], game_id, body.rating))
    return {"message": "Rating saved"}

@app.patch("/users/me/library/{game_id}/playtime")
def add_playtime(game_id: int, body: NumberBody, user: dict[str, Any] = Depends(current_user)) -> dict[str, str]:
    require_affected(log_playtime(user["UserID"], game_id, body.value))
    return {"message": "Playtime updated"}

@app.patch("/users/me/library/{game_id}/status")
def update_status(game_id: int, body: StatusBody, user: dict[str, Any] = Depends(current_user)) -> dict[str, str]:
    require_affected(update_user_game_status(user["UserID"], game_id, body.status))
    return {"message": "Status updated"}

@app.delete("/users/me/library/{game_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_library(game_id: int, user: dict[str, Any] = Depends(current_user)) -> None:
    require_affected(remove_user_game(user["UserID"], game_id))

@app.get("/users/me/favorite-genre")
def favorite_genre(user: dict[str, Any] = Depends(current_user)) -> Any:
    return get_favorite_genre(user["UserID"])

@app.post("/users/me/recommendations/refresh", status_code=202)
def refresh_recommendations(user: dict[str, Any] = Depends(current_user)) -> dict[str, str]:
    refresh_recommendations_for_user(user["UserID"])
    return {"message": "Recommendations refreshed"}

@app.get("/users/me/recommendations")
def recommendations(user: dict[str, Any] = Depends(current_user)) -> list[dict[str, Any]]:
    return get_recommendations_for_user(user["UserID"])

@app.patch("/users/me/recommendations/{recommendation_id}")
def accept_recommendation(recommendation_id: int, body: RecommendationBody,
                          user: dict[str, Any] = Depends(current_user)) -> dict[str, str]:
    require_affected(update_recommendation(user["UserID"], recommendation_id, body.accepted))
    return {"message": "Recommendation response saved"}

@app.get("/platforms/{platform_id}/games/count")
def count_platform_games(platform_id: int) -> Any:
    return count_games(platform_id)

@app.get("/games")
def search_games(search: str | None = Query(default=None, max_length=150),
                 limit: int = Query(default=50, ge=1, le=100)) -> list[dict[str, Any]]:
    return search_games_in_catalog(search, limit)

@app.get("/developers/{developer_id}/games")
def developer_games(developer_id: int) -> list[dict[str, Any]]:
    return list_games_by_developer(developer_id)

@app.get("/genres/{genre_id}/games")
def genre_games(genre_id: int) -> list[dict[str, Any]]:
    return list_games_by_genre(genre_id)

@app.get("/games/{game_id}/ratings")
def game_ratings(game_id: int) -> list[dict[str, Any]]:
    return get_game_ratings(game_id)

@app.get("/games/{game_id}/average-rating")
def average_rating(game_id: int) -> Any:
    return get_average_game_rating(game_id)

@app.post("/admin/platforms", status_code=201)
def add_platform(body: PlatformBody, _: dict[str, Any] = Depends(require_admin)) -> Any:
    return add_platform_record(body.name, body.manufacturer)

@app.post("/admin/developers", status_code=201)
def add_developer(body: DeveloperBody, _: dict[str, Any] = Depends(require_admin)) -> Any:
    return add_developer_record(body.name)

@app.post("/admin/genres", status_code=201)
def add_genre(body: GenreBody, _: dict[str, Any] = Depends(require_admin)) -> Any:
    return add_genre_record(body.name)

@app.post("/admin/games", status_code=201)
def add_game(body: GameBody, _: dict[str, Any] = Depends(require_admin)) -> Any:
    return add_game_record(body.title, body.release_year, body.publisher,
                           body.developer_id, body.platform_id, body.genre_id)

class LinkBody(BaseModel):
    id: int

@app.post("/admin/games/{game_id}/platforms", status_code=201)
def link_game_platform(game_id: int, body: LinkBody, _: dict[str, Any] = Depends(require_admin)) -> dict[str, str]:
    add_game_platform(game_id, body.id)
    return {"message": "Platform linked to game"}

@app.post("/admin/games/{game_id}/genres", status_code=201)
def link_game_genre(game_id: int, body: LinkBody, _: dict[str, Any] = Depends(require_admin)) -> dict[str, str]:
    add_game_genre(game_id, body.id)
    return {"message": "Genre linked to game"}

@app.post("/admin/recommendations/refresh-all", status_code=202)
def refresh_all(_: dict[str, Any] = Depends(require_admin)) -> dict[str, str]:
    refresh_all_recommendations()
    return {"message": "All recommendations refreshed"}


if UI_DIST.is_dir():
    app.mount("/", StaticFiles(directory=UI_DIST, html=True), name="ui")

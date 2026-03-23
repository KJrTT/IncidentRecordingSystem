"""Роутер пользователей"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/users", tags=["users"])

db: list[dict] = [
    {"id": 1, "name": "Иван Иванов", "email": "ivan@example.com", "role": "developer"},
    {"id": 2, "name": "Петр Петров", "email": "petr@example.com", "role": "tester"},
    {"id": 3, "name": "Анна Сидорова", "email": "anna@example.com", "role": "manager"},
]
next_id = 4


class UserIn(BaseModel):
    name: str
    email: str
    role: str = "developer"


@router.get("/")
def get_users():
    return db


@router.post("/", status_code=201)
def add_user(body: UserIn):
    global next_id
    
    if not body.name.strip():
        raise HTTPException(400, "Имя не может быть пустым")
    
    if not body.email.strip():
        raise HTTPException(400, "Email не может быть пустым")

    for u in db:
        if u["email"].lower() == body.email.strip().lower():
            raise HTTPException(400, "Пользователь с таким email уже существует")
    
    user = {
        "id": next_id,
        "name": body.name.strip(),
        "email": body.email.strip(),
        "role": body.role
    }
    db.append(user)
    next_id += 1
    return user


@router.delete("/{user_id}", status_code=204)
def delete_user(user_id: int):
    global db
    before = len(db)
    db = [u for u in db if u["id"] != user_id]
    
    if len(db) == before:
        raise HTTPException(404, "Пользователь не найден")
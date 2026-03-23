"""Роутер статусов"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/statuses", tags=["statuses"])

db: list[dict] = [
    {"id": 1, "name": "Новый", "color": "blue"},
    {"id": 2, "name": "В работе", "color": "orange"},
    {"id": 3, "name": "На проверке", "color": "purple"},
    {"id": 4, "name": "Завершен", "color": "green"},
    {"id": 5, "name": "Отклонен", "color": "red"},
]
next_id = 6


class StatusIn(BaseModel):
    name: str
    color: str = "gray"


@router.get("/")
def get_statuses():
    return db


@router.post("/", status_code=201)
def add_status(body: StatusIn):
    global next_id
    
    if not body.name.strip():
        raise HTTPException(400, "Название статуса не может быть пустым")
    
    for s in db:
        if s["name"].lower() == body.name.strip().lower():
            raise HTTPException(400, "Статус с таким названием уже существует")
    
    status = {"id": next_id, "name": body.name.strip(), "color": body.color}
    db.append(status)
    next_id += 1
    return status


@router.delete("/{status_id}", status_code=204)
def delete_status(status_id: int):
    global db
    before = len(db)
    db = [s for s in db if s["id"] != status_id]
    
    if len(db) == before:
        raise HTTPException(404, "Статус не найден")
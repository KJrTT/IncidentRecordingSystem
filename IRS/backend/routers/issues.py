"""Роутер инцидентов/багов"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/issues", tags=["issues"])

# База данных багов
db: list[dict] = [
    {
        "id": 1,
        "title": "Не загружается главная страница",
        "description": "При попытке открыть главную страницу выдает 500 ошибку",
        "priority": "high",
        "status_id": 1,  
        "assignee_id": 1, 
        "created_by": 1,
        "created_at": "2024-01-15 10:00:00",
        "updated_at": "2024-01-15 10:00:00"
    },
    {
        "id": 2,
        "title": "Некорректно работает фильтр",
        "description": "Фильтр по цене не учитывает скидку",
        "priority": "medium",
        "status_id": 2,  
        "assignee_id": 2, 
        "created_by": 1,
        "created_at": "2024-01-16 11:30:00",
        "updated_at": "2024-01-16 14:20:00"
    },
    {
        "id": 3,
        "title": "Опечатка в тексте",
        "description": "На странице контактов написано 'телефон' вместо 'телефон'",
        "priority": "low",
        "status_id": 4,  
        "assignee_id": 3,  
        "created_by": 2,
        "created_at": "2024-01-17 09:15:00",
        "updated_at": "2024-01-17 16:45:00"
    }
]
next_id = 4


class IssueIn(BaseModel):
    title: str
    description: str
    priority: str  
    status_id: int
    assignee_id: int
    created_by: int


@router.get("/")
def get_issues(status_id: int = None, assignee_id: int = None, priority: str = None):
    """Получить список багов с фильтрацией"""
    result = db.copy()
    
    if status_id is not None:
        result = [i for i in result if i["status_id"] == status_id]
    if assignee_id is not None:
        result = [i for i in result if i["assignee_id"] == assignee_id]
    if priority is not None:
        result = [i for i in result if i["priority"] == priority]
    
    return result


@router.get("/{issue_id}")
def get_issue(issue_id: int):
    for i in db:
        if i["id"] == issue_id:
            return i
    raise HTTPException(404, "Инцидент не найден")


@router.post("/", status_code=201)
def add_issue(body: IssueIn):
    global next_id

    if not body.title.strip():
        raise HTTPException(400, "Заголовок не может быть пустым")
    
    if len(body.title.strip()) < 3:
        raise HTTPException(400, "Заголовок должен содержать минимум 3 символа")
    
    if not body.description.strip():
        raise HTTPException(400, "Описание не может быть пустым")
    
    valid_priorities = ["low", "medium", "high", "critical"]
    if body.priority not in valid_priorities:
        raise HTTPException(400, f"Приоритет должен быть: {', '.join(valid_priorities)}")
    
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    issue = {
        "id": next_id,
        "title": body.title.strip(),
        "description": body.description.strip(),
        "priority": body.priority,
        "status_id": body.status_id,
        "assignee_id": body.assignee_id,
        "created_by": body.created_by,
        "created_at": now,
        "updated_at": now
    }
    db.append(issue)
    next_id += 1
    return issue


@router.put("/{issue_id}")
def update_issue(issue_id: int, body: IssueIn):
    issue_index = None
    for i, issue in enumerate(db):
        if issue["id"] == issue_id:
            issue_index = i
            break
    
    if issue_index is None:
        raise HTTPException(404, "Инцидент не найден")
    

    if not body.title.strip():
        raise HTTPException(400, "Заголовок не может быть пустым")
    
    if len(body.title.strip()) < 3:
        raise HTTPException(400, "Заголовок должен содержать минимум 3 символа")
    
    valid_priorities = ["low", "medium", "high", "critical"]
    if body.priority not in valid_priorities:
        raise HTTPException(400, f"Приоритет должен быть: {', '.join(valid_priorities)}")
    
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    db[issue_index] = {
        "id": issue_id,
        "title": body.title.strip(),
        "description": body.description.strip(),
        "priority": body.priority,
        "status_id": body.status_id,
        "assignee_id": body.assignee_id,
        "created_by": body.created_by,
        "created_at": db[issue_index]["created_at"],
        "updated_at": now
    }
    
    return db[issue_index]


@router.patch("/{issue_id}/status")
def change_status(issue_id: int, status_id: int):
    """Быстрое изменение статуса"""
    for issue in db:
        if issue["id"] == issue_id:
            issue["status_id"] = status_id
            issue["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            return issue
    raise HTTPException(404, "Инцидент не найден")


@router.patch("/{issue_id}/assign")
def assign_issue(issue_id: int, assignee_id: int):
    """Назначить исполнителя"""
    for issue in db:
        if issue["id"] == issue_id:
            issue["assignee_id"] = assignee_id
            issue["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            return issue
    raise HTTPException(404, "Инцидент не найден")


@router.delete("/{issue_id}", status_code=204)
def delete_issue(issue_id: int):
    global db
    before = len(db)
    db = [i for i in db if i["id"] != issue_id]
    
    if len(db) == before:
        raise HTTPException(404, "Инцидент не найден")
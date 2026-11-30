from datetime import timezone
from fastapi import FastAPI, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from sqlalchemy import inspect, text
from pydantic import ValidationError
import models, schemas, database
from ai_processor import process_expense_text
import pandas as pd
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ساخت جدول‌ها (اگر قبلا ساخته نشده باشند)
models.Base.metadata.create_all(bind=database.engine)
with database.engine.begin() as connection:
    if "original_text" not in {column["name"] for column in inspect(connection).get_columns("expenses")}:
        clause = "IF NOT EXISTS " if connection.dialect.name == "postgresql" else ""
        connection.execute(text(f"ALTER TABLE expenses ADD COLUMN {clause}original_text VARCHAR"))

# تابع کمکی برای وصل شدن به دیتابیس
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/")
def home():
    return {"message": "API is running!"}

# ۱. ذخیره هزینه جدید
@app.post("/expenses/", response_model=schemas.ExpenseResponse)
def create_expense(expense: schemas.ExpenseCreate, db: Session = Depends(get_db)):
    db_expense = models.Expense(**expense.dict())
    db.add(db_expense)
    db.commit()
    db.refresh(db_expense)
    return db_expense

# ۲. دریافت لیست تمام هزینه‌ها
@app.get("/expenses/")
def read_expenses(db: Session = Depends(get_db)):
    return db.query(models.Expense).order_by(
        models.Expense.date.desc().nulls_last(), models.Expense.id.desc()
    ).all()

@app.post("/expenses/ai/")
def create_expense_via_ai(text_input: str, db: Session = Depends(get_db)):
    # 1. استفاده از هوش مصنوعی برای فهمیدن جزئیات
    if not text_input.strip():
        raise HTTPException(422, "Describe the expense and include its amount.")
    try:
        ai_data = process_expense_text(text_input)
    except Exception as exc:
        raise HTTPException(502, "Could not process the description. Please try again.") from exc
    try:
        expense = schemas.ExpenseUpdate.model_validate(ai_data)
    except ValidationError as exc:
        if any(error["loc"] == ("amount",) for error in exc.errors()):
            raise HTTPException(422, "Include a valid amount greater than zero.") from exc
        raise HTTPException(422, "Could not identify the expense. Please rephrase it.") from exc
    
    # 2. ذخیره در دیتابیس
    db_expense = models.Expense(**expense.model_dump(), original_text=text_input)
    db.add(db_expense)
    db.commit()
    db.refresh(db_expense)
    return {"message": "AI processed successfully", "data": db_expense}

@app.get("/expenses/summary/")
def get_summary(db: Session = Depends(get_db)):
    # 1. دریافت همه داده‌ها از دیتابیس
    expenses = db.query(models.Expense).all()
    if not expenses:
        return {"message": "No data available"}

    # 2. تبدیل داده‌ها به یک DataFrame (ساختار دیتاساینسی)
    df = pd.DataFrame([
        {"category": e.category, "amount": e.amount} for e in expenses
    ])

    # 3. گروه‌بندی بر اساس دسته‌بندی و جمع مبالغ
    summary = df.groupby("category")["amount"].sum().to_dict()
    
    return summary


def expense_by_id(id: int, db: Session):
    expense = db.get(models.Expense, id)
    if expense is None:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense


@app.put("/expenses/{id}", response_model=schemas.ExpenseResponse)
def update_expense(id: int, changes: schemas.ExpenseUpdate, db: Session = Depends(get_db)):
    expense = expense_by_id(id, db)
    expense.title = changes.title
    expense.amount = changes.amount
    expense.category = changes.category
    expense.date = changes.date
    if changes.date.tzinfo is not None:
        expense.date = changes.date.astimezone(timezone.utc).replace(tzinfo=None)
    db.commit()
    db.refresh(expense)
    return expense


@app.delete("/expenses/{id}", status_code=204)
def delete_expense(id: int, db: Session = Depends(get_db)):
    db.delete(expense_by_id(id, db))
    db.commit()
    return Response(status_code=204)

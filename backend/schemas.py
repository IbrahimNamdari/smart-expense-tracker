from pydantic import BaseModel, Field
from datetime import datetime

class ExpenseFields(BaseModel):
    title: str
    amount: float
    category: str

class ExpenseCreate(ExpenseFields):
    amount: float = Field(gt=0, allow_inf_nan=False, strict=True)

class ExpenseUpdate(ExpenseCreate):
    date: datetime

class ConfirmedExpense(ExpenseUpdate):
    original_text: str

class ExpenseResponse(ExpenseFields):
    id: int
    date: datetime
    original_text: str | None = None

    class Config:
        from_attributes = True

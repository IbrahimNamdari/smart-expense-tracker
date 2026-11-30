import os
import json
from datetime import datetime, timezone
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# تنظیمات Gemini
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
model = genai.GenerativeModel('gemini-2.5-flash') # نسخه سریع و رایگان

def process_expense_text(text: str):
    now = datetime.now(timezone.utc)
    prompt = f"""
    Extract expense details from this text: "{text}"
    Return ONLY a JSON object with these keys: "title", "amount", "category", "date".
    Use English for the title and category. The reference time is {now.isoformat()}.
    Resolve relative dates such as today/heute and yesterday/gestern against this reference.
    Return the expense date and time as an ISO 8601 timestamp in UTC. For a date
    without a time, use midnight UTC. If there is no date or time reference, use null.
    Categories: Food, Transport, Travel, Rent, Shopping, Others. If no purpose is
    stated, use "Others" and title "Expense". Never guess an amount or date.
    Return amount as a JSON number. If it is missing or unclear, use null.
    Example: "Spent 5€ on coffee" -> {{"title": "Coffee", "amount": 5, "category": "Food", "date": null}}
    """
    
    response = model.generate_content(prompt)
    
    # تمیز کردن پاسخ (گاهی جمینای مارک‌آپ ```json اضافه می‌کند)
    clean_json = response.text.replace('```json', '').replace('```', '').strip()
    
    expense = json.loads(clean_json)
    if not isinstance(expense, dict):
        raise ValueError("Expected an expense object")
    timestamp = None
    if expense.get("date"):
        try:
            timestamp = datetime.fromisoformat(expense["date"].replace("Z", "+00:00"))
        except (AttributeError, ValueError):
            pass
    if timestamp is not None and timestamp.tzinfo is not None:
        timestamp = timestamp.astimezone(timezone.utc).replace(tzinfo=None)
    expense["date"] = timestamp
    return expense

def get_ai_insight(summary_data: dict):
    prompt = f"Based on this spending data: {summary_data}, give a 1-sentence financial advice in English."
    
    # اینجا از همان مدلی که در مرحله قبل استفاده کردی (Gemini 2.0) استفاده کن
    # خروجی یک جمله مشاوره باشد
    response = model.generate_content(prompt) # فرض بر اینکه مدل را تعریف کردی
    return response.text

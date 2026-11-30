# Expense Tracker

Describe a purchase in plain language, such as “I spent €12 on lunch yesterday.” Gemini extracts the title, amount, category, and date. The Next.js frontend shows recent expenses and spending by category. The FastAPI backend stores expenses in PostgreSQL through SQLAlchemy.

## Run locally

You need Python 3.11+, Node.js 22 LTS with npm, a running PostgreSQL instance, and a Gemini API key. The commands below use PowerShell and start from the repository root.

### Backend

Create a PostgreSQL database named `expense_tracker` and give your database user permission to create tables in it. Create `backend/.env` with your own connection details and key.

```dotenv
DATABASE_URL=postgresql+psycopg2://username:password@localhost:5432/expense_tracker
GEMINI_API_KEY=your_api_key
```

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install fastapi uvicorn sqlalchemy psycopg2-binary python-dotenv pandas google-generativeai
.\.venv\Scripts\python -m uvicorn main:app --reload
```

The backend creates the expenses table on startup. Open the [API docs](http://127.0.0.1:8000/docs) to try the endpoints.

### Frontend

In a second terminal, run the following from the repository root.

```powershell
cd frontend
npm ci
npm run dev
```

Open the [expense tracker](http://localhost:3000). It connects to the backend on port 8000.

## Screenshots and demo

Placeholder for a screenshot of the expense list or a short demo of adding a purchase.

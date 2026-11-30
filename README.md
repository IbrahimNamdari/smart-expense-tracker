# Expense Tracker

A lightweight full-stack web application built with **FastAPI**, **Next.js**, **SQLAlchemy**, and **Google Gemini** to log and review personal expenses from natural language input.

## Key Features

- **Natural-language expense entry:** Describe an expense in plain text (such as *"letzten Donnerstag habe ich ein neues Mikrofon für 45 euro gekauft"*) and let Gemini extract the title, amount, category, and date.
- **Fallback prompts for incomplete input:** If the date or price is missing from the text, a modal prompts for the missing field (`Date` or `Price (€)`) before saving.
- **Spending distribution chart & date range:** Displays a category legend on the left and a donut chart on the right, with a date-range label and a **Report** modal supporting quick presets (`This Month`, `3 Months`, `6 Months`, `This Year`, `All / Reset`) as well as custom start and end dates.
- **Recent expenses management:** Sort entries (`Newest first`, etc.), edit any item (showing the read-only `Original input` alongside editable fields), or delete entries with confirmation.

## Demo & Walkthrough

### 1. Dashboard Overview

The main screen combines the `SPENDING DISTRIBUTION` chart and `Report` button at the top, the `Describe an expense` input box in the middle, and the `Recent expenses` list below.

![Dashboard overview](docs/screenshots/00-Dashbord.PNG)

### 2. Full Natural-Language Input (With Amount and Relative Date)

Entering a complete sentence containing both a relative date and an amount processes and adds the expense directly to the list and chart.

![Full input example](docs/screenshots/01-input.PNG)

![Result after full input](docs/screenshots/01-response.PNG)

### 3. Input Without an Explicit Date

When no date is mentioned in the text (e.g., *"friseur 19 Euro"*), the app asks for the date in a modal before saving and updating the view.

![Input without date](docs/screenshots/02-0-input-ohneDatum.PNG)

![Date prompt modal](docs/screenshots/02-1-input-ohneDatum.PNG)

![Result after selecting date](docs/screenshots/02-2-response.PNG)

### 4. Input Without Price or Date

When an item is entered without price or date (e.g., *"Studiengebühr"*), a prompt asks for the missing `Price (€)` and `Date` values before saving the entry.

![Input without price or date](docs/screenshots/03-0-input-ohneData.PNG)

![Modal for missing price and date](docs/screenshots/03-1-input-ohneData.PNG)

![Result after completing price and date](docs/screenshots/03-2-response.PNG)

### 5. Editing an Expense (Read-Only Original Text)

Clicking the edit icon opens the edit view, showing the read-only `Original input` along with editable fields for title, amount, category, and date.

![Edit expense view with read-only original input](docs/screenshots/04-Edit.PNG)

### 6. Spending Report & Date Filtering

Clicking **Report** opens the report dialog with quick range buttons, custom `Start date` and `End date` inputs, category totals, and an option to apply the range to the chart.

![Spending report modal](docs/screenshots/05-Report.PNG)

## Run locally

You need Python 3.11+, Node.js 22 LTS with npm, a running PostgreSQL instance, and your own Gemini API key. The commands below use PowerShell and start from the repository root.

### Backend

Create a PostgreSQL database named `expense_tracker` and give your database user permission to create tables in it. Create `backend/.env` with your own connection details and API key (do not commit `.env` or real API keys to Git).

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

The backend creates the expenses table on startup. Open the API docs to inspect the endpoints.

### Frontend

In a second terminal, run the following from the repository root.

```powershell
cd frontend
npm ci
npm run dev
```

Open the expense tracker. It connects to the backend on port 8000.
## Future Ideas

- Add user settings and a personal workspace.
- Support multi-user access with login and logout.
- Let users add, edit, and manage their own expense categories.
- Offer additional chart types alongside the donut chart.
- Make personal expenses accessible across devices through a mobile app or online access.
- Package the tracker as a reusable module or service for larger applications.

# Trade Clarity

A full-stack personal trading journal app. Log trades, track P&L, and understand your performance over time.

**Live demo:** [trading-journal-puce-psi.vercel.app](https://trading-journal-puce-psi.vercel.app)

---

## Tech Stack

**Backend**
- Python, FastAPI
- SQLAlchemy 2.0, Alembic (migrations)
- PostgreSQL (production), SQLite (local dev)
- JWT authentication (python-jose, passlib)

**Frontend**
- React 19, TypeScript
- Vite, React Router
- Vanilla CSS (no UI framework)

**Infrastructure**
- Backend + PostgreSQL hosted on Railway
- Frontend hosted on Vercel
- Monorepo structure with separate `backend/` and `frontend/` directories

---

## Features

- Register and log in with JWT-based authentication
- Log trades with symbol, side, quantity, entry/exit price, date, notes, and tags
- Computed P&L per trade (sign-aware for long and short positions)
- Stats bar showing total P&L, win rate, avg position size, and trade count
- Click any trade to view details, close it, edit notes, or delete it
- Protected routes — unauthenticated users cannot access trade data

---

## Running Locally

**Backend**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

Create `backend/.env` with:
```
SECRET_KEY=your-secret-key
DATABASE_URL=sqlite:///./trading_journal.db
```

Create `frontend/.env.local` with:
```
VITE_API_URL=http://localhost:8000
```

---

## Project Structure

```
trading-journal/
├── backend/
│   ├── app/
│   │   ├── api/routes/     # auth, trades, users
│   │   ├── core/           # config, security
│   │   ├── crud/           # database operations
│   │   ├── db/             # session, base
│   │   ├── models/         # SQLAlchemy models
│   │   └── schemas/        # Pydantic schemas
│   ├── alembic/            # database migrations
│   └── tests/              # pytest test suite
└── frontend/
    └── src/
        ├── api/            # fetch client
        ├── components/     # TradeModal, StatsBar
        ├── context/        # AuthContext
        ├── pages/          # Landing, Login, Trades
        └── types/          # TypeScript interfaces
```

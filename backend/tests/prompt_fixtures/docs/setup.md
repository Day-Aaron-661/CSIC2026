# Developer setup

## Running the backend tests

From the repository root, run `PYTHONPATH=backend python -m pytest -q backend/tests`.
Without `PYTHONPATH=backend` the run fails with `No module named 'app'`.

## Starting the backend

Run `uvicorn app.main:app --reload --port 8000` inside the `backend/` folder.

## Starting the frontend

Run `npm ci` once, then `npm run dev` inside `frontend/`. The dev server listens on port 5173.

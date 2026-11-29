# Configuration

## AI timeout

`CP2_AI_TIMEOUT` sets how many seconds the backend waits for an AI draft. The default is 30 seconds.
When the time runs out, the question is still saved with `ai_status="failed"`.

## Database file

`CP2_DB_PATH` selects the SQLite file. The default is `backend/data/cp2.sqlite3`.


PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS trips (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT,
    start_date TEXT,
    end_date TEXT,
    status TEXT NOT NULL DEFAULT 'active'
      CHECK(status IN ('active', 'completed')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trip_participants (
    id TEXT PRIMARY KEY,
    trip_id TEXT NOT NULL REFERENCES trips(id)
      ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(trip_id, id)
);

CREATE TABLE IF NOT EXISTS trip_expenses (
    id TEXT PRIMARY KEY,
    trip_id TEXT NOT NULL REFERENCES trips(id)
      ON DELETE CASCADE,
    paid_by TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    amount_paise INTEGER NOT NULL
      CHECK(amount_paise > 0),
    expense_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(trip_id, paid_by)
      REFERENCES trip_participants(trip_id, id)
);

CREATE TABLE IF NOT EXISTS trip_expense_shares (
    id TEXT PRIMARY KEY,
    expense_id TEXT NOT NULL REFERENCES trip_expenses(id)
      ON DELETE CASCADE,
    participant_id TEXT NOT NULL REFERENCES trip_participants(id),
    share_paise INTEGER NOT NULL CHECK(share_paise >= 0),
    UNIQUE(expense_id, participant_id)
);

CREATE INDEX IF NOT EXISTS idx_trip_expenses_trip
ON trip_expenses(trip_id);

CREATE INDEX IF NOT EXISTS idx_trip_shares_expense
ON trip_expense_shares(expense_id);

CREATE INDEX IF NOT EXISTS idx_trip_participants_trip
ON trip_participants(trip_id);

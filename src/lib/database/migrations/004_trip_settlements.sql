
-- Trip completion timestamp
ALTER TABLE trips ADD COLUMN completed_at TEXT;

-- Record actual payments between participants
CREATE TABLE IF NOT EXISTS trip_settlements (
    id TEXT PRIMARY KEY,
    trip_id TEXT NOT NULL REFERENCES trips(id),
    from_participant_id TEXT NOT NULL
      REFERENCES trip_participants(id),
    to_participant_id TEXT NOT NULL
      REFERENCES trip_participants(id),
    amount_paise INTEGER NOT NULL
      CHECK(amount_paise > 0),
    payment_date TEXT NOT NULL,
    payment_method TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK(from_participant_id != to_participant_id)
);

CREATE INDEX IF NOT EXISTS idx_trip_settlements_trip
ON trip_settlements(trip_id);

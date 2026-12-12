
INSERT OR IGNORE INTO trips (id, name, location, status)
VALUES (
  'trip-demo',
  'Current Trip',
  'Kodaikanal',
  'active'
);

INSERT OR IGNORE INTO trip_participants
(id, trip_id, name)
VALUES
('person-ansar', 'trip-demo', 'Ansar'),
('person-arun', 'trip-demo', 'Arun'),
('person-shahid', 'trip-demo', 'Shahid'),
('person-riyas', 'trip-demo', 'Riyas'),
('person-nihal', 'trip-demo', 'Nihal');

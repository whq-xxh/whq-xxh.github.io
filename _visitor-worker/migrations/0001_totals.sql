CREATE TABLE IF NOT EXISTS totals (
 kind TEXT NOT NULL,
 bucket TEXT NOT NULL,
 hits INTEGER NOT NULL CHECK(hits>0),
 PRIMARY KEY(kind,bucket)
);
CREATE INDEX IF NOT EXISTS popular ON totals(kind,hits DESC);

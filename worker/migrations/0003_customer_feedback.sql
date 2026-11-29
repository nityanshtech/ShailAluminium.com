CREATE TABLE IF NOT EXISTS customer_feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    message TEXT NOT NULL CHECK (length(message) BETWEEN 5 AND 1000),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS customer_feedback_status_created
    ON customer_feedback(status, created_at DESC);

CREATE TABLE IF NOT EXISTS feedback_rate_limits (
    ip_hash TEXT NOT NULL,
    window_start INTEGER NOT NULL,
    submissions INTEGER NOT NULL,
    PRIMARY KEY (ip_hash, window_start)
);

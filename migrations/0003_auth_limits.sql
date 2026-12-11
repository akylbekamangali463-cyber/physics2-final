CREATE TABLE auth_rate_limits (
 rate_key TEXT PRIMARY KEY,
 count INTEGER NOT NULL DEFAULT 0,
 expires INTEGER NOT NULL
);

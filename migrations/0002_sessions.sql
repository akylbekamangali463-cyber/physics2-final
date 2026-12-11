CREATE TABLE app_sessions (
 token_hash TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES app_accounts(id),
 expires INTEGER NOT NULL
);

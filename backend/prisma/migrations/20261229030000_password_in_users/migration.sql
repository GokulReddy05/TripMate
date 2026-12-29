-- The backend handles login itself, so users holds everything about an
-- account and no longer copies it from Supabase Auth
DROP TRIGGER sync_app_user ON auth.users;
DROP FUNCTION private.sync_auth_user();
DROP SCHEMA private;

ALTER TABLE "users"
  ADD COLUMN "password" TEXT,
  ADD COLUMN "google_id" TEXT;

-- Keep existing accounts, with their already hashed passwords
UPDATE "users"
SET "password" = old."encrypted_password"
FROM auth.users AS old
WHERE old."id" = "users"."id";

CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");

ALTER TABLE "users"
  ADD CONSTRAINT "users_login_check" CHECK ("password" IS NOT NULL OR "google_id" IS NOT NULL),
  -- Refuses a password that was not hashed with bcrypt
  ADD CONSTRAINT "users_password_check" CHECK ("password" ~ '^\$2[aby]\$[0-9]{2}\$.{53}$');

CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "sessions" FROM anon, authenticated;

COMMENT ON TABLE "users" IS 'One row per account. password is a bcrypt hash, never plain text.';
COMMENT ON TABLE "sessions" IS 'One row for each device a user is logged in on.';

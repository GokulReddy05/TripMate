-- The backend now handles login itself, so profiles becomes users
ALTER TABLE "profiles" RENAME TO "users";
ALTER TABLE "users" RENAME CONSTRAINT "profiles_pkey" TO "users_pkey";
ALTER TABLE "users" RENAME CONSTRAINT "profiles_time_format_check" TO "users_time_format_check";

ALTER TABLE "users"
  ADD COLUMN "email" TEXT,
  ADD COLUMN "password_hash" TEXT,
  ADD COLUMN "google_id" TEXT,
  ADD COLUMN "email_verified_at" TIMESTAMPTZ,
  ADD COLUMN "last_login_at" TIMESTAMPTZ;

-- Keep accounts that were created with Supabase Auth, including their
-- already hashed passwords
UPDATE "users"
SET "email" = lower(old."email"),
    "password_hash" = old."encrypted_password",
    "email_verified_at" = old."email_confirmed_at"
FROM auth.users AS old
WHERE old."id" = "users"."id";

ALTER TABLE "users" ALTER COLUMN "email" SET NOT NULL;

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");

ALTER TABLE "users" ADD CONSTRAINT "users_email_check" CHECK ("email" = lower("email"));
ALTER TABLE "users" ADD CONSTRAINT "users_login_check" CHECK ("password_hash" IS NOT NULL OR "google_id" IS NOT NULL);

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

-- Only the backend may use this table. users keeps the same protection it had
-- as profiles.
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "sessions" FROM anon, authenticated;

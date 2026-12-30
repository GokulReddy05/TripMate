-- More about the user, and how they like the app. Empty means not set, and for
-- currency and time zone that the app follows the user's device.
ALTER TABLE "users"
  ADD COLUMN "nationality" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "gender" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "passport_number" TEXT,
  ADD COLUMN "currency" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "time_zone" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "notify_trips" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "notify_documents" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "notify_to_dos" BOOLEAN NOT NULL DEFAULT true,
  -- A country code such as IN
  ADD CONSTRAINT "users_nationality_check" CHECK ("nationality" ~ '^([A-Z]{2})?$'),
  ADD CONSTRAINT "users_gender_check" CHECK ("gender" IN ('', 'Female', 'Male', 'Non-binary', 'Other')),
  -- Refuses a passport number that was not encrypted by the backend
  ADD CONSTRAINT "users_passport_number_check" CHECK ("passport_number" ~ '^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$'),
  ADD CONSTRAINT "users_currency_check" CHECK ("currency" ~ '^([A-Z]{3})?$'),
  ADD CONSTRAINT "users_time_zone_check" CHECK (char_length("time_zone") <= 64);

-- A table of its own, because most accounts don't have it
CREATE TABLE "two_factor" (
    "user_id" UUID NOT NULL,
    "secret" TEXT NOT NULL,
    -- Empty until the user has entered a first code
    "confirmed_at" TIMESTAMPTZ,
    -- The 30 seconds of the last used code, so no code works twice
    "last_step" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "two_factor_pkey" PRIMARY KEY ("user_id"),
    CONSTRAINT "two_factor_secret_check" CHECK ("secret" ~ '^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$')
);

ALTER TABLE "two_factor" ADD CONSTRAINT "two_factor_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- For logging in without the phone. A row goes when its code is used.
CREATE TABLE "recovery_codes" (
    "user_id" UUID NOT NULL,
    "code_hash" TEXT NOT NULL,

    CONSTRAINT "recovery_codes_pkey" PRIMARY KEY ("user_id", "code_hash")
);

ALTER TABLE "recovery_codes" ADD CONSTRAINT "recovery_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "two_factor"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "two_factor" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "recovery_codes" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "two_factor", "recovery_codes" FROM anon, authenticated;

COMMENT ON COLUMN "users"."passport_number" IS 'Encrypted by the backend, never plain text.';
COMMENT ON TABLE "two_factor" IS 'The authenticator app of a user. The secret is encrypted.';
COMMENT ON TABLE "recovery_codes" IS 'Hashes of the codes for logging in without the phone.';

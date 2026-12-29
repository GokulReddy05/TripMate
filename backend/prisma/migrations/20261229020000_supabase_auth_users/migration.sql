-- Supabase Auth handles login again. It stores the hashed password, Google
-- identity and sessions, so the app's own copies go.
DROP TABLE "sessions";

ALTER TABLE "users" DROP CONSTRAINT "users_login_check";
ALTER TABLE "users"
  DROP COLUMN "password_hash",
  DROP COLUMN "google_id",
  ADD COLUMN "avatar_url" TEXT,
  ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP;

-- Saved places get their own table instead of a list inside users
CREATE TABLE "saved_places" (
    "user_id" UUID NOT NULL,
    "place_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_places_pkey" PRIMARY KEY ("user_id", "place_id")
);

ALTER TABLE "saved_places" ADD CONSTRAINT "saved_places_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "saved_places" ("user_id", "place_id")
SELECT DISTINCT "id", unnest("favorites") FROM "users";

ALTER TABLE "users" DROP COLUMN "favorites";

-- Rules the database enforces even if the app has a bug
ALTER TABLE "users"
  ADD CONSTRAINT "users_name_check" CHECK (char_length("name") BETWEEN 1 AND 40),
  ADD CONSTRAINT "users_avatar_url_check" CHECK ("avatar_url" LIKE 'https://%'),
  ADD CONSTRAINT "users_travel_type_check" CHECK ("travel_type" IN ('Solo', 'Couple', 'Friends', 'Family'));
ALTER TABLE "trips"
  ADD CONSTRAINT "trips_travel_type_check" CHECK ("travel_type" IN ('Solo', 'Couple', 'Friends', 'Family')),
  ADD CONSTRAINT "trips_location_check" CHECK (("longitude" IS NULL) = ("latitude" IS NULL));
ALTER TABLE "activities"
  ADD CONSTRAINT "activities_category_check" CHECK ("category" IN ('Activity', 'Cafe', 'Food', 'Shopping', 'Transport', 'Other')),
  ADD CONSTRAINT "activities_time_check" CHECK ("time" ~ '^(([01][0-9]|2[0-3]):[0-5][0-9])?$');

ALTER TABLE "saved_places" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "saved_places" FROM anon, authenticated;

-- Keeps users in step with auth.users. It is in a private schema because it
-- runs with extra rights and must not be reachable through the public API.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;

CREATE FUNCTION private.sync_auth_user() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.users WHERE id = OLD.id;
    RETURN OLD;
  END IF;

  IF NEW.email IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.users AS u
    (id, name, email, avatar_url, email_verified_at, last_login_at)
  VALUES (
    NEW.id,
    left(coalesce(
      nullif(btrim(NEW.raw_user_meta_data ->> 'name'), ''),
      nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      split_part(NEW.email, '@', 1)
    ), 40),
    lower(NEW.email),
    substring(NEW.raw_user_meta_data ->> 'avatar_url' FROM '^https://.*$'),
    NEW.email_confirmed_at,
    NEW.last_sign_in_at
  )
  -- The name is left alone, because the user may have changed it in the app
  ON CONFLICT (id) DO UPDATE SET
    email = excluded.email,
    avatar_url = coalesce(u.avatar_url, excluded.avatar_url),
    email_verified_at = excluded.email_verified_at,
    last_login_at = excluded.last_login_at,
    updated_at = CASE
      WHEN u.email = excluded.email THEN u.updated_at
      ELSE now()
    END;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.sync_auth_user() FROM PUBLIC;

CREATE TRIGGER sync_app_user
AFTER INSERT OR DELETE OR UPDATE OF email, email_confirmed_at, last_sign_in_at, raw_user_meta_data
ON auth.users
FOR EACH ROW EXECUTE FUNCTION private.sync_auth_user();

COMMENT ON TABLE "users" IS 'One row per account. The hashed password is in auth.users, under the same id.';
COMMENT ON TABLE "saved_places" IS 'Destinations each user has saved.';
COMMENT ON TABLE "trips" IS 'Trips, each owned by one user.';
COMMENT ON TABLE "days" IS 'The dates of a trip that have a plan.';
COMMENT ON TABLE "activities" IS 'Things to do on one day of a trip.';

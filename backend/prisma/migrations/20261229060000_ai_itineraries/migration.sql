-- What the AI suggested for a trip, as it was after our checks
CREATE TABLE "ai_itineraries" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "place_name" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT '',
    "travel_type" TEXT NOT NULL,
    "wishes" TEXT NOT NULL DEFAULT '',
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "days" JSONB NOT NULL,
    "model" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_itineraries_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ai_itineraries_dates_check" CHECK ("end_date" >= "start_date"),
    CONSTRAINT "ai_itineraries_travel_type_check" CHECK ("travel_type" IN ('Solo', 'Couple', 'Friends', 'Family')),
    CONSTRAINT "ai_itineraries_days_check" CHECK (jsonb_typeof("days") = 'array')
);

CREATE INDEX "ai_itineraries_user_id_created_at_idx" ON "ai_itineraries"("user_id", "created_at");

ALTER TABLE "ai_itineraries" ADD CONSTRAINT "ai_itineraries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ai_itineraries" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "ai_itineraries" FROM anon, authenticated;

-- Which AI answer an activity came from. Empty for the user's own activities.
ALTER TABLE "activities" ADD COLUMN "ai_itinerary_id" UUID;

CREATE INDEX "activities_ai_itinerary_id_idx" ON "activities"("ai_itinerary_id");

ALTER TABLE "activities" ADD CONSTRAINT "activities_ai_itinerary_id_fkey" FOREIGN KEY ("ai_itinerary_id") REFERENCES "ai_itineraries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMENT ON TABLE "ai_itineraries" IS 'What the AI suggested for a trip, as it was after our checks.';

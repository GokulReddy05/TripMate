-- What to do before a trip and what to take, from the user or from the AI
CREATE TABLE "trip_notes" (
    "id" UUID NOT NULL,
    "trip_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "is_done" BOOLEAN NOT NULL DEFAULT false,
    "is_from_ai" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trip_notes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "trip_notes_kind_check" CHECK ("kind" IN ('todo', 'take')),
    CONSTRAINT "trip_notes_text_check" CHECK (char_length("text") BETWEEN 1 AND 300)
);

CREATE INDEX "trip_notes_trip_id_created_at_idx" ON "trip_notes"("trip_id", "created_at");

ALTER TABLE "trip_notes" ADD CONSTRAINT "trip_notes_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "trip_notes" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "trip_notes" FROM anon, authenticated;

COMMENT ON TABLE "trip_notes" IS 'What to do before a trip and what to take.';

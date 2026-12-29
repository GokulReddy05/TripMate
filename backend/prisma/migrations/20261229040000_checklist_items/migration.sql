-- What to get ready before a trip
CREATE TABLE "checklist_items" (
    "id" UUID NOT NULL,
    "trip_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "is_done" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL,

    CONSTRAINT "checklist_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "checklist_items_label_check" CHECK (char_length("label") BETWEEN 1 AND 60)
);

CREATE INDEX "checklist_items_trip_id_position_idx" ON "checklist_items"("trip_id", "position");

ALTER TABLE "checklist_items" ADD CONSTRAINT "checklist_items_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "checklist_items" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "checklist_items" FROM anon, authenticated;

COMMENT ON TABLE "checklist_items" IS 'What to get ready before a trip.';

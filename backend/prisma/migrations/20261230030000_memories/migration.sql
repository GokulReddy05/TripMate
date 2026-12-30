-- Photos of a trip. The files are in a private storage bucket, and this table
-- only knows where.
CREATE TABLE "memories" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "trip_id" UUID NOT NULL,
    "file_path" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "caption" TEXT NOT NULL DEFAULT '',
    "taken_on" DATE NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "memories_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "memories_size_check" CHECK ("size_bytes" BETWEEN 1 AND 2097152),
    CONSTRAINT "memories_dimensions_check" CHECK ("width" BETWEEN 1 AND 10000 AND "height" BETWEEN 1 AND 10000),
    CONSTRAINT "memories_caption_check" CHECK (char_length("caption") <= 300),
    -- A place on the map needs both, or neither
    CONSTRAINT "memories_place_check" CHECK (("latitude" IS NULL) = ("longitude" IS NULL)),
    CONSTRAINT "memories_latitude_check" CHECK ("latitude" BETWEEN -90 AND 90),
    CONSTRAINT "memories_longitude_check" CHECK ("longitude" BETWEEN -180 AND 180)
);

CREATE UNIQUE INDEX "memories_file_path_key" ON "memories"("file_path");
-- For all photos of a user, and for those of one trip
CREATE INDEX "memories_user_id_taken_on_idx" ON "memories"("user_id", "taken_on");
CREATE INDEX "memories_trip_id_taken_on_idx" ON "memories"("trip_id", "taken_on");

ALTER TABLE "memories" ADD CONSTRAINT "memories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Not a cascade: a trip can only go after its photos are gone, so no file is
-- ever left behind without an owner
ALTER TABLE "memories" ADD CONSTRAINT "memories_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "trips"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

ALTER TABLE "memories" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "memories" FROM anon, authenticated;

COMMENT ON TABLE "memories" IS 'Trip photos. The files are in a private storage bucket.';

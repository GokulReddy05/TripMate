-- Passports, visas, tickets and bookings. The files are in a private storage
-- bucket, and this table only knows where.
CREATE TABLE "documents" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "trip_id" UUID,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "expires_on" DATE,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "documents_type_check" CHECK ("type" IN ('passport', 'visa', 'ticket', 'hotel', 'insurance', 'other')),
    -- Passports and visas are for every trip, everything else is for one
    CONSTRAINT "documents_trip_check" CHECK (("type" IN ('passport', 'visa')) = ("trip_id" IS NULL)),
    CONSTRAINT "documents_name_check" CHECK (char_length("name") BETWEEN 1 AND 100),
    CONSTRAINT "documents_mime_type_check" CHECK ("mime_type" IN ('application/pdf', 'image/jpeg', 'image/png')),
    CONSTRAINT "documents_size_check" CHECK ("size_bytes" BETWEEN 1 AND 10485760)
);

CREATE UNIQUE INDEX "documents_file_path_key" ON "documents"("file_path");
CREATE INDEX "documents_user_id_created_at_idx" ON "documents"("user_id", "created_at");
CREATE INDEX "documents_trip_id_idx" ON "documents"("trip_id");

ALTER TABLE "documents" ADD CONSTRAINT "documents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Not a cascade: a trip can only go after its files are gone, so no file is
-- ever left behind without an owner
ALTER TABLE "documents" ADD CONSTRAINT "documents_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "trips"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

ALTER TABLE "documents" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "documents" FROM anon, authenticated;

COMMENT ON TABLE "documents" IS 'Travel documents. The files are in a private storage bucket.';

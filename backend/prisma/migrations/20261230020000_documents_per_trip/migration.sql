-- Every document belongs to one trip, also passports and visas
ALTER TABLE "documents" DROP CONSTRAINT "documents_trip_check";
ALTER TABLE "documents" ALTER COLUMN "trip_id" SET NOT NULL;

-- Documents are always listed for one trip, oldest first
DROP INDEX "documents_trip_id_idx";
CREATE INDEX "documents_trip_id_created_at_idx" ON "documents"("trip_id", "created_at");

-- A document or photo must belong to the owner of its trip. The database now
-- checks both columns together, so this holds even if the app has a bug.
CREATE UNIQUE INDEX "trips_id_user_id_key" ON "trips"("id", "user_id");

ALTER TABLE "documents"
  DROP CONSTRAINT "documents_trip_id_fkey",
  ADD CONSTRAINT "documents_trip_id_user_id_fkey" FOREIGN KEY ("trip_id", "user_id") REFERENCES "trips"("id", "user_id") ON DELETE NO ACTION ON UPDATE CASCADE;

ALTER TABLE "memories"
  DROP CONSTRAINT "memories_trip_id_fkey",
  ADD CONSTRAINT "memories_trip_id_user_id_fkey" FOREIGN KEY ("trip_id", "user_id") REFERENCES "trips"("id", "user_id") ON DELETE NO ACTION ON UPDATE CASCADE;

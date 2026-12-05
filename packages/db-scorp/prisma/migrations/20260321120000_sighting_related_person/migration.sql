ALTER TABLE "Sighting" ADD COLUMN IF NOT EXISTS "relatedPersonId" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Sighting_relatedPersonId_fkey'
  ) THEN
    ALTER TABLE "Sighting"
      ADD CONSTRAINT "Sighting_relatedPersonId_fkey"
      FOREIGN KEY ("relatedPersonId") REFERENCES "LedgerPerson"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE "Rental" (
  "id" UUID NOT NULL PRIMARY KEY,
  "movieId" UUID NOT NULL REFERENCES "Movie"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  CONSTRAINT "Rental_dates_check" CHECK (("startsAt" IS NULL AND "endsAt" IS NULL) OR ("startsAt" IS NOT NULL AND "endsAt" IS NOT NULL AND "endsAt" > "startsAt"))
);
INSERT INTO "Rental" ("id", "movieId", "userId", "startsAt", "endsAt")
SELECT "id", "movieId", "userId", "startsAt", "endsAt" FROM "Payment";
ALTER TABLE "Payment" ADD COLUMN "rentalId" UUID;
UPDATE "Payment" SET "rentalId" = "id";
ALTER TABLE "Payment" ALTER COLUMN "rentalId" SET NOT NULL;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_rentalId_fkey" FOREIGN KEY ("rentalId") REFERENCES "Rental"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_dates_check";
ALTER TABLE "Payment" DROP COLUMN "movieId", DROP COLUMN "userId", DROP COLUMN "startsAt", DROP COLUMN "endsAt";
ALTER TABLE "Movie" DROP COLUMN "totalCopies";
CREATE INDEX "Rental_userId_movieId_idx" ON "Rental"("userId", "movieId");
CREATE INDEX "Payment_rentalId_createdAt_id_idx" ON "Payment"("rentalId", "createdAt", "id");

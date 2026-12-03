CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED');

CREATE TABLE "Movie" (
  "id" UUID NOT NULL PRIMARY KEY,
  "title" TEXT NOT NULL,
  "priceCents" INTEGER NOT NULL CHECK ("priceCents" > 0),
  "totalCopies" INTEGER NOT NULL CHECK ("totalCopies" > 0)
);

CREATE TABLE "Payment" (
  "id" UUID NOT NULL PRIMARY KEY,
  "movieId" UUID NOT NULL REFERENCES "Movie"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "amountCents" INTEGER NOT NULL CHECK ("amountCents" > 0),
  "status" "PaymentStatus" NOT NULL,
  "gatewayTradeNo" TEXT,
  "checkoutUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  CONSTRAINT "Payment_dates_check" CHECK (
    ("status" = 'PAID' AND "startsAt" IS NOT NULL AND "endsAt" IS NOT NULL AND "endsAt" > "startsAt") OR
    ("status" <> 'PAID' AND "startsAt" IS NULL AND "endsAt" IS NULL)
  ),
  CONSTRAINT "Payment_failed_checkout_check" CHECK ("status" <> 'FAILED' OR "checkoutUrl" IS NULL)
);

CREATE UNIQUE INDEX "Payment_gatewayTradeNo_key" ON "Payment"("gatewayTradeNo");
CREATE INDEX "Payment_movieId_status_endsAt_idx" ON "Payment"("movieId", "status", "endsAt");
CREATE INDEX "Payment_userId_createdAt_id_idx" ON "Payment"("userId", "createdAt", "id");

INSERT INTO "Movie" ("id", "title", "priceCents", "totalCopies") VALUES
  ('00000000-0000-4000-8000-000000000001', 'Maré Alta', 1200, 2),
  ('00000000-0000-4000-8000-000000000002', 'Horizonte', 1500, 1);

ALTER TABLE "Payment" ADD COLUMN "pixCode" TEXT;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_failed_pix_check" CHECK ("status" <> 'FAILED' OR "pixCode" IS NULL);

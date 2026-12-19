BEGIN;
ALTER TABLE "Quotation" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1 CHECK ("version" > 0);
ALTER TABLE "QuotationItem" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1 CHECK ("version" > 0);
ALTER TABLE "Booking" ADD COLUMN "quotation_version" INTEGER NOT NULL DEFAULT 1 CHECK ("quotation_version" > 0);
ALTER TABLE "Payment"
  ADD COLUMN "quotation_id" UUID REFERENCES "Quotation"("quotation_id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD COLUMN "quotation_version" INTEGER;

-- A failed attempt may have been followed by a switch to another Backer.
-- Its original quotation cannot be inferred from the current booking.
UPDATE "Payment" AS p SET "quotation_id" = b."quotation_id", "quotation_version" = 1
FROM "Booking" AS b WHERE b."booking_id" = p."booking_id" AND p."status" <> 'Failed';

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_version_pair" CHECK (
  ("status" = 'Failed' AND "quotation_id" IS NULL AND "quotation_version" IS NULL)
  OR ("quotation_id" IS NOT NULL AND "quotation_version" IS NOT NULL AND "quotation_version" > 0)
);
COMMIT;

-- UC-08 / T06: leave unknown values NULL for existing and archived pets.
-- Birth dates are calendar dates. The API validates "today" in Asia/Ho_Chi_Minh.
BEGIN;

ALTER TABLE "Pet"
  ADD COLUMN "sex" VARCHAR(6),
  ADD COLUMN "birthdate" DATE,
  ADD COLUMN "clinic" VARCHAR(160),
  ADD COLUMN "health" TEXT,
  ADD COLUMN "behavior" TEXT,
  ADD CONSTRAINT "Pet_sex_check" CHECK ("sex" IN ('Male', 'Female')),
  ADD CONSTRAINT "Pet_health_length_check" CHECK (char_length("health") <= 1000),
  ADD CONSTRAINT "Pet_behavior_length_check" CHECK (char_length("behavior") <= 1000);

COMMIT;

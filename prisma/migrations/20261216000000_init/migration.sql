-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "User" (
    "user_id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "display_name" VARCHAR(120) NOT NULL,
    "auth_ref" VARCHAR(128) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "AuthCredential" (
    "auth_ref" VARCHAR(128) NOT NULL,
    "password_hash" VARCHAR(100) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "AuthCredential_pkey" PRIMARY KEY ("auth_ref")
);

-- CreateTable
CREATE TABLE "BackerProfile" (
    "user_id" UUID NOT NULL,
    "bio" TEXT,
    "verification_label" VARCHAR(40),

    CONSTRAINT "BackerProfile_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "Pet" (
    "pet_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "species" VARCHAR(40) NOT NULL,
    "breed" VARCHAR(80),
    "weight_band" VARCHAR(40),
    "archived_at" TIMESTAMPTZ(6),

    CONSTRAINT "Pet_pkey" PRIMARY KEY ("pet_id")
);

-- CreateTable
CREATE TABLE "PetMedia" (
    "pet_media_id" UUID NOT NULL,
    "pet_id" UUID NOT NULL,
    "object_ref" VARCHAR(255) NOT NULL,
    "media_type" VARCHAR(60) NOT NULL,
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PetMedia_pkey" PRIMARY KEY ("pet_media_id")
);

-- CreateTable
CREATE TABLE "ServiceCategory" (
    "category_id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,

    CONSTRAINT "ServiceCategory_pkey" PRIMARY KEY ("category_id")
);

-- CreateTable
CREATE TABLE "ServiceListing" (
    "listing_id" UUID NOT NULL,
    "backer_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "public_location" VARCHAR(160) NOT NULL,
    "capacity" SMALLINT,
    "display_status" VARCHAR(40) NOT NULL,

    CONSTRAINT "ServiceListing_pkey" PRIMARY KEY ("listing_id")
);

-- CreateTable
CREATE TABLE "ListingPetPolicy" (
    "policy_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "species" VARCHAR(40) NOT NULL,
    "weight_band" VARCHAR(40),

    CONSTRAINT "ListingPetPolicy_pkey" PRIMARY KEY ("policy_id")
);

-- CreateTable
CREATE TABLE "ListingCarePolicy" (
    "listing_id" UUID NOT NULL,
    "supervision" VARCHAR(120),
    "sleeping_arrangement" VARCHAR(120),
    "toilet_breaks" VARCHAR(80),
    "walks" VARCHAR(80),
    "housing_type" VARCHAR(80),
    "outdoor_space" VARCHAR(80),
    "emergency_transport" BOOLEAN,

    CONSTRAINT "ListingCarePolicy_pkey" PRIMARY KEY ("listing_id")
);

-- CreateTable
CREATE TABLE "ListingMedia" (
    "listing_media_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "object_ref" VARCHAR(255) NOT NULL,
    "media_type" VARCHAR(60) NOT NULL,
    "sort_order" SMALLINT NOT NULL,

    CONSTRAINT "ListingMedia_pkey" PRIMARY KEY ("listing_media_id")
);

-- CreateTable
CREATE TABLE "ListingRate" (
    "rate_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "rate_label" VARCHAR(80) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "unit" VARCHAR(30) NOT NULL,
    "description" TEXT,

    CONSTRAINT "ListingRate_pkey" PRIMARY KEY ("rate_id")
);

-- CreateTable
CREATE TABLE "InstantBookingSetting" (
    "listing_id" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "minimum_notice_minutes" INTEGER,
    "amount" DECIMAL(12,2),
    "currency" CHAR(3),

    CONSTRAINT "InstantBookingSetting_pkey" PRIMARY KEY ("listing_id")
);

-- CreateTable
CREATE TABLE "InstantAvailability" (
    "availability_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "InstantAvailability_pkey" PRIMARY KEY ("availability_id")
);

-- CreateTable
CREATE TABLE "ServiceRequest" (
    "request_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "target_listing_id" UUID,
    "service_location" VARCHAR(160),
    "starts_at" TIMESTAMPTZ(6),
    "ends_at" TIMESTAMPTZ(6),
    "pickup_required" BOOLEAN,
    "notes" TEXT,
    "status" VARCHAR(24) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submitted_at" TIMESTAMPTZ(6),

    CONSTRAINT "ServiceRequest_pkey" PRIMARY KEY ("request_id")
);

-- CreateTable
CREATE TABLE "RequestPet" (
    "request_id" UUID NOT NULL,
    "pet_id" UUID NOT NULL,

    CONSTRAINT "RequestPet_pkey" PRIMARY KEY ("request_id","pet_id")
);

-- CreateTable
CREATE TABLE "Quotation" (
    "quotation_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "status" VARCHAR(24) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMPTZ(6),

    CONSTRAINT "Quotation_pkey" PRIMARY KEY ("quotation_id")
);

-- CreateTable
CREATE TABLE "QuotationItem" (
    "quote_item_id" UUID NOT NULL,
    "quotation_id" UUID NOT NULL,
    "item_type" VARCHAR(80) NOT NULL,
    "unit" VARCHAR(30),
    "quantity" DECIMAL(8,2) NOT NULL,
    "unit_amount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "QuotationItem_pkey" PRIMARY KEY ("quote_item_id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "booking_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "quotation_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "agreed_amount" DECIMAL(12,2) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" VARCHAR(24) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmed_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "cancellation_reason" TEXT,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("booking_id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "payment_id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "attempt_key" VARCHAR(128) NOT NULL,
    "external_ref" VARCHAR(128),
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" VARCHAR(24) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(6),

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("payment_id")
);

-- CreateTable
CREATE TABLE "Favorite" (
    "user_id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Favorite_pkey" PRIMARY KEY ("user_id","listing_id")
);

-- CreateTable
CREATE TABLE "Conversation" (
    "conversation_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "backer_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("conversation_id")
);

-- CreateTable
CREATE TABLE "Message" (
    "message_id" UUID NOT NULL,
    "conversation_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "sent_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("message_id")
);

-- CreateTable
CREATE TABLE "Review" (
    "review_id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "rating" SMALLINT NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("review_id")
);

-- CreateTable
CREATE TABLE "CareUpdate" (
    "care_update_id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "media_ref" VARCHAR(255),
    "recorded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareUpdate_pkey" PRIMARY KEY ("care_update_id")
);

-- CreateTable
CREATE TABLE "SupportEnquiry" (
    "enquiry_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "enquiry_type" VARCHAR(50) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "message" TEXT NOT NULL,
    "attachment_ref" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "booking_id" UUID,

    CONSTRAINT "SupportEnquiry_pkey" PRIMARY KEY ("enquiry_id")
);

-- CreateTable
CREATE TABLE "JobDecline" (
    "request_id" UUID NOT NULL,
    "backer_id" UUID NOT NULL,
    "declined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobDecline_pkey" PRIMARY KEY ("request_id","backer_id")
);

-- CreateTable
CREATE TABLE "MediaObject" (
    "media_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "mime_type" VARCHAR(60) NOT NULL,
    "bytes" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaObject_pkey" PRIMARY KEY ("media_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_auth_ref_key" ON "User"("auth_ref");

-- CreateIndex
CREATE INDEX "Pet_owner_id_idx" ON "Pet"("owner_id");

-- CreateIndex
CREATE INDEX "PetMedia_pet_id_idx" ON "PetMedia"("pet_id");

-- CreateIndex
CREATE INDEX "PetMedia_object_ref_idx" ON "PetMedia"("object_ref");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceCategory_name_key" ON "ServiceCategory"("name");

-- CreateIndex
CREATE INDEX "ServiceListing_category_id_display_status_idx" ON "ServiceListing"("category_id", "display_status");

-- CreateIndex
CREATE INDEX "ServiceListing_backer_id_idx" ON "ServiceListing"("backer_id");

-- CreateIndex
CREATE INDEX "ListingPetPolicy_listing_id_idx" ON "ListingPetPolicy"("listing_id");

-- CreateIndex
CREATE INDEX "ListingMedia_object_ref_idx" ON "ListingMedia"("object_ref");

-- CreateIndex
CREATE UNIQUE INDEX "ListingMedia_listing_id_sort_order_key" ON "ListingMedia"("listing_id", "sort_order");

-- CreateIndex
CREATE INDEX "ListingRate_listing_id_idx" ON "ListingRate"("listing_id");

-- CreateIndex
CREATE INDEX "InstantAvailability_listing_id_idx" ON "InstantAvailability"("listing_id");

-- CreateIndex
CREATE INDEX "ServiceRequest_owner_id_status_idx" ON "ServiceRequest"("owner_id", "status");

-- CreateIndex
CREATE INDEX "ServiceRequest_category_id_status_idx" ON "ServiceRequest"("category_id", "status");

-- CreateIndex
CREATE INDEX "RequestPet_pet_id_idx" ON "RequestPet"("pet_id");

-- CreateIndex
CREATE INDEX "Quotation_request_id_idx" ON "Quotation"("request_id");

-- CreateIndex
CREATE INDEX "Quotation_listing_id_idx" ON "Quotation"("listing_id");

-- CreateIndex
CREATE INDEX "QuotationItem_quotation_id_idx" ON "QuotationItem"("quotation_id");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_request_id_key" ON "Booking"("request_id");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_quotation_id_key" ON "Booking"("quotation_id");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_attempt_key_key" ON "Payment"("attempt_key");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_external_ref_key" ON "Payment"("external_ref");

-- CreateIndex
CREATE INDEX "Payment_booking_id_idx" ON "Payment"("booking_id");

-- CreateIndex
CREATE INDEX "Conversation_backer_id_idx" ON "Conversation"("backer_id");

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_request_id_backer_id_key" ON "Conversation"("request_id", "backer_id");

-- CreateIndex
CREATE INDEX "Message_conversation_id_sent_at_idx" ON "Message"("conversation_id", "sent_at");

-- CreateIndex
CREATE UNIQUE INDEX "Review_booking_id_key" ON "Review"("booking_id");

-- CreateIndex
CREATE INDEX "CareUpdate_booking_id_idx" ON "CareUpdate"("booking_id");

-- CreateIndex
CREATE INDEX "CareUpdate_media_ref_idx" ON "CareUpdate"("media_ref");

-- CreateIndex
CREATE INDEX "SupportEnquiry_user_id_idx" ON "SupportEnquiry"("user_id");

-- CreateIndex
CREATE INDEX "SupportEnquiry_booking_id_idx" ON "SupportEnquiry"("booking_id");

-- CreateIndex
CREATE INDEX "MediaObject_owner_id_idx" ON "MediaObject"("owner_id");

-- AddForeignKey
ALTER TABLE "AuthCredential" ADD CONSTRAINT "AuthCredential_auth_ref_fkey" FOREIGN KEY ("auth_ref") REFERENCES "User"("auth_ref") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BackerProfile" ADD CONSTRAINT "BackerProfile_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pet" ADD CONSTRAINT "Pet_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PetMedia" ADD CONSTRAINT "PetMedia_pet_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "Pet"("pet_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceListing" ADD CONSTRAINT "ServiceListing_backer_id_fkey" FOREIGN KEY ("backer_id") REFERENCES "BackerProfile"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceListing" ADD CONSTRAINT "ServiceListing_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "ServiceCategory"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingPetPolicy" ADD CONSTRAINT "ListingPetPolicy_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "ServiceListing"("listing_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingCarePolicy" ADD CONSTRAINT "ListingCarePolicy_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "ServiceListing"("listing_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingMedia" ADD CONSTRAINT "ListingMedia_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "ServiceListing"("listing_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingRate" ADD CONSTRAINT "ListingRate_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "ServiceListing"("listing_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstantBookingSetting" ADD CONSTRAINT "InstantBookingSetting_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "ServiceListing"("listing_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstantAvailability" ADD CONSTRAINT "InstantAvailability_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "InstantBookingSetting"("listing_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "ServiceCategory"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_target_listing_id_fkey" FOREIGN KEY ("target_listing_id") REFERENCES "ServiceListing"("listing_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RequestPet" ADD CONSTRAINT "RequestPet_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "ServiceRequest"("request_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RequestPet" ADD CONSTRAINT "RequestPet_pet_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "Pet"("pet_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "ServiceRequest"("request_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "ServiceListing"("listing_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuotationItem" ADD CONSTRAINT "QuotationItem_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "Quotation"("quotation_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "ServiceRequest"("request_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "Quotation"("quotation_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "Booking"("booking_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "ServiceListing"("listing_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "ServiceRequest"("request_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_backer_id_fkey" FOREIGN KEY ("backer_id") REFERENCES "BackerProfile"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "Conversation"("conversation_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "Booking"("booking_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareUpdate" ADD CONSTRAINT "CareUpdate_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "Booking"("booking_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportEnquiry" ADD CONSTRAINT "SupportEnquiry_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportEnquiry" ADD CONSTRAINT "SupportEnquiry_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "Booking"("booking_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobDecline" ADD CONSTRAINT "JobDecline_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "ServiceRequest"("request_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobDecline" ADD CONSTRAINT "JobDecline_backer_id_fkey" FOREIGN KEY ("backer_id") REFERENCES "BackerProfile"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaObject" ADD CONSTRAINT "MediaObject_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "User"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ─────────────────────────────────────────────────────────────────────────────
-- Constraints from the report that Prisma's schema language cannot express.
-- ─────────────────────────────────────────────────────────────────────────────

-- Table 3.6-1: unique normalised email
ALTER TABLE "User" ADD CONSTRAINT "User_email_normalised" CHECK ("email" = lower(btrim("email")));

-- Table 3.6-2
ALTER TABLE "ServiceListing"
  ADD CONSTRAINT "ServiceListing_capacity_positive" CHECK ("capacity" IS NULL OR "capacity" > 0),
  ADD CONSTRAINT "ServiceListing_status_vocabulary" CHECK ("display_status" IN ('Listed','Paused','Hidden','Closed'));
CREATE UNIQUE INDEX "ListingPetPolicy_distinct_species_band"
  ON "ListingPetPolicy" ("listing_id", "species", (COALESCE("weight_band", '')));
ALTER TABLE "ListingMedia" ADD CONSTRAINT "ListingMedia_sort_order_nonnegative" CHECK ("sort_order" >= 0);
ALTER TABLE "ListingRate" ADD CONSTRAINT "ListingRate_amount_nonnegative" CHECK ("amount" >= 0);
ALTER TABLE "InstantBookingSetting"
  ADD CONSTRAINT "InstantBookingSetting_notice_nonnegative" CHECK ("minimum_notice_minutes" IS NULL OR "minimum_notice_minutes" >= 0),
  ADD CONSTRAINT "InstantBookingSetting_amount_with_currency" CHECK (("amount" IS NULL) = ("currency" IS NULL)),
  ADD CONSTRAINT "InstantBookingSetting_amount_nonnegative" CHECK ("amount" IS NULL OR "amount" >= 0);
ALTER TABLE "InstantAvailability" ADD CONSTRAINT "InstantAvailability_time_order" CHECK ("starts_at" < "ends_at");

-- Table 3.6-3, rules R-01 to R-05
ALTER TABLE "ServiceRequest"
  ADD CONSTRAINT "ServiceRequest_status_vocabulary" CHECK ("status" IN ('Draft','Submitted','Hired','Cancelled')),
  ADD CONSTRAINT "ServiceRequest_complete_when_submitted" CHECK (
    "status" = 'Draft' OR (
      "service_location" IS NOT NULL AND btrim("service_location") <> ''
      AND "starts_at" IS NOT NULL AND "ends_at" IS NOT NULL AND "starts_at" < "ends_at"
      AND "pickup_required" IS NOT NULL AND "submitted_at" IS NOT NULL
    )
  );
ALTER TABLE "Quotation"
  ADD CONSTRAINT "Quotation_status_vocabulary" CHECK ("status" IN ('Draft','Sent','Accepted')),
  ADD CONSTRAINT "Quotation_sent_at_when_sent" CHECK ("status" = 'Draft' OR "sent_at" IS NOT NULL);
ALTER TABLE "QuotationItem"
  ADD CONSTRAINT "QuotationItem_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "QuotationItem_amount_nonnegative" CHECK ("unit_amount" >= 0);
ALTER TABLE "Booking"
  ADD CONSTRAINT "Booking_status_vocabulary" CHECK ("status" IN ('PendingPayment','Confirmed','Completed','Closed','Cancelled')),
  ADD CONSTRAINT "Booking_time_order" CHECK ("starts_at" < "ends_at"),
  ADD CONSTRAINT "Booking_amount_nonnegative" CHECK ("agreed_amount" >= 0),
  ADD CONSTRAINT "Booking_confirmed_at_when_confirmed" CHECK ("status" NOT IN ('Confirmed','Completed','Closed') OR "confirmed_at" IS NOT NULL),
  ADD CONSTRAINT "Booking_completed_at_when_completed" CHECK ("status" NOT IN ('Completed','Closed') OR "completed_at" IS NOT NULL),
  ADD CONSTRAINT "Booking_cancelled_at_when_cancelled" CHECK (("status" = 'Cancelled') = ("cancelled_at" IS NOT NULL));
ALTER TABLE "Payment"
  ADD CONSTRAINT "Payment_status_vocabulary" CHECK ("status" IN ('Pending','Succeeded','Failed')),
  ADD CONSTRAINT "Payment_resolved_at_when_resolved" CHECK (("status" = 'Pending') = ("resolved_at" IS NULL));
-- R-04: no second successful full payment, and no new attempt while one is unresolved
CREATE UNIQUE INDEX "Payment_one_success_per_booking" ON "Payment" ("booking_id") WHERE "status" = 'Succeeded';
CREATE UNIQUE INDEX "Payment_one_unresolved_per_booking" ON "Payment" ("booking_id") WHERE "status" = 'Pending';

-- Table 3.6-4
ALTER TABLE "Message" ADD CONSTRAINT "Message_body_not_blank" CHECK (btrim("body") <> '');
ALTER TABLE "Review" ADD CONSTRAINT "Review_rating_range" CHECK ("rating" BETWEEN 1 AND 5);

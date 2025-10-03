-- One-off script to clear legacy billing data before applying the grade-based plans migration.
-- Run in a development environment only.

BEGIN;

DELETE FROM "public"."InvoiceItem";
DELETE FROM "public"."Invoice";
DELETE FROM "public"."Payment";
DELETE FROM "public"."PaymentMethod";
DELETE FROM "public"."Subscription";
DELETE FROM "public"."SubscriptionPlan";

COMMIT;

-- Normalize phone and email values so a contact cannot be attached to multiple customers.
ALTER TABLE "CustomerContact" ADD COLUMN "phoneNormalized" TEXT;
ALTER TABLE "CustomerContact" ADD COLUMN "emailNormalized" TEXT;
CREATE UNIQUE INDEX "CustomerContact_phoneNormalized_key" ON "CustomerContact"("phoneNormalized");
CREATE UNIQUE INDEX "CustomerContact_emailNormalized_key" ON "CustomerContact"("emailNormalized");

ALTER TABLE "CourseRegistration"
  ADD COLUMN "programType" TEXT,
  ADD COLUMN "submissionKey" TEXT,
  ADD COLUMN "formRevision" TEXT,
  ALTER COLUMN "name" DROP NOT NULL,
  ALTER COLUMN "email" DROP NOT NULL,
  ALTER COLUMN "phone" DROP NOT NULL,
  ALTER COLUMN "audience" DROP NOT NULL;

CREATE UNIQUE INDEX "CourseRegistration_submissionKey_key" ON "CourseRegistration"("submissionKey");

CREATE TABLE "CourseRegistrationFile" (
  "id" SERIAL PRIMARY KEY,
  "registrationId" INTEGER NOT NULL REFERENCES "CourseRegistration"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "questionKey" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "mime" TEXT NOT NULL,
  "data" BYTEA NOT NULL
);
CREATE INDEX "CourseRegistrationFile_registrationId_idx" ON "CourseRegistrationFile"("registrationId");

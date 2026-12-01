ALTER TABLE "ScholarshipApplication"
    ALTER COLUMN "applicantType" DROP NOT NULL,
    ALTER COLUMN "name" DROP NOT NULL,
    ALTER COLUMN "email" DROP NOT NULL,
    ALTER COLUMN "phone" DROP NOT NULL,
    ADD COLUMN "submissionKey" TEXT,
    ADD COLUMN "formRevision" TEXT;

CREATE UNIQUE INDEX "ScholarshipApplication_submissionKey_key" ON "ScholarshipApplication"("submissionKey");

CREATE TABLE "ScholarshipApplicationFile" (
    "id" SERIAL NOT NULL,
    "applicationId" INTEGER NOT NULL,
    "questionKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    CONSTRAINT "ScholarshipApplicationFile_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ScholarshipApplicationFile_applicationId_fkey" FOREIGN KEY ("applicationId")
        REFERENCES "ScholarshipApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "ScholarshipApplicationFile_applicationId_idx" ON "ScholarshipApplicationFile"("applicationId");

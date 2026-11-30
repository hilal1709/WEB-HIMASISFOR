ALTER TABLE "CourseRegistration"
  ADD COLUMN IF NOT EXISTS "answers" TEXT,
  ADD COLUMN IF NOT EXISTS "documents" TEXT;

ALTER TABLE "Lesson"
ADD COLUMN "reviewedByName" TEXT,
ADD COLUMN "reviewedByQualification" TEXT,
ADD COLUMN "reviewNotes" TEXT,
ADD COLUMN "requiresExpertReview" BOOLEAN NOT NULL DEFAULT false;

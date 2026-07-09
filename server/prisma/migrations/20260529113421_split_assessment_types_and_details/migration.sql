/*
  Warnings:

  - You are about to drop the column `approach` on the `assessment_types` table. All the data in the column will be lost.
  - You are about to drop the column `objective` on the `assessment_types` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "assessment_types" DROP COLUMN "approach",
DROP COLUMN "objective";

-- CreateTable
CREATE TABLE "assessment_details" (
    "id" TEXT NOT NULL,
    "assessmentTypeId" TEXT NOT NULL,
    "objective" TEXT,
    "approach" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessment_details_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "assessment_details_assessmentTypeId_key" ON "assessment_details"("assessmentTypeId");

-- AddForeignKey
ALTER TABLE "assessment_details" ADD CONSTRAINT "assessment_details_assessmentTypeId_fkey" FOREIGN KEY ("assessmentTypeId") REFERENCES "assessment_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

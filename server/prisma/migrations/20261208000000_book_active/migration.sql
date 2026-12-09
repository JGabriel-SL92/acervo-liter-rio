-- AlterTable
ALTER TABLE "public"."Book" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "Book_active_idx" ON "public"."Book"("active");

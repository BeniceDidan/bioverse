-- CreateTable
CREATE TABLE "game_links" (
    "id" TEXT NOT NULL,
    "materialSectionId" TEXT,
    "teacherId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "game_links_materialSectionId_idx" ON "game_links"("materialSectionId");

-- AddForeignKey
ALTER TABLE "game_links" ADD CONSTRAINT "game_links_materialSectionId_fkey" FOREIGN KEY ("materialSectionId") REFERENCES "material_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_links" ADD CONSTRAINT "game_links_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

/*
  Warnings:

  - You are about to drop the column `example` on the `microscope_hotspots` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "microscope_hotspots" DROP COLUMN "example",
ADD COLUMN     "magnification" INTEGER;

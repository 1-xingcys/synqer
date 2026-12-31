-- CreateEnum
CREATE TYPE "EventSlotUnit" AS ENUM ('TIME', 'DAY');

-- AlterTable
ALTER TABLE "Event" ADD COLUMN "slotUnit" "EventSlotUnit" NOT NULL DEFAULT 'TIME';

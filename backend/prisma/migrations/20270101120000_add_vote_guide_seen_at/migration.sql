-- AlterTable
ALTER TABLE "User" ADD COLUMN "voteGuideSeenAt" TIMESTAMP(3);

-- Anyone who has voted before already knows the page, so skip the guide.
UPDATE "User"
SET "voteGuideSeenAt" = CURRENT_TIMESTAMP
WHERE EXISTS (
  SELECT 1
  FROM "EventExpectedParticipant" p
  WHERE p."userId" = "User"."id" AND p."hasVoted"
);

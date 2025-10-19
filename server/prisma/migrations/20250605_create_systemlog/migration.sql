-- prisma/migrations/20250605_create_systemlog/migration.sql

-- 1) Create the SystemLog table with every column in double quotes
CREATE TABLE IF NOT EXISTS "SystemLog" (
  "id"                        SERIAL PRIMARY KEY,
  "message"                   TEXT NOT NULL,
  "type"                      TEXT NOT NULL,
  "actorId"                   INT,
  "targetType"                TEXT,
  "targetId"                  INT,
  "metadata"                  JSONB,
  "createdAt"                 TIMESTAMP(3) NOT NULL DEFAULT now(),
  "userId"                    INT,
  "followerId"                INT,
  "schoolId"                  INT,
  "teamClubId"                INT,
  "tournamentId"              INT,
  "matchId"                   INT,
  "weighInId"                 INT,
  "notificationId"            INT,
  "roleAssignmentId"          INT,
  "tournamentRegistrationId"  INT,
  "paymentId"                 INT,
  "subscriptionId"            INT
);

-- 2) Add foreign‐key constraint: "actorId" → "User"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_actorId_fkey"
    FOREIGN KEY ("actorId") REFERENCES "User"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 3) Add foreign‐key constraint: "userId" → "User"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 4) Add foreign‐key constraint: "followerId" → "Follower"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_followerId_fkey"
    FOREIGN KEY ("followerId") REFERENCES "Follower"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 5) Add foreign‐key constraint: "schoolId" → "School"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_schoolId_fkey"
    FOREIGN KEY ("schoolId") REFERENCES "School"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 6) Add foreign‐key constraint: "teamClubId" → "TeamClub"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_teamClubId_fkey"
    FOREIGN KEY ("teamClubId") REFERENCES "TeamClub"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 7) Add foreign‐key constraint: "tournamentId" → "Tournament"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_tournamentId_fkey"
    FOREIGN KEY ("tournamentId") REFERENCES "Tournament"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 8) Add foreign‐key constraint: "matchId" → "Match"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_matchId_fkey"
    FOREIGN KEY ("matchId") REFERENCES "Match"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 9) Add foreign‐key constraint: "weighInId" → "WeighIn"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_weighInId_fkey"
    FOREIGN KEY ("weighInId") REFERENCES "WeighIn"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 10) Add foreign‐key constraint: "notificationId" → "Notification"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_notificationId_fkey"
    FOREIGN KEY ("notificationId") REFERENCES "Notification"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 11) Add foreign‐key constraint: "roleAssignmentId" → "RoleAssignment"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_roleAssignmentId_fkey"
    FOREIGN KEY ("roleAssignmentId") REFERENCES "RoleAssignment"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 12) Add foreign‐key constraint: "tournamentRegistrationId" → "TournamentRegistration"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_tournamentRegistrationId_fkey"
    FOREIGN KEY ("tournamentRegistrationId") REFERENCES "TournamentRegistration"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 13) Add foreign‐key constraint: "paymentId" → "Payment"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_paymentId_fkey"
    FOREIGN KEY ("paymentId") REFERENCES "Payment"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

-- 14) Add foreign‐key constraint: "subscriptionId" → "Subscription"("id")
ALTER TABLE "SystemLog"
  ADD CONSTRAINT "SystemLog_subscriptionId_fkey"
    FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id")
      ON UPDATE CASCADE
      ON DELETE SET NULL;

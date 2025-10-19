-- prisma/migrations/20250604_add_notification_sender_receiver/migration.sql

-- 1) Add the `senderId` and `receiverId` integer columns to Notification
ALTER TABLE "Notification"
  ADD COLUMN IF NOT EXISTS "senderId" INT,
  ADD COLUMN IF NOT EXISTS "receiverId" INT;

-- 3) Create foreign‐key constraints so senderId → User(id), receiverId → User(id)
--    Note: we removed “IF NOT EXISTS” here, since Postgres does not allow it on constraints.
ALTER TABLE "Notification"
  ADD CONSTRAINT "Notification_senderId_fkey"
    FOREIGN KEY ("senderId") REFERENCES "User"("id") ON UPDATE CASCADE ON DELETE SET NULL;

ALTER TABLE "Notification"
  ADD CONSTRAINT "Notification_receiverId_fkey"
    FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON UPDATE CASCADE ON DELETE SET NULL;

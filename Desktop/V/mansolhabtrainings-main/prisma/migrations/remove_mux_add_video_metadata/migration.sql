-- Drop the MuxData table
DROP TABLE IF EXISTS "MuxData";

-- Add video metadata columns to Section table
ALTER TABLE "Section" ADD COLUMN "videoDuration" INTEGER;
ALTER TABLE "Section" ADD COLUMN "videoSize" INTEGER;
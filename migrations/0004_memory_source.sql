ALTER TABLE "memories"
  ADD COLUMN IF NOT EXISTS "source" text NOT NULL DEFAULT 'legacy' CHECK ("source" IN ('approved', 'explicit', 'legacy')),
  ADD COLUMN IF NOT EXISTS "source_quote" text,
  ADD COLUMN IF NOT EXISTS "source_message_id" integer,
  ADD COLUMN IF NOT EXISTS "source_at" timestamptz,
  ADD COLUMN IF NOT EXISTS "confirmed_at" timestamptz;
ALTER TABLE "memory_candidates"
  ADD COLUMN IF NOT EXISTS "source_quote" text,
  ADD COLUMN IF NOT EXISTS "source_message_id" integer,
  ADD COLUMN IF NOT EXISTS "source_at" timestamptz;

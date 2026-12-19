-- the later change to documents

-- 1. Remove the old "always unique" rule
ALTER TABLE public.documents
  DROP CONSTRAINT documents_user_id_fingerprint_key;

-- 2. Unique only among rows that aren't failed
CREATE UNIQUE INDEX documents_active_fingerprint_idx
  ON public.documents (user_id, fingerprint)
  WHERE status <> 'failed';

-- 3. Shrink statuses to 3, default processing
ALTER TABLE public.documents
  DROP CONSTRAINT documents_status_check,
  ADD CONSTRAINT documents_status_check
    CHECK (status IN ('processing', 'ready', 'failed')),
  ALTER COLUMN status SET DEFAULT 'processing';
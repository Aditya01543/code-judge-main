BEGIN;

ALTER TABLE scheduler_config
DROP CONSTRAINT IF EXISTS scheduler_config_mode_check;

ALTER TABLE jobs
DROP CONSTRAINT IF EXISTS jobs_scheduler_mode_check;

UPDATE scheduler_config
SET mode = 'FIFO'
WHERE mode = 'AI';

ALTER TABLE scheduler_config
ADD CONSTRAINT scheduler_config_mode_check
CHECK (mode IN ('FIFO', 'TCAS'));

ALTER TABLE jobs
ADD CONSTRAINT jobs_scheduler_mode_check
CHECK (scheduler_mode IN ('FIFO', 'TCAS', 'AI'));

ALTER TABLE scheduler_config
ADD COLUMN IF NOT EXISTS aging_threshold_seconds
INTEGER NOT NULL DEFAULT 30;

ALTER TABLE jobs
ADD COLUMN IF NOT EXISTS testcase_count
INTEGER NOT NULL DEFAULT 1
CHECK (testcase_count > 0);

UPDATE jobs
SET testcase_count = CASE
    WHEN job_type = 'SUBMIT'
         AND jsonb_typeof(payload->'testCases') = 'array'
    THEN GREATEST(1, jsonb_array_length(payload->'testCases'))
    ELSE 1
END;

CREATE INDEX IF NOT EXISTS idx_jobs_tcas
ON jobs (testcase_count, created_at, id)
WHERE status = 'PENDING';

COMMIT;
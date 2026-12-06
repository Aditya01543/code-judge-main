BEGIN;

ALTER TABLE scheduler_config
DROP CONSTRAINT IF EXISTS scheduler_config_mode_check;

ALTER TABLE scheduler_config
ADD CONSTRAINT scheduler_config_mode_check
CHECK (mode IN ('FIFO', 'SJF', 'LJF', 'TCAS'));


ALTER TABLE jobs
DROP CONSTRAINT IF EXISTS jobs_scheduler_mode_check;

ALTER TABLE jobs
ADD CONSTRAINT jobs_scheduler_mode_check
CHECK (scheduler_mode IN (
    'FIFO', 'SJF', 'LJF', 'TCAS', 'AI'
));


ALTER TABLE jobs
DROP CONSTRAINT IF EXISTS jobs_benchmark_mode_check;

ALTER TABLE jobs
ADD CONSTRAINT jobs_benchmark_mode_check
CHECK (benchmark_mode IN (
    'FIFO', 'SJF', 'LJF', 'TCAS'
));


ALTER TABLE benchmarks
DROP CONSTRAINT IF EXISTS benchmarks_phase_check;

ALTER TABLE benchmarks
ADD CONSTRAINT benchmarks_phase_check
CHECK (phase IN (
    'FIFO', 'SJF', 'LJF', 'TCAS', 'DONE'
));


CREATE INDEX IF NOT EXISTS idx_jobs_ljf
ON jobs (testcase_count DESC, created_at ASC, id ASC)
WHERE status = 'PENDING';

COMMIT;
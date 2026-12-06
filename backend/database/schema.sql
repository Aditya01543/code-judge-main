CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(100),
    profile_pic TEXT,

    role VARCHAR(10) NOT NULL DEFAULT 'USER'
        CHECK (role IN ('USER', 'ADMIN')),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE problems (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(200) UNIQUE NOT NULL,
    description TEXT NOT NULL,
    constraints TEXT,
    input_format TEXT,
    output_format TEXT,

    difficulty VARCHAR(10) NOT NULL
        CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),

    time_limit_ms INTEGER NOT NULL DEFAULT 2000
        CHECK (time_limit_ms > 0),

    memory_limit_mb INTEGER NOT NULL DEFAULT 256
        CHECK (memory_limit_mb > 0),

    tags TEXT[] NOT NULL DEFAULT '{}',

    created_by INTEGER REFERENCES users(id)
        ON DELETE SET NULL,

    is_published BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE test_cases (
    id SERIAL PRIMARY KEY,

    problem_id INTEGER NOT NULL
        REFERENCES problems(id) ON DELETE CASCADE,

    input TEXT NOT NULL,
    expected_output TEXT NOT NULL,

    explanation TEXT,
    is_sample BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE submissions (
    id SERIAL PRIMARY KEY,

    user_id INTEGER NOT NULL
        REFERENCES users(id),

    problem_id INTEGER NOT NULL
        REFERENCES problems(id),

    source_code TEXT NOT NULL,
    language VARCHAR(20) NOT NULL DEFAULT 'cpp',

    verdict VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (verdict IN (
            'PENDING',
            'RUNNING',
            'ACCEPTED',
            'WRONG_ANSWER',
            'COMPILATION_ERROR',
            'RUNTIME_ERROR',
            'TIME_LIMIT_EXCEEDED',
            'MEMORY_LIMIT_EXCEEDED',
            'OUTPUT_LIMIT_EXCEEDED',
            'INTERNAL_ERROR'
        )),

    execution_time_ms DOUBLE PRECISION,
    memory_used_kb INTEGER,

    tests_passed INTEGER NOT NULL DEFAULT 0,
    total_tests INTEGER NOT NULL DEFAULT 0,

    error_message TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE workers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,

    status VARCHAR(15) NOT NULL DEFAULT 'IDLE'
        CHECK (status IN (
            'IDLE',
            'BUSY',
            'OFFLINE'
        )),

    last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE jobs (
    id SERIAL PRIMARY KEY,

    submission_id INTEGER
        REFERENCES submissions(id) ON DELETE CASCADE,

    worker_id INTEGER
        REFERENCES workers(id) ON DELETE SET NULL,

    user_id INTEGER NOT NULL
        REFERENCES users(id),

    job_type VARCHAR(10) NOT NULL
        CHECK (job_type IN ('RUN', 'SUBMIT')),

    source_code TEXT,
    language VARCHAR(20),
    custom_input TEXT,

    status VARCHAR(15) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN (
            'PENDING',
            'RUNNING',
            'COMPLETED',
            'FAILED'
        )),

    scheduler_mode VARCHAR(10)
        CHECK (scheduler_mode IN ('FIFO', 'AI')),

    predicted_time_ms DOUBLE PRECISION
        CHECK (predicted_time_ms >= 0),

    actual_time_ms DOUBLE PRECISION
        CHECK (actual_time_ms >= 0),

    result JSONB,
    error_message TEXT,

    attempts INTEGER NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,

    CHECK (
        (
            job_type = 'SUBMIT'
            AND submission_id IS NOT NULL
        )
        OR
        (
            job_type = 'RUN'
            AND submission_id IS NULL
            AND source_code IS NOT NULL
            AND language IS NOT NULL
        )
    )
);

CREATE TABLE scheduler_config (
    id INTEGER PRIMARY KEY DEFAULT 1
        CHECK (id = 1),

    mode VARCHAR(10) NOT NULL DEFAULT 'FIFO'
        CHECK (mode IN ('FIFO', 'AI')),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO scheduler_config (id, mode)
VALUES (1, 'FIFO')
ON CONFLICT (id) DO NOTHING;

CREATE INDEX idx_test_cases_problem
ON test_cases(problem_id);

CREATE INDEX idx_submissions_user
ON submissions(user_id, created_at DESC);

CREATE INDEX idx_submissions_problem
ON submissions(problem_id);

CREATE INDEX idx_jobs_submission
ON jobs(submission_id);

CREATE INDEX idx_jobs_worker
ON jobs(worker_id);

CREATE INDEX idx_jobs_fifo
ON jobs(created_at, id)
WHERE status = 'PENDING';

CREATE INDEX idx_jobs_ai
ON jobs(predicted_time_ms, created_at, id)
WHERE status = 'PENDING';
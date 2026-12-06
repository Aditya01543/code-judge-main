INSERT INTO problems (
    title,
    slug,
    description,
    constraints,
    input_format,
    output_format,
    difficulty,
    tags,
    is_published
)
VALUES (
    'Sum of Two Numbers',
    'sum-of-two-numbers',
    'Given two integers A and B, print their sum.',
    '-1000000 <= A, B <= 1000000',
    'Two space-separated integers A and B.',
    'Print a single integer representing A + B.',
    'EASY',
    ARRAY['Math', 'Implementation'],
    TRUE
);

INSERT INTO test_cases (
    problem_id,
    input,
    expected_output,
    is_sample
)
SELECT p.id, t.input, t.output, t.is_sample
FROM problems p
CROSS JOIN (
    VALUES
        ('10 20', '30', TRUE),
        ('5 7', '12', TRUE),
        ('-5 10', '5', FALSE),
        ('0 0', '0', FALSE),
        ('-100 -200', '-300', FALSE),
        ('1000000 1000000', '2000000', FALSE)
) AS t(input, output, is_sample)
WHERE p.slug = 'sum-of-two-numbers';
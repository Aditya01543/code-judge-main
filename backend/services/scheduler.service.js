export const getSchedulingOrder = (mode) => {

    switch (mode) {

        case "FIFO":

            return `
                created_at ASC,
                id ASC
            `;

        case "SJF":

            return `
                testcase_count ASC,
                created_at ASC,
                id ASC
            `;

        case "LJF":

            return `
                testcase_count DESC,
                created_at ASC,
                id ASC
            `;

        case "TCAS":

            return `
                CASE
                    WHEN created_at <= NOW() -
                        ($3::integer * INTERVAL '1 second')
                    THEN 0
                    ELSE 1
                END ASC,

                CASE
                    WHEN created_at <= NOW() -
                        ($3::integer * INTERVAL '1 second')
                    THEN created_at
                    
                CASE
                    WHEN created_at <= NOW() -
                        ($3::integer * INTERVAL '1 second')
                    THEN id
                END ASC,

                testcase_count ASC,
                created_at ASC,
                id ASC
            `;

        default:

            throw new Error("Invalid scheduler mode");
    }
};
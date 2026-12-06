import {
    runCode,
    judgeCode
} from "../services/judge.service.js";

const test = async () => {
    try {
        const result = await judgeCode({
            sourceCode: `
                #include <iostream>
                using namespace std;

                int main() {
                    int a, b;
                    cin >> a >> b;
                    cout << a + b;
                    return 0;
                }
            `,

            language: "cpp",

            testCases: [
                {
                    input: "10 20\n",
                    expected_output: "30"
                },
                {
                    input: "-5 10\n",
                    expected_output: "5"
                },
                {
                    input: "0 0\n",
                    expected_output: "0"
                },
                {
                    input: "-100 -200\n",
                    expected_output: "-300"
                }
            ],

            timeLimitMs: 2000,
            memoryLimitMb: 256
        });

        console.log(result);

    } catch (error) {
        console.error(error);
    }
};

test();
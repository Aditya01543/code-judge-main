import { useState } from "react";

const TestCaseForm = ({
    testcase = null,
    onSubmit,
    onCancel,
    isSaving
}) => {

    const [formData, setFormData] = useState({

        input: testcase?.input ?? "",

        expectedOutput:
            testcase?.expected_output ?? "",

        explanation:
            testcase?.explanation ?? "",

        isSample:
            testcase?.is_sample ?? false
    });

    const handleSubmit = async e => {

        e.preventDefault();

        await onSubmit(formData);
    };

    return (

        <form
            onSubmit={handleSubmit}
            className="border border-base-300
                       rounded-md p-4 space-y-4"
        >

            <div>

                <label className="text-sm block mb-1">
                    Input
                </label>

                <textarea
                    value={formData.input}
                    onChange={e => setFormData(prev => ({
                        ...prev,
                        input: e.target.value
                    }))}
                    className="textarea w-full font-mono
                               rounded-md"
                    rows={4}
                    spellCheck={false}
                />

            </div>

            <div>

                <label className="text-sm block mb-1">
                    Expected output
                </label>

                <textarea
                    value={formData.expectedOutput}
                    onChange={e => setFormData(prev => ({
                        ...prev,
                        expectedOutput: e.target.value
                    }))}
                    className="textarea w-full font-mono
                               rounded-md"
                    rows={4}
                    spellCheck={false}
                />

            </div>

            <div>

                <label className="text-sm block mb-1">
                    Explanation (optional)
                </label>

                <textarea
                    value={formData.explanation}
                    onChange={e => setFormData(prev => ({
                        ...prev,
                        explanation: e.target.value
                    }))}
                    className="textarea w-full rounded-md"
                    rows={2}
                />

            </div>

            <label className="flex items-center gap-2
                              text-sm cursor-pointer">

                <input
                    type="checkbox"
                    checked={formData.isSample}
                    onChange={e => setFormData(prev => ({
                        ...prev,
                        isSample: e.target.checked
                    }))}
                    className="checkbox checkbox-sm rounded"
                />

                Visible sample test case

            </label>

            <div className="flex gap-2">

                <button
                    type="submit"
                    disabled={isSaving}
                    className="btn btn-neutral btn-sm rounded-md"
                >
                    {isSaving ? "Saving..." : "Save test case"}
                </button>

                <button
                    type="button"
                    onClick={onCancel}
                    disabled={isSaving}
                    className="btn btn-ghost btn-sm"
                >
                    Cancel
                </button>

            </div>

        </form>
    );
};

export default TestCaseForm;
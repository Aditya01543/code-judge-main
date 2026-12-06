const TestCasePanel = ({
    samples,
    selectedSample,
    input,
    setInput,
    selectSample
}) => {

    const sample = samples[selectedSample];

    return (

        <div className="border border-base-300 rounded-md">

            <div className="px-3 py-2 bg-base-200
                            border-b border-base-300">

                <span className="text-sm font-medium">
                    Test cases
                </span>

            </div>

            <div className="p-3">

                <div className="flex flex-wrap gap-2 mb-4">

                    {samples.map((sample, index) => (

                        <button
                            key={sample.id}
                            onClick={() => selectSample(index)}
                            className={`btn btn-xs rounded ${
                                selectedSample === index
                                    ? "btn-neutral"
                                    : "btn-ghost"
                            }`}
                        >

                            Case {index + 1}

                        </button>

                    ))}

                    <button
                        onClick={() => selectSample(-1)}
                        className={`btn btn-xs rounded ${
                            selectedSample === -1
                                ? "btn-neutral"
                                : "btn-ghost"
                        }`}
                    >

                        Custom

                    </button>

                </div>

                <label
                    htmlFor="test-input"
                    className="text-xs text-base-content/60"
                >
                    Input
                </label>

                <textarea
                    id="test-input"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    spellCheck={false}
                    className="textarea w-full h-24
                               font-mono text-sm rounded-md mt-1"
                />

                {sample && (

                    <div className="mt-3">

                        <span className="text-xs
                                         text-base-content/60">
                            Expected output
                        </span>

                        <pre className="bg-base-200 p-3
                                        rounded-md text-sm mt-1
                                        whitespace-pre-wrap break-all">

                            {sample.expected_output}

                        </pre>

                    </div>
                )}

            </div>

        </div>
    );
};

export default TestCasePanel;